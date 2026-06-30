import { useState, useEffect } from "react";

// Triggers global pathname update
export function navigate(path: string) {
  window.history.pushState(null, "", path);
  const popStateEvent = new PopStateEvent("popstate");
  window.dispatchEvent(popStateEvent);
}

// React hook to listen to current URL changes
export function usePath(): string {
  const [path, setPath] = useState(window.location.pathname);

  useEffect(() => {
    const handlePopState = () => {
      setPath(window.location.pathname);
    };

    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);

  return path;
}
