import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import firebaseConfig from "../firebase-applet-config.json";

// Resilient initialization to prevent duplicate app registration errors in dev
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// Support both standard databases and custom Enterprise Database IDs
export const db = firebaseConfig.firestoreDatabaseId && firebaseConfig.firestoreDatabaseId !== "(default)"
  ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
  : getFirestore(app);

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

// Standard login popup setup
googleProvider.setCustomParameters({
  prompt: "select_account"
});
