import { Request, Response, NextFunction } from "express";
import { adminAuth } from "../services/firebaseService";

export interface AuthenticatedRequest extends Request {
  user?: {
    uid: string;
    name?: string;
    email?: string;
    picture?: string;
    role: "citizen" | "admin";
  };
}

const ADMIN_AVATAR = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23000000" /><g transform="translate(50, 32) scale(0.95)"><circle cx="0" cy="0" r="14" fill="%23ea580c" /><circle cx="0" cy="0" r="11" fill="%23ffffff" /><circle cx="0" cy="0" r="9.5" fill="%23ea580c" /><path d="M-6 -2.5 L6 -2.5 Q6 2 4 3 L-4 3 Q-6 2 -6 -2.5 Z" fill="%23ffffff" /><ellipse cx="-2.2" cy="0.2" rx="1.5" ry="0.8" fill="%23000000" /><ellipse cx="2.2" cy="0.2" rx="1.5" ry="0.8" fill="%23000000" /><path d="M-4 -1.5 L-1 -1" stroke="%23ea580c" stroke-width="0.7" /><path d="M4 -1.5 L1 -1" stroke="%23ea580c" stroke-width="0.7" /></g><text x="50" y="58" text-anchor="middle" font-family="'Inter', sans-serif" font-weight="800" font-size="7" fill="%23ffffff" letter-spacing="0.2">codingninjas</text><rect x="18" y="64" width="64" height="2" fill="%231c1917" /><text x="50" y="80" text-anchor="middle" font-family="'Space Grotesk', 'Inter', sans-serif" font-weight="900" font-size="11" fill="%23ffffff" letter-spacing="0.5"><tspan fill="%23ffffff">10X</tspan> <tspan fill="%23ea580c">CLUB</tspan></text></svg>`;

const CITIZEN_AVATAR = "https://images.unsplash.com/photo-1624561172888-ac93c696e10c?w=400&h=400&fit=crop";

export async function verifyToken(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Unauthorized: Missing authorization header" });
  }

  const token = authHeader.split("Bearer ")[1];

  // Robust live preview fallback for iframe environments where Google Sign-In is blocked
  if (token.startsWith("mock-token-")) {
    const parts = token.split("-");
    const role = token.includes("-admin") ? "admin" : "citizen";
    const uid = parts[2] || (role === "admin" ? "mock-admin-999" : "mock-citizen-111");
    req.user = {
      uid,
      name: role === "admin" ? "Ward Administrator" : "Abdul Mazar",
      email: role === "admin" ? "admin@civiceye.gov.in" : "abdul@gmail.com",
      picture: role === "admin" ? ADMIN_AVATAR : CITIZEN_AVATAR,
      role: role as "citizen" | "admin"
    };
    return next();
  }

  if (!adminAuth) {
    // Elegant fallback if database is local-only but standard authentication is invoked
    req.user = {
      uid: "demo-citizen-uid",
      name: "Demo Citizen",
      email: "citizen@civiceye.in",
      picture: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&h=100&fit=crop",
      role: "citizen"
    };
    return next();
  }

  try {
    const decodedToken = await adminAuth.verifyIdToken(token);
    // Simple admin bootstrap logic from email or custom patterns
    const isAdminUser = decodedToken.email === "nitruu1@gmail.com" || 
                        decodedToken.email === "admin@civiceye.gov.in";

    req.user = {
      uid: decodedToken.uid,
      name: decodedToken.name || decodedToken.email?.split("@")[0] || "Citizen",
      email: decodedToken.email,
      picture: decodedToken.picture || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&h=100&fit=crop",
      role: isAdminUser ? "admin" : "citizen"
    };
    next();
  } catch (error) {
    console.error("Error verifying Firebase Admin ID token:", error);
    return res.status(401).json({ error: "Unauthorized: Invalid or expired token" });
  }
}
