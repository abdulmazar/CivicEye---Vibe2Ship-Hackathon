import React, { useEffect, useState } from "react";
import { useAuth } from "../../lib/hooks/useAuth";
import { getIssues } from "../../lib/api";
import { Issue } from "../../lib/types";
import { LoadingSkeleton } from "../ui/LoadingSkeleton";
import { SeverityBadge } from "../ui/SeverityBadge";
import { StatusBadge } from "../ui/StatusBadge";
import { navigate } from "../../lib/router";
import { 
  Folder, 
  MapPin, 
  Award, 
  CheckCircle, 
  Clock, 
  AlertCircle,
  ShieldCheck,
  ChevronRight
} from "lucide-react";

export const MyReportsView: React.FC = () => {
  const { userProfile } = useAuth();
  const [myIssues, setMyIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadMyIssues() {
      if (!userProfile) return;
      try {
        setLoading(true);
        // Load all issues and filter locally for user reports
        const list = await getIssues();
        const userReports = list.filter((issue) => issue.reportedBy === userProfile.uid);
        setMyIssues(userReports);
      } catch (err) {
        console.error("Failed to load user reports:", err);
      } finally {
        setLoading(false);
      }
    }
    loadMyIssues();
  }, [userProfile]);

  return (
    <div id="my-reports-view" className="max-w-4xl mx-auto px-4 py-8 text-[var(--text-primary)] pb-24 space-y-6">
      
      {/* CITIZEN PROFILE HIGHLIGHT CARD */}
      {userProfile && (
        <div className="bg-[var(--bg-surface)] border border-[var(--border)] rounded-[var(--radius-lg)] p-5 flex flex-col sm:flex-row items-center justify-between gap-5 shadow-xs relative overflow-hidden">
          <div className="absolute -top-12 -right-12 w-36 h-36 bg-[var(--brand-light)] opacity-40 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center gap-4 relative z-10">
            <div className="w-14 h-14 rounded-full overflow-hidden border border-[var(--border)] shadow-xs shrink-0">
              <img
                src={userProfile.photoURL}
                alt={userProfile.name}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <div>
              <h2 className="font-heading font-extrabold text-base sm:text-lg">{userProfile.name}</h2>
              <p className="text-xs text-[var(--text-muted)]">Assigned: {userProfile.assignedWard}</p>
              <div className="flex gap-2.5 mt-1.5">
                <span className="inline-flex items-center gap-1 text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-[var(--bg-subtle)] border border-[var(--border)]/60 text-[var(--text-muted)]">
                  Citizen Portal
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/20 text-[var(--low)] border border-emerald-200/40">
                  <ShieldCheck className="w-3.5 h-3.5" /> Aadhaar Linked
                </span>
              </div>
            </div>
          </div>

          <div className="flex gap-6 shrink-0 text-center sm:text-right relative z-10">
            <div>
              <span className="text-xs text-[var(--text-muted)] block font-semibold">My Trust Score</span>
              <span className="font-heading font-extrabold text-2xl text-[var(--brand)]">
                {userProfile.trustScore || 10} <span className="text-xs text-[var(--text-muted)] font-normal">pts</span>
              </span>
            </div>
            <div className="border-l border-[var(--border)] pl-6">
              <span className="text-xs text-[var(--text-muted)] block font-semibold">Total Snaps</span>
              <span className="font-heading font-extrabold text-2xl">
                {myIssues.length} <span className="text-xs text-[var(--text-muted)] font-normal">reports</span>
              </span>
            </div>
          </div>
        </div>
      )}

      {/* LIST OF ISSUES */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Folder className="w-5 h-5 text-[var(--brand)]" />
          <h2 className="font-heading font-extrabold text-lg">My Historical Snap Reports</h2>
        </div>

        {loading ? (
          <div className="space-y-3">
            <LoadingSkeleton type="card" />
            <LoadingSkeleton type="card" />
          </div>
        ) : myIssues.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center p-12 bg-[var(--bg-surface)] border border-[var(--border)] rounded-[var(--radius-lg)] shadow-sm">
            <CheckCircle className="w-12 h-12 text-[var(--brand)] opacity-40 mb-3" />
            <p className="font-heading font-bold text-lg">No Submissions Recorded</p>
            <p className="text-xs text-[var(--text-muted)] max-w-sm mt-1">
              You haven't reported any civic hazards yet. Snap a pothole or rubbish heap in your sector to start contributing to your Ward score!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {myIssues.map((issue) => (
              <div
                key={issue.id}
                onClick={() => navigate(`/issue/${issue.id}`)}
                className="bento-card group flex flex-col sm:flex-row gap-4 p-4 cursor-pointer"
              >
                {/* Photo */}
                <div className="w-full sm:w-24 h-24 rounded-[var(--radius)] overflow-hidden shrink-0 bg-[var(--bg-subtle)] border border-[var(--border)]/60 relative">
                  <img
                    src={issue.mediaUrls[0]}
                    alt={issue.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-all"
                    referrerPolicy="no-referrer"
                  />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-[10px] uppercase font-bold tracking-wider text-[var(--text-muted)]">
                        ID: {issue.id}
                      </span>
                      <span className="text-xs font-semibold text-[var(--text-muted)]">
                        {new Date(issue.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                        })}
                      </span>
                    </div>

                    <h3 className="font-heading font-extrabold text-base text-[var(--text-primary)] truncate mt-1">
                      {issue.title}
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)] truncate flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3 h-3 text-[var(--brand)]" />
                      {issue.location.address}
                    </p>
                  </div>

                  {/* Badges */}
                  <div className="flex items-center gap-2 mt-3 sm:mt-0">
                    <SeverityBadge severity={issue.severity} />
                    <StatusBadge status={issue.status} />
                    <span className="text-[10px] text-[var(--text-muted)] ml-auto font-mono">
                      {issue.witnessLog?.length || 0} Citizens witnessed
                    </span>
                  </div>
                </div>

                <div className="hidden sm:flex items-center text-[var(--text-muted)] group-hover:text-[var(--brand)] transition-colors pr-2 shrink-0">
                  <ChevronRight className="w-5 h-5" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
