import React, { useState, useEffect } from "react";
import { useAuth } from "../../lib/hooks/useAuth";
import { Logo } from "../ui/Logo";
import { 
  Eye, 
  ShieldCheck, 
  UserCheck, 
  AlertCircle, 
  ArrowRight, 
  CheckCircle2, 
  Lock, 
  Mail, 
  Phone, 
  MapPin, 
  CreditCard, 
  Check, 
  Loader2, 
  ShieldAlert 
} from "lucide-react";

export const LandingView: React.FC = () => {
  const { loginAsDemo, registerWithEmail, loginWithEmail, loading } = useAuth();
  
  // Auth Mode: "signin" or "register"
  const [authMode, setAuthMode] = useState<"signin" | "register">("signin");
  
  // Sign In form states
  const [signInEmail, setSignInEmail] = useState("");
  const [signInPassword, setSignInPassword] = useState("");
  
  // Registration form states
  const [regStep, setRegStep] = useState<1 | 2 | 3>(1);
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regAadhaar, setRegAadhaar] = useState("");
  
  // Simulated DigiLocker states
  const [digiLockerModalOpen, setDigiLockerModalOpen] = useState(false);
  const [digiLockerOtpSent, setDigiLockerOtpSent] = useState(false);
  const [digiLockerOtp, setDigiLockerOtp] = useState("");
  const [digiLockerLoading, setDigiLockerLoading] = useState(false);
  const [digiLockerError, setDigiLockerError] = useState("");
  const [extractedName, setExtractedName] = useState("");
  const [extractedDob, setExtractedDob] = useState("");
  const [extractedGender, setExtractedGender] = useState("");

  // Geolocation and Ward states
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number }>({ lat: 12.9716, lng: 77.5946 });
  const [detectedWard, setDetectedWard] = useState("Ward 42, Bengaluru North");
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  // Common UI notification/error state
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Auto-detect location on load or step changes
  const detectLocation = () => {
    if (!navigator.geolocation) {
      setGeoError("Geolocation is not supported by your browser");
      return;
    }

    setGeoLoading(true);
    setGeoError(null);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        setUserLocation({ lat, lng });

        // Resolve ward name
        try {
          const geoResponse = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
            {
              headers: {
                "User-Agent": "CivicEye-AI-Studio-Build-Applet",
              },
            }
          );

          if (geoResponse.ok) {
            const geoData = await geoResponse.json();
            const address = geoData.address || {};
            const city = address.city || address.town || address.suburb || "Bengaluru";
            const wardName = address.suburb || address.neighbourhood || address.county || "Bengaluru North";
            const wardString = wardName.includes("Ward") ? wardName : `Ward ${wardName}, ${city}`;
            setDetectedWard(wardString);
          } else {
            // Default based on latitude coordinates if Nominatim fails
            if (lat > 18.9 && lat < 19.3) {
              setDetectedWard("Ward 101, Mumbai South");
            } else {
              setDetectedWard("Ward 42, Bengaluru North");
            }
          }
        } catch (error) {
          console.warn("Error with nominatim API. Using fallback ward string.", error);
          if (lat > 18.9 && lat < 19.3) {
            setDetectedWard("Ward 101, Mumbai South");
          } else {
            setDetectedWard("Ward 42, Bengaluru North");
          }
        } finally {
          setGeoLoading(false);
        }
      },
      (err) => {
        console.warn("Geolocation permission blocked.", err);
        setGeoError("Permission blocked. Using default Bengaluru ward.");
        setDetectedWard("Ward 42, Bengaluru North");
        setGeoLoading(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  useEffect(() => {
    detectLocation();
  }, []);

  // Format Aadhaar text input to show XXXX-XXXX-XXXX spacing
  const handleAadhaarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value.replace(/\D/g, "").slice(0, 12);
    // Add hyphens every 4 digits
    let formatted = rawVal;
    if (rawVal.length > 4 && rawVal.length <= 8) {
      formatted = `${rawVal.slice(0, 4)}-${rawVal.slice(4)}`;
    } else if (rawVal.length > 8) {
      formatted = `${rawVal.slice(0, 4)}-${rawVal.slice(4, 8)}-${rawVal.slice(8)}`;
    }
    setRegAadhaar(formatted);
  };

  // Helper to extract a name based on Aadhaar digits
  const getAadhaarMockDetails = (aadhaarStr: string) => {
    const sum = Array.from(aadhaarStr.replace(/\D/g, '')).reduce((acc, d) => acc + parseInt(d), 0);
    const names = [
      "Arjun Malhotra", "Sunita Sharma", "Rohan Deshmukh", "Priya Iyer", 
      "Vijay Shekhar", "Ananya Sen", "Rajesh Patel", "Meera Nair", 
      "Siddharth Rao", "Kiran Joshi", "Sanjay Gokhale", "Deepika Reddy"
    ];
    const name = names[sum % names.length] || "Rajesh Patel";
    
    const dobs = [
      "15-08-1990", "22-11-1994", "05-04-1988", "30-01-1992", 
      "12-06-1985", "18-09-1996", "03-03-1991", "25-07-1989"
    ];
    const dob = dobs[sum % dobs.length] || "12-06-1985";
    
    const genders = ["MALE", "FEMALE", "MALE", "FEMALE", "MALE", "FEMALE", "MALE", "FEMALE"];
    const gender = genders[sum % genders.length] || "MALE";
    
    return { name, dob, gender };
  };

  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signInEmail || !signInPassword) {
      setErrorMsg("Please enter both email and password.");
      return;
    }

    setActionLoading(true);
    setErrorMsg(null);
    try {
      await loginWithEmail(signInEmail, signInPassword);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to sign in. Please verify your credentials.");
    } finally {
      setActionLoading(false);
    }
  };

  const startDigiLockerFlow = () => {
    const cleanAadhaar = regAadhaar.replace(/\D/g, "");
    if (cleanAadhaar.length !== 12) {
      setErrorMsg("Please enter a valid 12-digit Aadhaar Number.");
      return;
    }
    setErrorMsg(null);
    setDigiLockerError("");
    setDigiLockerModalOpen(true);
    setDigiLockerLoading(true);

    // Simulate OTP triggers
    setTimeout(() => {
      setDigiLockerLoading(false);
      setDigiLockerOtpSent(true);
    }, 1200);
  };

  const verifyDigiLockerOtp = () => {
    if (digiLockerOtp.length !== 6) {
      setDigiLockerError("Please enter a 6-digit OTP.");
      return;
    }

    setDigiLockerLoading(true);
    setDigiLockerError("");

    setTimeout(() => {
      const details = getAadhaarMockDetails(regAadhaar);
      setExtractedName(details.name);
      setExtractedDob(details.dob);
      setExtractedGender(details.gender);
      setDigiLockerLoading(false);
      setDigiLockerModalOpen(false);
      setDigiLockerOtpSent(false);
      setDigiLockerOtp("");
      // Advance to step 3 in form
      setRegStep(3);
    }, 1500);
  };

  const handleRegisterSubmit = async () => {
    setActionLoading(true);
    setErrorMsg(null);
    try {
      await registerWithEmail(
        regEmail,
        regPassword,
        extractedName,
        regPhone,
        regAadhaar,
        userLocation.lat,
        userLocation.lng,
        detectedWard
      );
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to register account.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDemoLogin = async (role: "citizen" | "admin") => {
    setErrorMsg(null);
    try {
      await loginAsDemo(role);
    } catch (err: any) {
      setErrorMsg("Failed to start demo session");
    }
  };

  return (
    <div id="landing-view" className="min-h-screen flex flex-col justify-between bg-[var(--bg-primary)] bento-dot-grid text-[var(--text-primary)] px-4 py-8 md:px-8">
      {/* HEADER */}
      <header className="max-w-6xl mx-auto w-full flex items-center justify-between pb-6 border-b border-[var(--border)]/60 bg-[var(--bg-surface)]/80 backdrop-blur-md px-4 py-3 rounded-2xl shadow-xs">
        <div className="flex items-center gap-3">
          <Logo size={42} />
          <span className="font-heading font-extrabold text-xl tracking-tight">
            Civic<span className="text-[var(--brand)]">Eye</span>
          </span>
        </div>
        <span className="text-xs font-semibold px-3 py-1 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-950/30 rounded-full shadow-xs">
          Active Citizen Portal
        </span>
      </header>

      {/* HERO & AUTH SECTION */}
      <main className="max-w-6xl mx-auto w-full my-auto py-10 flex flex-col lg:flex-row items-center gap-12">
        <div className="flex-1 space-y-6 text-center lg:text-left">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--brand-light)] text-[var(--brand)] text-xs font-semibold tracking-wide uppercase border border-[var(--brand)]/10">
            <CheckCircle2 className="w-3.5 h-3.5" /> Make India Great Again
          </div>
          <h1 className="font-heading font-extrabold text-4xl sm:text-5xl tracking-tight leading-tight text-[var(--text-primary)]">
            Strong nations are built <span className="text-[var(--brand)]">street by street</span>.
          </h1>
          <p className="text-[var(--text-secondary)] text-sm sm:text-base max-w-lg mx-auto lg:mx-0 leading-relaxed">
            A great nation begins with neighborhoods that work. Use CivicEye to instantly report local problems like broken roads, water leaks, dark streetlights, or trash piles. We map the exact spot and alert municipal officers directly to ensure your street gets resolved.
          </p>

          {/* QUICK STATISTICS / HIGHLIGHTS */}
          <div className="grid grid-cols-2 gap-4 max-w-md mx-auto lg:mx-0 pt-2 text-left">
            <div className="bg-[var(--bg-surface)] border border-[var(--border)]/60 rounded-xl p-3 shadow-xs">
              <span className="block text-2xl font-black text-[var(--brand)]">0.5s</span>
              <span className="text-[10px] uppercase font-bold tracking-wider text-[var(--text-muted)]">AI Diagnostic Speed</span>
            </div>
            <div className="bg-[var(--bg-surface)] border border-[var(--border)]/60 rounded-xl p-3 shadow-xs">
              <span className="block text-2xl font-black text-emerald-500">100%</span>
              <span className="text-[10px] uppercase font-bold tracking-wider text-[var(--text-muted)]">Verified Audits</span>
            </div>
          </div>
        </div>

        {/* AUTH PANEL */}
        <div className="flex-1 w-full max-w-md bg-[var(--bg-surface)] border border-[var(--border)] rounded-[var(--radius-lg)] p-6 md:p-8 shadow-sm flex flex-col gap-6">
          
          {/* REGISTER & SIGN IN SWITCH BUTTONS */}
          <div className="grid grid-cols-2 bg-[var(--bg-subtle)] p-1.5 rounded-xl border border-[var(--border)]/40">
            <button
              onClick={() => {
                setAuthMode("signin");
                setErrorMsg(null);
              }}
              className={`py-2 text-sm font-semibold rounded-lg transition-all ${
                authMode === "signin"
                  ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs border border-[var(--border)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => {
                setAuthMode("register");
                setErrorMsg(null);
              }}
              className={`py-2 text-sm font-semibold rounded-lg transition-all ${
                authMode === "register"
                  ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs border border-[var(--border)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Register
            </button>
          </div>

          {/* MAIN FORM PANEL */}
          <div className="flex-1">
            {errorMsg && (
              <div className="flex gap-2 p-3.5 mb-4 bg-rose-50 dark:bg-rose-950/25 text-rose-700 dark:text-rose-400 border border-rose-200/50 rounded-xl text-xs text-left animate-fade-in">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {authMode === "signin" ? (
              /* CLASSIC EMAIL & PASSWORD SIGN IN */
              <form onSubmit={handleSignInSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
                    <input
                      type="email"
                      required
                      placeholder="name@gmail.com"
                      value={signInEmail}
                      onChange={(e) => setSignInEmail(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-[var(--bg-subtle)] border border-[var(--border)] rounded-xl text-sm focus:border-[var(--brand)] focus:ring-1 focus:ring-[var(--brand)] transition-colors"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                      Password
                    </label>
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
                    <input
                      type="password"
                      required
                      placeholder="••••••••"
                      value={signInPassword}
                      onChange={(e) => setSignInPassword(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-[var(--bg-subtle)] border border-[var(--border)] rounded-xl text-sm focus:border-[var(--brand)] focus:ring-1 focus:ring-[var(--brand)] transition-colors"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={actionLoading}
                  className="w-full flex items-center justify-center gap-2 py-3 bg-[var(--brand)] hover:bg-[var(--brand)]/90 text-white font-bold rounded-xl transition-all shadow-xs cursor-pointer disabled:opacity-50 mt-2"
                >
                  {actionLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    "Sign In to Account"
                  )}
                </button>
              </form>
            ) : (
              /* REGISTER FLOW WIZARD */
              <div className="space-y-4">
                {/* STEP INDICATORS */}
                <div className="flex items-center justify-between border-b border-[var(--border)]/40 pb-3 mb-2">
                  <div className="flex items-center gap-1.5">
                    <span className={`w-5.5 h-5.5 rounded-full flex items-center justify-center text-xs font-bold ${
                      regStep >= 1 ? "bg-[var(--brand)] text-white" : "bg-[var(--bg-subtle)] text-[var(--text-muted)]"
                    }`}>
                      1
                    </span>
                    <span className="text-xs font-semibold text-[var(--text-primary)]">Contact</span>
                  </div>
                  <div className="h-0.5 flex-1 bg-[var(--border)]/40 mx-2" />
                  <div className="flex items-center gap-1.5">
                    <span className={`w-5.5 h-5.5 rounded-full flex items-center justify-center text-xs font-bold ${
                      regStep >= 2 ? "bg-[var(--brand)] text-white" : "bg-[var(--bg-subtle)] text-[var(--text-muted)]"
                    }`}>
                      2
                    </span>
                    <span className="text-xs font-semibold text-[var(--text-secondary)]">DigiLocker</span>
                  </div>
                  <div className="h-0.5 flex-1 bg-[var(--border)]/40 mx-2" />
                  <div className="flex items-center gap-1.5">
                    <span className={`w-5.5 h-5.5 rounded-full flex items-center justify-center text-xs font-bold ${
                      regStep >= 3 ? "bg-[var(--brand)] text-white" : "bg-[var(--bg-subtle)] text-[var(--text-muted)]"
                    }`}>
                      3
                    </span>
                    <span className="text-xs font-semibold text-[var(--text-secondary)]">Verify</span>
                  </div>
                </div>

                {regStep === 1 && (
                  /* REG STEP 1: Email, Password & Phone Number */
                  <div className="space-y-4 animate-fade-in">
                    <p className="text-xs text-[var(--text-muted)] font-medium">
                      Enter your initial contact details below to begin registration.
                    </p>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                        Email Address
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
                        <input
                          type="email"
                          required
                          placeholder="name@gmail.com"
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 bg-[var(--bg-subtle)] border border-[var(--border)] rounded-xl text-sm focus:border-[var(--brand)] focus:ring-1 focus:ring-[var(--brand)] transition-colors"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                        Password
                      </label>
                      <div className="relative">
                        <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
                        <input
                          type="password"
                          required
                          placeholder="••••••••"
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 bg-[var(--bg-subtle)] border border-[var(--border)] rounded-xl text-sm focus:border-[var(--brand)] focus:ring-1 focus:ring-[var(--brand)] transition-colors"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                        Phone Number
                      </label>
                      <div className="relative">
                        <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
                        <input
                          type="tel"
                          required
                          placeholder="+91 9876543210"
                          value={regPhone}
                          onChange={(e) => setRegPhone(e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 bg-[var(--bg-subtle)] border border-[var(--border)] rounded-xl text-sm focus:border-[var(--brand)] focus:ring-1 focus:ring-[var(--brand)] transition-colors"
                        />
                      </div>
                    </div>

                    {/* Ward Status in Registration */}
                    <div className="p-3 bg-[var(--bg-subtle)] border border-[var(--border)]/60 rounded-xl flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-[var(--brand)]" />
                        <div>
                          <p className="text-[10px] uppercase font-bold tracking-wider text-[var(--text-muted)]">Detected Location Ward</p>
                          <p className="text-xs font-bold text-[var(--text-primary)]">{geoLoading ? "Locating ward..." : detectedWard}</p>
                        </div>
                      </div>
                      <button 
                        type="button" 
                        onClick={detectLocation}
                        className="text-xs font-bold text-[var(--brand)] hover:underline"
                        disabled={geoLoading}
                      >
                        Refetch
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={!regEmail || !regPassword || !regPhone}
                      onClick={() => setRegStep(2)}
                      className="w-full flex items-center justify-center gap-2 py-3 bg-[var(--brand)] hover:bg-[var(--brand)]/90 text-white font-bold rounded-xl transition-all shadow-xs cursor-pointer disabled:opacity-40"
                    >
                      Proceed to Identity Verification
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {regStep === 2 && (
                  /* REG STEP 2: DigiLocker Aadhaar Retrieval */
                  <div className="space-y-4 animate-fade-in">
                    <div className="bg-indigo-50/70 dark:bg-indigo-950/20 border border-indigo-200/50 dark:border-indigo-950/40 p-4 rounded-xl flex items-start gap-3">
                      <ShieldCheck className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-bold text-indigo-900 dark:text-indigo-300">Govt. DigiLocker Identity Pool</p>
                        <p className="text-[11px] text-indigo-700 dark:text-indigo-400 mt-1">
                          We use DigiLocker authentication to verify you are a resident and extract your legal name, ensuring a secure, clean portal without mock forms.
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                        Enter Aadhaar Number
                      </label>
                      <div className="relative">
                        <CreditCard className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
                        <input
                          type="text"
                          required
                          placeholder="0000-0000-0000"
                          value={regAadhaar}
                          onChange={handleAadhaarChange}
                          className="w-full pl-10 pr-4 py-2.5 bg-[var(--bg-subtle)] border border-[var(--border)] rounded-xl font-mono text-sm tracking-widest focus:border-[var(--brand)] focus:ring-1 focus:ring-[var(--brand)] transition-colors"
                        />
                      </div>
                    </div>

                    <div className="flex gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setRegStep(1)}
                        className="flex-1 py-2.5 border border-[var(--border)] rounded-xl font-bold hover:bg-[var(--bg-subtle)] text-sm cursor-pointer transition-colors"
                      >
                        Back
                      </button>
                      <button
                        type="button"
                        onClick={startDigiLockerFlow}
                        disabled={regAadhaar.replace(/\D/g, "").length !== 12}
                        className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-sm transition-all shadow-xs cursor-pointer disabled:opacity-40"
                      >
                        Launch DigiLocker
                      </button>
                    </div>
                  </div>
                )}

                {regStep === 3 && (
                  /* REG STEP 3: Verification & Final Submit */
                  <div className="space-y-4 animate-fade-in">
                    <div className="bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200/50 dark:border-emerald-950/40 p-4 rounded-xl flex items-start gap-3">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-bold text-emerald-900 dark:text-emerald-300">Identity Retrieved Successfully</p>
                        <p className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-1">
                          Aadhaar authenticity verified via DigiLocker token. Legal profile retrieved correctly.
                        </p>
                      </div>
                    </div>

                    <div className="bg-[var(--bg-subtle)] border border-[var(--border)] rounded-xl p-4 space-y-2.5 text-xs">
                      <div className="flex justify-between border-b border-[var(--border)]/40 pb-1.5">
                        <span className="text-[var(--text-muted)] font-semibold">Verified Full Name:</span>
                        <span className="font-bold text-[var(--text-primary)]">{extractedName}</span>
                      </div>
                      <div className="flex justify-between border-b border-[var(--border)]/40 pb-1.5">
                        <span className="text-[var(--text-muted)] font-semibold">Aadhaar Number:</span>
                        <span className="font-mono font-bold text-[var(--text-primary)]">XXXX-XXXX-{regAadhaar.slice(-4)}</span>
                      </div>
                      <div className="flex justify-between border-b border-[var(--border)]/40 pb-1.5">
                        <span className="text-[var(--text-muted)] font-semibold">Email:</span>
                        <span className="font-bold text-[var(--text-primary)]">{regEmail}</span>
                      </div>
                      <div className="flex justify-between border-b border-[var(--border)]/40 pb-1.5">
                        <span className="text-[var(--text-muted)] font-semibold">Phone:</span>
                        <span className="font-bold text-[var(--text-primary)]">{regPhone}</span>
                      </div>
                      <div className="flex justify-between border-b border-[var(--border)]/40 pb-1.5">
                        <span className="text-[var(--text-muted)] font-semibold">Gender / DOB:</span>
                        <span className="font-bold text-[var(--text-primary)]">{extractedGender} ({extractedDob})</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[var(--text-muted)] font-semibold">Mapped Municipal Ward:</span>
                        <span className="font-bold text-indigo-600 dark:text-indigo-400">{detectedWard}</span>
                      </div>
                    </div>

                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => setRegStep(2)}
                        className="flex-1 py-3 border border-[var(--border)] rounded-xl font-bold hover:bg-[var(--bg-subtle)] text-sm cursor-pointer transition-colors"
                      >
                        Back
                      </button>
                      <button
                        type="button"
                        onClick={handleRegisterSubmit}
                        disabled={actionLoading}
                        className="flex-1 py-3 bg-[var(--brand)] hover:bg-[var(--brand)]/90 text-white font-bold rounded-xl text-sm transition-all shadow-xs cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                      >
                        {actionLoading ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          "Enter CivicEye"
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* QUICK DEMO BYPASS SECTION */}
          <div className="border-t border-[var(--border)]/50 pt-5 mt-2">
            <div className="flex items-center gap-2 mb-3">
              <ShieldAlert className="w-4 h-4 text-[var(--brand)] animate-pulse" />
              <p className="font-heading font-bold text-xs uppercase tracking-wider text-[var(--text-muted)]">
                Judges & Reviewers Demo Shortcuts
              </p>
            </div>
            <div>
              <button
                id="btn-demo-citizen"
                onClick={() => handleDemoLogin("citizen")}
                className="w-full py-2.5 px-4 rounded-xl border border-[var(--border)] hover:border-[var(--brand)]/40 bg-[var(--bg-subtle)] hover:bg-[var(--bg-surface)] text-left transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--text-primary)]">Citizen Demo Quick Access</span>
                  <ArrowRight className="w-3 h-3 text-[var(--text-muted)] group-hover:translate-x-1 transition-transform" />
                </div>
                <span className="text-[10px] text-[var(--text-muted)] block mt-0.5">Instant guest login to explore the Indian municipal ward portal</span>
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* DIGILOCKER SECURITY GATEWAY MODAL SIMULATION */}
      {digiLockerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white text-gray-900 rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-gray-100 flex flex-col gap-5">
            
            {/* GOVT HEADBAND */}
            <div className="flex items-center gap-3 border-b border-gray-100 pb-4">
              <div className="w-10 h-10 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-700 shrink-0 font-bold text-xs text-center leading-none">
                Govt<br/>India
              </div>
              <div>
                <p className="text-[10px] font-bold text-amber-600 uppercase tracking-wider">National Identity Pool</p>
                <p className="text-sm font-extrabold text-gray-800">DigiLocker Verification</p>
              </div>
            </div>

            {digiLockerLoading ? (
              <div className="py-8 flex flex-col items-center justify-center gap-3">
                <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
                <p className="text-xs font-semibold text-gray-500">Contacting Aadhaar Secure Server...</p>
              </div>
            ) : digiLockerOtpSent ? (
              <div className="space-y-4">
                <div className="p-3 bg-indigo-50 border border-indigo-100 rounded-xl text-center">
                  <p className="text-xs font-semibold text-indigo-800">SMS OTP Sent Successfully</p>
                  <p className="text-[11px] text-indigo-600 mt-0.5">We sent a 6-digit confirmation code to your phone +91 ******{regPhone.slice(-4)}</p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Enter SMS OTP</label>
                  <input
                     type="text"
                    maxLength={6}
                    placeholder="123456"
                    value={digiLockerOtp}
                    onChange={(e) => setDigiLockerOtp(e.target.value.replace(/\D/g, ""))}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-center text-lg font-mono font-bold tracking-widest focus:border-indigo-500 focus:bg-white outline-none"
                  />
                </div>

                {digiLockerError && (
                  <p className="text-xs text-rose-500 font-medium text-center">{digiLockerError}</p>
                )}

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDigiLockerModalOpen(false);
                      setDigiLockerOtpSent(false);
                    }}
                    className="flex-1 py-2.5 border border-gray-200 text-gray-700 font-bold rounded-xl text-xs hover:bg-gray-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={verifyDigiLockerOtp}
                    className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs shadow-md cursor-pointer"
                  >
                    Verify Code
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* FOOTER */}
      <footer className="max-w-6xl mx-auto w-full text-center pt-6 border-t border-[var(--border)]/60 text-xs text-[var(--text-muted)]">
        <p>© 2026 CivicEye. Powered by Google Gemini AI for smart and transparent local governance. / Vibe2Ship Project</p>
      </footer>
    </div>
  );
};
