"use client";
import { useState, useEffect } from "react";

/**
 * Standard viewport width boundary for mobile phones in pixels.
 * Any screen width below this threshold is treated as a mobile phone.
 */
export const MOBILE_PHONE_BREAKPOINT = 768;

/**
 * Direct synchronous utility to check if the current viewport is a mobile phone.
 * Safe for use in high-frequency 60/120fps animation loops, WebGL shaders, or R3F useFrame hooks.
 */
export function isMobilePhone(breakpoint: number = MOBILE_PHONE_BREAKPOINT): boolean {
  if (typeof window === "undefined") return false;
  return window.innerWidth < breakpoint;
}

/**
 * React hook to subscribe to mobile phone viewport status.
 * Automatically updates when orientation changes or window resizes.
 */
export function useIsMobilePhone(breakpoint: number = MOBILE_PHONE_BREAKPOINT): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(() => isMobilePhone(breakpoint));

  useEffect(() => {
    if (typeof window === "undefined") return;

    const query = window.matchMedia(`(max-width: ${breakpoint - 1}px)`);
    const update = (e: MediaQueryListEvent | MediaQueryList) => {
      setIsMobile(e.matches);
    };

    update(query);

    if (query.addEventListener) {
      query.addEventListener("change", update);
      return () => query.removeEventListener("change", update);
    } else {
      query.addListener(update);
      return () => query.removeListener(update);
    }
  }, [breakpoint]);

  return isMobile;
}
