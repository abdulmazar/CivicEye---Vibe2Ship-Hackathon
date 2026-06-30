import React from "react";

export const LoadingSkeleton: React.FC<{ type?: "card" | "list" | "detail" }> = ({ type = "card" }) => {
  if (type === "list") {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((n) => (
          <div key={n} className="flex gap-4 p-4 border border-[var(--border)] rounded-[var(--radius)] bg-[var(--bg-surface)] animate-pulse">
            <div className="w-12 h-12 rounded-[var(--radius-sm)] bg-[var(--bg-subtle)]" />
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-[var(--bg-subtle)] rounded w-1/4" />
              <div className="h-4 bg-[var(--bg-subtle)] rounded w-3/4" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (type === "detail") {
    return (
      <div className="space-y-6 p-6 animate-pulse">
        <div className="h-8 bg-[var(--bg-subtle)] rounded w-1/3" />
        <div className="h-4 bg-[var(--bg-subtle)] rounded w-1/4" />
        <div className="h-64 bg-[var(--bg-subtle)] rounded-[var(--radius-lg)] w-full" />
        <div className="space-y-2">
          <div className="h-4 bg-[var(--bg-subtle)] rounded w-full" />
          <div className="h-4 bg-[var(--bg-subtle)] rounded w-5/6" />
        </div>
      </div>
    );
  }

  // Card Skeleton
  return (
    <div className="border border-[var(--border)] rounded-[var(--radius)] bg-[var(--bg-surface)] p-4 space-y-3 shadow-sm animate-pulse">
      <div className="flex justify-between items-center">
        <div className="h-5 bg-[var(--bg-subtle)] rounded-full w-20" />
        <div className="h-4 bg-[var(--bg-subtle)] rounded w-16" />
      </div>
      <div className="h-5 bg-[var(--bg-subtle)] rounded w-3/4" />
      <div className="h-4 bg-[var(--bg-subtle)] rounded w-1/2" />
      <div className="flex justify-between items-center pt-2">
        <div className="h-4 bg-[var(--bg-subtle)] rounded w-24" />
        <div className="h-8 bg-[var(--bg-subtle)] rounded-[var(--radius-sm)] w-16" />
      </div>
    </div>
  );
};
