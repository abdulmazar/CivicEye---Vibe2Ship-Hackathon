import React from "react";
import { IssueStatus } from "../../lib/types";

interface StatusBadgeProps {
  status: IssueStatus;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const styles: Record<IssueStatus, string> = {
    OPEN: "text-[var(--brand)] bg-[var(--brand-light)] border border-[color:var(--brand)]/20",
    IN_PROGRESS: "text-[var(--moderate)] bg-[var(--moderate-bg)] border border-[color:var(--moderate)]/20",
    RESOLVED: "text-[var(--low)] bg-[var(--low-bg)] border border-[color:var(--low)]/20",
    REJECTED: "text-[var(--critical)] bg-[var(--critical-bg)] border border-[color:var(--critical)]/20",
  };

  const labels: Record<IssueStatus, string> = {
    OPEN: "Open",
    IN_PROGRESS: "In Progress",
    RESOLVED: "Resolved",
    REJECTED: "Rejected",
  };

  return (
    <span
      className={`inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider ${styles[status] || styles.OPEN}`}
    >
      {labels[status] || status}
    </span>
  );
};
