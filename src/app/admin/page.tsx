import { SignOutButton } from "@/components/sign-out-button";
import { requireSession } from "@/lib/sessions"
import { redirect } from "next/navigation";
export const instant = false;

export default async function Admin() {
  const session = await requireSession()

  if (!session) {
    redirect("/login");
  }

  return (
    <div>
      <h1>Admin Page</h1>
      <SignOutButton />
    </div>
  )
}
