import React, { useEffect, useState, useMemo } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import { useIssues } from "../../lib/hooks/useIssues";
import { useAuth } from "../../lib/hooks/useAuth";
import { useGeolocation } from "../../lib/hooks/useGeolocation";
import { SeverityBadge } from "../ui/SeverityBadge";
import { StatusBadge } from "../ui/StatusBadge";
import { LoadingSkeleton } from "../ui/LoadingSkeleton";
import { navigate } from "../../lib/router";
import { MapPin, Info, Compass, Layers, CheckCircle } from "lucide-react";
import { Issue } from "../../lib/types";

// Dynamic map helper to pan the map view when center coordinates change
const RecenterMap: React.FC<{ lat: number; lng: number }> = ({ lat, lng }) => {
  const map = useMap();
  useEffect(() => {
    if (lat && lng) {
      map.setView([lat, lng], 14);
    }
  }, [lat, lng, map]);
  return null;
};

export const MapView: React.FC = () => {
  const { userProfile } = useAuth();
  const { issues, loading: issuesLoading } = useIssues();
  const gps = useGeolocation();

  const [selectedWard, setSelectedWard] = useState<string>("ALL");
  const [selectedSeverity, setSelectedSeverity] = useState<string>("ALL");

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

  // Filter issues based on selections
  const filteredIssues = useMemo(() => {
    return issues.filter((issue) => {
      if (!issue.location?.lat || !issue.location?.lng) return false;
      const matchWard = selectedWard === "ALL" || issue.location.ward === selectedWard;
      const matchSeverity = selectedSeverity === "ALL" || issue.severity === selectedSeverity;
      return matchWard && matchSeverity;
    });
  }, [issues, selectedWard, selectedSeverity]);

  // Custom marker drawing helper for Leaflet map markers
  const getMarkerIcon = (severity: string) => {
    const color = severity === "CRITICAL" ? "#e11d48" : severity === "MODERATE" ? "#ea580c" : "#16a34a";
    const bg = severity === "CRITICAL" ? "#ffe4e6" : severity === "MODERATE" ? "#ffedd5" : "#dcfce7";

    return L.divIcon({
      className: "custom-leaflet-pin",
      html: `
        <div style="
          width: 30px; 
          height: 30px; 
          background-color: ${bg}; 
          border: 3px solid ${color}; 
          border-radius: 50%; 
          display: flex; 
          align-items: center; 
          justify-content: center;
          box-shadow: 0 4px 10px rgba(0, 0, 0, 0.25);
          transform: scale(1);
          transition: transform 0.2s ease;
        ">
          <div style="width: 10px; height: 10px; background-color: ${color}; border-radius: 50%;"></div>
        </div>
      `,
      iconSize: [30, 30],
      iconAnchor: [15, 15],
      popupAnchor: [0, -12],
    });
  };

  return (
    <div id="dedicated-map-view" className="relative h-[calc(100vh-3.5rem)] w-full overflow-hidden flex flex-col">
      {/* Dynamic Filter HUD overlay */}
      <div className="absolute top-4 left-4 right-4 md:left-auto md:right-4 z-30 max-w-md w-auto bg-[var(--bg-surface)]/95 backdrop-blur-md border border-[var(--border)] rounded-[var(--radius-lg)] p-4 shadow-xl flex flex-col gap-3">
        <div className="flex items-center gap-2 pb-2 border-b border-[var(--border)]/60">
          <Layers className="w-4 h-4 text-[var(--brand)]" />
          <h2 className="font-heading font-extrabold text-sm text-[var(--text-primary)]">
            Live Complaints Map Panel
          </h2>
          <span className="ml-auto text-[10px] font-mono font-bold px-2 py-0.5 bg-[var(--brand-light)] text-[var(--brand)] rounded-full">
            {filteredIssues.length} Markers
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3.5">
          {/* Sector Filter */}
          <div className="space-y-1">
            <label className="text-[9px] font-bold text-[var(--text-muted)] uppercase tracking-wider block">
              Filter Sector
            </label>
            <select
              value={selectedWard}
              onChange={(e) => setSelectedWard(e.target.value)}
              className="w-full text-xs font-bold bg-[var(--bg-primary)] text-[var(--text-primary)] border border-[var(--border)] rounded-[var(--radius)] px-2.5 py-1.5 cursor-pointer outline-none transition-all shadow-2xs truncate"
            >
              <option value="ALL">All Sectors</option>
              {uniqueWards.map((ward) => (
                <option key={ward} value={ward}>
                  {ward}
                </option>
              ))}
            </select>
          </div>

          {/* Severity Filter */}
          <div className="space-y-1">
            <label className="text-[9px] font-bold text-[var(--text-muted)] uppercase tracking-wider block">
              Severity Level
            </label>
            <select
              value={selectedSeverity}
              onChange={(e) => setSelectedSeverity(e.target.value)}
              className="w-full text-xs font-bold bg-[var(--bg-primary)] text-[var(--text-primary)] border border-[var(--border)] rounded-[var(--radius)] px-2.5 py-1.5 cursor-pointer outline-none transition-all shadow-2xs"
            >
              <option value="ALL">All Levels</option>
              <option value="CRITICAL">Critical</option>
              <option value="MODERATE">Moderate</option>
              <option value="LOW">Low</option>
            </select>
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center justify-between text-[10px] pt-1 border-t border-[var(--border)]/40 text-[var(--text-muted)]">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-rose-500" /> Critical
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-orange-500" /> Moderate
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-green-500" /> Low
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-[var(--brand)] border border-white" /> You
          </span>
        </div>
      </div>

      {/* Actual Fullscreen Map Stage */}
      <div className="flex-1 w-full h-full z-10">
        <MapContainer
          center={[gps.lat, gps.lng]}
          zoom={14}
          scrollWheelZoom={true}
          style={{ width: "100%", height: "100%" }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <RecenterMap lat={gps.lat} lng={gps.lng} />

          {/* Pulsing User Location Marker */}
          <Marker
            position={[gps.lat, gps.lng]}
            icon={L.divIcon({
              className: "user-gps-marker-dedicated",
              html: `
                <div style="position: relative; display: flex; align-items: center; justify-content: center;">
                  <div style="position: absolute; width: 24px; height: 24px; background-color: var(--brand); opacity: 0.4; border-radius: 50%; animate: ping 1.5s infinite; transform-origin: center;"></div>
                  <div style="position: relative; width: 16px; height: 16px; background-color: var(--brand); border: 2.5px solid white; border-radius: 50%; box-shadow: 0 2px 8px rgba(0,0,0,0.35);"></div>
                </div>
              `,
              iconSize: [24, 24],
              iconAnchor: [12, 12],
            })}
          >
            <Popup>
              <div className="text-center p-1 font-sans text-[var(--text-primary)]">
                <p className="font-heading font-extrabold text-xs">Your Live Beacon</p>
                <p className="text-[10px] text-[var(--text-muted)] mt-0.5">Accurate to 12 meters</p>
              </div>
            </Popup>
          </Marker>

          {/* Filtered Issues Markers */}
          {filteredIssues.map((issue) => (
            <Marker
              key={issue.id}
              position={[issue.location.lat, issue.location.lng]}
              icon={getMarkerIcon(issue.severity)}
            >
              <Popup>
                <div className="p-2 max-w-[220px] text-[var(--text-primary)] font-sans">
                  <div className="flex justify-between items-center gap-2 mb-1.5">
                    <span className="font-mono text-[9px] uppercase tracking-wider font-bold text-[var(--text-muted)]">
                      #{issue.id.slice(0, 8)}
                    </span>
                    <div className="flex gap-1 scale-90 origin-right">
                      <SeverityBadge severity={issue.severity} />
                      <StatusBadge status={issue.status} />
                    </div>
                  </div>
                  <p className="font-heading font-extrabold text-sm leading-tight text-[var(--text-primary)] mb-1">
                    {issue.title}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)] font-medium mb-2.5 truncate">
                    {issue.location.address || "No Address Logged"}
                  </p>
                  {issue.mediaUrls && issue.mediaUrls[0] && (
                    <div className="w-full h-24 rounded-[var(--radius-sm)] overflow-hidden mb-2.5 border border-[var(--border)]/40 bg-[var(--bg-subtle)]">
                      <img 
                        src={issue.mediaUrls[0]} 
                        alt={issue.title} 
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  )}
                  <button
                    onClick={() => navigate(`/issue/${issue.id}`)}
                    className="w-full py-1.5 bg-[var(--brand)] text-white text-xs font-bold rounded-[var(--radius-sm)] hover:bg-[var(--brand-dark)] transition-all cursor-pointer shadow-xs text-center"
                  >
                    Inspect Blueprint
                  </button>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
};
