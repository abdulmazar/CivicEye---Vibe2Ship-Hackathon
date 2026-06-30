import { Response } from "express";
import { AuthenticatedRequest } from "../middleware/verifyToken";
import { createUser, getUserById, getWardById, updateWard } from "../services/firebaseService";

export async function setupUser(req: AuthenticatedRequest, res: Response) {
  const user = req.user;
  if (!user) {
    return res.status(401).json({ error: "Unauthorized: Missing user authentication context" });
  }

  const { lat, lng, name, phone, aadhaar, assignedWard: reqAssignedWard } = req.body;
  const latitude = lat ?? 12.9716; // default Bangalore
  const longitude = lng ?? 77.5946;

  let assignedWard = reqAssignedWard || "Ward 42, Bengaluru North";
  let city = "Bengaluru";

  // Reverse geocoding with Nominatim (OpenStreetMap) if no custom ward was requested
  if (!reqAssignedWard) {
    try {
      const geoResponse = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`,
        {
          headers: {
            "User-Agent": "CivicEye-AI-Studio-Build-Applet",
          },
        }
      );

      if (geoResponse.ok) {
        const geoData = await geoResponse.json();
        const address = geoData.address || {};
        city = address.city || address.town || address.suburb || "Bengaluru";
        
        const wardName = address.suburb || address.neighbourhood || address.county || "Bengaluru North";
        assignedWard = wardName.includes("Ward") ? wardName : `Ward ${wardName}, ${city}`;
      }
    } catch (error) {
      console.error("Nominatim reverse geocode error. Using default ward:", error);
      // Dynamic defaults based on coordinates
      if (latitude > 18.9 && latitude < 19.3) {
        assignedWard = "Ward 101, Mumbai South";
        city = "Mumbai";
      }
    }
  }

  try {
    // Check if user already exists
    let existingUser = await getUserById(user.uid);
    let role = user.role;

    if (existingUser) {
      // If user exists, update latest info
      const updated = await createUser(user.uid, {
        ...existingUser,
        name: name || user.name || existingUser.name,
        email: user.email || existingUser.email,
        phone: phone || existingUser.phone,
        aadhaarMock: aadhaar || existingUser.aadhaarMock,
        photoURL: user.picture || existingUser.photoURL,
        location: { lat: latitude, lng: longitude },
        assignedWard
      });
      return res.json(updated);
    }

    // Assign admin role to designated emails
    if (user.email === "nitruu1@gmail.com" || user.email === "admin@civiceye.gov.in") {
      role = "admin";
    }

    const newUser = await createUser(user.uid, {
      name: name || user.name || "Anonymous Citizen",
      email: user.email || "",
      phone: phone || "",
      photoURL: user.picture || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&h=100&fit=crop",
      aadhaarMock: aadhaar || `${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(1000 + Math.random() * 9000)}`,
      location: { lat: latitude, lng: longitude },
      assignedWard,
      role,
      trustScore: 10,
      reportsToday: 0,
      createdAt: new Date().toISOString()
    });

    // Also seed/update ward counts
    const ward = await getWardById(assignedWard);
    if (ward) {
      await updateWard(assignedWard, {
        totalIssues: (ward.totalIssues || 0)
      });
    }

    return res.json(newUser);
  } catch (err: any) {
    console.error("Error setting up user:", err);
    return res.status(500).json({ error: "Internal Server Error during user setup", details: err.message });
  }
}
