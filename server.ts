import "dotenv/config";
import express from "express";
import path from "path";
import cors from "cors";
import { createServer as createViteServer } from "vite";
import authRoutes from "./backend/routes/auth";
import issueRoutes from "./backend/routes/issues";
import { suggestWardProjects } from "./backend/controllers/aiController";
import { verifyToken } from "./backend/middleware/verifyToken";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Basic Middlewares
  app.use(cors());
  app.use(express.json({ limit: "15mb" })); // allow larger photo uploads

  // HEALTH CHECK
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", app: "CivicEye Backend", timestamp: new Date().toISOString() });
  });

  // FIREBASE DIAGNOSTICS ENDPOINT
  app.get("/api/test-firebase", async (req, res) => {
    try {
      const { testFirestoreConnection, db } = await import("./backend/services/firebaseService");
      if (!db) {
        return res.status(500).json({ 
          status: "disconnected", 
          message: "Firebase Admin SDK is not initialized. Running in Local Storage database fallback mode.",
          envChecked: {
            projectId: !!process.env.FIREBASE_PROJECT_ID,
            clientEmail: !!process.env.FIREBASE_CLIENT_EMAIL,
            privateKey: !!process.env.FIREBASE_PRIVATE_KEY
          }
        });
      }
      
      const data = await testFirestoreConnection();
      return res.json({
        status: "connected",
        message: "Successfully connected to Firestore (or auto-recovered via (default) database)! Read/Write operation was successful.",
        projectId: process.env.FIREBASE_PROJECT_ID || "civiceye-vibe2ship",
        dataRead: data
      });
    } catch (error: any) {
      return res.status(500).json({
        status: "error",
        message: "Failed to connect or authenticate with Firestore database.",
        error: error.message || error
      });
    }
  });

  // API ROUTES
  app.use("/api/auth", authRoutes);
  app.use("/api/issues", issueRoutes);
  
  // Custom AI controller route
  app.post("/api/ai/suggest", verifyToken as any, suggestWardProjects as any);

  // INTEGRATE VITE FOR DEV / STATIC ASSETS FOR PRODUCTION
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("Vite development server middleware mounted.");
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    console.log("Serving static files from dist/ folder.");
  }

  // GLOBAL ERROR HANDLER
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error("Global express error:", err);
    res.status(err.status || 500).json({
      error: "Internal Server Error",
      message: err.message || "An unexpected error occurred.",
    });
  });

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`CivicEye backend running on port ${PORT}`);
    console.log(`Development App URL: ${process.env.APP_URL || `http://localhost:${PORT}`}`);
  });
}

startServer();
