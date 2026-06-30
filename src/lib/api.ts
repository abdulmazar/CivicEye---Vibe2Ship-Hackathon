import { auth } from "./firebase";
import { Issue, User, Ward, ResourceEstimate, IssueStatus, IssueCategory } from "./types";

// Determine the API base URL. Use relative paths in production or development
const API_URL = ""; 

// Helper to get Auth token (handles mock/demo users for seamless iframe preview as well)
async function getAuthHeader(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  // Check if we are logged in as a mock demo user in localStorage
  const demoRole = localStorage.getItem("civiceye_demo_role");
  if (demoRole) {
    headers["Authorization"] = `Bearer mock-token-${demoRole}`;
    return headers;
  }

  // Real Firebase token
  const currentUser = auth.currentUser;
  if (currentUser) {
    try {
      const token = await currentUser.getIdToken();
      headers["Authorization"] = `Bearer ${token}`;
    } catch (err) {
      console.warn("Failed to retrieve real Firebase ID token, using guest credentials", err);
    }
  }

  return headers;
}

export async function setupUser(
  lat: number,
  lng: number,
  name?: string,
  phone?: string,
  aadhaar?: string,
  assignedWard?: string
): Promise<User> {
  const headers = await getAuthHeader();
  const res = await fetch(`${API_URL}/api/auth/setup`, {
    method: "POST",
    headers,
    body: JSON.stringify({ lat, lng, name, phone, aadhaar, assignedWard }),
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || "Failed to setup citizen profile");
  }
  return res.json();
}

export async function getIssues(filters: { ward?: string; status?: string; limit?: number } = {}): Promise<Issue[]> {
  const headers = await getAuthHeader();
  const queryParams = new URLSearchParams();
  if (filters.ward) queryParams.append("ward", filters.ward);
  if (filters.status) queryParams.append("status", filters.status);
  if (filters.limit) queryParams.append("limit", filters.limit.toString());

  const res = await fetch(`${API_URL}/api/issues?${queryParams.toString()}`, {
    method: "GET",
    headers,
  });

  if (!res.ok) throw new Error("Failed to retrieve issues list");
  return res.json();
}

export async function getNearbyIssues(lat: number, lng: number, radiusMeters: number = 80): Promise<Issue[]> {
  const headers = await getAuthHeader();
  const res = await fetch(`${API_URL}/api/issues/nearby?lat=${lat}&lng=${lng}&radius=${radiusMeters}`, {
    method: "GET",
    headers,
  });

  if (!res.ok) throw new Error("Failed to fetch nearby issues");
  return res.json();
}

export async function getResolvedFeed(): Promise<Issue[]> {
  const headers = await getAuthHeader();
  const res = await fetch(`${API_URL}/api/issues/feed`, {
    method: "GET",
    headers,
  });

  if (!res.ok) throw new Error("Failed to fetch resolved fix feed");
  return res.json();
}

export async function getIssueById(id: string): Promise<Issue> {
  const headers = await getAuthHeader();
  const res = await fetch(`${API_URL}/api/issues/${id}`, {
    method: "GET",
    headers,
  });

  if (!res.ok) throw new Error(`Failed to fetch issue details for ${id}`);
  return res.json();
}

export async function createIssue(mediaUrl: string, lat: number, lng: number, address?: string, ward?: string): Promise<Issue | { merged: boolean; issue: Issue }> {
  const headers = await getAuthHeader();
  const res = await fetch(`${API_URL}/api/issues`, {
    method: "POST",
    headers,
    body: JSON.stringify({ mediaUrl, lat, lng, address, ward }),
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || "Failed to report issue to municipal cell");
  }
  return res.json();
}

export async function validateIssue(id: string, photoUrl?: string): Promise<Issue> {
  const headers = await getAuthHeader();
  const res = await fetch(`${API_URL}/api/issues/${id}/validate`, {
    method: "POST",
    headers,
    body: JSON.stringify({ photoUrl }),
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || "Failed to add witness verification");
  }
  return res.json();
}

export async function getEstimate(id: string): Promise<ResourceEstimate> {
  const headers = await getAuthHeader();
  const res = await fetch(`${API_URL}/api/issues/${id}/estimate`, {
    method: "GET",
    headers,
  });

  if (!res.ok) throw new Error("Failed to fetch materials estimate");
  return res.json();
}

export async function resolveIssue(id: string, fixMediaUrl: string): Promise<{ verdict: "APPROVED" | "REJECTED"; issue: Issue; reason?: string }> {
  const headers = await getAuthHeader();
  const res = await fetch(`${API_URL}/api/issues/${id}/resolve`, {
    method: "POST",
    headers,
    body: JSON.stringify({ fixMediaUrl }),
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || "Failed to submit resolution");
  }
  return res.json();
}

export async function updateIssueStatus(id: string, status: IssueStatus, assignedTo?: string | null): Promise<Issue> {
  const headers = await getAuthHeader();
  const res = await fetch(`${API_URL}/api/issues/${id}/status`, {
    method: "PATCH",
    headers,
    body: JSON.stringify({ status, assignedTo }),
  });

  if (!res.ok) throw new Error("Failed to update status by admin");
  return res.json();
}

export async function getWardHealth(wardId: string): Promise<{ ward: Ward; healthScore: number; grade: string; openIssues: Issue[] }> {
  const headers = await getAuthHeader();
  const res = await fetch(`${API_URL}/api/issues/ward/${encodeURIComponent(wardId)}`, {
    method: "GET",
    headers,
  });

  if (!res.ok) throw new Error(`Failed to retrieve ward health statistics for ${wardId}`);
  return res.json();
}

export async function getAiSuggestions(wardName: string): Promise<{ summary: string; projects: Array<{ title: string; costEstimateINR: number; durationDays: number; justification: string }> }> {
  const headers = await getAuthHeader();
  const res = await fetch(`${API_URL}/api/ai/suggest`, {
    method: "POST",
    headers,
    body: JSON.stringify({ wardName }),
  });

  if (!res.ok) throw new Error("Failed to generate AI administrative planning suggestions");
  return res.json();
}
