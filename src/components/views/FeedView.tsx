import React, { useEffect, useState } from "react";
import { getResolvedFeed, getNearbyIssues, validateIssue } from "../../lib/api";
import { Issue } from "../../lib/types";
import { LoadingSkeleton } from "../ui/LoadingSkeleton";
import { useAuth } from "../../lib/hooks/useAuth";
import { 
  CheckCircle2, 
  ArrowRight, 
  Calendar, 
  Sparkles, 
  MapPin, 
  ThumbsUp, 
  Award,
  ChevronDown,
  ArrowUpRight,
  Users,
  Navigation,
  Check,
  Loader2,
  AlertTriangle,
  Flame,
  ShieldCheck,
  Eye
} from "lucide-react";
import { navigate } from "../../lib/router";

// Haversine formula to compute precise distance in km/meters
function getDistanceInKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Radius of the earth in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180; 
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2); 
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)); 
  return R * c; // Distance in km
}

export const FeedView: React.FC = () => {
  const { userProfile } = useAuth();
  
  // Tab State: "resolved" (Gov Fixes) or "nearby" (Witness open issues)
  const [activeTab, setActiveTab] = useState<"resolved" | "nearby">("resolved");
  
  const [feed, setFeed] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);

  // Nearby Feed State
  const [nearbyIssues, setNearbyIssues] = useState<Issue[]>([]);
  const [nearbyLoading, setNearbyLoading] = useState(false);
  const [witnessingId, setWitnessingId] = useState<string | null>(null);
  const [feedError, setFeedError] = useState<string | null>(null);

  // Coordinates used to fetch nearby issues
  const userLat = userProfile?.location?.lat || 12.9716;
  const userLng = userProfile?.location?.lng || 77.5946;

  // Load standard completed fixes feed
  useEffect(() => {
    async function loadFeed() {
      try {
        setLoading(true);
        const resolvedList = await getResolvedFeed();
        setFeed(resolvedList);
      } catch (err) {
        console.error("Failed to load resolved fixes:", err);
      } finally {
        setLoading(false);
      }
    }
    loadFeed();
  }, []);

  // Load nearby issues when switching to nearby tab
  useEffect(() => {
    if (activeTab === "nearby") {
      async function loadNearby() {
        try {
          setNearbyLoading(true);
          setFeedError(null);
          const list = await getNearbyIssues(userLat, userLng, 5000); // 5km radius
          setNearbyIssues(list);
        } catch (err) {
          console.error("Failed to load nearby issues:", err);
          setFeedError("Failed to load local active tickets. Please check your network.");
        } finally {
          setNearbyLoading(false);
        }
      }
      loadNearby();
    }
  }, [activeTab, userLat, userLng]);

  const handleWitnessClick = async (issueId: string) => {
    if (!userProfile) {
      setFeedError("Please log in or register with DigiLocker to co-sign issues.");
      return;
    }
    setWitnessingId(issueId);
    setFeedError(null);
    try {
      const updated = await validateIssue(issueId);
      // Reactively update the list item in local state
      setNearbyIssues(prev => prev.map(item => item.id === issueId ? updated : item));
    } catch (err: any) {
      console.error("Witness endorsement failed:", err);
      setFeedError(err.message || "Failed to endorse this ticket.");
    } finally {
      setWitnessingId(null);
    }
  };

  const formatDate = (isoString: string) => {
    return new Date(isoString).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  };

  // Helper to format distance nicely
  const renderDistanceBadge = (issueLat: number, issueLng: number) => {
    const dist = getDistanceInKm(userLat, userLng, issueLat, issueLng);
    if (dist < 1) {
      const meters = Math.round(dist * 1000);
      return `${meters} meters away`;
    }
    return `${dist.toFixed(1)} km away`;
  };

  // Check if current user is already a witness
  const isWitnessedByMe = (issue: Issue) => {
    if (!userProfile) return false;
    return (issue.witnessLog || []).some((log: any) => log.userId === userProfile.uid);
  };

  return (
    <div id="feed-view" className="max-w-4xl mx-auto px-4 py-8 text-[var(--text-primary)] pb-24">
      {/* HEADER SECTION */}
      <div className="space-y-2 mb-8 text-center md:text-left">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/20 text-indigo-700 dark:text-indigo-400 text-xs font-semibold tracking-wide uppercase border border-indigo-200/50">
          <Award className="w-3.5 h-3.5" /> Civic Governance Hub
        </div>
        <h1 className="font-heading font-extrabold text-3xl sm:text-4xl tracking-tight leading-tight">
          The Public <span className="text-[var(--brand)]">Fix & Witness Feed</span>
        </h1>
        <p className="text-[var(--text-secondary)] text-sm max-w-xl">
          Witness completed government work and co-sign active hazards nearby to endorse urgent municipal response.
        </p>
      </div>

      {/* FEED ERROR NOTIFICATION */}
      {feedError && (
        <div className="mb-6 p-4 bg-rose-50 dark:bg-rose-950/20 border border-rose-200/40 rounded-xl text-xs text-rose-700 dark:text-rose-400 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Governance Feed Alert</p>
            <p className="mt-0.5">{feedError}</p>
          </div>
        </div>
      )}

      {/* SEGMENTED TAB SWITCHER */}
      <div className="grid grid-cols-2 bg-[var(--bg-subtle)] p-1 rounded-xl border border-[var(--border)]/60 mb-8 max-w-md mx-auto md:mx-0">
        <button
          onClick={() => {
            setActiveTab("resolved");
            setFeedError(null);
          }}
          className={`flex items-center justify-center gap-2 py-2.5 text-xs sm:text-sm font-bold rounded-lg transition-all cursor-pointer ${
            activeTab === "resolved"
              ? "bg-[var(--bg-surface)] text-[var(--brand)] shadow-xs border border-[var(--border)]"
              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          Government Fixes
        </button>
        <button
          onClick={() => {
            setActiveTab("nearby");
            setFeedError(null);
          }}
          className={`flex items-center justify-center gap-2 py-2.5 text-xs sm:text-sm font-bold rounded-lg transition-all cursor-pointer ${
            activeTab === "nearby"
              ? "bg-[var(--bg-surface)] text-[var(--brand)] shadow-xs border border-[var(--border)]"
              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          }`}
        >
          <MapPin className="w-4 h-4" />
          Witness Nearby Issues (5km)
        </button>
      </div>

      {/* TAB 1: GOVERNMENT COMPLETED FIXES */}
      {activeTab === "resolved" && (
        <>
          {loading ? (
            <div className="space-y-6">
              <LoadingSkeleton type="list" />
              <LoadingSkeleton type="list" />
            </div>
          ) : feed.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-center p-12 bg-[var(--bg-surface)] border border-[var(--border)] rounded-[var(--radius-lg)] shadow-sm">
              <CheckCircle2 className="w-12 h-12 text-[var(--brand)] opacity-60 mb-3" />
              <p className="font-heading font-bold text-lg">No Resolved Tickets Yet</p>
              <p className="text-sm text-[var(--text-muted)] max-w-sm mt-1">
                Once ward administrators verify and close open hazards, they will appear right here in all their before-after glory.
              </p>
            </div>
          ) : (
            <div className="space-y-8 animate-fade-in">
              {feed.map((issue) => (
                <article
                  key={issue.id}
                  className="bg-[var(--bg-surface)] border border-[var(--border)] rounded-[var(--radius-lg)] shadow-md overflow-hidden transition-all duration-150 hover:shadow-lg"
                >
                  {/* TOP HEADER */}
                  <div className="p-4 sm:p-5 border-b border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[var(--bg-primary)]/40">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                          Ticket #{issue.id}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs text-[var(--low)] bg-[var(--low-bg)] px-2 py-0.5 rounded-full font-bold">
                          <Sparkles className="w-3 h-3" />
                          Gemini Verified
                        </span>
                      </div>
                      <h2 className="font-heading font-extrabold text-base sm:text-lg text-[var(--text-primary)]">
                        {issue.title}
                      </h2>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-muted)] pt-0.5">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[var(--brand)]" />
                          {issue.location.address} • {issue.location.ward}
                        </span>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-xs text-[var(--text-muted)] block">Resolved Speed</span>
                      <span className="font-heading font-extrabold text-lg text-[var(--brand)]">
                        {issue.resolvedInDays || 1} {issue.resolvedInDays === 1 ? "Day" : "Days"}
                      </span>
                    </div>
                  </div>

                  {/* MIDDLE PHOTO SLIDER / COMPARE */}
                  <div className="grid grid-cols-1 md:grid-cols-2 border-b border-[var(--border)] relative bg-black">
                    {/* BEFORE */}
                    <div className="relative group overflow-hidden border-b md:border-b-0 md:border-r border-[var(--border)]">
                      <img
                        src={issue.mediaUrls[0]}
                        alt="Before Repair"
                        className="w-full h-64 sm:h-72 object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute top-3 left-3 bg-red-600/90 backdrop-blur-xs text-white text-[10px] font-bold uppercase px-2 py-1 rounded shadow-sm tracking-wider">
                        Before: Defect Image
                      </div>
                    </div>

                    {/* AFTER */}
                    <div className="relative group overflow-hidden">
                      <img
                        src={issue.fixMediaUrl!}
                        alt="After Repair"
                        className="w-full h-64 sm:h-72 object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute top-3 right-3 bg-emerald-600/95 backdrop-blur-xs text-white text-[10px] font-bold uppercase px-2 py-1 rounded shadow-sm tracking-wider">
                        After: Completed Fix
                      </div>
                    </div>
                  </div>

                  {/* VERIFIED AI REASONING / STATUS */}
                  <div className="p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row gap-4 items-start bg-[var(--brand-light)]/20 border border-[color:var(--brand)]/10 p-4 rounded-[var(--radius)]">
                      <div className="w-10 h-10 rounded-full bg-[var(--brand-light)] text-[var(--brand)] flex items-center justify-center shrink-0 shadow-sm border border-[color:var(--brand)]/15">
                        <Sparkles className="w-5 h-5" />
                      </div>
                      <div className="space-y-1">
                        <p className="font-heading font-extrabold text-sm text-[var(--brand)]">
                          AI Verification Result
                        </p>
                        <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed italic">
                          "{issue.aiCitizenMessage || issue.verificationNote || "The municipal ward cell has completed works in total compliance with safety aggregates. Path is now accessible."}"
                        </p>
                      </div>
                    </div>

                    {/* METRICS */}
                    <div className="flex flex-wrap items-center justify-between gap-4 pt-2 text-xs text-[var(--text-muted)] border-t border-[var(--border)]/60">
                      <div className="flex items-center gap-3">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          Opened: {formatDate(issue.createdAt)}
                        </span>
                        <span className="flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[var(--low)]" />
                          Closed: {formatDate(issue.updatedAt)}
                        </span>
                      </div>

                      <button
                        onClick={() => navigate(`/issue/${issue.id}`)}
                        className="inline-flex items-center gap-1 text-[var(--brand)] font-semibold hover:underline"
                      >
                        View Blueprint Log
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {/* TAB 2: WITNESS NEARBY ISSUES (WITHIN 5KM) */}
      {activeTab === "nearby" && (
        <>
          {nearbyLoading ? (
            <div className="space-y-6">
              <LoadingSkeleton type="list" />
              <LoadingSkeleton type="list" />
            </div>
          ) : nearbyIssues.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-center p-12 bg-[var(--bg-surface)] border border-[var(--border)] rounded-[var(--radius-lg)] shadow-sm">
              <Navigation className="w-12 h-12 text-indigo-500 opacity-60 mb-3 animate-pulse" />
              <p className="font-heading font-bold text-lg">No Active Issues Nearby</p>
              <p className="text-sm text-[var(--text-muted)] max-w-sm mt-1">
                Outstanding work is all clear within your 5 km radius! You can change your location on the map board to investigate other sectors.
              </p>
            </div>
          ) : (
            <div className="space-y-6 animate-fade-in">
              {/* HELPFUL BANNER */}
              <div className="bg-indigo-50/60 dark:bg-indigo-950/20 border border-indigo-200/50 p-4 rounded-xl flex items-start gap-3">
                <Users className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-indigo-900 dark:text-indigo-300">Co-Sign & Escalate Local Tickets</p>
                  <p className="text-[11px] text-indigo-700 dark:text-indigo-400 mt-0.5">
                    Co-signing verifies that a civic issue is real and affects local residents. When multiple citizens act as witnesses, Gemini automatically escalates the severity and priority score, forcing faster government budget approvals.
                  </p>
                </div>
              </div>

              {nearbyIssues.map((issue) => {
                const witnessed = isWitnessedByMe(issue);
                return (
                  <article
                    key={issue.id}
                    className="bg-[var(--bg-surface)] border border-[var(--border)] rounded-[var(--radius-lg)] shadow-md overflow-hidden transition-all duration-150 hover:shadow-lg flex flex-col md:flex-row"
                  >
                    {/* LEFT IMAGE */}
                    <div className="relative w-full md:w-80 h-52 md:h-auto bg-black shrink-0">
                      <img
                        src={issue.mediaUrls[0]}
                        alt={issue.title}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute top-3 left-3 bg-indigo-600 text-white text-[10px] font-bold uppercase px-2.5 py-1 rounded-full shadow-md flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {renderDistanceBadge(issue.location.lat, issue.location.lng)}
                      </div>
                      
                      {/* SEVERITY BADGE ON IMAGE */}
                      <div className="absolute bottom-3 left-3">
                        <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md uppercase tracking-wider ${
                          issue.severity === "CRITICAL"
                            ? "bg-rose-600 text-white"
                            : issue.severity === "MODERATE"
                            ? "bg-amber-500 text-white"
                            : "bg-emerald-600 text-white"
                        }`}>
                          {issue.severity}
                        </span>
                      </div>
                    </div>

                    {/* RIGHT CONTENT */}
                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <span className="font-mono text-[10px] font-bold text-[var(--text-muted)]">
                            Ticket #{issue.id}
                          </span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                            issue.status === "IN_PROGRESS"
                              ? "bg-amber-100 text-amber-800 dark:bg-amber-950/30 dark:text-amber-400"
                              : "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/30 dark:text-indigo-400"
                          }`}>
                            {issue.status === "IN_PROGRESS" ? "In Progress" : "Open Status"}
                          </span>
                        </div>

                        <h3 className="font-heading font-extrabold text-base sm:text-lg leading-tight">
                          {issue.title}
                        </h3>

                        <p className="text-xs text-[var(--text-muted)] flex items-center gap-1 font-semibold">
                          <MapPin className="w-3.5 h-3.5 text-[var(--brand)]" />
                          {issue.location.address}
                        </p>

                        <p className="text-xs sm:text-sm text-[var(--text-secondary)] line-clamp-2">
                          {issue.description || "No resident description supplied."}
                        </p>
                      </div>

                      {/* ACTION AND METRICS BAR */}
                      <div className="pt-3 border-t border-[var(--border)]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        {/* Witness Count Stat */}
                        <div className="flex items-center gap-2 text-xs">
                          <div className="flex -space-x-1">
                            {[...Array(Math.min(3, issue.validationCount || 0))].map((_, idx) => (
                              <div
                                key={idx}
                                className="w-5.5 h-5.5 rounded-full border border-white dark:border-slate-800 bg-indigo-500 flex items-center justify-center text-white text-[8px] font-bold"
                              >
                                {idx + 1}
                              </div>
                            ))}
                            {(issue.validationCount || 0) === 0 && (
                              <div className="w-5.5 h-5.5 rounded-full border border-white dark:border-slate-800 bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-slate-500 text-[8px] font-bold">
                                0
                              </div>
                            )}
                          </div>
                          <span className="text-[var(--text-secondary)] font-medium">
                            {issue.validationCount || 0} co-witnesses have verified this
                          </span>
                        </div>

                        {/* Witness Actions */}
                        <div className="flex items-center gap-2 self-end sm:self-auto">
                          <button
                            onClick={() => navigate(`/issue/${issue.id}`)}
                            className="p-2 border border-[var(--border)] hover:bg-[var(--bg-subtle)] rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer"
                            title="Inspect ticket details and blueprint"
                          >
                            <Eye className="w-4 h-4" />
                            Details
                          </button>

                          {witnessed ? (
                            <span className="inline-flex items-center gap-1 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 border border-emerald-200/50 text-xs font-bold px-3 py-2 rounded-lg">
                              <ShieldCheck className="w-4 h-4 shrink-0" />
                              Co-Signed Witness
                            </span>
                          ) : (
                            <button
                              onClick={() => handleWitnessClick(issue.id)}
                              disabled={witnessingId !== null}
                              className="px-4 py-2 bg-[var(--brand)] hover:bg-[var(--brand-dark)] text-white text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer shadow-xs transition-all disabled:opacity-50"
                            >
                              {witnessingId === issue.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <ThumbsUp className="w-3.5 h-3.5" />
                              )}
                              Co-Sign Witness
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
};

