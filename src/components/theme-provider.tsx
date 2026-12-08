"use client"

import { ThemeProvider as NextThemeProvider } from "next-theme"

export function ThemeProvider({
	children,
	...props
}:
	React.ComponentProps<typeof NextThemeProvider>) {
	return <NextThemeProvider {...props}>{children}</NextThemeProvider>
}

