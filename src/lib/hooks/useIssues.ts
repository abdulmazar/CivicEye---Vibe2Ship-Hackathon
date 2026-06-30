import { useEffect, useState, useCallback } from "react";
import { Issue } from "../types";
import { getIssues } from "../api";
import { useAuth } from "./useAuth";

export function useIssues() {
  const { userProfile } = useAuth();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchIssues = useCallback(async () => {
    try {
      // Fetch all issues globally to populate maps and lists
      const data = await getIssues({});
      setIssues(data);
      setError(null);
    } catch (err: any) {
      console.error("Error loading issues in hook:", err);
      setError(err.message || "Failed to load issues list");
    } finally {
      setLoading(false);
    }
  }, [userProfile?.assignedWard, userProfile?.role]);

  useEffect(() => {
    fetchIssues();

    // Establish a robust polling sync (every 5 seconds)
    const interval = setInterval(() => {
      fetchIssues();
    }, 5000);

    return () => clearInterval(interval);
  }, [fetchIssues]);

  return {
    issues,
    loading,
    error,
    refetch: fetchIssues
  };
}
