import React from "react";
import { Severity } from "../../lib/types";

interface SeverityBadgeProps {
  severity: Severity;
}

export const SeverityBadge: React.FC<SeverityBadgeProps> = ({ severity }) => {
  const styles: Record<Severity, string> = {
    CRITICAL: "text-[var(--critical)] bg-[var(--critical-bg)] border border-[color:var(--critical)]/20",
    MODERATE: "text-[var(--moderate)] bg-[var(--moderate-bg)] border border-[color:var(--moderate)]/20",
    LOW: "text-[var(--low)] bg-[var(--low-bg)] border border-[color:var(--low)]/20",
  };

  return (
    <span
      className={`inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider ${styles[severity] || styles.LOW}`}
    >
      {severity}
    </span>
  );
};
