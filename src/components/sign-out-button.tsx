"use client"

import { Button } from "./ui/button";
import { authClient } from "@/lib/auth-client";
import { useRouter } from "next/navigation";

export function SignOutButton() {
	const router = useRouter();

	async function handleSignout() {
		await authClient.signOut()
		router.push("/login")
		router.refresh();
	}

	return (
		<Button onClick={handleSignout}>Sign Out</Button>
	)
}
