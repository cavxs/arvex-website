"use client";

import { useEffect, useRef, useState } from "react";
import { isMobilePhone } from "@/hooks/useIsMobilePhone";

/**
 * Unified Parallax & Gyroscope Input Controller
 * Seamlessly manages Desktop Mouse and Mobile DeviceOrientation (Gyroscope)
 * to provide smooth normalized [-1, 1] coordinates for all 3D parallax effects.
 */

export interface ParallaxState {
  x: number; // Smoothed X [-1, 1]
  y: number; // Smoothed Y [-1, 1]
  targetX: number; // Raw target X [-1, 1]
  targetY: number; // Raw target Y [-1, 1]
  isGyroActive: boolean; // True if physical gyroscope is driving the movement
  isTouch: boolean; // True if running on a touch/mobile device
}

class ParallaxInputManager {
  private static instance: ParallaxInputManager;

  public x = 0;
  public y = 0;
  public targetX = 0;
  public targetY = 0;
  public isGyroActive = false;
  public isTouch = false;

  private isInitialized = false;
  private listeners: Set<(state: ParallaxState) => void> = new Set();
  private animFrameId: number | null = null;
  private permissionRequested = false;

  // Auto-calibrating baseline parameters for mobile phone natural angle & DevTools simulator
  private baselineBeta = 0;
  private baselineGamma = 0;
  private hasCalibrated = false;
  private tiltRangeBeta = 18; // 18 degrees of front/back pitch reaches full range (+/- 1)
  private tiltRangeGamma = 35; // 35 degrees of left/right roll reaches full range (+/- 1)

  private constructor() {
    if (typeof window !== "undefined") {
      this.init();
    }
  }

  public static getInstance(): ParallaxInputManager {
    if (!ParallaxInputManager.instance) {
      ParallaxInputManager.instance = new ParallaxInputManager();
    }
    return ParallaxInputManager.instance;
  }

  public init() {
    if (this.isInitialized || typeof window === "undefined") return;
    this.isInitialized = true;

    this.isTouch =
      "ontouchstart" in window ||
      navigator.maxTouchPoints > 0 ||
      isMobilePhone();

    // If running on a mobile phone, completely disable parallax & gyro prompts
    if (isMobilePhone()) {
      this.isGyroActive = false;
      this.targetX = 0;
      this.targetY = 0;
      this.x = 0;
      this.y = 0;
      return;
    }

    // 1. Desktop Mouse Movement (For PC / Laptop)
    const handleMouseMove = (e: MouseEvent) => {
      this.targetX = (e.clientX / window.innerWidth) * 2 - 1;
      this.targetY = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener("mousemove", handleMouseMove, { passive: true });

    // 3. High-Performance Smoothing Loop (60/120fps exponential lerp)
    const updateLoop = () => {
      const lerpFactor = this.isGyroActive ? 0.08 : 0.06;
      this.x += (this.targetX - this.x) * lerpFactor;
      this.y += (this.targetY - this.y) * lerpFactor;

      const state: ParallaxState = {
        x: this.x,
        y: this.y,
        targetX: this.targetX,
        targetY: this.targetY,
        isGyroActive: this.isGyroActive,
        isTouch: this.isTouch,
      };

      this.listeners.forEach((listener) => listener(state));
      this.animFrameId = requestAnimationFrame(updateLoop);
    };

    this.animFrameId = requestAnimationFrame(updateLoop);
  }

  public subscribe(listener: (state: ParallaxState) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getState(): ParallaxState {
    return {
      x: this.x,
      y: this.y,
      targetX: this.targetX,
      targetY: this.targetY,
      isGyroActive: this.isGyroActive,
      isTouch: this.isTouch,
    };
  }
}

export const parallaxManager =
  typeof window !== "undefined"
    ? ParallaxInputManager.getInstance()
    : (null as unknown as ParallaxInputManager);

/**
 * React hook to access smooth parallax values in React components
 */
export function useParallax() {
  const [state, setState] = useState<ParallaxState>(() => {
    if (typeof window !== "undefined" && parallaxManager) {
      return parallaxManager.getState();
    }
    return {
      x: 0,
      y: 0,
      targetX: 0,
      targetY: 0,
      isGyroActive: false,
      isTouch: false,
    };
  });

  useEffect(() => {
    if (!parallaxManager) return;
    const unsubscribe = parallaxManager.subscribe(setState);
    return unsubscribe;
  }, []);

  return state;
}

/**
 * Direct ref-based accessor for Three.js useFrame / RAF loops without React re-renders
 */
export function getParallaxState(): ParallaxState {
  if (typeof window !== "undefined" && parallaxManager) {
    return parallaxManager.getState();
  }
  return {
    x: 0,
    y: 0,
    targetX: 0,
    targetY: 0,
    isGyroActive: false,
    isTouch: false,
  };
}
