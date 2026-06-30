import { useState, useEffect } from "react";

export function useGeolocation() {
  const [location, setLocation] = useState<{ lat: number; lng: number }>({
    lat: 12.9716, // Default Bangalore center
    lng: 77.5946
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser");
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        });
        setLoading(false);
      },
      (err) => {
        console.warn("Geolocation denied/blocked. Using default Bengaluru coordinate.", err);
        setError(err.message || "Geolocation permission denied");
        setLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
  }, []);

  return {
    ...location,
    error,
    loading
  };
}
