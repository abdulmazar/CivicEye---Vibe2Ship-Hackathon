import React from "react";
import { useAuth } from "../../lib/hooks/useAuth";
import { navigate, usePath } from "../../lib/router";
import { LayoutDashboard, Map, Rss, Camera, Folder, ShieldAlert } from "lucide-react";

export const BottomNav: React.FC<{ onReportClick?: () => void }> = ({ onReportClick }) => {
  const { userProfile, isAdmin } = useAuth();
  const currentPath = usePath();

  if (!userProfile) return null; // Hide bottom-nav if not signed in

  const activeStyle = "text-[var(--brand)] font-semibold";
  const inactiveStyle = "text-[var(--text-muted)] hover:text-[var(--text-secondary)]";

  return (
    <div className="lg:hidden fixed bottom-0 left-0 right-0 h-15 bg-[var(--bg-surface)] border-t border-[var(--border)] px-2 flex items-center justify-around z-40 pb-safe shadow-lg">
      {/* Map Dashboard */}
      <button
        onClick={() => navigate("/dashboard")}
        className={`flex flex-col items-center justify-center flex-1 h-full py-1 ${
          currentPath === "/dashboard" ? activeStyle : inactiveStyle
        }`}
      >
        <LayoutDashboard className="w-5 h-5 mb-0.5" />
        <span className="text-[9px] tracking-tight">Dashboard</span>
      </button>

      {/* City Map */}
      <button
        onClick={() => navigate("/map")}
        className={`flex flex-col items-center justify-center flex-1 h-full py-1 ${
          currentPath === "/map" ? activeStyle : inactiveStyle
        }`}
      >
        <Map className="w-5 h-5 mb-0.5" />
        <span className="text-[9px] tracking-tight">Map</span>
      </button>

      {/* Elevate Camera Trigger for Reports */}
      <button
        onClick={onReportClick || (() => navigate("/report"))}
        className="flex flex-col items-center justify-center relative -top-3 w-12 h-12 rounded-full bg-[var(--brand)] text-white shadow-lg hover:bg-[var(--brand-dark)] transition-transform active:scale-95 focus:outline-none shrink-0 mx-1"
        aria-label="Report new civic issue"
      >
        <Camera className="w-5.5 h-5.5" />
      </button>

      {/* Fix Feed */}
      <button
        onClick={() => navigate("/feed")}
        className={`flex flex-col items-center justify-center flex-1 h-full py-1 ${
          currentPath === "/feed" ? activeStyle : inactiveStyle
        }`}
      >
        <Rss className="w-5 h-5 mb-0.5" />
        <span className="text-[9px] tracking-tight">Fix Feed</span>
      </button>

      {/* My Reports */}
      <button
        onClick={() => navigate("/my-reports")}
        className={`flex flex-col items-center justify-center flex-1 h-full py-1 ${
          currentPath === "/my-reports" ? activeStyle : inactiveStyle
        }`}
      >
        <Folder className="w-5 h-5 mb-0.5" />
        <span className="text-[9px] tracking-tight">My Reports</span>
      </button>

      {/* Admin Panel */}
      {isAdmin && (
        <button
          onClick={() => navigate("/admin")}
          className={`flex flex-col items-center justify-center flex-1 h-full py-1 ${
            currentPath === "/admin" || currentPath.startsWith("/admin/") ? activeStyle : inactiveStyle
          }`}
        >
          <ShieldAlert className="w-5 h-5 mb-0.5" />
          <span className="text-[9px] tracking-tight">Officer</span>
        </button>
      )}
    </div>
  );
};
