import React from "react";
import { useTheme } from "../../context/ThemeContext";
import { Sun, Moon } from "lucide-react";

export const ThemeToggle: React.FC = () => {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      id="theme-toggle"
      onClick={toggleTheme}
      className="p-2 rounded-full border border-[var(--border)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors duration-150 shadow-sm flex items-center justify-center cursor-pointer"
      style={{ width: "36px", height: "36px" }}
      aria-label="Toggle visual theme"
    >
      {theme === "light" ? (
        <Moon className="w-4.5 h-4.5 text-[var(--text-secondary)]" />
      ) : (
        <Sun className="w-4.5 h-4.5 text-[var(--text-secondary)]" />
      )}
    </button>
  );
};
