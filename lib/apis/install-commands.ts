import type { ApiInstall, ApiSdk, SdkKind } from "./types"

/**
 * Turns a package identifier into the install line for every package
 * manager of its ecosystem (npm/pnpm/yarn/bun, pip/uv/poetry, Gradle/Maven…).
 * Shared by the seed generator (which stores the result in `apis.sdks`) and
 * the app (which upgrades rows stored in the older single-command shape).
 *
 * Runs under plain Node (type stripping): keep imports type-only.
 */

/** Package identifier conventions per language. */
export const PACKAGE_FORMAT: Record<string, string> = {
  Python: "PyPI name",
  TypeScript: "npm name",
  Go: "module path",
  Java: "Maven group:artifact",
  Kotlin: "Maven group:artifact",
  "C#": "NuGet id",
  Rust: "crate name",
  Ruby: "gem name",
  PHP: "Composer vendor/package",
  Swift: "Git repository URL",
  "C++": "vcpkg port",
}

/**
 * Recommended HTTP client per language, used when an API has no SDK in a
 * language it supports, so every language still has a quick install.
 */
export const HTTP_CLIENTS: Record<string, string> = {
  Python: "httpx",
  TypeScript: "axios",
  Go: "github.com/go-resty/resty/v2",
  Java: "com.squareup.okhttp3:okhttp",
  Kotlin: "com.squareup.okhttp3:okhttp",
  "C#": "RestSharp",
  Rust: "reqwest",
  Ruby: "faraday",
  PHP: "guzzlehttp/guzzle",
  Swift: "https://github.com/Alamofire/Alamofire",
  "C++": "cpr",
}

const PIN_HINT = "Pin an exact version for reproducible builds."

const shell = (manager: string, command: string): ApiInstall => ({
  manager,
  kind: "shell",
  command,
})
const manifest = (
  manager: string,
  file: string,
  command: string,
  hint?: string
): ApiInstall =>
  hint
    ? { manager, kind: "manifest", file, command, hint }
    : { manager, kind: "manifest", file, command }

/** Quote shell arguments that contain characters shells would expand. */
const arg = (value: string) => (/[[\]*?]/.test(value) ? `"${value}"` : value)

/** Every install line for `pkg` in `language`'s ecosystem. */
export function installsFor(language: string, pkg: string): ApiInstall[] {
  switch (language) {
    case "Python":
      return [
        shell("pip", `pip install ${pkg}`),
        shell("uv", `uv add ${pkg}`),
        shell("Poetry", `poetry add ${pkg}`),
      ]
    case "TypeScript":
      return [
        shell("npm", `npm install ${pkg}`),
        shell("pnpm", `pnpm add ${pkg}`),
        shell("Yarn", `yarn add ${pkg}`),
        shell("Bun", `bun add ${pkg}`),
      ]
    case "Go":
      return [shell("Go modules", `go get ${pkg}`)]
    case "Java":
    case "Kotlin": {
      const [group, artifact] = pkg.split(":")
      const gradle = [
        manifest(
          "Gradle (Kotlin)",
          "build.gradle.kts",
          `implementation("${pkg}:latest.release")`,
          PIN_HINT
        ),
        manifest(
          "Gradle (Groovy)",
          "build.gradle",
          `implementation '${pkg}:latest.release'`,
          PIN_HINT
        ),
      ]
      const maven = manifest(
        "Maven",
        "pom.xml",
        `<dependency>
  <groupId>${group}</groupId>
  <artifactId>${artifact}</artifactId>
  <version>RELEASE</version>
</dependency>`,
        PIN_HINT
      )
      return language === "Java" ? [...gradle, maven] : gradle
    }
    case "C#":
      return [
        shell(".NET CLI", `dotnet add package ${pkg}`),
        manifest(
          ".csproj",
          ".csproj",
          `<PackageReference Include="${pkg}" Version="*" />`,
          PIN_HINT
        ),
        shell("PM Console", `Install-Package ${pkg}`),
      ]
    case "Rust":
      return [shell("Cargo", `cargo add ${pkg}`)]
    case "Ruby":
      return [
        shell("Bundler", `bundle add ${pkg}`),
        shell("RubyGems", `gem install ${pkg}`),
      ]
    case "PHP":
      return [shell("Composer", `composer require ${pkg}`)]
    case "Swift":
      return [
        manifest(
          "SwiftPM",
          "Package.swift",
          `.package(url: "${pkg}", branch: "main")`,
          'Prefer a tagged release: from: "x.y.z".'
        ),
        {
          manager: "Xcode",
          kind: "note",
          command: `File › Add Package Dependencies… › ${pkg}`,
        },
      ]
    case "C++":
      return [
        shell("vcpkg", `vcpkg install ${arg(pkg)}`),
        shell("vcpkg manifest", `vcpkg add port ${arg(pkg)}`),
      ]
    default:
      return [{ manager: "Install", kind: "note", command: pkg }]
  }
}

/** Compact seed notation for one SDK. */
export type SdkSpec =
  | string
  | { package: string; kind: Exclude<SdkKind, "http">; label?: string }
  | { note: string; kind?: Exclude<SdkKind, "http"> }

export function buildSdk(language: string, spec: SdkSpec): ApiSdk {
  if (typeof spec === "string")
    return {
      language,
      package: spec,
      kind: "official",
      installs: installsFor(language, spec),
    }
  if ("note" in spec)
    return {
      language,
      package: spec.note,
      kind: spec.kind ?? "official",
      installs: [{ manager: "Download", kind: "note", command: spec.note }],
    }
  return {
    language,
    package: spec.package,
    kind: spec.kind,
    ...(spec.label ? { label: spec.label } : {}),
    installs: installsFor(language, spec.package),
  }
}

/** HTTP-client fallback for a language with no SDK. */
export function httpClientSdk(language: string): ApiSdk | null {
  const pkg = HTTP_CLIENTS[language]
  if (!pkg) return null
  return {
    language,
    package: pkg,
    kind: "http",
    installs: installsFor(language, pkg),
  }
}

/**
 * Recover the package from a single install command
 * (`pip install x`, `implementation("g:a")`, `.package(url: "…")`).
 * Returns null for free-form notes.
 */
export function packageFromCommand(command: string): string | null {
  const patterns = [
    /^pip install (\S+)$/,
    /^(?:npm install|pnpm add|yarn add|bun add) (\S+)$/,
    /^go get (\S+)$/,
    /^implementation\("([^":]+:[^":]+)(?::[^"]*)?"\)$/,
    /^dotnet add package (\S+)$/,
    /^cargo add (\S+)$/,
    /^gem install (\S+)$/,
    /^composer require (\S+)$/,
    /^\.package\(url: "([^"]+)"/,
    /^vcpkg install "?([^"\s]+)"?$/,
  ]
  for (const pattern of patterns) {
    const match = pattern.exec(command.trim())
    if (match) return match[1]
  }
  return null
}

/** Upgrade a legacy `{ language, install, community? }` entry. */
export function sdkFromLegacy(
  language: string,
  install: string,
  community = false
): ApiSdk {
  const pkg = packageFromCommand(install)
  const kind: SdkKind = community ? "community" : "official"
  if (pkg)
    return {
      language,
      package: pkg,
      kind,
      installs: installsFor(language, pkg),
    }
  return {
    language,
    package: install,
    kind,
    installs: [{ manager: "Download", kind: "note", command: install }],
  }
}

/** Public registry page for a package, to verify it before installing. */
export function registryFor(
  language: string,
  pkg: string
): { name: string; url: string } | null {
  const enc = encodeURIComponent
  switch (language) {
    case "Python":
      return { name: "PyPI", url: `https://pypi.org/project/${enc(pkg)}/` }
    case "TypeScript":
      return { name: "npm", url: `https://www.npmjs.com/package/${pkg}` }
    case "Go":
      return { name: "pkg.go.dev", url: `https://pkg.go.dev/${pkg}` }
    case "Java":
    case "Kotlin": {
      const [group, artifact] = pkg.split(":")
      if (!group || !artifact) return null
      return {
        name: "Maven Central",
        url: `https://central.sonatype.com/artifact/${enc(group)}/${enc(artifact)}`,
      }
    }
    case "C#":
      return {
        name: "NuGet",
        url: `https://www.nuget.org/packages/${enc(pkg)}`,
      }
    case "Rust":
      return { name: "crates.io", url: `https://crates.io/crates/${enc(pkg)}` }
    case "Ruby":
      return { name: "RubyGems", url: `https://rubygems.org/gems/${enc(pkg)}` }
    case "PHP":
      return { name: "Packagist", url: `https://packagist.org/packages/${pkg}` }
    case "Swift":
      return /^https:\/\//.test(pkg) ? { name: "GitHub", url: pkg } : null
    case "C++": {
      const port = pkg.replace(/\[.*\]$/, "")
      return { name: "vcpkg", url: `https://vcpkg.io/en/package/${enc(port)}` }
    }
    default:
      return null
  }
}

/** Short display name: "resty" for github.com/go-resty/resty/v2, etc. */
export function shortPackageName(pkg: string): string {
  const withoutVersion = pkg.replace(/\/v\d+$/, "").replace(/\.git$/, "")
  const last = withoutVersion.split(/[/:]/).filter(Boolean).pop()
  return last ?? pkg
}
