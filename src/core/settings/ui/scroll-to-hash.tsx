"use client";

import { useEffect } from "react";

/**
 * Scrolls to the section in the URL hash (`/settings#apps`) once the streamed sections are on screen. The browser
 * tries on its own while the page loads, but the sections can still be in React's hidden streaming container
 * then, and it does not try again. Render it inside the same Suspense boundary as the sections.
 */
export function ScrollToHash() {
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (id) {
      document.getElementById(id)?.scrollIntoView({ block: "start" });
    }
  }, []);
  return null;
}
