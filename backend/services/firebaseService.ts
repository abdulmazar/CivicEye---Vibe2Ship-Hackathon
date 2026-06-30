import * as fs from "fs";
import * as path from "path";
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";

const DB_FILE = path.join(process.cwd(), "data", "civiceye_db.json");

// Helper to ensure JSON DB exists
function ensureDbFile() {
  const dir = path.dirname(DB_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const initialData = {
      users: {} as Record<string, any>,
      issues: {} as Record<string, any>,
      wards: {
        "ward-42": {
          name: "Ward 42, Bengaluru North",
          city: "Bengaluru",
          totalIssues: 0,
          resolvedIssues: 0,
          openCritical: 0,
          avgResolutionDays: 0,
          healthScore: 85,
          grade: "A",
          lastUpdated: new Date().toISOString()
        },
        "ward-101": {
          name: "Ward 101, Mumbai South",
          city: "Mumbai",
          totalIssues: 0,
          resolvedIssues: 0,
          openCritical: 0,
          avgResolutionDays: 0,
          healthScore: 78,
          grade: "B",
          lastUpdated: new Date().toISOString()
        }
      } as Record<string, any>
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2), "utf8");
  }
}

// Read database from file
function readDb() {
  ensureDbFile();
  try {
    const data = fs.readFileSync(DB_FILE, "utf8");
    return JSON.parse(data);
  } catch (err) {
    console.error("Error reading JSON database:", err);
    return { users: {}, issues: {}, wards: {} };
  }
}

// Write database to file
function writeDb(data: any) {
  ensureDbFile();
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf8");
  } catch (err) {
    console.error("Error writing JSON database:", err);
  }
}

// Haversine formula to find distance in meters between two lat/lng coordinates
export function getDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371e3; // meters
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // distance in meters
}

// Firebase Admin initialization check using config file or environment variables
let config: any = null;
const rootConfigPath = path.join(process.cwd(), "firebase-applet-config.json");
const srcConfigPath = path.join(process.cwd(), "src", "firebase-applet-config.json");

if (fs.existsSync(rootConfigPath)) {
  try {
    config = JSON.parse(fs.readFileSync(rootConfigPath, "utf8"));
  } catch (e) {
    console.error("Error reading root firebase config:", e);
  }
} else if (fs.existsSync(srcConfigPath)) {
  try {
    config = JSON.parse(fs.readFileSync(srcConfigPath, "utf8"));
  } catch (e) {
    console.error("Error reading src firebase config:", e);
  }
}

const hasRealFirebase = !!(
  (process.env.FIREBASE_PROJECT_ID &&
    process.env.FIREBASE_CLIENT_EMAIL &&
    process.env.FIREBASE_PRIVATE_KEY) ||
  (config && config.projectId && !config.projectId.includes("mock"))
);

let dbInstance: any = null;
let adminAuthInstance: any = null;
let isFirestoreHealthy = true;
let appInstance: any = null;
let useCustomDbId = true;

function markFirestoreUnhealthy(error: any) {
  console.warn("Firestore service is experiencing issues or permission restrictions. Bypassing Firestore for this and subsequent requests:", error.message || error);
  isFirestoreHealthy = false;
}

if (hasRealFirebase) {
  try {
    if (process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY) {
      const privateKey = process.env.FIREBASE_PRIVATE_KEY!.replace(/\\n/g, "\n");
      appInstance = initializeApp({
        credential: cert({
          projectId: process.env.FIREBASE_PROJECT_ID,
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
          privateKey: privateKey,
        }),
        databaseURL: `https://${process.env.FIREBASE_PROJECT_ID}.firebaseio.com`,
      });
    } else {
      // Initialize with Application Default Credentials (ADC) for Cloud Run
      appInstance = initializeApp({
        projectId: config.projectId,
      });
    }

    const dbId = config?.firestoreDatabaseId;
    dbInstance = dbId && dbId !== "(default)" ? getFirestore(appInstance, dbId) : getFirestore(appInstance);
    adminAuthInstance = getAuth(appInstance);
    console.log("Firebase Admin SDK successfully initialized with Cloud Firestore.");
  } catch (error) {
    console.error("Failed to initialize Firebase Admin SDK. Falling back to local storage.", error);
    dbInstance = null;
    adminAuthInstance = null;
    isFirestoreHealthy = false;
  }
} else {
  console.log("No Firebase configurations detected in environment. Running in Local Storage database mode.");
  isFirestoreHealthy = false;
}

// Global execution helper to handle DB auto-fallback if custom DB ID fails with NOT_FOUND
async function executeFirestoreOp<T>(op: (db: any) => Promise<T>, fallback: () => T | Promise<T>): Promise<T> {
  if (dbInstance && isFirestoreHealthy) {
    try {
      return await op(dbInstance);
    } catch (err: any) {
      const isNotFound = err.code === 5 || 
                         err.status === 5 || 
                         (err.message && (
                           err.message.includes("NOT_FOUND") || 
                           err.message.includes("not found") || 
                           err.message.includes("Database") || 
                           err.message.includes("database")
                         ));
      
      if (isNotFound && useCustomDbId && appInstance && config?.firestoreDatabaseId && config.firestoreDatabaseId !== "(default)") {
        console.warn(`Firestore database '${config.firestoreDatabaseId}' was not found (Error 5 NOT_FOUND). Automatically falling back to the '(default)' database.`);
        useCustomDbId = false;
        try {
          dbInstance = getFirestore(appInstance);
          // Retry the operation with the fallback (default) database
          return await op(dbInstance);
        } catch (retryErr) {
          console.error("Failed to fallback to default Firestore database:", retryErr);
        }
      }
      
      console.error("Firestore operation error:", err);
      markFirestoreUnhealthy(err);
    }
  }
  return await fallback();
}

export const db = dbInstance;
export const adminAuth = adminAuthInstance;

// DATABASE HELPER METHODS (Polymorphic between Firebase & Local Db with dynamic auto-recovery)

export async function getUserById(uid: string): Promise<any | null> {
  return executeFirestoreOp(
    async (db) => {
      const doc = await db.collection("users").doc(uid).get();
      return doc.exists ? doc.data() : null;
    },
    () => {
      const localDb = readDb();
      return localDb.users[uid] || null;
    }
  );
}

export async function createUser(uid: string, userData: any): Promise<any> {
  const cleanData = {
    uid,
    name: userData.name || "Anonymous Citizen",
    email: userData.email || "",
    phone: userData.phone || "",
    photoURL: userData.photoURL || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&h=100&fit=crop",
    aadhaarMock: userData.aadhaarMock || `${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(1000 + Math.random() * 9000)}`,
    location: userData.location || { lat: 12.9716, lng: 77.5946 }, // Default Bangalore
    assignedWard: userData.assignedWard || "Ward 42, Bengaluru North",
    trustScore: userData.trustScore ?? 10,
    reportsToday: userData.reportsToday ?? 0,
    lastReportDate: userData.lastReportDate || new Date().toISOString(),
    role: userData.role || "citizen",
    createdAt: userData.createdAt || new Date().toISOString()
  };

  return executeFirestoreOp(
    async (db) => {
      await db.collection("users").doc(uid).set(cleanData, { merge: true });
      return cleanData;
    },
    () => {
      const localDb = readDb();
      localDb.users[uid] = cleanData;
      writeDb(localDb);
      return cleanData;
    }
  );
}

export async function createIssue(issueData: any): Promise<any> {
  const id = issueData.id || `CE-${Math.floor(100000 + Math.random() * 900000)}`;
  const cleanData = {
    id,
    title: issueData.title || "Civic Issue",
    category: issueData.category || "OTHER",
    severity: issueData.severity || "MODERATE",
    description: issueData.description || "",
    rootCause: issueData.rootCause || "Unknown root cause",
    location: issueData.location || { lat: 12.9716, lng: 77.5946, address: "Unknown", ward: "Ward 42, Bengaluru North" },
    mediaUrls: issueData.mediaUrls || [],
    fixMediaUrl: issueData.fixMediaUrl || null,
    status: issueData.status || "OPEN",
    reportedBy: issueData.reportedBy || "unknown",
    reporterName: issueData.reporterName || "Anonymous Citizen",
    assignedTo: issueData.assignedTo || null,
    validationCount: issueData.validationCount ?? 0,
    witnessLog: issueData.witnessLog || [],
    resourceEstimate: issueData.resourceEstimate || null,
    aiPriorityScore: issueData.aiPriorityScore ?? 50,
    verificationNote: issueData.verificationNote || null,
    resolvedInDays: issueData.resolvedInDays || null,
    createdAt: issueData.createdAt || new Date().toISOString(),
    updatedAt: issueData.updatedAt || new Date().toISOString()
  };

  return executeFirestoreOp(
    async (db) => {
      await db.collection("issues").doc(id).set(cleanData);
      return cleanData;
    },
    () => {
      const localDb = readDb();
      localDb.issues[id] = cleanData;
      writeDb(localDb);
      return cleanData;
    }
  );
}

export async function getIssueById(id: string): Promise<any | null> {
  return executeFirestoreOp(
    async (db) => {
      const doc = await db.collection("issues").doc(id).get();
      return doc.exists ? doc.data() : null;
    },
    () => {
      const localDb = readDb();
      return localDb.issues[id] || null;
    }
  );
}

export async function updateIssue(id: string, updateData: any): Promise<any | null> {
  const current = await getIssueById(id);
  if (!current) return null;

  const merged = {
    ...current,
    ...updateData,
    updatedAt: new Date().toISOString()
  };

  return executeFirestoreOp(
    async (db) => {
      await db.collection("issues").doc(id).set(merged, { merge: true });
      return merged;
    },
    () => {
      const localDb = readDb();
      localDb.issues[id] = merged;
      writeDb(localDb);
      return merged;
    }
  );
}

export async function getNearbyIssues(lat: number, lng: number, radiusMeters: number = 80): Promise<any[]> {
  const allIssues = await getIssuesByFilters();
  return allIssues.filter(issue => {
    // Only return OPEN or IN_PROGRESS issues for map density / nearby reports
    if (issue.status !== "OPEN" && issue.status !== "IN_PROGRESS") return false;
    const distance = getDistance(lat, lng, issue.location.lat, issue.location.lng);
    return distance <= radiusMeters;
  });
}

export async function getIssuesByWard(wardName: string): Promise<any[]> {
  const allIssues = await getIssuesByFilters();
  return allIssues.filter(issue => issue.location.ward === wardName);
}

export async function getResolvedIssues(limitCount: number = 50): Promise<any[]> {
  const allIssues = await getIssuesByFilters();
  return allIssues
    .filter(issue => issue.status === "RESOLVED" && issue.fixMediaUrl)
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, limitCount);
}

export async function getIssuesByFilters(filters: { ward?: string; status?: string; limit?: number } = {}): Promise<any[]> {
  return executeFirestoreOp(
    async (db) => {
      let query = db.collection("issues");
      if (filters.ward) {
        query = query.where("location.ward", "==", filters.ward);
      }
      if (filters.status) {
        query = query.where("status", "==", filters.status);
      }
      const snapshot = await query.limit(filters.limit || 100).get();
      const list: any[] = [];
      snapshot.forEach((doc: any) => {
        list.push(doc.data());
      });
      return list;
    },
    () => {
      const localDb = readDb();
      let list = Object.values(localDb.issues);
      if (filters.ward) {
        list = list.filter((i: any) => i.location.ward === filters.ward);
      }
      if (filters.status) {
        list = list.filter((i: any) => i.status === filters.status);
      }
      return list.slice(0, filters.limit || 100);
    }
  );
}

export async function getWardById(wardId: string): Promise<any | null> {
  const slug = wardId.toLowerCase().replace(/[^a-z0-9]/g, "-");
  
  const getLocalWard = () => {
    const localDb = readDb();
    if (localDb.wards[slug]) {
      return localDb.wards[slug];
    }
    const formattedName = wardId.includes("Ward") ? wardId : `Ward ${wardId}`;
    const newWard = {
      name: formattedName,
      city: "Bengaluru",
      totalIssues: 0,
      resolvedIssues: 0,
      openCritical: 0,
      avgResolutionDays: 0,
      healthScore: 75,
      grade: "B",
      lastUpdated: new Date().toISOString()
    };
    localDb.wards[slug] = newWard;
    writeDb(localDb);
    return newWard;
  };

  return executeFirestoreOp(
    async (db) => {
      const doc = await db.collection("wards").doc(slug).get();
      if (doc.exists) {
        const data = doc.data();
        if (data && (data.name.includes("ward-") || data.name.includes("sector-") || !data.name.includes(" "))) {
          const formattedName = wardId.includes("Ward") ? wardId : `Ward ${wardId}`;
          data.name = formattedName;
          await db.collection("wards").doc(slug).set(data, { merge: true });
        }
        return data;
      }
      // If it doesn't exist in Firestore, seed local default then write to Firestore
      const localWard = getLocalWard();
      await db.collection("wards").doc(slug).set(localWard);
      return localWard;
    },
    () => {
      const localWard = getLocalWard();
      if (localWard && (localWard.name.includes("ward-") || localWard.name.includes("sector-") || !localWard.name.includes(" "))) {
        const formattedName = wardId.includes("Ward") ? wardId : `Ward ${wardId}`;
        localWard.name = formattedName;
        const localDb = readDb();
        localDb.wards[slug] = localWard;
        writeDb(localDb);
      }
      return localWard;
    }
  );
}

export async function updateWard(wardId: string, data: any): Promise<any> {
  const slug = wardId.toLowerCase().replace(/[^a-z0-9]/g, "-");
  const current = await getWardById(wardId) || {
    name: wardId,
    city: "Bengaluru",
    totalIssues: 0,
    resolvedIssues: 0,
    openCritical: 0,
    avgResolutionDays: 0,
    healthScore: 75,
    grade: "B"
  };

  const updatedWard = {
    ...current,
    ...data,
    lastUpdated: new Date().toISOString()
  };

  return executeFirestoreOp(
    async (db) => {
      await db.collection("wards").doc(slug).set(updatedWard, { merge: true });
      return updatedWard;
    },
    () => {
      const localDb = readDb();
      localDb.wards[slug] = updatedWard;
      writeDb(localDb);
      return updatedWard;
    }
  );
}

export async function testFirestoreConnection(): Promise<any> {
  return executeFirestoreOp(
    async (db) => {
      const testRef = db.collection("test_diagnostics").doc("status");
      await testRef.set({
        lastCheck: new Date().toISOString(),
        status: "connected",
        initiatedBy: "AI Studio Verification Route"
      });
      const doc = await testRef.get();
      return doc.exists ? doc.data() : null;
    },
    () => {
      throw new Error("Firestore is in local storage fallback mode.");
    }
  );
}
