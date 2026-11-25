import type { AuthType } from "@/lib/apis/constants"

/**
 * What a provider calls its credential, for "Get API key" buttons and
 * tooltips. Shared by server and client components.
 */
export function keyLabel(authType: AuthType) {
  switch (authType) {
    case "Bearer":
      return "Get API Token"
    case "OAuth2":
      return "Get OAuth Credentials"
    default:
      return "Get API Key"
  }
}
