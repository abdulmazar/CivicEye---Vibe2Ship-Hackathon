import { Router } from "express";
import { verifyToken } from "../middleware/verifyToken";
import {
  getIssues,
  getNearby,
  getFeed,
  getIssue,
  reportIssue,
  validateIssue,
  getEstimate,
  resolveIssue,
  updateStatus,
  getWardHealth,
} from "../controllers/issueController";

const router = Router();

// Issues queries & feeds
router.get("/", getIssues as any);
router.get("/nearby", getNearby as any);
router.get("/feed", getFeed as any);

// Dynamic ward health route
router.get("/ward/:wardId", getWardHealth as any);

// Single issue routes
router.get("/:id", getIssue as any);
router.post("/", verifyToken as any, reportIssue as any);
router.post("/:id/validate", verifyToken as any, validateIssue as any);
router.get("/:id/estimate", verifyToken as any, getEstimate as any);
router.post("/:id/resolve", verifyToken as any, resolveIssue as any);
router.patch("/:id/status", verifyToken as any, updateStatus as any);

export default router;
