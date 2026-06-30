import React, { useState } from "react";
import { useAuth } from "../../lib/hooks/useAuth";
import { navigate, usePath } from "../../lib/router";
import { ThemeToggle } from "./ThemeToggle";
import { Logo } from "../ui/Logo";
import { Eye, LogOut, LayoutDashboard, Rss, Folder, UserCheck, Menu, X, Camera, Map } from "lucide-react";

export const Navbar: React.FC = () => {
  const { userProfile, logout, isAdmin } = useAuth();
  const currentPath = usePath();
  const [dropdownOpen, setDropdownOpen] = useState(false);

  if (!userProfile) return null; // Hide navbar on landing/login

  const activeClass = "text-[var(--brand)] font-semibold border-b-2 border-[var(--brand)] pb-1";
  const inactiveClass = "text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors pb-1";

  const handleNav = (path: string) => {
    navigate(path);
    setDropdownOpen(false);
  };

  return (
    <nav className="sticky top-0 z-40 w-full h-14 bg-[var(--bg-surface)] border-b border-[var(--border)] px-4 flex items-center justify-between shadow-sm">
      {/* LEFT: Logo */}
      <div 
        className="flex items-center gap-2.5 cursor-pointer" 
        onClick={() => handleNav("/dashboard")}
      >
        <Logo size={32} />
        <span className="font-heading font-extrabold text-lg tracking-tight text-[var(--text-primary)]">
          Civic<span className="text-[var(--brand)]">Eye</span>
        </span>
      </div>

      {/* CENTER: Navigation Links (Desktop only) */}
      <div className="hidden lg:flex items-center gap-6">
        <button
          onClick={() => handleNav("/dashboard")}
          className={currentPath === "/dashboard" ? activeClass : inactiveClass}
        >
          Dashboard
        </button>
        <button
          onClick={() => handleNav("/map")}
          className={currentPath === "/map" ? activeClass : inactiveClass}
        >
          City Map
        </button>
        <button
          onClick={() => handleNav("/feed")}
          className={currentPath === "/feed" ? activeClass : inactiveClass}
        >
          Fix Feed
        </button>
        <button
          onClick={() => handleNav("/report")}
          className={currentPath === "/report" ? activeClass : inactiveClass}
        >
          Report Issue
        </button>
        <button
          onClick={() => handleNav("/my-reports")}
          className={currentPath === "/my-reports" ? activeClass : inactiveClass}
        >
          My Reports
        </button>
        {isAdmin && (
          <button
            onClick={() => handleNav("/admin")}
            className={currentPath === "/admin" || currentPath.startsWith("/admin/") ? activeClass : inactiveClass}
          >
            Officer Board
          </button>
        )}
      </div>

      {/* RIGHT: Theme + User Dropdown */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => handleNav("/report")}
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 bg-[var(--brand)] text-white hover:bg-[var(--brand-dark)] transition-colors rounded-[var(--radius)] text-xs font-semibold cursor-pointer shadow-sm mr-1"
        >
          <Camera className="w-3.5 h-3.5" />
          Report Problem
        </button>

        <ThemeToggle />

        {/* User profile dropdown container */}
        <div className="relative">
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="w-8 h-8 rounded-full overflow-hidden border border-[var(--border)] shadow-sm cursor-pointer flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-[var(--border-focus)]"
          >
            <img
              src={userProfile.photoURL}
              alt={userProfile.name}
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </button>

          {dropdownOpen && (
            <div className="absolute right-0 mt-2 w-52 rounded-[var(--radius)] bg-[var(--bg-surface)] border border-[var(--border)] shadow-lg py-1.5 z-50 animate-in fade-in duration-100">
              <div className="px-3 py-2 border-b border-[var(--border)]">
                <p className="font-heading text-xs uppercase tracking-wider text-[var(--text-muted)]">Signed in as</p>
                <p className="font-semibold text-sm truncate text-[var(--text-primary)]">{userProfile.name}</p>
                <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-[var(--bg-subtle)] text-[var(--text-secondary)] mt-1 uppercase tracking-wide">
                  {userProfile.role}
                </span>
              </div>

              {/* Mobile-only nav elements added inside the dropdown menu for easier accessibility */}
              <div className="block lg:hidden border-b border-[var(--border)] py-1">
                <button
                  onClick={() => handleNav("/dashboard")}
                  className="flex items-center gap-2.5 w-full px-3 py-2 text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  Dashboard
                </button>
                <button
                  onClick={() => handleNav("/map")}
                  className="flex items-center gap-2.5 w-full px-3 py-2 text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                >
                  <Map className="w-4 h-4" />
                  City Map
                </button>
                <button
                  onClick={() => handleNav("/feed")}
                  className="flex items-center gap-2.5 w-full px-3 py-2 text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                >
                  <Rss className="w-4 h-4" />
                  Fix Feed
                </button>
                <button
                  onClick={() => handleNav("/my-reports")}
                  className="flex items-center gap-2.5 w-full px-3 py-2 text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                >
                  <Folder className="w-4 h-4" />
                  My Reports
                </button>
                {isAdmin && (
                  <button
                    onClick={() => handleNav("/admin")}
                    className="flex items-center gap-2.5 w-full px-3 py-2 text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] font-medium"
                  >
                    <UserCheck className="w-4 h-4" />
                    Officer Board
                  </button>
                )}
              </div>

              <button
                onClick={logout}
                className="flex items-center gap-2.5 w-full px-3 py-2 text-sm text-[var(--critical)] hover:bg-[var(--critical-bg)] transition-colors cursor-pointer text-left font-medium"
              >
                <LogOut className="w-4 h-4" />
                Logout Account
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};
