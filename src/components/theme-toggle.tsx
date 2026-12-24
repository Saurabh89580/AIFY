"use client";

import { MoonIcon, SunIcon } from "lucide-react";
import { useTheme } from "next-themes";
import { SidebarMenuButton } from "@/components/ui/sidebar";

export const ThemeToggle = () => {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <SidebarMenuButton
      tooltip="Switch theme"
      className="h-10 gap-x-4 px-4"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
    >
      {/* Both render, because the server doesn't know the theme. */}
      <MoonIcon className="size-4 dark:hidden" />
      <SunIcon className="hidden size-4 dark:block" />
      <span>Switch theme</span>
    </SidebarMenuButton>
  );
};
