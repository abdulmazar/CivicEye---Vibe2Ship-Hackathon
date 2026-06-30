export type Severity = "LOW" | "MODERATE" | "CRITICAL";
export type IssueStatus = "OPEN" | "IN_PROGRESS" | "RESOLVED" | "REJECTED";
export type IssueCategory = "POTHOLE" | "WATER_LEAKAGE" | "STREETLIGHT" | "WASTE" | "ROAD_DAMAGE" | "OTHER";

export interface User {
  uid: string;
  name: string;
  email: string;
  phone?: string;
  photoURL: string;
  aadhaarMock: string;
  location: { lat: number; lng: number };
  assignedWard: string;
  trustScore: number;
  reportsToday: number;
  lastReportDate: string;
  role: "citizen" | "admin";
  createdAt: string;
}

export interface WitnessEntry {
  userId: string;
  photoUrl: string | null;
  geminiVerified: boolean;
  timestamp: string;
}

export interface ResourceEstimate {
  estimatedSize: string;
  materials: Array<{ item: string; quantity: string; purpose: string }>;
  laborDays: number;
  estimatedCostINR: number;
}

export interface Issue {
  id: string;
  title: string;
  category: IssueCategory;
  severity: Severity;
  description: string;
  rootCause: string;
  location: {
    lat: number;
    lng: number;
    address: string;
    ward: string;
  };
  mediaUrls: string[];
  fixMediaUrl: string | null;
  status: IssueStatus;
  reportedBy: string;
  reporterName: string;
  assignedTo: string | null;
  validationCount: number;
  witnessLog: WitnessEntry[];
  resourceEstimate: ResourceEstimate | null;
  aiPriorityScore: number;
  verificationNote: string | null;
  resolvedInDays: number | null;
  createdAt: string;
  updatedAt: string;
  aiCitizenMessage?: string;
}

export interface Ward {
  name: string;
  city: string;
  totalIssues: number;
  resolvedIssues: number;
  openCritical: number;
  avgResolutionDays: number;
  healthScore: number;
  grade: "A" | "B" | "C" | "D";
  lastUpdated: string;
}
