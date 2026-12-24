"use client";

import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

// The class is set before the first paint by the script in the layout, so the icons follow CSS.
export function ThemeToggle({ className }: { className?: string }) {
  const toggle = () => {
    const dark = document.documentElement.classList.toggle("dark");
    localStorage.setItem("theme", dark ? "dark" : "light");
  };
  return (
    <Button variant="ghost" size="icon" className={className} aria-label="Toggle dark mode" title="Toggle dark mode" onClick={toggle}>
      <Moon className="dark:hidden" />
      <Sun className="hidden dark:block" />
    </Button>
  );
}
