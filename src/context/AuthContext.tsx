import React, { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, signOut, signInWithEmailAndPassword, createUserWithEmailAndPassword, User as FirebaseUser } from "firebase/auth";
import { auth } from "../lib/firebase";
import { User as UserProfile } from "../lib/types";
import { setupUser } from "../lib/api";

const ADMIN_AVATAR = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23000000" /><g transform="translate(50, 32) scale(0.95)"><circle cx="0" cy="0" r="14" fill="%23ea580c" /><circle cx="0" cy="0" r="11" fill="%23ffffff" /><circle cx="0" cy="0" r="9.5" fill="%23ea580c" /><path d="M-6 -2.5 L6 -2.5 Q6 2 4 3 L-4 3 Q-6 2 -6 -2.5 Z" fill="%23ffffff" /><ellipse cx="-2.2" cy="0.2" rx="1.5" ry="0.8" fill="%23000000" /><ellipse cx="2.2" cy="0.2" rx="1.5" ry="0.8" fill="%23000000" /><path d="M-4 -1.5 L-1 -1" stroke="%23ea580c" stroke-width="0.7" /><path d="M4 -1.5 L1 -1" stroke="%23ea580c" stroke-width="0.7" /></g><text x="50" y="58" text-anchor="middle" font-family="'Inter', sans-serif" font-weight="800" font-size="7" fill="%23ffffff" letter-spacing="0.2">codingninjas</text><rect x="18" y="64" width="64" height="2" fill="%231c1917" /><text x="50" y="80" text-anchor="middle" font-family="'Space Grotesk', 'Inter', sans-serif" font-weight="900" font-size="11" fill="%23ffffff" letter-spacing="0.5"><tspan fill="%23ffffff">10X</tspan> <tspan fill="%23ea580c">CLUB</tspan></text></svg>`;

const CITIZEN_AVATAR = "https://images.unsplash.com/photo-1624561172888-ac93c696e10c?w=400&h=400&fit=crop";

interface AuthContextType {
  user: FirebaseUser | null;
  userProfile: UserProfile | null;
  loading: boolean;
  loginAsDemo: (role: "citizen" | "admin") => Promise<void>;
  registerWithEmail: (
    email: string,
    password: string,
    name: string,
    phone: string,
    aadhaar: string,
    lat: number,
    lng: number,
    assignedWard: string
  ) => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if there is an active demo session stored in local storage
    const savedDemoRole = localStorage.getItem("civiceye_demo_role");
    if (savedDemoRole) {
      if (savedDemoRole === "custom_mock") {
        const email = localStorage.getItem("civiceye_custom_email");
        const mockUsers = JSON.parse(localStorage.getItem("civiceye_mock_users") || "{}");
        const savedUser = mockUsers[email || ""];
        if (savedUser) {
          setUserProfile(savedUser.profile);
          setUser({
            uid: savedUser.profile.uid,
            email: savedUser.profile.email,
            displayName: savedUser.profile.name,
            photoURL: savedUser.profile.photoURL,
          } as any);
          setLoading(false);
          return;
        }
      } else {
        const isAdmin = savedDemoRole === "admin";
        setUserProfile({
          uid: isAdmin ? "vibe2ship-admin-999" : "demo-citizen-111",
          name: isAdmin ? "Ward Administrator (Vibe2Ship)" : "Abdul Mazar",
          email: isAdmin ? "vibe2shipadmin@gmail.com" : "abdul@gmail.com",
          photoURL: isAdmin ? ADMIN_AVATAR : CITIZEN_AVATAR,
          aadhaarMock: isAdmin ? "9012-3456-7890" : "1234-5678-9012",
          location: { lat: 12.9716, lng: 77.5946 },
          assignedWard: isAdmin ? "Ward 101, Mumbai South" : "Ward 42, Bengaluru North",
          trustScore: isAdmin ? 100 : 10,
          reportsToday: 0,
          lastReportDate: new Date().toISOString(),
          role: isAdmin ? "admin" : "citizen",
          createdAt: new Date().toISOString()
        });
        setUser({
          uid: isAdmin ? "vibe2ship-admin-999" : "demo-citizen-111",
          email: isAdmin ? "vibe2shipadmin@gmail.com" : "abdul@gmail.com",
          displayName: isAdmin ? "Ward Administrator (Vibe2Ship)" : "Abdul Mazar",
          photoURL: isAdmin ? ADMIN_AVATAR : CITIZEN_AVATAR,
        } as any);
        setLoading(false);
        return;
      }
    }

    // Standard Real Firebase authentication listener
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      try {
        if (firebaseUser) {
          setUser(firebaseUser);
          // Set up or fetch user profile on backend
          const profile = await setupUser(12.9716, 77.5946); // Default location, updated later
          setUserProfile(profile);
        } else {
          setUser(null);
          setUserProfile(null);
        }
      } catch (err) {
        console.error("Auth session sync failure:", err);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const loginAsDemo = async (role: "citizen" | "admin") => {
    setLoading(true);
    localStorage.setItem("civiceye_demo_role", role);
    const isAdmin = role === "admin";
    
    // Simulate slight lag for realistic loader
    await new Promise(resolve => setTimeout(resolve, 800));

    const mockProfile: UserProfile = {
      uid: isAdmin ? "demo-admin-999" : "demo-citizen-111",
      name: isAdmin ? "Ward Administrator" : "Abdul Mazar",
      email: isAdmin ? "admin@civiceye.gov.in" : "abdul@gmail.com",
      photoURL: isAdmin ? ADMIN_AVATAR : CITIZEN_AVATAR,
      aadhaarMock: isAdmin ? "9012-3456-7890" : "1234-5678-9012",
      location: { lat: 12.9716, lng: 77.5946 },
      assignedWard: isAdmin ? "Ward 101, Mumbai South" : "Ward 42, Bengaluru North",
      trustScore: isAdmin ? 100 : 14,
      reportsToday: 0,
      lastReportDate: new Date().toISOString(),
      role: isAdmin ? "admin" : "citizen",
      createdAt: new Date().toISOString()
    };

    setUser({
      uid: mockProfile.uid,
      email: mockProfile.email,
      displayName: mockProfile.name,
      photoURL: mockProfile.photoURL,
    } as any);
    setUserProfile(mockProfile);
    setLoading(false);
  };

  const registerWithEmail = async (
    email: string,
    password: string,
    name: string,
    phone: string,
    aadhaar: string,
    lat: number,
    lng: number,
    assignedWard: string
  ) => {
    setLoading(true);
    const isMockApiKey = !auth.app.options.apiKey || auth.app.options.apiKey.includes("mock");
    
    if (isMockApiKey) {
      await new Promise(resolve => setTimeout(resolve, 1000));
      const mockUsers = JSON.parse(localStorage.getItem("civiceye_mock_users") || "{}");
      const uid = `mock-user-${Date.now()}`;
      
      const newMockProfile: UserProfile = {
        uid,
        name,
        email,
        phone,
        photoURL: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&h=100&fit=crop",
        aadhaarMock: aadhaar,
        location: { lat, lng },
        assignedWard,
        trustScore: 10,
        reportsToday: 0,
        lastReportDate: new Date().toISOString(),
        role: "citizen",
        createdAt: new Date().toISOString()
      };
      
      mockUsers[email] = {
        password,
        profile: newMockProfile
      };
      localStorage.setItem("civiceye_mock_users", JSON.stringify(mockUsers));
      
      localStorage.setItem("civiceye_demo_role", "custom_mock");
      localStorage.setItem("civiceye_custom_email", email);
      
      setUser({
        uid,
        email,
        displayName: name,
        photoURL: newMockProfile.photoURL,
      } as any);
      setUserProfile(newMockProfile);
      setLoading(false);
      return;
    }

    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const firebaseUser = userCredential.user;
      
      const profile = await setupUser(lat, lng, name, phone, aadhaar, assignedWard);
      setUser(firebaseUser);
      setUserProfile(profile);
    } catch (err: any) {
      console.error("Firebase registration failed, trying local fallback:", err);
      
      const mockUsers = JSON.parse(localStorage.getItem("civiceye_mock_users") || "{}");
      const uid = `mock-user-${Date.now()}`;
      const newMockProfile: UserProfile = {
        uid,
        name,
        email,
        phone,
        photoURL: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&h=100&fit=crop",
        aadhaarMock: aadhaar,
        location: { lat, lng },
        assignedWard,
        trustScore: 10,
        reportsToday: 0,
        lastReportDate: new Date().toISOString(),
        role: "citizen",
        createdAt: new Date().toISOString()
      };
      mockUsers[email] = { password, profile: newMockProfile };
      localStorage.setItem("civiceye_mock_users", JSON.stringify(mockUsers));
      localStorage.setItem("civiceye_demo_role", "custom_mock");
      localStorage.setItem("civiceye_custom_email", email);
      setUser({ uid, email, displayName: name, photoURL: newMockProfile.photoURL } as any);
      setUserProfile(newMockProfile);
    } finally {
      setLoading(false);
    }
  };

  const loginWithEmail = async (email: string, password: string) => {
    setLoading(true);

    // Intercept specific admin credentials requested by the user
    if (email === "vibe2shipadmin@gmail.com" && password === "password123") {
      await new Promise(resolve => setTimeout(resolve, 800));
      localStorage.setItem("civiceye_demo_role", "admin");
      
      const mockProfile: UserProfile = {
        uid: "vibe2ship-admin-999",
        name: "Ward Administrator (Vibe2Ship)",
        email: "vibe2shipadmin@gmail.com",
        photoURL: "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=100&h=100&fit=crop",
        aadhaarMock: "9012-3456-7890",
        location: { lat: 12.9716, lng: 77.5946 },
        assignedWard: "Ward 101, Mumbai South",
        trustScore: 100,
        reportsToday: 0,
        lastReportDate: new Date().toISOString(),
        role: "admin",
        createdAt: new Date().toISOString()
      };

      setUser({
        uid: mockProfile.uid,
        email: mockProfile.email,
        displayName: mockProfile.name,
        photoURL: mockProfile.photoURL,
      } as any);
      setUserProfile(mockProfile);
      setLoading(false);
      return;
    }

    const isMockApiKey = !auth.app.options.apiKey || auth.app.options.apiKey.includes("mock");

    if (isMockApiKey) {
      await new Promise(resolve => setTimeout(resolve, 800));
      const mockUsers = JSON.parse(localStorage.getItem("civiceye_mock_users") || "{}");
      const savedUser = mockUsers[email];
      
      if (savedUser && savedUser.password === password) {
        localStorage.setItem("civiceye_demo_role", "custom_mock");
        localStorage.setItem("civiceye_custom_email", email);
        
        setUser({
          uid: savedUser.profile.uid,
          email: savedUser.profile.email,
          displayName: savedUser.profile.name,
          photoURL: savedUser.profile.photoURL,
        } as any);
        setUserProfile(savedUser.profile);
        setLoading(false);
        return;
      } else {
        setLoading(false);
        throw new Error("Invalid email or password");
      }
    }

    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const firebaseUser = userCredential.user;
      
      const profile = await setupUser(12.9716, 77.5946);
      setUser(firebaseUser);
      setUserProfile(profile);
    } catch (err: any) {
      console.warn("Firebase sign-in failed, trying local fallback:", err.message);
      
      const mockUsers = JSON.parse(localStorage.getItem("civiceye_mock_users") || "{}");
      const savedUser = mockUsers[email];
      if (savedUser && savedUser.password === password) {
        localStorage.setItem("civiceye_demo_role", "custom_mock");
        localStorage.setItem("civiceye_custom_email", email);
        setUser({
          uid: savedUser.profile.uid,
          email: savedUser.profile.email,
          displayName: savedUser.profile.name,
          photoURL: savedUser.profile.photoURL,
        } as any);
        setUserProfile(savedUser.profile);
      } else {
        throw new Error(err.message || "Invalid credentials");
      }
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLoading(true);
    localStorage.removeItem("civiceye_demo_role");
    localStorage.removeItem("civiceye_custom_email");
    await signOut(auth).catch(() => {});
    setUser(null);
    setUserProfile(null);
    setLoading(false);
  };

  return (
    <AuthContext.Provider value={{ user, userProfile, loading, loginAsDemo, registerWithEmail, loginWithEmail, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuthContext = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuthContext must be used within an AuthProvider");
  }
  return context;
};
