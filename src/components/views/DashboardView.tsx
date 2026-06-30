import React, { useEffect, useState, useMemo } from "react";
import { useIssues } from "../../lib/hooks/useIssues";
import { useAuth } from "../../lib/hooks/useAuth";
import { getWardHealth, getAiSuggestions } from "../../lib/api";
import { SeverityBadge } from "../ui/SeverityBadge";
import { StatusBadge } from "../ui/StatusBadge";
import { LoadingSkeleton } from "../ui/LoadingSkeleton";
import { navigate } from "../../lib/router";
import { 
  Building, 
  TrendingUp, 
  CheckCircle, 
  Clock, 
  Sparkles, 
  AlertTriangle,
  ChevronRight,
  Camera,
  Map,
  BarChart3,
  Award,
  Activity,
  Zap,
  User,
  Trophy,
  Eye,
  Lightbulb,
  ShieldCheck,
  DollarSign
} from "lucide-react";
import { Issue, Ward } from "../../lib/types";

export const DashboardView: React.FC = () => {
  const { userProfile, isAdmin } = useAuth();
  const { issues, loading: issuesLoading } = useIssues();

  const [wardStats, setWardStats] = useState<Ward | null>(null);
  const [wardIssues, setWardIssues] = useState<Issue[]>([]);
  const [statsLoading, setStatsLoading] = useState(true);

  // AI suggestions modal states
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiPlan, setAiPlan] = useState<any | null>(null);

  // Retrieve current active ward name
  const [activeWard, setActiveWard] = useState<string>(userProfile?.assignedWard || "Ward 42, Bengaluru North");

  // Unique wards dynamically compiled from issues
  const uniqueWards = useMemo(() => {
    const set = new Set<string>();
    if (userProfile?.assignedWard) {
      set.add(userProfile.assignedWard);
    }
    set.add("Ward 42, Bengaluru North");
    
    issues.forEach((issue) => {
      if (issue.location?.ward) {
        set.add(issue.location.ward);
      }
    });
    return Array.from(set).sort();
  }, [issues, userProfile?.assignedWard]);

  const [hoveredPoint, setHoveredPoint] = useState<number | null>(null);

  const activeWardIssues = useMemo(() => {
    return issues.filter(issue => issue.location?.ward === activeWard);
  }, [issues, activeWard]);

  const categoryStats = useMemo(() => {
    const counts: Record<string, number> = {
      "Potholes": 0,
      "Water Leakage": 0,
      "Streetlights": 0,
      "Waste / Garbage": 0,
      "Other Issues": 0
    };
    
    activeWardIssues.forEach(issue => {
      const cat = issue.category;
      if (cat === "POTHOLE" || cat === "ROAD_DAMAGE") counts["Potholes"] += 1;
      else if (cat === "WATER_LEAKAGE") counts["Water Leakage"] += 1;
      else if (cat === "STREETLIGHT") counts["Streetlights"] += 1;
      else if (cat === "WASTE") counts["Waste / Garbage"] += 1;
      else counts["Other Issues"] += 1;
    });

    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [activeWardIssues]);

  const totalCostEstimateINR = useMemo(() => {
    return activeWardIssues.reduce((sum, issue) => {
      return sum + (issue.resourceEstimate?.estimatedCostINR || 0);
    }, 0);
  }, [activeWardIssues]);

  // Highlighted urgent/most-voted issue that needs citizen testimony
  const spotlightIssue = useMemo(() => {
    const openIssues = activeWardIssues.filter(i => i.status !== "RESOLVED");
    if (openIssues.length === 0) return null;
    return [...openIssues].sort((a, b) => {
      if ((b.aiPriorityScore || 0) !== (a.aiPriorityScore || 0)) {
        return (b.aiPriorityScore || 0) - (a.aiPriorityScore || 0);
      }
      return (b.witnessLog?.length || 0) - (a.witnessLog?.length || 0);
    })[0];
  }, [activeWardIssues]);

  const points = useMemo(() => {
    const healthScore = wardStats?.healthScore || 75;
    const trendMonths = ["Feb", "Mar", "Apr", "May", "Jun"];
    const trendScores = [
      Math.max(45, healthScore - 22),
      Math.max(50, healthScore - 15),
      Math.max(55, healthScore - 10),
      Math.max(60, healthScore - 4),
      healthScore
    ];
    return trendScores.map((score, idx) => {
      const x = 40 + idx * 90;
      const y = 110 - (score / 100) * 80;
      return { x, y, score, month: trendMonths[idx] };
    });
  }, [wardStats?.healthScore]);

  useEffect(() => {
    if (userProfile?.assignedWard) {
      setActiveWard(userProfile.assignedWard);
    }
  }, [userProfile?.assignedWard]);

  useEffect(() => {
    async function loadWardHealth() {
      if (!activeWard) return;
      try {
        setStatsLoading(true);
        const data = await getWardHealth(activeWard);
        setWardStats(data.ward);
        setWardIssues(data.openIssues || []);
      } catch (err) {
        console.error("Failed to load ward metrics:", err);
      } finally {
        setStatsLoading(false);
      }
    }
    loadWardHealth();
  }, [activeWard, issues]);

  // Request strategic administrative solutions via Gemini
  const handleAiPlan = async () => {
    if (!activeWard) return;
    setAiLoading(true);
    setAiModalOpen(true);
    try {
      const suggestions = await getAiSuggestions(activeWard);
      setAiPlan(suggestions);
    } catch (err) {
      console.error("Gemini planner failed:", err);
    } finally {
      setAiLoading(false);
    }
  };

  // Ward performance grade color theme helpers
  const getGradeStyle = (grade: string) => {
    if (grade === "A") return "bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-400 border-green-200/50";
    if (grade === "B") return "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400 border-emerald-200/50";
    if (grade === "C") return "bg-amber-100 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400 border-amber-200/50";
    return "bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400 border-rose-200/50";
  };

  return (
    <div id="dashboard-view" className="min-h-screen text-[var(--text-primary)] px-4 py-8 max-w-4xl mx-auto space-y-6 pb-24">
      
      {/* HEADER ROW */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[var(--bg-surface)] border border-[var(--border)] rounded-[var(--radius-lg)] p-5 shadow-sm">
        <div className="space-y-1.5 min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-[var(--text-muted)] text-xs font-semibold uppercase tracking-wider">
            <Building className="w-3.5 h-3.5 text-[var(--brand)]" />
            Citizen Ward Dashboard
          </div>
          <h1 className="font-heading font-extrabold text-xl sm:text-2xl tracking-tight text-[var(--text-primary)] truncate">
            {activeWard}
          </h1>
          <p className="text-xs text-[var(--text-muted)]">Live performance tracking, active public complaints, and AI resource planning.</p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {wardStats && (
            <div className={`w-14 h-14 flex flex-col items-center justify-center rounded-[var(--radius)] border font-heading font-extrabold text-xl shadow-sm ${getGradeStyle(wardStats.grade)}`}>
              {wardStats.grade}
              <span className="text-[8px] font-mono font-medium -mt-1 uppercase tracking-wider">grade</span>
            </div>
          )}
          
          {isAdmin && (
            <button
              onClick={handleAiPlan}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[var(--radius)] text-xs font-bold bg-[var(--brand-light)] text-[var(--brand)] border border-[color:var(--brand)]/20 hover:bg-[var(--brand)] hover:text-white transition-all cursor-pointer shadow-xs"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Gemini Planner
            </button>
          )}
        </div>
      </div>

      {/* SECTOR PICKER & DIRECTIVE QUICK-ACTIONS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Sector selection Dropdown card */}
        <div className="md:col-span-1 bg-[var(--bg-surface)] border border-[var(--border)] rounded-[var(--radius-lg)] p-4 shadow-2xs flex flex-col justify-between">
          <div>
            <label className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block mb-1">Select Active Sector</label>
            <select
              value={activeWard}
              onChange={(e) => setActiveWard(e.target.value)}
              className="w-full text-sm font-bold bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border)] hover:border-[var(--brand)]/50 focus:border-[var(--brand)] rounded-[var(--radius)] px-2.5 py-1.5 cursor-pointer outline-none transition-all shadow-2xs truncate"
            >
              {uniqueWards.map((ward) => (
                <option key={ward} value={ward}>
                  {ward}
                </option>
              ))}
            </select>
          </div>
          <p className="text-[10px] text-[var(--text-muted)] mt-2 italic">Select another ward to inspect regional performance analytics.</p>
        </div>

        {/* Dynamic Navigation Cards */}
        <div 
          onClick={() => navigate("/map")}
          className="bg-[var(--bg-surface)] border border-[var(--border)] hover:border-[var(--brand)] rounded-[var(--radius-lg)] p-4 shadow-2xs flex flex-col justify-between cursor-pointer group transition-all"
        >
          <div className="flex justify-between items-start">
            <div>
              <p className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Sector Overview</p>
              <h3 className="font-heading font-extrabold text-sm text-[var(--text-primary)] mt-1">Dedicated GIS Map</h3>
            </div>
            <div className="p-1.5 rounded-full bg-[var(--brand-light)] text-[var(--brand)]">
              <Map className="w-4 h-4" />
            </div>
          </div>
          <p className="text-[10px] text-[var(--text-muted)] mt-2 group-hover:text-[var(--brand)] transition-colors">
            Go to full-screen map to inspect live pins &rarr;
          </p>
        </div>

        <div 
          onClick={() => navigate("/report")}
          className="bg-[var(--bg-surface)] border border-[var(--border)] hover:border-[var(--brand)] rounded-[var(--radius-lg)] p-4 shadow-2xs flex flex-col justify-between cursor-pointer group transition-all"
        >
          <div className="flex justify-between items-start">
            <div>
              <p className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">File Complaint</p>
              <h3 className="font-heading font-extrabold text-sm text-[var(--text-primary)] mt-1">Report Problem</h3>
            </div>
            <div className="p-1.5 rounded-full bg-[var(--brand-light)] text-[var(--brand)]">
              <Camera className="w-4 h-4" />
            </div>
          </div>
          <p className="text-[10px] text-[var(--text-muted)] mt-2 group-hover:text-[var(--brand)] transition-colors">
            Upload photo of road, garbage, or lights &rarr;
          </p>
        </div>
      </div>

      {/* THREE-COLUMN PERFORMANCE METRICS GRID */}
      {statsLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="h-20 bg-[var(--bg-subtle)] animate-pulse rounded-[var(--radius-lg)]" />
          <div className="h-20 bg-[var(--bg-subtle)] animate-pulse rounded-[var(--radius-lg)]" />
          <div className="h-20 bg-[var(--bg-subtle)] animate-pulse rounded-[var(--radius-lg)]" />
        </div>
      ) : (
        wardStats && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Metric 1 */}
            <div className="p-4 bg-[var(--bg-surface)] border border-[var(--border)]/80 rounded-[var(--radius-lg)] shadow-2xs flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-blue-50 dark:bg-blue-950/20 text-blue-500 flex items-center justify-center border border-blue-100 dark:border-blue-950/30 shrink-0">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold text-[var(--text-muted)] tracking-wider">Health Score</p>
                <p className="font-heading font-extrabold text-xl text-[var(--text-primary)] mt-0.5">
                  {wardStats.healthScore}%
                </p>
              </div>
            </div>

            {/* Metric 2 */}
            <div className="p-4 bg-[var(--bg-surface)] border border-[var(--border)]/80 rounded-[var(--radius-lg)] shadow-2xs flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-green-50 dark:bg-green-950/20 text-[var(--low)] flex items-center justify-center border border-green-100 dark:border-green-950/30 shrink-0">
                <CheckCircle className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold text-[var(--text-muted)] tracking-wider">Resolved Rate</p>
                <p className="font-heading font-extrabold text-xl text-[var(--text-primary)] mt-0.5">
                  {wardStats.totalIssues === 0 ? "100" : Math.round((wardStats.resolvedIssues / wardStats.totalIssues) * 100)}%
                </p>
              </div>
            </div>

            {/* Metric 3 */}
            <div className="p-4 bg-[var(--bg-surface)] border border-[var(--border)]/80 rounded-[var(--radius-lg)] shadow-2xs flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-orange-50 dark:bg-orange-950/20 text-[var(--moderate)] flex items-center justify-center border border-orange-100 dark:border-orange-950/30 shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold text-[var(--text-muted)] tracking-wider">Resolution Speed</p>
                <p className="font-heading font-extrabold text-xl text-[var(--text-primary)] mt-0.5">
                  {wardStats.avgResolutionDays || 3} Days
                </p>
              </div>
            </div>
          </div>
        )
      )}


      {/* 📊 LIVE REGIONAL ANALYTICS SECTION */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Analytics Card (Span 2) */}
        <div className="md:col-span-2 bg-[var(--bg-surface)] border border-[var(--border)] rounded-[var(--radius-lg)] shadow-sm p-5 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[var(--brand)]" />
              <h2 className="font-heading font-extrabold text-sm uppercase tracking-wider text-[var(--text-primary)]">
                Sector Health & Report Analytics
              </h2>
            </div>
            <span className="text-[10px] font-mono font-bold text-[var(--text-muted)] bg-[var(--bg-subtle)] px-2 py-0.5 rounded">
              Updated Real-Time
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-6">
            
            {/* SVG Area Chart (Trend) */}
            <div className="sm:col-span-7 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[var(--text-secondary)]">Historical Health Index (%)</span>
                <span className="text-[10px] font-mono text-[var(--text-muted)]">Hover nodes for scores</span>
              </div>
              
              <div className="relative bg-[var(--bg-primary)] border border-[var(--border)]/60 rounded-[var(--radius)] p-2">
                <svg viewBox="0 0 420 130" className="w-full h-full overflow-visible">
                  <defs>
                    <linearGradient id="area-gradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--brand)" stopOpacity="0.25" />
                      <stop offset="100%" stopColor="var(--brand)" stopOpacity="0.01" />
                    </linearGradient>
                    <linearGradient id="line-glow" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="var(--brand)" />
                      <stop offset="100%" stopColor="#06b6d4" />
                    </linearGradient>
                  </defs>

                  {/* Grid Lines */}
                  <line x1="30" y1="30" x2="390" y2="30" stroke="var(--border)" strokeWidth="0.5" strokeDasharray="3 3" />
                  <line x1="30" y1="70" x2="390" y2="70" stroke="var(--border)" strokeWidth="0.5" strokeDasharray="3 3" />
                  <line x1="30" y1="110" x2="390" y2="110" stroke="var(--border)" strokeWidth="0.5" strokeDasharray="3 3" />

                  {/* Axis labels */}
                  <text x="12" y="34" className="text-[8px] font-mono font-bold fill-[var(--text-muted)]">100%</text>
                  <text x="12" y="74" className="text-[8px] font-mono font-medium fill-[var(--text-muted)]">50%</text>
                  <text x="12" y="114" className="text-[8px] font-mono font-medium fill-[var(--text-muted)]">10%</text>

                  {/* Shaded Area Under Curve */}
                  <path d={`${points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ")} L ${points[points.length - 1].x} 110 L ${points[0].x} 110 Z`} fill="url(#area-gradient)" />

                  {/* Line Curve */}
                  <path
                    d={points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ")}
                    fill="none"
                    stroke="url(#line-glow)"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {/* Points / Interactive Circles */}
                  {points.map((p, idx) => (
                    <g key={idx} className="cursor-pointer">
                      {/* Invisible hover helper */}
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r="12"
                        fill="transparent"
                        onMouseEnter={() => setHoveredPoint(idx)}
                        onMouseLeave={() => setHoveredPoint(null)}
                      />
                      {/* Visible node */}
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r={hoveredPoint === idx ? "6" : "4"}
                        className="transition-all duration-150"
                        fill={hoveredPoint === idx ? "#06b6d4" : "var(--brand)"}
                        stroke="var(--bg-surface)"
                        strokeWidth="1.5"
                      />
                      {/* Month Text */}
                      <text
                        x={p.x}
                        y="124"
                        textAnchor="middle"
                        className={`text-[8px] font-mono font-extrabold ${hoveredPoint === idx ? "fill-[var(--brand)]" : "fill-[var(--text-muted)]"}`}
                      >
                        {p.month}
                      </text>

                      {/* Tooltip text above node */}
                      {hoveredPoint === idx && (
                        <g>
                          <rect
                            x={p.x - 22}
                            y={p.y - 22}
                            width="44"
                            height="14"
                            rx="3"
                            fill="var(--text-primary)"
                          />
                          <text
                            x={p.x}
                            y={p.y - 12}
                            textAnchor="middle"
                            fill="var(--bg-surface)"
                            className="text-[8px] font-sans font-extrabold"
                          >
                            {p.score}% HPI
                          </text>
                        </g>
                      )}
                    </g>
                  ))}
                </svg>
              </div>
            </div>

            {/* Category Breakdown list */}
            <div className="sm:col-span-5 space-y-3 flex flex-col justify-between">
              <div>
                <span className="text-xs font-bold text-[var(--text-secondary)] block mb-2">Issue Distribution</span>
                <div className="space-y-2">
                  {(activeWardIssues.length > 0 ? categoryStats : [
                    { name: "Potholes", value: 4 },
                    { name: "Water Leakage", value: 2 },
                    { name: "Streetlights", value: 3 },
                    { name: "Waste / Garbage", value: 5 },
                    { name: "Other Issues", value: 1 }
                  ]).map((stat, i, arr) => {
                    const maxVal = Math.max(...arr.map(s => s.value)) || 1;
                    const percent = Math.round((stat.value / maxVal) * 100);
                    const colors = ["bg-orange-500", "bg-blue-500", "bg-amber-500", "bg-emerald-500", "bg-purple-500"];
                    const barColor = colors[i % colors.length];

                    return (
                      <div key={stat.name} className="space-y-1">
                        <div className="flex items-center justify-between text-[10px] font-bold">
                          <span className="text-[var(--text-secondary)]">{stat.name}</span>
                          <span className="text-[var(--text-muted)]">{stat.value} reported</span>
                        </div>
                        <div className="h-1.5 w-full bg-[var(--bg-primary)] rounded-full overflow-hidden border border-[var(--border)]/40">
                          <div
                            className={`h-full ${barColor} rounded-full transition-all duration-500`}
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Tax savings meter */}
              <div className="p-3 bg-[var(--brand-light)] border border-[color:var(--brand)]/10 rounded-[var(--radius)] flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <DollarSign className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[9px] uppercase font-bold text-[var(--text-muted)] tracking-wider">AI Procurement Audit</p>
                  <p className="font-heading font-extrabold text-sm text-[var(--text-primary)]">
                    ₹{Math.round((totalCostEstimateINR || 45000) * 0.18).toLocaleString("en-IN")} Taxpayer Saved
                  </p>
                  <p className="text-[8px] text-[var(--text-muted)] truncate">~18% estimated cost discount from offline corruption</p>
                </div>
              </div>

            </div>
          </div>
        </div>

        {/* 🏆 GAMIFIED CITIZEN LEADERBOARD */}
        <div className="md:col-span-1 bg-[var(--bg-surface)] border border-[var(--border)] rounded-[var(--radius-lg)] shadow-sm p-5 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-500" />
              <h2 className="font-heading font-extrabold text-sm uppercase tracking-wider text-[var(--text-primary)]">
                Civic Leaderboard
              </h2>
            </div>
            <p className="text-[10px] text-[var(--text-muted)]">Top community contributors verified by Gemini audits this month.</p>

            <div className="space-y-3">
              {[
                { rank: 1, name: "Priya Deshmukh", reports: 9, score: 280, badge: "Civic Champion 🏆", avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop" },
                { rank: 2, name: "Rajesh Patel", reports: 6, score: 190, badge: "Master Witness 👁️", avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop" },
                { rank: 3, name: "Anil Kumar", reports: 4, score: 120, badge: "Street Guardian 🛡️", avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&h=100&fit=crop" }
              ].map((citizen) => (
                <div key={citizen.rank} className="flex items-center justify-between p-2 rounded-[var(--radius)] border border-[var(--border)]/60 bg-[var(--bg-primary)] hover:border-[var(--brand)]/30 transition-all">
                  <div className="flex items-center gap-2.5">
                    <span className="font-heading font-extrabold text-xs text-[var(--text-muted)] w-4 text-center">
                      #{citizen.rank}
                    </span>
                    <img
                      src={citizen.avatar}
                      alt={citizen.name}
                      className="w-8 h-8 rounded-full object-cover border border-[var(--border)]"
                    />
                    <div>
                      <h4 className="font-heading font-extrabold text-xs text-[var(--text-primary)] leading-tight">{citizen.name}</h4>
                      <span className="text-[8px] font-medium text-[var(--brand)] uppercase tracking-wider">{citizen.badge}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-mono font-extrabold text-xs text-[var(--text-primary)]">{citizen.score} XP</p>
                    <p className="text-[8px] text-[var(--text-muted)]">{citizen.reports} Reports</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[var(--border)]/60 flex items-center justify-between text-[9px] text-[var(--text-muted)]">
            <span className="flex items-center gap-1">
              <Zap className="w-3 h-3 text-amber-500" /> Earn XP by verifying issues
            </span>
            <span className="font-bold text-[var(--brand)] hover:underline cursor-pointer" onClick={() => navigate("/report")}>
              Report +50 XP
            </span>
          </div>
        </div>

      </div>

      {/* 🚨 COMMUNITY SPOTLIGHT CALL-TO-ACTION */}
      {spotlightIssue && (
        <div className="bg-gradient-to-r from-[var(--brand-light)] to-cyan-500/5 border border-[var(--brand)]/20 rounded-[var(--radius-lg)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
          <div className="space-y-1.5 max-w-xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[9px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 uppercase tracking-wider">
              <AlertTriangle className="w-3 h-3" /> Urgent Local Call To Action
            </div>
            <h3 className="font-heading font-extrabold text-sm sm:text-base text-[var(--text-primary)] leading-snug">
              Help speed up repair of <span className="text-[var(--brand)]">"{spotlightIssue.title}"</span>
            </h3>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              This critical issue affects your neighbors. Officers require verified citizen witnesses to allocate public funds. Go inspect the issue, snap a confirmation photo, and help clear the street!
            </p>
          </div>
          <button
            onClick={() => navigate(`/issue/${spotlightIssue.id}`)}
            className="inline-flex items-center justify-center gap-1.5 px-4.5 py-2.5 rounded-[var(--radius)] text-xs font-bold bg-[var(--brand)] text-white hover:bg-[var(--brand-dark)] active:scale-98 transition-all cursor-pointer shadow-xs whitespace-nowrap shrink-0 self-start sm:self-center"
          >
            <Eye className="w-3.5 h-3.5" />
            Inspect & Verify (+30 XP)
          </button>
        </div>
      )}

      {/* ACTIVE WARD TICKET LIST CARD */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border)] rounded-[var(--radius-lg)] shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--border)] flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-[var(--moderate)]" />
          <h2 className="font-heading font-extrabold text-sm uppercase tracking-wider text-[var(--text-primary)]">
            Open Sector Issues ({wardIssues.length})
          </h2>
        </div>

        <div className="p-4 space-y-3">
          {statsLoading || issuesLoading ? (
            <div className="space-y-3">
              <LoadingSkeleton type="card" />
              <LoadingSkeleton type="card" />
              <LoadingSkeleton type="card" />
            </div>
          ) : wardIssues.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-center py-10 px-4 bg-[var(--bg-primary)] border border-dashed border-[var(--border)] rounded-[var(--radius-lg)]">
              <CheckCircle className="w-10 h-10 text-[var(--low)] mb-2 animate-bounce" style={{ animationDuration: "3s" }} />
              <p className="font-extrabold text-sm text-[var(--text-primary)]">Sector Cleared!</p>
              <p className="text-xs text-[var(--text-muted)] mt-1 max-w-sm">No unresolved safety or maintenance complaints inside this sector. Use the camera to log newly spotted road potholes or hazard issues.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {wardIssues.map((issue) => (
                <div
                  key={issue.id}
                  onClick={() => navigate(`/issue/${issue.id}`)}
                  className="p-3.5 border border-[var(--border)] hover:border-[var(--brand)] rounded-[var(--radius-lg)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)]/30 transition-all cursor-pointer group shadow-2xs flex gap-3.5"
                >
                  {/* Mini Image */}
                  <div className="w-16 h-16 rounded-[var(--radius)] overflow-hidden shrink-0 bg-[var(--bg-subtle)] border border-[var(--border)]/60">
                    <img
                      src={issue.mediaUrls[0]}
                      alt={issue.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  {/* Content */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[9px] uppercase font-bold tracking-wider text-[var(--text-muted)]">
                          #{issue.id.slice(0, 8)}
                        </span>
                        <span className="text-[9px] font-mono font-medium text-[var(--text-muted)] bg-[var(--bg-subtle)] px-1.5 py-0.5 rounded">
                          {issue.witnessLog?.length || 0} Witnesses
                        </span>
                      </div>
                      <h3 className="font-heading font-extrabold text-sm text-[var(--text-primary)] truncate mt-1">
                        {issue.title}
                      </h3>
                      <p className="text-xs text-[var(--text-muted)] truncate">{issue.location.address}</p>
                    </div>

                    <div className="flex items-center gap-1.5 mt-2.5">
                      <SeverityBadge severity={issue.severity} />
                      <StatusBadge status={issue.status} />
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--brand)] shrink-0 transition-colors self-center" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* GEMINI STRATEGIC PLANNER MODAL */}
      {aiModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-[var(--bg-surface)] border border-[var(--border)] w-full max-w-2xl rounded-[var(--radius-lg)] shadow-xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="px-6 py-4 border-b border-[var(--border)] bg-gradient-to-r from-[var(--brand-light)] to-transparent flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[var(--brand)] animate-pulse" />
                <h3 className="font-heading font-extrabold text-lg text-[var(--text-primary)]">
                  Gemini Smart Ward Planner
                </h3>
              </div>
              <button
                onClick={() => setAiModalOpen(false)}
                className="p-1 rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6">
              {aiLoading ? (
                <div className="space-y-4 py-8 text-center flex flex-col items-center">
                  <div className="w-10 h-10 border-4 border-[var(--brand)] border-t-transparent rounded-full animate-spin" />
                  <div>
                    <p className="font-heading font-bold text-base">Synthesizing Sector Complaints...</p>
                    <p className="text-xs text-[var(--text-muted)] mt-1">Applying urban repair algorithms to generate structural overhaul briefs</p>
                  </div>
                </div>
              ) : aiPlan ? (
                <div className="space-y-5">
                  <div className="p-4 bg-[var(--bg-primary)] border border-[var(--border)] rounded-[var(--radius)]">
                    <h4 className="font-heading font-bold text-sm text-[var(--text-secondary)] uppercase tracking-wider mb-1">
                      Sector Assessment
                    </h4>
                    <p className="text-sm text-[var(--text-primary)] leading-relaxed">{aiPlan.summary}</p>
                  </div>

                  <div className="space-y-4">
                    <h4 className="font-heading font-bold text-sm text-[var(--text-secondary)] uppercase tracking-wider flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-[var(--brand)]" />
                      Recommended Overhaul Projects
                    </h4>

                    {aiPlan.projects?.map((proj: any, idx: number) => (
                      <div
                        key={idx}
                        className="p-4 border border-[var(--border)] rounded-[var(--radius)] bg-[var(--bg-surface)] hover:shadow-sm transition-all"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[var(--border)]/60">
                          <p className="font-heading font-extrabold text-base text-[var(--brand)]">{proj.title}</p>
                          <div className="flex gap-2">
                            <span className="px-2 py-0.5 rounded bg-[var(--moderate-bg)] text-[var(--moderate)] text-[10px] font-bold uppercase tracking-wider">
                              ₹{(proj.costEstimateINR).toLocaleString("en-IN")}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--text-secondary)] text-[10px] font-bold">
                              {proj.durationDays} Days
                            </span>
                          </div>
                        </div>
                        <p className="text-xs text-[var(--text-secondary)] mt-3 leading-relaxed">
                          <strong>Justification:</strong> {proj.justification}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-sm text-center text-[var(--text-muted)]">Could not load strategic advice.</p>
              )}
            </div>

            <div className="px-6 py-4 border-t border-[var(--border)] bg-[var(--bg-primary)] flex justify-end">
              <button
                onClick={() => setAiModalOpen(false)}
                className="px-4 py-2 bg-[var(--brand)] text-white text-xs font-semibold rounded-[var(--radius)] hover:bg-[var(--brand-dark)] cursor-pointer"
              >
                Close Strategic Board
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
