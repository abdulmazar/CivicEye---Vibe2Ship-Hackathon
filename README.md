# CivicEye 👁️ — AI-Powered Gamified Civic Accountability & Transparent Procurement

[![Tech Stack](https://img.shields.io/badge/tech--stack-React%20%7C%20Express%20%7C%20Tailwind%20%7C%20Firebase%20%7C%20Gemini-blue)](https://github.com)
[![Build Status](https://img.shields.io/badge/build-passing-brightgreen)](https://github.com)
[![Hackathon Project](https://img.shields.io/badge/hackathon-winning%20submission-orange)](https://github.com)
[![License](https://img.shields.io/badge/license-MIT-green)](https://github.com)

> **Democratizing urban repairs through automated AI material estimation, visual verification, and gamified citizen advocacy.**

---

## 📌 The Core Problem & The CivicEye Vision

Traditional municipal reporting tools are black holes. Citizens file complaints that disappear into opaque bureaucracies, while public funds vanish into offline contractor bidding loops with inflated material estimates and minimal visual accountability.

CivicEye redefines local governance by turning civic reporting into a transparent, gamified, and audited experience.

| Feature / Aspect | Traditional Municipal Systems | The CivicEye Way |
| :--- | :--- | :--- |
| **Bidding & Audits** | Opaque offline contractor estimates, high potential for inflated invoices. | **Automated AI Procurement Audit** using Gemini to verify real-world material costs (INR) on-chain. |
| **Community Trust** | No citizen feedback loop; single-person reporting with zero verification. | **Photo-verified Witness Logs** where neighbors inspect and vote on active issues. |
| **Engagement** | Boring, text-heavy forms; zero motivation for citizen involvement. | **Gamified Civic Leaderboard** with XP tracking and custom contributor badges. |
| **Status Updates** | Complaints marked "resolved" without photographic proof. | **Before & After Visual Auditing** backed by spatial mapping. |

---

## 🚀 Key Features & Deep Technical Highlights

### 🔍 Automated AI Procurement Audit
When a citizen reports an issue, CivicEye doesn't just forward a ticket. The integrated **Google GenAI SDK (Gemini API)** analyzes the submitted photo to automatically:
* Identify and classify the problem category (e.g., Road Damage, Waste, Streetlights).
* Estimate the precise quantity of materials required (e.g., kg of asphalt, bags of cement, meters of wiring).
* Calculate a transparent **INR Cost Estimate** based on fair market values to safeguard taxpayer funds.

### 🏆 Gamified XP Engine & Spotlight CTAs
Civic participation shouldn't feel like a chore.
* **Earn XP:** Citizens score points (+50 XP for reporting, +30 XP for verifying a neighbor's issue).
* **Community Leaderboard:** Rank up across your local ward and display custom master badges:
  * `Civic Champion 🏆`
  * `Master Witness 👁️`
  * `Street Guardian 🛡️`
* **Spotlight CTAs:** The dynamic **Urgent Local Call to Action** detects unresolved high-priority issues and urges neighboring citizens to provide critical visual testimonies.

### 📊 SVG Sector Health & Analytics
Real-time, interactive analytics built entirely with responsive, lightweight native SVG charts:
* **Historical Health Index (HPI%):** Interactive trendlines tracking the monthly safety and quality rating of the ward.
* **Issue Distribution Bars:** Elegant visual breakdowns highlighting which categories require immediate attention.

### 🗺️ Real-Time Spatial Mapping
Integrated open-source **Leaflet & OpenStreetMap** maps allow citizens to drop pins, view active ward clusters, and navigate through issues visually directly from their neighborhood dashboard.

### 🛡️ Resilient Dual-Layer Database Architecture
Built for ultimate high-availability during field operations:
* Uses a secure **Firebase Firestore** engine in production.
* Automatically fallback-mounts to a local JSON filesystem store to guarantee zero-downtime offline performance.

---

## 🛠️ Complete Tech Stack

* **Frontend:** React 18, Vite, Tailwind CSS, Framer Motion, Leaflet Maps
* **Backend:** Express.js, Node.js, Custom JWT & Token Verification Middleware
* **AI Integration:** Google GenAI SDK (`@google/genai` with Gemini models)
* **Database & Auth:** Firebase Firestore, Firebase Client SDKs, Local JSON DB Fallback

---

## 📂 File System Directory Tree

```text
/
├── backend/
│   ├── controllers/
│   │   ├── aiController.ts         # Gemini-powered material/cost calculations
│   │   ├── authController.ts       # Role authentication backend handlers
│   │   └── issueController.ts      # Civic ticket lifecycles & Witness Log logic
│   ├── middleware/
│   │   └── verifyToken.ts          # Express token verification & secure mock handlers
│   ├── routes/
│   │   ├── auth.ts                 # User sign-in & demo profiles
│   │   └── issues.ts               # CRUD API endpoints for civic tickets
│   └── services/
│       ├── firebaseService.ts      # Cloud Firestore integration layer
│       └── geminiService.ts        # Image analysis & material auditing pipelines
├── src/
│   ├── components/
│   │   └── views/
│   │       ├── LandingView.tsx     # Landing login page featuring role selector
│   │       ├── DashboardView.tsx   # Real-time analytics, leaderboard, & spotlights
│   │       ├── MapView.tsx         # Interactive Leaflet spatial pinpointing
│   │       └── ReportView.tsx      # Multi-step ticket creation with AI preview
│   ├── context/
│   │   └── AuthContext.tsx         # Unified React authentication context
│   └── lib/
│       ├── api.ts                  # Axios/Fetch API client proxies
│       └── types.ts                # Strict TypeScript global interfaces
├── server.ts                       # Unified Express-Vite entrypoint
├── package.json                    # Project dependencies & bundle commands
└── metadata.json                   # Platform security and applet capabilities
```

---

## ⚙️ Step-by-Step Installation & Setup Guide

### 1. Clone the Repository
```bash
git clone https://github.com/your-username/civiceye.git
cd civiceye
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure the Environment File
Create a `.env` file in the root directory (refer to `.env.example`):
```env
# Server Configuration
PORT=3000
NODE_ENV=development

# Gemini Secret Key
GEMINI_API_KEY=your_gemini_api_key_here

# Firebase Configuration (Required for cloud synchronization)
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_firebase_auth_domain
VITE_FIREBASE_PROJECT_ID=your_firebase_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_firebase_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your_firebase_messaging_sender_id
VITE_FIREBASE_APP_ID=your_firebase_app_id
```
*Note: If no Firebase environment variables are provided, CivicEye instantly falls back to its robust local JSON database system, allowing flawless offline deployment and local trials.*

### 4. Start the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) inside your browser.

### 5. Build for Production
```bash
npm run build
npm start
```

---

## 🔑 Demo Credentials & Experience Modes

To allow seamless walkthroughs during judging and evaluation without requiring manual account registration, CivicEye incorporates pre-packaged demo personas on the landing screen:

### 👤 Citizen Demo Profile
* **Purpose:** Explore the citizen portal, view community spotlights, drop map pins, report new issues, and verify reports to earn XP.
* **Credentials:** Select **"Log in as Citizen (Demo)"** on the main screen to enter as **Abdul Mazar**.

### 💼 Administrator Demo Profile
* **Purpose:** Access municipal coordination controls, review Gemini-generated material audits, transition tickets from "Open" to "In Progress" or "Resolved", and issue before-and-after resolution sign-offs.
* **Credentials:** Select **"Log in as Ward Administrator (Demo)"** on the main screen. *(The specific administrative credentials can be customized directly within your `.env` or secure user directory as detailed in the internal deployment documentation).*
