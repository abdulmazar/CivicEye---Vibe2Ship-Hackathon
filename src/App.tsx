import React from "react";
import { AuthProvider, useAuthContext } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import { usePath, navigate } from "./lib/router";
import { useAuth } from "./lib/hooks/useAuth";

// Import Views
import { LandingView } from "./components/views/LandingView";
import { DashboardView } from "./components/views/DashboardView";
import { MapView } from "./components/views/MapView";
import { FeedView } from "./components/views/FeedView";
import { ReportView } from "./components/views/ReportView";
import { MyReportsView } from "./components/views/MyReportsView";
import { AdminView } from "./components/views/AdminView";
import { IssueDetailView } from "./components/views/IssueDetailView";

// Import Layout Components
import { Navbar } from "./components/layout/Navbar";
import { BottomNav } from "./components/layout/BottomNav";

const AppContent: React.FC = () => {
  const { isAuthenticated, loading, isAdmin } = useAuth();
  const currentPath = usePath();

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[var(--bg-primary)] text-[var(--text-primary)]">
        <div className="relative flex justify-center items-center mb-4">
          <div className="w-12 h-12 rounded-full border-4 border-[var(--brand)] border-t-transparent animate-spin" />
        </div>
        <p className="font-heading font-extrabold text-sm tracking-wider uppercase text-[var(--text-muted)] animate-pulse">
          Initializing Civic Cell...
        </p>
      </div>
    );
  }

  // 1. GUEST LANDING & SIGN IN
  if (!isAuthenticated) {
    return <LandingView />;
  }

  // 2. AUTHENTICATED ROUTING MATRIX
  let activeView = <DashboardView />; // Default View

  // Support detail routing like /issue/:id
  if (currentPath.startsWith("/issue/")) {
    const issueId = currentPath.split("/issue/")[1];
    if (issueId) {
      activeView = <IssueDetailView id={issueId} />;
    }
  } else {
    switch (currentPath) {
      case "/dashboard":
        activeView = <DashboardView />;
        break;
      case "/map":
        activeView = <MapView />;
        break;
      case "/feed":
        activeView = <FeedView />;
        break;
      case "/report":
        activeView = <ReportView />;
        break;
      case "/my-reports":
        activeView = <MyReportsView />;
        break;
      case "/admin":
        activeView = isAdmin ? <AdminView /> : <DashboardView />;
        break;
      default:
        // Redirect standard fallbacks to /dashboard automatically
        setTimeout(() => navigate("/dashboard"), 0);
        activeView = <DashboardView />;
        break;
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {/* Header Bar */}
      <Navbar />

      {/* Main Screen Stage */}
      <main className="flex-1 w-full overflow-y-auto bento-dot-grid">
        {activeView}
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <BottomNav onReportClick={() => navigate("/report")} />
    </div>
  );
};

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ThemeProvider>
  );
}
