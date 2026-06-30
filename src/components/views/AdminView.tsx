import React, { useEffect, useState } from "react";
import { useAuth } from "../../lib/hooks/useAuth";
import { getIssues, getWardHealth } from "../../lib/api";
import { Issue, Ward } from "../../lib/types";
import { LoadingSkeleton } from "../ui/LoadingSkeleton";
import { SeverityBadge } from "../ui/SeverityBadge";
import { StatusBadge } from "../ui/StatusBadge";
import { navigate } from "../../lib/router";
import { 
  ShieldAlert, 
  MapPin, 
  Filter, 
  Layers, 
  Users, 
  CheckSquare, 
  ChevronRight,
  TrendingUp,
  AlertTriangle,
  FileSpreadsheet
} from "lucide-react";

export const AdminView: React.FC = () => {
  const { userProfile } = useAuth();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [wardStats, setWardStats] = useState<Ward | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  const [selectedWard, setSelectedWard] = useState<string>(userProfile?.assignedWard || "Ward 42, Bengaluru North");
  const [uniqueWards, setUniqueWards] = useState<string[]>([]);

  useEffect(() => {
    async function loadUniqueWards() {
      try {
        const globalList = await getIssues({});
        const set = new Set<string>();
        if (userProfile?.assignedWard) {
          set.add(userProfile.assignedWard);
        }
        set.add("Ward 42, Bengaluru North");
        globalList.forEach(issue => {
          if (issue.location?.ward) {
            set.add(issue.location.ward);
          }
        });
        setUniqueWards(Array.from(set).sort());
      } catch (err) {
        console.warn("Failed to load unique wards for admin:", err);
      }
    }
    loadUniqueWards();
  }, [userProfile?.assignedWard]);

  useEffect(() => {
    async function loadAdminBoard() {
      try {
        setLoading(true);
        // Load ward statistics
        const healthData = await getWardHealth(selectedWard);
        setWardStats(healthData.ward);

        // Load all issues for this ward
        const allIssues = await getIssues({ ward: selectedWard });
        setIssues(allIssues);
      } catch (err) {
        console.error("Admin dashboard fetch failure:", err);
      } finally {
        setLoading(false);
      }
    }
    loadAdminBoard();
  }, [selectedWard]);

  // Filtering criteria
  const filteredIssues = issues.filter((issue) => {
    if (statusFilter === "ALL") return true;
    return issue.status === statusFilter;
  });

  const getStatusClass = (tab: string) => {
    return statusFilter === tab
      ? "bg-[var(--brand)] text-white font-semibold shadow-sm"
      : "bg-[var(--bg-surface)] border border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]";
  };

  return (
    <div id="admin-view" className="max-w-6xl mx-auto px-4 py-8 text-[var(--text-primary)] pb-24 space-y-8">
      
      {/* HEADER BLOCK */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[var(--border)] pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-rose-500 font-mono text-xs font-bold uppercase tracking-wider">
            <ShieldAlert className="w-4 h-4" /> Officer Administrative Access
          </div>
          <h1 className="font-heading font-extrabold text-2xl sm:text-3xl tracking-tight leading-tight">
            Ward Officer Panel
          </h1>
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1.5">
            <span className="text-xs text-[var(--text-muted)] font-semibold uppercase tracking-wider shrink-0">Reviewing reports in:</span>
            <select
              value={selectedWard}
              onChange={(e) => setSelectedWard(e.target.value)}
              className="text-xs font-bold bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border)] hover:border-[var(--brand)]/50 focus:border-[var(--brand)] rounded-[var(--radius)] px-2.5 py-1.5 cursor-pointer outline-none transition-all shadow-2xs"
            >
              {(uniqueWards.length > 0 ? uniqueWards : [selectedWard]).map((ward) => (
                <option key={ward} value={ward}>
                  {ward}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="text-xs px-3 py-1.5 bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 font-bold border border-rose-100/30 rounded-full flex items-center gap-1.5 uppercase tracking-wide">
            ● Sector Commander: Active
          </span>
        </div>
      </div>

      {/* METRIC OVERVIEW CARDS */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 animate-pulse">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-24 bg-[var(--bg-subtle)] rounded-[var(--radius)]" />
          ))}
        </div>
      ) : (
        wardStats && (
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            {/* Health Score */}
            <div className="bento-card p-4 flex items-center gap-4 shadow-xs">
              <div className="w-12 h-12 rounded-full bg-emerald-50 dark:bg-emerald-950/20 text-[var(--low)] flex items-center justify-center border border-emerald-100/20 shrink-0">
                <TrendingUp className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs text-[var(--text-muted)] uppercase font-semibold">Ward Health Score</p>
                <p className="font-heading font-extrabold text-lg mt-0.5">{wardStats.healthScore}% ({wardStats.grade} Grade)</p>
              </div>
            </div>

            {/* Total Issues */}
            <div className="bento-card p-4 flex items-center gap-4 shadow-xs">
              <div className="w-12 h-12 rounded-full bg-blue-50 dark:bg-blue-950/20 text-blue-500 flex items-center justify-center border border-blue-100/20 shrink-0">
                <Layers className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs text-[var(--text-muted)] uppercase font-semibold">Total Reports</p>
                <p className="font-heading font-extrabold text-lg mt-0.5">{wardStats.totalIssues} tickets</p>
              </div>
            </div>

            {/* Resolved Issues */}
            <div className="bento-card p-4 flex items-center gap-4 shadow-xs">
              <div className="w-12 h-12 rounded-full bg-[var(--brand-light)] text-[var(--brand)] flex items-center justify-center shrink-0">
                <CheckSquare className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs text-[var(--text-muted)] uppercase font-semibold">Resolved Repairs</p>
                <p className="font-heading font-extrabold text-lg mt-0.5">{wardStats.resolvedIssues} fixes</p>
              </div>
            </div>

            {/* Critical Open */}
            <div className="bento-card p-4 flex items-center gap-4 shadow-xs">
              <div className="w-12 h-12 rounded-full bg-rose-50 dark:bg-rose-950/20 text-rose-500 flex items-center justify-center shrink-0 border border-rose-100/20 animate-pulse">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs text-[var(--text-muted)] uppercase font-semibold">Open Critical</p>
                <p className="font-heading font-extrabold text-lg mt-0.5">{wardStats.openCritical} hazards</p>
              </div>
            </div>
          </div>
        )
      )}

      {/* TICKET FILTERS */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-[var(--bg-surface)] p-3 border border-[var(--border)] rounded-[var(--radius)]">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider pl-1.5">
          <Filter className="w-4 h-4 text-[var(--brand)]" />
          Filter Ward Tickets
        </div>

        <div className="flex flex-wrap gap-2">
          {["ALL", "OPEN", "IN_PROGRESS", "RESOLVED"].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-all ${getStatusClass(status)}`}
            >
              {status === "ALL" ? "All Tickets" : status === "IN_PROGRESS" ? "In Progress" : status.charAt(0) + status.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      {/* FILTERED TICKETS TABLE / LIST */}
      {loading ? (
        <div className="space-y-4">
          <LoadingSkeleton type="list" />
          <LoadingSkeleton type="list" />
        </div>
      ) : filteredIssues.length === 0 ? (
        <div className="p-12 text-center bg-[var(--bg-surface)] border border-[var(--border)] rounded-[var(--radius-lg)] shadow-sm flex flex-col items-center">
          <CheckSquare className="w-12 h-12 text-[var(--text-muted)] opacity-40 mb-3" />
          <p className="font-heading font-bold text-base text-[var(--text-secondary)]">No Tickets Match Filters</p>
          <p className="text-xs text-[var(--text-muted)] mt-1">Excellent! No open reports exist in this status inside your sector.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredIssues.map((issue) => (
            <div
              key={issue.id}
              onClick={() => navigate(`/issue/${issue.id}`)}
              className="bento-card group p-4 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between cursor-pointer"
            >
              {/* Left section: Info & Title */}
              <div className="flex items-center gap-4 min-w-0 flex-1">
                <div className="w-14 h-14 rounded-[var(--radius-sm)] overflow-hidden shrink-0 border border-[var(--border)]/60">
                  <img
                    src={issue.mediaUrls[0]}
                    alt={issue.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-all"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-[10px] uppercase font-bold tracking-wider text-[var(--text-muted)]">
                      #{issue.id}
                    </span>
                    <span className="text-[10px] font-mono text-[var(--text-muted)]">
                      {new Date(issue.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short"
                      })}
                    </span>
                  </div>
                  <h3 className="font-heading font-extrabold text-base text-[var(--text-primary)] mt-0.5 truncate">
                    {issue.title}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] truncate flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-[var(--brand)]" />
                    {issue.location.address}
                  </p>
                </div>
              </div>

              {/* Right section: Badges & CTA */}
              <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-4 sm:gap-2 w-full sm:w-auto border-t sm:border-t-0 pt-3 sm:pt-0 border-[var(--border)]/60">
                <div className="flex items-center gap-2">
                  <SeverityBadge severity={issue.severity} />
                  <StatusBadge status={issue.status} />
                </div>
                
                <span className="text-[10px] font-mono text-[var(--text-muted)] flex items-center gap-1">
                  <Users className="w-3 h-3" />
                  Witnesses: {issue.witnessLog?.length || 0} Citizens
                </span>
              </div>

              <ChevronRight className="hidden sm:block w-5 h-5 text-[var(--text-muted)] group-hover:text-[var(--brand)] shrink-0 transition-colors" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
