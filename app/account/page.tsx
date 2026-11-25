import { redirect } from "next/navigation"

/** The account page moved into Settings; keep old links working. */
export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ password?: string }>
}) {
  const { password } = await searchParams
  redirect(password === "updated" ? "/settings?tab=account&password=updated" : "/settings")
}
