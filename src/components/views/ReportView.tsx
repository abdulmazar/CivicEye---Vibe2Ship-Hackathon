import React, { useState, useRef, useEffect, useMemo } from "react";
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import { useGeolocation } from "../../lib/hooks/useGeolocation";
import { createIssue } from "../../lib/api";
import { navigate } from "../../lib/router";
import { useIssues } from "../../lib/hooks/useIssues";
import { 
  Camera, 
  Upload, 
  FileImage, 
  Loader2, 
  Sparkles, 
  CheckCircle2, 
  MapPin, 
  AlertCircle,
  HelpCircle,
  Merge
} from "lucide-react";

const RecenterMap: React.FC<{ lat: number; lng: number }> = ({ lat, lng }) => {
  const map = useMap();
  useEffect(() => {
    if (lat && lng) {
      map.setView([lat, lng], 16);
    }
  }, [lat, lng, map]);
  return null;
};

const MapEventsHandler: React.FC<{ onLocationSelect: (lat: number, lng: number) => void }> = ({ onLocationSelect }) => {
  useMapEvents({
    click(e) {
      onLocationSelect(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
};

export const ReportView: React.FC = () => {
  const gps = useGeolocation();
  const { refetch } = useIssues();

  const [image, setImage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitStage, setSubmitStage] = useState<string>("");
  const [submitProgress, setSubmitProgress] = useState(10);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Success states
  const [isSuccess, setIsSuccess] = useState(false);
  const [isMerged, setIsMerged] = useState(false);
  const [createdIssue, setCreatedIssue] = useState<any | null>(null);

  // Manual pin location and address overrides
  const [pinLat, setPinLat] = useState<number | null>(null);
  const [pinLng, setPinLng] = useState<number | null>(null);
  const [customAddress, setCustomAddress] = useState<string>("");
  const [customWard, setCustomWard] = useState<string>("");
  const [geocoding, setGeocoding] = useState(false);

  const markerRef = useRef<any>(null);

  // Custom marker icon
  const reportMarkerIcon = useMemo(() => {
    return L.divIcon({
      className: "custom-leaflet-report-pin",
      html: `
        <div style="
          width: 32px; 
          height: 32px; 
          background-color: #ffe4e6; 
          border: 3px solid #e11d48; 
          border-radius: 50%; 
          display: flex; 
          align-items: center; 
          justify-content: center;
          box-shadow: 0 4px 10px rgba(225, 29, 72, 0.4);
        ">
          <div style="width: 12px; height: 12px; background-color: #e11d48; border-radius: 50%;"></div>
        </div>
      `,
      iconSize: [32, 32],
      iconAnchor: [16, 16],
    });
  }, []);

  // Client side reverse geocoding
  const handleReverseGeocode = async (lat: number, lng: number) => {
    setGeocoding(true);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
        { headers: { "User-Agent": "CivicEye-AI-Studio-Build-Applet" } }
      );
      if (response.ok) {
        const geoData = await response.json();
        const display_name = geoData.display_name || "";
        const cleanAddress = display_name.split(",").slice(0, 4).join(",");
        const addr = geoData.address || {};
        const city = addr.city || addr.town || addr.suburb || "Bengaluru";
        const wName = addr.suburb || addr.neighbourhood || addr.county || "Bengaluru North";
        const wardName = wName.includes("Ward") ? wName : `Ward ${wName}, ${city}`;
        
        setCustomAddress(cleanAddress);
        setCustomWard(wardName);
      }
    } catch (err) {
      console.warn("Client reverse-geocoding failed:", err);
    } finally {
      setGeocoding(false);
    }
  };

  // Sync GPS to pin position
  useEffect(() => {
    if (image && !pinLat && !pinLng && !gps.loading) {
      setPinLat(gps.lat);
      setPinLng(gps.lng);
      handleReverseGeocode(gps.lat, gps.lng);
    }
  }, [image, gps.loading, gps.lat, gps.lng, pinLat, pinLng]);

  const eventHandlers = useMemo(
    () => ({
      dragend() {
        const marker = markerRef.current;
        if (marker != null) {
          const latLng = marker.getLatLng();
          setPinLat(latLng.lat);
          setPinLng(latLng.lng);
          handleReverseGeocode(latLng.lat, latLng.lng);
        }
      },
    }),
    [],
  );

  const handleMapClickSelect = (lat: number, lng: number) => {
    setPinLat(lat);
    setPinLng(lng);
    handleReverseGeocode(lat, lng);
  };

  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragRef = useRef<HTMLDivElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const processFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setErrorMsg("Please select a valid image file (PNG, JPG, JPEG).");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setImage(event.target.result as string);
        setErrorMsg(null);
      }
    };
    reader.readAsDataURL(file);
  };

  // Drag and Drop support
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  // Trigger snapshot report to API
  const handleSubmitReport = async () => {
    if (!image) return;
    setSubmitting(true);
    setErrorMsg(null);
    setSubmitProgress(10);

    // Dynamic, engaging loading stages
    const stages = [
      "Contacting AI Repair Assistant...",
      "Converting photograph payload...",
      "Invoking Google Gemini AI...",
      "Analyzing defects & hazard category...",
      "Checking area for duplicate reports...",
      "Estimating repairs & labor days...",
      "Finalizing repair ticket..."
    ];

    let currentStageIndex = 0;
    setSubmitStage(stages[0]);
    const interval = setInterval(() => {
      if (currentStageIndex < stages.length - 1) {
        currentStageIndex++;
        setSubmitStage(stages[currentStageIndex]);
      }
    }, 1800);

    // Dynamic progress bar incrementer
    const progressInterval = setInterval(() => {
      setSubmitProgress((prev) => {
        if (prev < 95) {
          // Progress speed slows down as it approaches 95%
          const increment = Math.max(0.4, (95 - prev) / 12);
          return Math.min(95, prev + increment);
        }
        return prev;
      });
    }, 150);

    try {
      const response = await createIssue(
        image, 
        pinLat || gps.lat, 
        pinLng || gps.lng, 
        customAddress || undefined, 
        customWard || undefined
      );
      clearInterval(interval);
      clearInterval(progressInterval);
      
      // Complete to 100% smoothly
      setSubmitProgress(100);
      setSubmitStage("Repairs registered successfully!");
      
      // Let the user visually process the 100% success state
      await new Promise((resolve) => setTimeout(resolve, 800));
      
      refetch(); // Reload global list

      if ("merged" in response && response.merged) {
        setIsMerged(true);
        setCreatedIssue(response.issue);
      } else {
        setIsMerged(false);
        setCreatedIssue(response);
      }
      setIsSuccess(true);
    } catch (err: any) {
      clearInterval(interval);
      clearInterval(progressInterval);
      console.error("Failed to post report:", err);
      setErrorMsg(err.message || "Municipal server was unable to parse report. Check connections.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div id="report-view" className="max-w-2xl mx-auto px-4 py-8 text-[var(--text-primary)] pb-24">
      {/* SUCCESS CARD */}
      {isSuccess && createdIssue ? (
        <div className="bg-[var(--bg-surface)] border border-[var(--border)] rounded-[var(--radius-lg)] p-6 md:p-8 text-center space-y-6 shadow-md animate-in fade-in duration-200">
          <div className="mx-auto w-16 h-16 rounded-full bg-green-50 dark:bg-green-950/20 text-[var(--low)] flex items-center justify-center border border-[color:var(--low)]/20 shadow-sm">
            {isMerged ? <Merge className="w-8 h-8" /> : <CheckCircle2 className="w-8 h-8" />}
          </div>

          <div className="space-y-2">
            <h1 className="font-heading font-extrabold text-2xl tracking-tight">
              {isMerged ? "Linked with Existing Hazard!" : "Civic Issue Reported!"}
            </h1>
            <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
              {isMerged 
                ? `Our Gemini AI cross-referenced reports and merged your photo with Ticket #${createdIssue.id} nearby. Your witness verification has been appended.`
                : `Ticket #${createdIssue.id} has been created and logged onto the live GPS maps. Nearby citizens can now witness and validate this issue.`}
            </p>
          </div>

          <div className="p-4 bg-[var(--bg-primary)] border border-[var(--border)] rounded-[var(--radius)] max-w-md mx-auto text-left space-y-3">
            <p className="font-heading font-bold text-xs text-[var(--text-secondary)] uppercase tracking-wider">AI Classification Report</p>
            <div>
              <p className="text-xs text-[var(--text-muted)]">Title</p>
              <p className="text-sm font-semibold">{createdIssue.title}</p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-[var(--text-muted)]">Category</p>
                <p className="text-sm font-semibold uppercase">{createdIssue.category}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--text-muted)]">Severity</p>
                <p className="text-sm font-semibold uppercase text-rose-500">{createdIssue.severity}</p>
              </div>
            </div>
            <div>
              <p className="text-xs text-[var(--text-muted)]">Assigned Sector</p>
              <p className="text-sm font-semibold">{createdIssue.location.ward}</p>
            </div>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={() => navigate("/dashboard")}
              className="px-5 py-2.5 bg-[var(--brand)] text-white text-sm font-semibold rounded-[var(--radius)] hover:bg-[var(--brand-dark)] transition-colors cursor-pointer"
            >
              Return to Map Dashboard
            </button>
            <button
              onClick={() => {
                setImage(null);
                setIsSuccess(false);
                setIsMerged(false);
                setCreatedIssue(null);
              }}
              className="px-5 py-2.5 border border-[var(--border)] rounded-[var(--radius)] text-sm font-semibold hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
            >
              Report Another Issue
            </button>
          </div>
        </div>
      ) : (
        /* CORE REPORT COMPOSER */
        <div className="space-y-6">
          <div className="space-y-2">
            <h1 className="font-heading font-extrabold text-2xl sm:text-3xl tracking-tight">
              Submit <span className="text-[var(--brand)]">Civic Photograph</span>
            </h1>
            <p className="text-sm text-[var(--text-secondary)]">
              No long forms. Simply drop an image of the physical hazard. GPS coordinates and classification details will be derived automatically.
            </p>
          </div>

          {/* DRAG AND DROP ZONE */}
          {!image ? (
            <div
              id="upload-dropzone"
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className="bento-card border-2 border-dashed border-[var(--border)] hover:border-[var(--brand)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)]/30 p-12 text-center cursor-pointer flex flex-col items-center justify-center min-h-[300px]"
            >
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="image/*"
                className="hidden"
              />
              <div className="w-14 h-14 rounded-full bg-[var(--brand-light)] text-[var(--brand)] flex items-center justify-center mb-4 border border-[color:var(--brand)]/10">
                <Camera className="w-7 h-7" />
              </div>
              <p className="font-heading font-bold text-base text-[var(--text-primary)]">
                Click to snap photo, or drag files
              </p>
              <p className="text-xs text-[var(--text-muted)] mt-1.5 max-w-sm">
                Supports real smartphone photographs of potholes, broken streetlights, trash heaps, or eroded footpaths.
              </p>
            </div>
          ) : (
            /* PREVIEW AND ACTIONS */
            <div className="space-y-4">
              <div className="relative rounded-[var(--radius-lg)] overflow-hidden border border-[var(--border)] bg-black h-72 sm:h-96">
                <img
                  src={image}
                  alt="Citizen upload preview"
                  className="w-full h-full object-contain"
                  referrerPolicy="no-referrer"
                />
                <button
                  onClick={() => setImage(null)}
                  className="absolute top-4 right-4 p-2 bg-black/60 hover:bg-black/80 text-white rounded-full transition-colors cursor-pointer"
                  aria-label="Remove image"
                >
                  ✕
                </button>
              </div>

              {/* INTERACTIVE GEOLOCATION MAP */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[var(--brand)] animate-bounce" />
                  Hazard Location Map (Drag pin or click map)
                </label>
                
                <div className="h-60 sm:h-72 w-full rounded-[var(--radius-lg)] border border-[var(--border)] overflow-hidden shadow-xs relative z-20">
                  <MapContainer
                    center={[gps.lat, gps.lng]}
                    zoom={15}
                    scrollWheelZoom={true}
                    style={{ width: "100%", height: "100%" }}
                  >
                    <TileLayer
                      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                    
                    <RecenterMap lat={gps.lat} lng={gps.lng} />
                    <MapEventsHandler onLocationSelect={handleMapClickSelect} />

                    {pinLat && pinLng && (
                      <Marker
                        position={[pinLat, pinLng]}
                        draggable={true}
                        eventHandlers={eventHandlers}
                        ref={markerRef}
                        icon={reportMarkerIcon}
                      />
                    )}
                  </MapContainer>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  {/* Address Override */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                      Address Details
                    </label>
                    <input
                      type="text"
                      value={customAddress}
                      onChange={(e) => setCustomAddress(e.target.value)}
                      className="w-full px-3 py-2 bg-[var(--bg-surface)] border border-[var(--border)] hover:border-[var(--brand)]/50 focus:border-[var(--brand)] outline-none rounded-[var(--radius)] text-xs font-semibold transition-all shadow-2xs"
                      placeholder={geocoding ? "Geocoding..." : "Enter location address..."}
                    />
                  </div>

                  {/* Ward Override */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                      Assigned Ward / Sector
                    </label>
                    <input
                      type="text"
                      value={customWard}
                      onChange={(e) => setCustomWard(e.target.value)}
                      className="w-full px-3 py-2 bg-[var(--bg-surface)] border border-[var(--border)] hover:border-[var(--brand)]/50 focus:border-[var(--brand)] outline-none rounded-[var(--radius)] text-xs font-semibold transition-all shadow-2xs"
                      placeholder={geocoding ? "Geocoding..." : "Enter ward name..."}
                    />
                  </div>
                </div>

                <p className="text-[10px] text-[var(--text-muted)] leading-relaxed italic">
                  * Verify and fine-tune your location on the map to avoid incorrect address matching. You can type manual corrections directly into the fields above.
                </p>
              </div>

              {errorMsg && (
                <div className="p-3.5 bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 border border-rose-200/50 rounded-[var(--radius)] flex gap-2.5 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* TRIGGER COMPILATION */}
              <button
                id="btn-upload-issue"
                onClick={handleSubmitReport}
                disabled={submitting}
                className="w-full py-3.5 bg-[var(--brand)] text-white hover:bg-[var(--brand-dark)] text-sm font-semibold rounded-[var(--radius)] flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer active:scale-99 disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4.5 h-4.5 animate-spin" />
                    <span>Analyzing Image...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4.5 h-4.5" />
                    <span>Upload & Request Repairs</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* AI RUNTIME PROGRESS LOADER SCREEN */}
          {submitting && (
            <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex flex-col items-center justify-center p-6 z-50">
              <div className="bg-[var(--bg-surface)] border border-[var(--border)] rounded-[var(--radius-lg)] p-8 max-w-md w-full text-center space-y-6 shadow-2xl animate-in zoom-in duration-200">
                <div className="relative flex justify-center">
                  <div className="w-16 h-16 rounded-full bg-[var(--brand-light)] border border-[color:var(--brand)]/10 animate-pulse flex items-center justify-center text-[var(--brand)]">
                    <Sparkles className="w-8 h-8 animate-spin" style={{ animationDuration: "3s" }} />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <h3 className="font-heading font-extrabold text-base sm:text-lg">Google Gemini Analyzing Snap</h3>
                  <p className="text-xs font-semibold text-[var(--brand)] tracking-wide uppercase">{submitStage}</p>
                </div>

                <div className="space-y-1">
                  <div className="w-full bg-[var(--bg-subtle)] h-2 rounded-full overflow-hidden relative">
                    <div 
                      className="bg-[var(--brand)] h-full transition-all duration-300 ease-out rounded-full" 
                      style={{ width: `${submitProgress}%` }}
                    />
                  </div>
                  <div className="flex justify-end">
                    <span className="text-[10px] font-mono font-bold text-[var(--text-muted)]">
                      {Math.round(submitProgress)}%
                    </span>
                  </div>
                </div>

                <p className="text-[10px] text-[var(--text-muted)] leading-relaxed">
                  CivicEye uses advanced AI models to scan physical defects without manual forms, avoiding corrupt or erroneous reporting data.
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
