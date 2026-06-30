import { Response } from "express";
import { AuthenticatedRequest } from "../middleware/verifyToken";
import * as dbService from "../services/firebaseService";
import * as geminiService from "../services/geminiService";

// Fetch issues with filtering
export async function getIssues(req: AuthenticatedRequest, res: Response) {
  try {
    const { ward, status, limit } = req.query;
    const filterLimit = limit ? parseInt(limit as string, 10) : 50;

    const list = await dbService.getIssuesByFilters({
      ward: ward ? (ward as string) : undefined,
      status: status ? (status as string) : undefined,
      limit: filterLimit,
    });

    return res.json(list);
  } catch (err: any) {
    console.error("Error fetching issues:", err);
    return res.status(500).json({ error: "Failed to fetch issues", details: err.message });
  }
}

// Fetch nearby issues
export async function getNearby(req: AuthenticatedRequest, res: Response) {
  try {
    const lat = parseFloat(req.query.lat as string);
    const lng = parseFloat(req.query.lng as string);
    const radius = req.query.radius ? parseFloat(req.query.radius as string) : 80;

    if (isNaN(lat) || isNaN(lng)) {
      return res.status(400).json({ error: "Missing or invalid query params: lat and lng are required" });
    }

    const nearby = await dbService.getNearbyIssues(lat, lng, radius);
    return res.json(nearby);
  } catch (err: any) {
    console.error("Error fetching nearby issues:", err);
    return res.status(500).json({ error: "Failed to fetch nearby issues" });
  }
}

// Fetch resolved issues feed
export async function getFeed(req: AuthenticatedRequest, res: Response) {
  try {
    const feed = await dbService.getResolvedIssues(50);
    return res.json(feed);
  } catch (err: any) {
    console.error("Error fetching feed:", err);
    return res.status(500).json({ error: "Failed to fetch feed" });
  }
}

// Fetch single issue
export async function getIssue(req: AuthenticatedRequest, res: Response) {
  try {
    const id = req.params.id;
    const issue = await dbService.getIssueById(id);
    if (!issue) {
      return res.status(404).json({ error: "Civic issue not found" });
    }
    return res.json(issue);
  } catch (err: any) {
    console.error("Error fetching issue:", err);
    return res.status(500).json({ error: "Failed to fetch issue details" });
  }
}

// Report/Create an issue
export async function reportIssue(req: AuthenticatedRequest, res: Response) {
  const user = req.user;
  if (!user) {
    return res.status(401).json({ error: "Unauthorized: Missing authentication context" });
  }

  const { mediaUrl, lat, lng, address: customAddress, ward: customWard } = req.body;
  if (!mediaUrl || lat === undefined || lng === undefined) {
    return res.status(400).json({ error: "Bad Request: mediaUrl, lat, and lng are required parameters" });
  }

  try {
    // Reverse Geocode
    let address = customAddress || "Civic Spot, Bengaluru";
    let wardName = customWard || "Ward 42, Bengaluru North";
    let city = "Bengaluru";

    if (!customAddress || !customWard) {
      try {
        const geoResponse = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
          { headers: { "User-Agent": "CivicEye-AI-Studio-Build-Applet" } }
        );
        if (geoResponse.ok) {
          const geoData = await geoResponse.json();
          if (!customAddress) {
            address = geoData.display_name || address;
          }
          const addr = geoData.address || {};
          city = addr.city || addr.town || addr.suburb || "Bengaluru";
          if (!customWard) {
            const wName = addr.suburb || addr.neighbourhood || addr.county || "Bengaluru North";
            wardName = wName.includes("Ward") ? wName : `Ward ${wName}, ${city}`;
          }
        }
      } catch (gErr) {
        console.warn("Geocoding failed for issue submission:", gErr);
      }
    }

    // Step 1: Analyze image via Gemini
    const analysis = await geminiService.analyzeIssueImage(mediaUrl);

    // Step 2 & 3: Duplicate Check
    const nearby = await dbService.getNearbyIssues(lat, lng, 50);
    for (const item of nearby) {
      if (item.category === analysis.category) {
        // Run Gemini comparison
        const isMatch = await geminiService.compareImages(item.mediaUrls[0], mediaUrl);
        if (isMatch) {
          // Merge witness validation
          const updatedWitnessLog = [
            ...(item.witnessLog || []),
            {
              userId: user.uid,
              photoUrl: mediaUrl,
              geminiVerified: true,
              timestamp: new Date().toISOString()
            }
          ];

          const newValidationCount = (item.validationCount || 0) + 1;
          let newSeverity = item.severity;

          // Escalation triggers
          if (newValidationCount >= 5) {
            newSeverity = "CRITICAL";
          } else if (newValidationCount >= 3 && item.severity === "LOW") {
            newSeverity = "MODERATE";
          }

          const mergedIssue = await dbService.updateIssue(item.id, {
            witnessLog: updatedWitnessLog,
            validationCount: newValidationCount,
            severity: newSeverity
          });

          return res.json({ merged: true, issue: mergedIssue });
        }
      }
    }

    // Step 4: Estimate resources via Gemini
    const resourceEstimate = await geminiService.estimateResources(mediaUrl);

    // Step 5: Save issue
    const aiPriorityScore = analysis.severity === "CRITICAL" ? 85 : analysis.severity === "MODERATE" ? 55 : 25;
    const cleanAddress = address.split(",").slice(0, 4).join(","); // Keep address concise

    const issue = await dbService.createIssue({
      title: analysis.title,
      category: analysis.category,
      severity: analysis.severity,
      description: analysis.description,
      rootCause: analysis.rootCause,
      location: { lat, lng, address: cleanAddress, ward: wardName },
      mediaUrls: [mediaUrl],
      status: "OPEN",
      reportedBy: user.uid,
      reporterName: user.name || "Citizen",
      witnessLog: [],
      validationCount: 0,
      resourceEstimate,
      aiPriorityScore,
    });

    // Update Ward Stats
    const ward = await dbService.getWardById(wardName);
    if (ward) {
      await dbService.updateWard(wardName, {
        totalIssues: (ward.totalIssues || 0) + 1,
        openCritical: analysis.severity === "CRITICAL" ? (ward.openCritical || 0) + 1 : (ward.openCritical || 0)
      });
    }

    return res.json(issue);
  } catch (err: any) {
    console.error("Error creating civic report:", err);
    return res.status(500).json({ error: "Failed to submit civic report", details: err.message });
  }
}

// Validate an issue as witness
export async function validateIssue(req: AuthenticatedRequest, res: Response) {
  const user = req.user;
  if (!user) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const { id } = req.params;
  const { photoUrl } = req.body;

  try {
    const issue = await dbService.getIssueById(id);
    if (!issue) {
      return res.status(404).json({ error: "Issue not found" });
    }

    // Prevent double witnessing
    const alreadyWitnessed = (issue.witnessLog || []).some((log: any) => log.userId === user.uid);
    if (alreadyWitnessed && !photoUrl) {
      return res.status(400).json({ error: "You have already verified this civic issue." });
    }

    let geminiVerified = true;
    if (photoUrl) {
      geminiVerified = await geminiService.validateWitnessPhoto(issue.mediaUrls[0], photoUrl);
    }

    const updatedWitnessLog = [
      ...(issue.witnessLog || []),
      {
        userId: user.uid,
        photoUrl: photoUrl || null,
        geminiVerified,
        timestamp: new Date().toISOString()
      }
    ];

    const validationCount = (issue.validationCount || 0) + 1;
    let severity = issue.severity;

    // Severity escalation logic
    if (validationCount >= 5) {
      severity = "CRITICAL";
    } else if (validationCount >= 3 && issue.severity === "LOW") {
      severity = "MODERATE";
    }

    const updated = await dbService.updateIssue(id, {
      witnessLog: updatedWitnessLog,
      validationCount,
      severity
    });

    return res.json(updated);
  } catch (err: any) {
    console.error("Witness validation error:", err);
    return res.status(500).json({ error: "Failed to validate witness report" });
  }
}

// Fetch resources estimate
export async function getEstimate(req: AuthenticatedRequest, res: Response) {
  const { id } = req.params;
  try {
    const issue = await dbService.getIssueById(id);
    if (!issue) {
      return res.status(404).json({ error: "Issue not found" });
    }

    if (issue.resourceEstimate) {
      return res.json(issue.resourceEstimate);
    }

    // Lazy load estimate with Gemini if missing
    const newEstimate = await geminiService.estimateResources(issue.mediaUrls[0]);
    const updated = await dbService.updateIssue(id, { resourceEstimate: newEstimate });
    return res.json(updated.resourceEstimate);
  } catch (err: any) {
    console.error("Error estimating resources:", err);
    return res.status(500).json({ error: "Failed to retrieve resources estimate" });
  }
}

// Resolve issue (for admins/contractors)
export async function resolveIssue(req: AuthenticatedRequest, res: Response) {
  const user = req.user;
  if (!user) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const { id } = req.params;
  const { fixMediaUrl } = req.body;

  if (!fixMediaUrl) {
    return res.status(400).json({ error: "Missing parameter: fixMediaUrl is required" });
  }

  try {
    const issue = await dbService.getIssueById(id);
    if (!issue) {
      return res.status(404).json({ error: "Civic issue not found" });
    }

    // Verify before/after photos via Gemini
    const comparison = await geminiService.verifyFix(issue.mediaUrls[0], fixMediaUrl);

    if (comparison.verdict === "APPROVED") {
      const createdAtTime = new Date(issue.createdAt).getTime();
      const nowTime = new Date().getTime();
      const resolvedInDays = Math.max(1, Math.round((nowTime - createdAtTime) / (1000 * 60 * 60 * 24)));

      const updated = await dbService.updateIssue(id, {
        status: "RESOLVED",
        fixMediaUrl,
        resolvedInDays,
        verificationNote: comparison.reasoning,
        aiCitizenMessage: comparison.citizenMessage
      });

      // Update Ward stats
      const ward = await dbService.getWardById(issue.location.ward);
      if (ward) {
        const totalResolved = (ward.resolvedIssues || 0) + 1;
        const total = (ward.totalIssues || 0);
        const openCritical = issue.severity === "CRITICAL" ? Math.max(0, (ward.openCritical || 0) - 1) : (ward.openCritical || 0);
        
        // Recalculate average resolution speed
        const currentAvg = ward.avgResolutionDays || 0;
        const newAvg = currentAvg === 0 ? resolvedInDays : Math.round((currentAvg + resolvedInDays) / 2);

        await dbService.updateWard(issue.location.ward, {
          resolvedIssues: totalResolved,
          openCritical,
          avgResolutionDays: newAvg
        });
      }

      return res.json({ verdict: "APPROVED", issue: updated });
    } else {
      // Rejected
      const updated = await dbService.updateIssue(id, {
        status: "IN_PROGRESS",
        verificationNote: comparison.reasoning
      });
      return res.json({ verdict: "REJECTED", reason: comparison.reasoning, issue: updated });
    }
  } catch (err: any) {
    console.error("Error resolving issue:", err);
    return res.status(500).json({ error: "Failed to resolve issue" });
  }
}

// Update status directly (for admins only)
export async function updateStatus(req: AuthenticatedRequest, res: Response) {
  const user = req.user;
  if (!user || user.role !== "admin") {
    return res.status(403).json({ error: "Forbidden: Admin access only" });
  }

  const { id } = req.params;
  const { status, assignedTo } = req.body;

  try {
    const updated = await dbService.updateIssue(id, {
      status,
      assignedTo: assignedTo || null
    });
    return res.json(updated);
  } catch (err: any) {
    console.error("Error updating issue status:", err);
    return res.status(500).json({ error: "Failed to update status" });
  }
}

// Ward Health metrics calculator
export async function getWardHealth(req: AuthenticatedRequest, res: Response) {
  const { wardId } = req.params;

  try {
    const ward = await dbService.getWardById(wardId);
    if (!ward) {
      return res.status(404).json({ error: "Ward not found" });
    }

    const wardIssues = await dbService.getIssuesByFilters({ ward: ward.name });

    const total = wardIssues.length;
    const resolved = wardIssues.filter(i => i.status === "RESOLVED").length;
    const criticalOpen = wardIssues.filter(i => i.status !== "RESOLVED" && i.severity === "CRITICAL").length;
    const issuesWithWitnesses = wardIssues.filter(i => (i.witnessLog && i.witnessLog.length > 0)).length;

    // Speeds: <=3 days -> 30, <=7 days -> 20, else 10
    const avgDays = ward.avgResolutionDays || 5;
    let speedPts = 10;
    if (avgDays <= 3) speedPts = 30;
    else if (avgDays <= 7) speedPts = 20;

    // Calculation formulas:
    const resolutionRate = total === 0 ? 100 : (resolved / total) * 100;
    const resolutionRatePts = (resolutionRate / 100) * 40;

    const witnessRate = total === 0 ? 100 : (issuesWithWitnesses / total) * 100;
    const witnessPts = (witnessRate / 100) * 20;

    const criticalPts = criticalOpen === 0 ? 10 : 0;

    const healthScore = Math.min(100, Math.round(resolutionRatePts + speedPts + witnessPts + criticalPts));

    let grade: "A" | "B" | "C" | "D" = "D";
    if (healthScore >= 85) grade = "A";
    else if (healthScore >= 70) grade = "B";
    else if (healthScore >= 50) grade = "C";

    const updated = await dbService.updateWard(wardId, {
      totalIssues: total,
      resolvedIssues: resolved,
      openCritical: criticalOpen,
      healthScore,
      grade
    });

    return res.json({
      ward: updated,
      healthScore,
      grade,
      openIssues: wardIssues.filter(i => i.status !== "RESOLVED")
    });
  } catch (err: any) {
    console.error("Error retrieving ward health:", err);
    return res.status(500).json({ error: "Failed to retrieve ward health statistics" });
  }
}
