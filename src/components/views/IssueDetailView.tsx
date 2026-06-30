import React, { useEffect, useState, useRef } from "react";
import { getIssueById, validateIssue, getEstimate, resolveIssue, updateIssueStatus } from "../../lib/api";
import { useAuth } from "../../lib/hooks/useAuth";
import { Issue, ResourceEstimate } from "../../lib/types";
import { SeverityBadge } from "../ui/SeverityBadge";
import { StatusBadge } from "../ui/StatusBadge";
import { LoadingSkeleton } from "../ui/LoadingSkeleton";
import { navigate } from "../../lib/router";
import { 
  ArrowLeft, 
  MapPin, 
  Calendar, 
  Users, 
  Activity, 
  Sparkles, 
  Hammer, 
  IndianRupee, 
  Wrench, 
  CheckCircle,
  FileText,
  Camera,
  AlertCircle,
  Loader2,
  Trash2,
  UserCheck
} from "lucide-react";

interface IssueDetailViewProps {
  id: string;
}

export const IssueDetailView: React.FC<IssueDetailViewProps> = ({ id }) => {
  const { userProfile, isAdmin } = useAuth();

  const [issue, setIssue] = useState<Issue | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Witnessing states
  const [witnessing, setWitnessing] = useState(false);
  const [witnessPhoto, setWitnessPhoto] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Resolution states
  const [resolving, setResolving] = useState(false);
  const [resolveStage, setResolveStage] = useState<string>("");
  const [afterPhoto, setAfterPhoto] = useState<string | null>(null);
  const afterInputRef = useRef<HTMLInputElement>(null);
  const [resolutionResult, setResolutionResult] = useState<any | null>(null);

  // Status adjustment
  const [adjustingStatus, setAdjustingStatus] = useState(false);

  useEffect(() => {
    async function loadIssueDetails() {
      try {
        setLoading(true);
        const data = await getIssueById(id);
        setIssue(data);
      } catch (err: any) {
        console.error("Failed to load ticket details:", err);
        setErrorMsg("The requested municipal ticket does not exist or has been archived.");
      } finally {
        setLoading(false);
      }
    }
    loadIssueDetails();
  }, [id]);

  // Handle standard witness verification
  const handleAddWitness = async () => {
    if (!issue) return;
    setWitnessing(true);
    setErrorMsg(null);
    try {
      const updated = await validateIssue(issue.id, witnessPhoto || undefined);
      setIssue(updated);
      setWitnessPhoto(null);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to submit witness endorse.");
    } finally {
      setWitnessing(false);
    }
  };

  // Process camera snapping for witness photograph
  const handleWitnessFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setWitnessPhoto(event.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Process camera snapping for resolved/after photograph
  const handleAfterFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setAfterPhoto(event.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Send resolution photo for before/after comparison
  const handleResolveTicket = async () => {
    if (!issue || !afterPhoto) return;
    setResolving(true);
    setErrorMsg(null);

    const stages = [
      "Connecting to AI Inspector...",
      "Converting completed works photograph...",
      "Analyzing before-and-after photos...",
      "Verifying pothole repair quality...",
      "Formulating citizen repair brief..."
    ];

    let currentIdx = 0;
    setResolveStage(stages[0]);
    const timer = setInterval(() => {
      if (currentIdx < stages.length - 1) {
        currentIdx++;
        setResolveStage(stages[currentIdx]);
      }
    }, 1500);

    try {
      const result = await resolveIssue(issue.id, afterPhoto);
      clearInterval(timer);
      setResolutionResult(result);
      if (result.verdict === "APPROVED") {
        setIssue(result.issue);
        setAfterPhoto(null);
      } else {
        setErrorMsg(`Resolution Rejected: ${result.reason || "The completed work did not match original hazard features."}`);
      }
    } catch (err: any) {
      clearInterval(timer);
      console.error("Resolution submit failure:", err);
      setErrorMsg(err.message || "Municipal inspector could not review resolution.");
    } finally {
      setResolving(false);
    }
  };

  // Adjust Status directly
  const handleStatusChange = async (newStatus: "OPEN" | "IN_PROGRESS" | "RESOLVED" | "REJECTED") => {
    if (!issue) return;
    setAdjustingStatus(true);
    try {
      const updated = await updateIssueStatus(issue.id, newStatus, userProfile?.uid);
      setIssue(updated);
    } catch (err) {
      console.error("Status modify failed:", err);
    } finally {
      setAdjustingStatus(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <LoadingSkeleton type="detail" />
      </div>
    );
  }

  if (errorMsg && !issue) {
    return (
      <div className="max-w-md mx-auto px-4 py-12 text-center space-y-4">
        <AlertCircle className="w-12 h-12 text-[var(--critical)] mx-auto animate-bounce" />
        <h2 className="font-heading font-extrabold text-xl">Inspection Failure</h2>
        <p className="text-sm text-[var(--text-muted)]">{errorMsg}</p>
        <button
          onClick={() => navigate("/dashboard")}
          className="px-4 py-2 bg-[var(--brand)] text-white text-xs font-semibold rounded-[var(--radius)] hover:bg-[var(--brand-dark)] cursor-pointer"
        >
          Go back to Maps
        </button>
      </div>
    );
  }

  if (!issue) return null;

  const createdDate = new Date(issue.createdAt).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });

  return (
    <div id="issue-detail" className="max-w-4xl mx-auto px-4 py-8 text-[var(--text-primary)] pb-24 space-y-6">
      
      {/* HEADER: Back Button and ID */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => window.history.back()}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4.5 h-4.5" />
          Back to Sector Board
        </button>

        <span className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
          Ticket #{issue.id}
        </span>
      </div>

      {/* DETAILED TICKET BRIEF */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border)] rounded-[var(--radius-lg)] overflow-hidden shadow-xs hover:shadow-sm transition-shadow">
        
        {/* HERO IMAGE BANNER */}
        <div className="relative h-64 sm:h-96 bg-black">
          <img
            src={issue.mediaUrls[0]}
            alt={issue.title}
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
          <div className="absolute top-4 left-4 flex gap-2">
            <SeverityBadge severity={issue.severity} />
            <StatusBadge status={issue.status} />
          </div>
        </div>

        {/* DETAILS BODY */}
        <div className="p-5 sm:p-6 space-y-6">
          <div className="space-y-2">
            <h1 className="font-heading font-extrabold text-2xl sm:text-3xl leading-tight text-[var(--text-primary)]">
              {issue.title}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[var(--brand)] shrink-0" />
              {issue.location.address} • {issue.location.ward}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-[var(--border)]/60">
            {/* Descriptive Summary */}
            <div className="space-y-4">
              <div className="space-y-1">
                <h4 className="font-heading font-bold text-xs uppercase tracking-wider text-[var(--text-muted)]">
                  Citizen Description
                </h4>
                <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
                  {issue.description}
                </p>
              </div>

              <div className="space-y-1">
                <h4 className="font-heading font-bold text-xs uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1">
                  <Activity className="w-3.5 h-3.5 text-[var(--brand)]" />
                  AI Derived Root Cause
                </h4>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed bg-[var(--bg-primary)] p-3 rounded-[var(--radius)] border border-[var(--border)]/40 font-heading">
                  {issue.rootCause}
                </p>
              </div>

              <div className="flex items-center gap-4 text-xs text-[var(--text-muted)] pt-1">
                <span className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  Reported: {createdDate}
                </span>
                <span className="flex items-center gap-1">
                  <Users className="w-4 h-4" />
                  Reporter: {issue.reporterName}
                </span>
              </div>
            </div>

            {/* MUNICIPAL ESTIMATION BLUEPRINT CARD */}
            {issue.resourceEstimate && (
              <div className="bg-gradient-to-br from-[var(--brand-light)]/30 to-transparent border border-[color:var(--brand)]/15 rounded-[var(--radius)] p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between pb-2.5 border-b border-[color:var(--brand)]/10">
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[var(--brand)] animate-pulse" />
                    <h3 className="font-heading font-extrabold text-sm text-[var(--brand)]">
                      Gemini Repair Budget
                    </h3>
                  </div>
                  <span className="text-[10px] font-mono font-bold bg-[var(--bg-surface)] text-[var(--brand)] px-2 py-0.5 rounded-full border border-[color:var(--brand)]/20 shadow-xs uppercase">
                    Aggregates Set
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 text-xs sm:text-sm">
                  <div>
                    <span className="text-[10px] text-[var(--text-muted)] block font-semibold uppercase tracking-wider">Estimated Size</span>
                    <span className="font-bold text-[var(--text-primary)]">{issue.resourceEstimate.estimatedSize}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-[var(--text-muted)] block font-semibold uppercase tracking-wider">Labor Commitment</span>
                    <span className="font-bold text-[var(--text-primary)]">{issue.resourceEstimate.laborDays} Man-Days</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="text-[10px] text-[var(--text-muted)] block font-semibold uppercase tracking-wider">Required Materials</span>
                  <div className="space-y-1.5">
                    {issue.resourceEstimate.materials?.map((mat, i) => (
                      <div key={i} className="flex justify-between items-start text-xs bg-[var(--bg-surface)]/80 p-2 rounded border border-[var(--border)]/40 shadow-xs">
                        <div>
                          <p className="font-bold text-[var(--text-primary)]">{mat.item}</p>
                          <p className="text-[10px] text-[var(--text-muted)]">{mat.purpose}</p>
                        </div>
                        <span className="font-mono text-[10px] font-bold text-[var(--brand)] bg-[var(--brand-light)] px-1.5 py-0.5 rounded">
                          {mat.quantity}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-[color:var(--brand)]/15 flex items-center justify-between">
                  <span className="text-xs font-extrabold text-[var(--brand)] uppercase tracking-wider flex items-center gap-0.5">
                    <IndianRupee className="w-3.5 h-3.5" /> Total Repair Estimate
                  </span>
                  <span className="font-heading font-extrabold text-xl text-[var(--brand)]">
                    ₹{(issue.resourceEstimate.estimatedCostINR).toLocaleString("en-IN")}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* COMMUNITY WITNESS LOG & VERIFICATION */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border)] rounded-[var(--radius-lg)] p-5 space-y-4 shadow-xs hover:shadow-sm transition-all">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border)]/60 pb-3">
          <div className="space-y-1">
            <h3 className="font-heading font-extrabold text-base flex items-center gap-1.5">
              <Users className="w-5 h-5 text-[var(--brand)]" />
              Community Witness Log ({issue.validationCount || 0})
            </h3>
            <p className="text-xs text-[var(--text-muted)]">Verified status changes based on community endorsement density.</p>
          </div>

          {/* Citizen Witness trigger */}
          {issue.status !== "RESOLVED" && (
            <div className="flex gap-2">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleWitnessFile}
                accept="image/*"
                className="hidden"
              />
              <button
                id="btn-add-witness"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[var(--border)] text-xs font-semibold rounded-[var(--radius)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5 text-[var(--brand)]" />
                Add Photo Endorse
              </button>
              
              <button
                id="btn-witness-issue"
                onClick={handleAddWitness}
                disabled={witnessing}
                className="px-4 py-1.5 bg-[var(--brand)] text-white text-xs font-semibold rounded-[var(--radius)] hover:bg-[var(--brand-dark)] transition-all cursor-pointer flex items-center gap-1 disabled:opacity-50"
              >
                {witnessing ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
                Witness Issue
              </button>
            </div>
          )}
        </div>

        {/* Temporary Witness photo preview */}
        {witnessPhoto && (
          <div className="p-3 bg-[var(--bg-primary)] border border-dashed border-[var(--border)] rounded-[var(--radius)] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <img src={witnessPhoto} alt="Witness Upload Preview" className="w-12 h-12 object-cover rounded border border-[var(--border)]" />
              <div>
                <p className="text-xs font-bold">Endorsement Image Attached</p>
                <p className="text-[10px] text-[var(--text-muted)]">Will be uploaded to database upon witness submission.</p>
              </div>
            </div>
            <button onClick={() => setWitnessPhoto(null)} className="text-xs text-rose-500 hover:underline">
              Remove
            </button>
          </div>
        )}

        {/* Witness Log list */}
        {issue.witnessLog && issue.witnessLog.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {issue.witnessLog.map((log: any, idx: number) => (
              <div key={idx} className="flex gap-3 p-2.5 border border-[var(--border)]/60 rounded-[var(--radius)] bg-[var(--bg-primary)]/40 items-center">
                {log.photoUrl ? (
                  <img src={log.photoUrl} alt="Witness proof" className="w-10 h-10 object-cover rounded shrink-0 border" />
                ) : (
                  <div className="w-10 h-10 rounded bg-[var(--brand-light)] text-[var(--brand)] flex items-center justify-center shrink-0">
                    <UserCheck className="w-5 h-5" />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate text-[var(--text-secondary)]">Citizen Verification #{idx + 1}</p>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="text-[9px] font-mono text-[var(--text-muted)]">
                      {new Date(log.timestamp).toLocaleDateString("en-IN")}
                    </span>
                    {log.geminiVerified && (
                      <span className="inline-flex items-center gap-0.5 text-[8px] bg-green-50 dark:bg-green-950/20 text-[var(--low)] px-1 py-0.2 rounded font-bold uppercase tracking-wider">
                        AI Verified
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-center text-[var(--text-muted)] py-4 italic bg-[var(--bg-primary)]/30 rounded-[var(--radius)] border border-dashed border-[var(--border)]">
            No citizens have witnessed this hazard yet. Select "Witness Issue" above to strengthen this repair request.
          </p>
        )}
      </div>

      {/* CONTRACTOR RESOLUTION PANEL (Visible to Citizens if resolved, or editable by Admins if open) */}
      {issue.status === "RESOLVED" && issue.fixMediaUrl && (
        <div className="bg-[var(--bg-surface)] border border-[var(--border)] rounded-[var(--radius-lg)] p-5 space-y-4 shadow-xs hover:shadow-sm transition-all">
          <h3 className="font-heading font-extrabold text-base flex items-center gap-1.5 text-[var(--low)]">
            <CheckCircle className="w-5 h-5" />
            Completed Repair Log
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <img src={issue.fixMediaUrl} alt="Completed repair" className="w-full h-48 object-cover rounded-[var(--radius)] border" referrerPolicy="no-referrer" />
            <div className="space-y-3">
              <div className="p-3 bg-green-50 dark:bg-green-950/10 border border-green-200/40 rounded-[var(--radius)]">
                <p className="text-xs font-mono font-bold uppercase text-[var(--low)]">Gemini Audit Report</p>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1.5 italic leading-relaxed">
                  "{issue.aiCitizenMessage || issue.verificationNote}"
                </p>
              </div>

              <div className="text-xs text-[var(--text-muted)] space-y-1 pl-1">
                <p><strong>Resolved Cycle:</strong> {issue.resolvedInDays || 1} Municipal days</p>
                <p><strong>Inspector Verdict:</strong> Approved via AI comparison algorithm</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ADMINISTRATIVE ACTIONS BOARD */}
      {isAdmin && issue.status !== "RESOLVED" && (
        <div className="bg-[var(--bg-surface)] border border-rose-500/20 dark:border-rose-500/30 rounded-[var(--radius-lg)] p-5 space-y-5 shadow-xs hover:shadow-sm transition-all bg-gradient-to-b from-rose-500/[0.01] to-rose-500/[0.03]">
          <div className="border-b border-[var(--border)]/60 pb-3">
            <h3 className="font-heading font-extrabold text-base text-rose-500 flex items-center gap-1.5">
              <Wrench className="w-5 h-5" />
              Administrative Officer Panel
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">Control tools for Ward Managers and engineering contractors.</p>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 justify-between sm:items-center">
            {/* Status Adjusters */}
            <div className="space-y-1.5">
              <p className="text-xs font-bold text-[var(--text-secondary)]">Set Lifecycle Status</p>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => handleStatusChange("OPEN")}
                  disabled={adjustingStatus}
                  className={`px-3 py-1.5 rounded text-xs font-bold cursor-pointer transition-all ${
                    issue.status === "OPEN" ? "bg-amber-100 text-amber-700 font-extrabold border border-amber-300" : "bg-[var(--bg-primary)] border border-[var(--border)] text-[var(--text-muted)]"
                  }`}
                >
                  Open
                </button>
                <button
                  onClick={() => handleStatusChange("IN_PROGRESS")}
                  disabled={adjustingStatus}
                  className={`px-3 py-1.5 rounded text-xs font-bold cursor-pointer transition-all ${
                    issue.status === "IN_PROGRESS" ? "bg-blue-100 text-blue-700 font-extrabold border border-blue-300" : "bg-[var(--bg-primary)] border border-[var(--border)] text-[var(--text-muted)]"
                  }`}
                >
                  In Progress
                </button>
                <button
                  onClick={() => handleStatusChange("REJECTED")}
                  disabled={adjustingStatus}
                  className={`px-3 py-1.5 rounded text-xs font-bold cursor-pointer transition-all ${
                    issue.status === "REJECTED" ? "bg-rose-100 text-rose-700 font-extrabold border border-rose-300" : "bg-[var(--bg-primary)] border border-[var(--border)] text-[var(--text-muted)]"
                  }`}
                >
                  Reject Ticket
                </button>
              </div>
            </div>

            {/* Contractor resolution camera snapping */}
            <div className="shrink-0 space-y-1.5">
              <p className="text-xs font-bold text-[var(--text-secondary)]">Submit Completed Repairs</p>
              <input
                type="file"
                ref={afterInputRef}
                onChange={handleAfterFile}
                accept="image/*"
                className="hidden"
              />
              <button
                onClick={() => afterInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-800 text-white dark:bg-slate-100 dark:text-slate-900 text-xs font-bold rounded shadow-sm hover:opacity-90 transition-opacity cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                Snap Finished Work
              </button>
            </div>
          </div>

          {/* After photograph attachment preview and resolution trigger */}
          {afterPhoto && (
            <div className="p-4 bg-[var(--bg-primary)] border border-dashed border-rose-500/20 rounded-[var(--radius)] flex flex-col sm:flex-row justify-between gap-4 items-center">
              <div className="flex items-center gap-3 w-full">
                <img src={afterPhoto} alt="Finished work preview" className="w-16 h-16 object-cover rounded border" />
                <div>
                  <p className="text-xs font-bold">Finished Work Snapshot Attached</p>
                  <p className="text-[10px] text-[var(--text-muted)]">Gemini AI will cross-compare this with the original photograph to audit asphalt compaction or streetlight functionality.</p>
                </div>
              </div>
              <button
                id="btn-resolve-issue"
                onClick={handleResolveTicket}
                disabled={resolving}
                className="w-full sm:w-auto shrink-0 px-4 py-2 bg-[var(--brand)] text-white text-xs font-bold rounded hover:bg-[var(--brand-dark)] transition-colors cursor-pointer flex items-center justify-center gap-1 shadow-sm"
              >
                {resolving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle className="w-3.5 h-3.5" />}
                Trigger Gemini Audit
              </button>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 border border-rose-100/40 rounded text-xs">
              {errorMsg}
            </div>
          )}

          {/* RESOLUTION AI PROGRESS MODAL FOR ADMINS */}
          {resolving && (
            <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex flex-col items-center justify-center p-6 z-50">
              <div className="bg-[var(--bg-surface)] border border-[var(--border)] rounded-[var(--radius-lg)] p-8 max-w-md w-full text-center space-y-5 shadow-2xl">
                <div className="w-14 h-14 rounded-full bg-[var(--brand-light)] border border-[color:var(--brand)]/10 flex items-center justify-center text-[var(--brand)] mx-auto animate-pulse">
                  <Sparkles className="w-7 h-7 animate-spin" />
                </div>
                <div>
                  <h3 className="font-heading font-extrabold text-base sm:text-lg">AI Inspector Auditor Running</h3>
                  <p className="text-xs font-bold text-[var(--brand)] uppercase mt-1 tracking-wider">{resolveStage}</p>
                </div>
                <div className="w-full bg-[var(--bg-subtle)] h-1 rounded-full overflow-hidden">
                  <div className="bg-[var(--brand)] h-full animate-infinite-loading w-1/4 rounded-full" />
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
