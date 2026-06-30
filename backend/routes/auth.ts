import { Router } from "express";
import { setupUser } from "../controllers/authController";
import { verifyToken } from "../middleware/verifyToken";

const router = Router();

// Set up user profile on first authentication
router.post("/setup", verifyToken as any, setupUser as any);

export default router;
