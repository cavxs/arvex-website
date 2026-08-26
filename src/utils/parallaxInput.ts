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

    // 1. Desktop Mouse Movement (Strictly ignored on mobile phones)
    const handleMouseMove = (e: MouseEvent) => {
      // On mobile phones, parallax is strictly driven by the gyroscope, never taps/scrolls/mouse
      if (isMobilePhone()) return;

      // If we don't have active gyro, let desktop mouse control the parallax
      if (!this.isGyroActive) {
        this.targetX = (e.clientX / window.innerWidth) * 2 - 1;
        this.targetY = -(e.clientY / window.innerHeight) * 2 + 1;
      }
    };
    window.addEventListener("mousemove", handleMouseMove, { passive: true });

    // 2. Mobile DeviceOrientation (Gyroscope)
    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null) return;

      this.isGyroActive = true;

      // Gamma: Left-to-right roll (-90 to 90)
      const gamma = e.gamma || 0;
      // Beta: Front-to-back pitch (-180 to 180)
      const beta = e.beta || 0;

      // On initial gyro event, calibrate baseline so both DevTools (0 deg) and real handheld (45 deg) work instantly
      if (!this.hasCalibrated) {
        if (Math.abs(beta) < 15) {
          this.baselineBeta = 0;
        } else {
          this.baselineBeta = beta;
        }
        this.baselineGamma = Math.abs(gamma) < 10 ? 0 : gamma;
        this.hasCalibrated = true;
      }

      // Smooth slow auto-centering drift over time to accommodate posture shifts
      this.baselineBeta += (beta - this.baselineBeta) * 0.001;
      this.baselineGamma += (gamma - this.baselineGamma) * 0.001;

      const deltaGamma = gamma - this.baselineGamma;
      const deltaBeta = beta - this.baselineBeta;

      // Handle screen orientation (portrait vs landscape)
      const orientation =
        (typeof window !== "undefined" && window.screen?.orientation?.type) ||
        "portrait-primary";

      let rawX = 0;
      let rawY = 0;

      if (orientation.includes("landscape-primary")) {
        rawX = deltaBeta / this.tiltRangeBeta;
        rawY = deltaGamma / this.tiltRangeGamma;
      } else if (orientation.includes("landscape-secondary")) {
        rawX = -deltaBeta / this.tiltRangeBeta;
        rawY = -deltaGamma / this.tiltRangeGamma;
      } else {
        // Portrait
        rawX = deltaGamma / this.tiltRangeGamma;
        rawY = deltaBeta / this.tiltRangeBeta;
      }

      // Clamp smoothly between -1.0 and 1.0
      this.targetX = Math.max(-1, Math.min(1, rawX));
      this.targetY = Math.max(-1, Math.min(1, rawY));
    };

    // iOS 13+ permission helper (must be requested on direct user click/interaction)
    const requestiOSPermission = () => {
      if (this.permissionRequested) return;
      this.permissionRequested = true;

      if (
        typeof DeviceOrientationEvent !== "undefined" &&
        typeof (DeviceOrientationEvent as any).requestPermission === "function"
      ) {
        try {
          (DeviceOrientationEvent as any)
            .requestPermission()
            .then((response: string) => {
              if (response === "granted") {
                window.addEventListener("deviceorientation", handleOrientation, {
                  passive: true,
                });
              }
            })
            .catch(() => {
              // Silently fall back if denied or unprompted
              this.isGyroActive = false;
            });
        } catch {
          this.isGyroActive = false;
        }
      }
    };

    // Standard Android / modern non-iOS listener
    window.addEventListener("deviceorientation", handleOrientation, {
      passive: true,
    });

    window.addEventListener("gyro-permission-granted", () => {
      window.addEventListener("deviceorientation", handleOrientation, {
        passive: true,
      });
    });

    // Attach permission trigger on first direct user gesture (click/touchend)
    window.addEventListener("touchend", requestiOSPermission, {
      once: true,
      passive: true,
    });
    window.addEventListener("click", requestiOSPermission, {
      once: true,
      passive: true,
    });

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
