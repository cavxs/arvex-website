"use client";
import React, { useState, useEffect, useRef } from "react";
import {
  AetherApp,
  NeuralApp,
  VortexApp,
  WeatherApp,
  CameraApp,
  WallpaperApp,
  BrowserApp,
  MusicApp,
  PhoneDialerApp,
  MessagesApp,
  NotesApp,
} from "./PhoneApps";

interface MobileArvexOSProps {
  initialApp?: string;
  onAppChange?: (app: string) => void;
  style?: React.CSSProperties;
}

export const MobileArvexOS: React.FC<MobileArvexOSProps> = ({
  initialApp = "home",
  onAppChange,
  style,
}) => {
  const [activeApp, setActiveApp] = useState<string>(initialApp);
  const [currentTime, setCurrentTime] = useState("12:00");
  const [currentDate, setCurrentDate] = useState("Tuesday, Aug 25");
  const [batteryLevel] = useState(98);
  const [activeWallpaper, setActiveWallpaper] = useState<string>(
    "radial-gradient(ellipse at 50% 0%, #1e1b4b 0%, #09090b 70%, #030712 100%)",
  );

  // Sync with external initialApp changes if provided
  useEffect(() => {
    if (initialApp && initialApp !== activeApp) {
      setActiveApp(initialApp);
    }
  }, [initialApp]);

  // Live clock
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const hours = now.getHours().toString().padStart(2, "0");
      const minutes = now.getMinutes().toString().padStart(2, "0");
      setCurrentTime(`${hours}:${minutes}`);

      const options: Intl.DateTimeFormatOptions = {
        weekday: "short",
        month: "short",
        day: "numeric",
      };
      setCurrentDate(now.toLocaleDateString("en-US", options));
    };

    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  // Listen for wallpaper updates from the WallpaperApp
  useEffect(() => {
    const handleWallpaperChange = (e: Event) => {
      const customDetail = (e as CustomEvent).detail;
      if (typeof customDetail === "string") {
        setActiveWallpaper(customDetail);
      }
    };
    window.addEventListener("arvex-wallpaper-changed", handleWallpaperChange);
    return () =>
      window.removeEventListener("arvex-wallpaper-changed", handleWallpaperChange);
  }, []);

  const openApp = (appName: string) => {
    setActiveApp(appName);
    if (onAppChange) onAppChange(appName);
  };

  const closeApp = () => {
    setActiveApp("home");
    if (onAppChange) onAppChange("home");
  };

  return (
    <div
      className="mobile-arvex-os"
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        minHeight: "100dvh",
        background: activeWallpaper,
        color: "#ffffff",
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', Roboto, sans-serif",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        userSelect: "none",
        WebkitUserSelect: "none",
        ...style,
      }}
    >
      {/* ─── TOP STATUS BAR ─── */}
      <div
        style={{
          height: "44px",
          paddingLeft: "20px",
          paddingRight: "20px",
          paddingTop: "6px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          fontSize: "14px",
          fontWeight: 600,
          letterSpacing: "-0.2px",
          zIndex: 40,
          color: "rgba(255, 255, 255, 0.95)",
        }}
      >
        {/* Left: Clock */}
        <span style={{ minWidth: "45px" }}>{currentTime}</span>

        {/* Center: Dynamic Capsule Indicator */}
        <div
          style={{
            background: "rgba(0, 0, 0, 0.65)",
            backdropFilter: "blur(16px)",
            WebkitBackdropFilter: "blur(16px)",
            border: "1px solid rgba(255, 255, 255, 0.12)",
            borderRadius: "20px",
            padding: "4px 12px",
            display: "flex",
            alignItems: "center",
            gap: "8px",
            fontSize: "11px",
            fontWeight: 700,
            letterSpacing: "0.05em",
            boxShadow: "0 4px 12px rgba(0, 0, 0, 0.4)",
            cursor: "pointer",
          }}
          onClick={() => openApp(activeApp === "home" ? "aether" : "home")}
        >
          <span
            style={{
              width: "6px",
              height: "6px",
              borderRadius: "50%",
              backgroundColor: activeApp !== "home" ? "#38bdf8" : "#22c55e",
              boxShadow:
                activeApp !== "home"
                  ? "0 0 8px #38bdf8"
                  : "0 0 8px #22c55e",
            }}
          />
          <span style={{ textTransform: "uppercase" }}>
            {activeApp !== "home" ? activeApp : "ARVEX OS"}
          </span>
        </div>

        {/* Right: Icons (Signal, 5G, Battery) */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            minWidth: "45px",
            justifyContent: "flex-end",
          }}
        >
          <span style={{ fontSize: "11px", fontWeight: 700 }}>5G</span>
          {/* Signal Bars */}
          <svg width="14" height="10" viewBox="0 0 16 12" fill="currentColor">
            <rect x="1" y="8" width="2.5" height="4" rx="0.5" />
            <rect x="5" y="5.5" width="2.5" height="6.5" rx="0.5" />
            <rect x="9" y="3" width="2.5" height="9" rx="0.5" />
            <rect x="13" y="0.5" width="2.5" height="11.5" rx="0.5" />
          </svg>

          {/* Battery */}
          <div
            style={{
              width: "20px",
              height: "10px",
              border: "1.5px solid rgba(255, 255, 255, 0.8)",
              borderRadius: "3px",
              padding: "1px",
              display: "flex",
              alignItems: "center",
              position: "relative",
            }}
          >
            <div
              style={{
                width: `${batteryLevel}%`,
                height: "100%",
                backgroundColor: "#22c55e",
                borderRadius: "1px",
              }}
            />
            <div
              style={{
                position: "absolute",
                right: "-3.5px",
                top: "2.5px",
                width: "2px",
                height: "3.5px",
                backgroundColor: "rgba(255, 255, 255, 0.8)",
                borderRadius: "0 1px 1px 0",
              }}
            />
          </div>
        </div>
      </div>

      {/* ─── HOME SCREEN VIEW (Widgets & App Grid) ─── */}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "12px 18px 24px 18px",
          overflowY: "auto",
          WebkitOverflowScrolling: "touch",
          zIndex: 10,
        }}
      >
        {/* Top Section: Date & Dynamic Widgets */}
        <div>
          {/* Hero Clock Widget */}
          <div
            style={{
              padding: "8px 4px 18px 4px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-end",
            }}
          >
            <div>
              <div
                style={{
                  fontSize: "clamp(2.8rem, 12vw, 3.8rem)",
                  fontWeight: 800,
                  letterSpacing: "-2px",
                  lineHeight: 0.95,
                  color: "#ffffff",
                  textShadow: "0 4px 24px rgba(0, 0, 0, 0.4)",
                }}
              >
                {currentTime}
              </div>
              <div
                style={{
                  fontSize: "13px",
                  fontWeight: 600,
                  color: "rgba(255, 255, 255, 0.75)",
                  marginTop: "6px",
                  letterSpacing: "-0.2px",
                }}
              >
                {currentDate}
              </div>
            </div>

            {/* Quick Weather Pill */}
            <div
              style={{
                background: "rgba(255, 255, 255, 0.12)",
                backdropFilter: "blur(20px)",
                WebkitBackdropFilter: "blur(20px)",
                border: "1px solid rgba(255, 255, 255, 0.15)",
                borderRadius: "16px",
                padding: "8px 14px",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                cursor: "pointer",
                boxShadow: "0 8px 20px rgba(0,0,0,0.25)",
              }}
              onClick={() => openApp("weather")}
            >
              <span style={{ fontSize: "18px" }}>☀️</span>
              <div>
                <div style={{ fontSize: "14px", fontWeight: 700, lineHeight: 1 }}>
                  72°
                </div>
                <div
                  style={{
                    fontSize: "10px",
                    fontWeight: 500,
                    color: "rgba(255, 255, 255, 0.7)",
                    marginTop: "2px",
                  }}
                >
                  Sunny
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Widget Duo */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "12px",
              marginBottom: "22px",
            }}
          >
            {/* Widget 1: Aether Audio DSP Engine */}
            <div
              style={{
                background:
                  "linear-gradient(135deg, rgba(30, 27, 75, 0.6) 0%, rgba(15, 23, 42, 0.7) 100%)",
                backdropFilter: "blur(20px)",
                WebkitBackdropFilter: "blur(20px)",
                border: "1px solid rgba(99, 102, 241, 0.25)",
                borderRadius: "22px",
                padding: "14px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                height: "120px",
                cursor: "pointer",
                boxShadow: "0 10px 25px rgba(0, 0, 0, 0.3)",
                transition: "transform 0.2s ease",
              }}
              onClick={() => openApp("aether")}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <span
                  style={{
                    fontSize: "10px",
                    fontWeight: 800,
                    textTransform: "uppercase",
                    letterSpacing: "0.1em",
                    color: "#818cf8",
                  }}
                >
                  AETHER DSP
                </span>
                <span
                  style={{
                    width: "8px",
                    height: "8px",
                    borderRadius: "50%",
                    backgroundColor: "#818cf8",
                    boxShadow: "0 0 8px #818cf8",
                  }}
                />
              </div>

              {/* Animated Waveform Bars */}
              <div
                style={{
                  display: "flex",
                  alignItems: "flex-end",
                  gap: "3px",
                  height: "36px",
                }}
              >
                {[40, 75, 55, 90, 65, 80, 45, 95, 60, 85, 50, 70].map(
                  (h, idx) => (
                    <div
                      key={idx}
                      style={{
                        flex: 1,
                        height: `${h}%`,
                        backgroundColor: "#818cf8",
                        borderRadius: "2px",
                        opacity: 0.85,
                      }}
                    />
                  ),
                )}
              </div>

              <div
                style={{
                  fontSize: "11px",
                  fontWeight: 600,
                  color: "rgba(255, 255, 255, 0.9)",
                }}
              >
                Spatial Engine • Active
              </div>
            </div>

            {/* Widget 2: Neural Core AI */}
            <div
              style={{
                background:
                  "linear-gradient(135deg, rgba(6, 78, 59, 0.5) 0%, rgba(15, 23, 42, 0.7) 100%)",
                backdropFilter: "blur(20px)",
                WebkitBackdropFilter: "blur(20px)",
                border: "1px solid rgba(16, 185, 129, 0.25)",
                borderRadius: "22px",
                padding: "14px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                height: "120px",
                cursor: "pointer",
                boxShadow: "0 10px 25px rgba(0, 0, 0, 0.3)",
                transition: "transform 0.2s ease",
              }}
              onClick={() => openApp("neural")}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <span
                  style={{
                    fontSize: "10px",
                    fontWeight: 800,
                    textTransform: "uppercase",
                    letterSpacing: "0.1em",
                    color: "#34d399",
                  }}
                >
                  NEURAL AI
                </span>
                <span
                  style={{
                    width: "8px",
                    height: "8px",
                    borderRadius: "50%",
                    backgroundColor: "#34d399",
                    boxShadow: "0 0 8px #34d399",
                  }}
                />
              </div>

              <div>
                <div
                  style={{
                    fontSize: "20px",
                    fontWeight: 800,
                    color: "#ffffff",
                    letterSpacing: "-0.5px",
                  }}
                >
                  4.8 TFLOPS
                </div>
                <div
                  style={{
                    fontSize: "10px",
                    color: "rgba(255, 255, 255, 0.7)",
                    marginTop: "2px",
                  }}
                >
                  99.4% Inference Accuracy
                </div>
              </div>

              <div
                style={{
                  fontSize: "11px",
                  fontWeight: 600,
                  color: "rgba(255, 255, 255, 0.9)",
                }}
              >
                Tensor Flow • Running
              </div>
            </div>
          </div>

          {/* ─── 4-COLUMN APP GRID ─── */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4, 1fr)",
              rowGap: "20px",
              columnGap: "14px",
              justifyItems: "center",
              marginBottom: "20px",
            }}
          >
            {/* App 1: Aether */}
            <AppIcon
              name="Aether"
              gradient="linear-gradient(135deg, #6366f1 0%, #4338ca 100%)"
              icon={
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2">
                  <path d="M12 2v20M17 5v14M7 9v6M22 11v2M2 11v2" />
                </svg>
              }
              onClick={() => openApp("aether")}
            />

            {/* App 2: Neural */}
            <AppIcon
              name="Neural"
              gradient="linear-gradient(135deg, #10b981 0%, #047857 100%)"
              icon={
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2">
                  <circle cx="12" cy="12" r="3" />
                  <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
                </svg>
              }
              onClick={() => openApp("neural")}
            />

            {/* App 3: Vortex */}
            <AppIcon
              name="Vortex"
              gradient="linear-gradient(135deg, #ec4899 0%, #be185d 100%)"
              icon={
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2">
                  <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
                </svg>
              }
              onClick={() => openApp("vortex")}
            />

            {/* App 4: Weather */}
            <AppIcon
              name="Weather"
              gradient="linear-gradient(135deg, #f59e0b 0%, #d97706 100%)"
              icon={
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2">
                  <circle cx="12" cy="12" r="5" fill="#fff" />
                  <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
                </svg>
              }
              onClick={() => openApp("weather")}
            />

            {/* App 5: Camera */}
            <AppIcon
              name="Camera"
              gradient="linear-gradient(135deg, #64748b 0%, #334155 100%)"
              icon={
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2">
                  <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                  <circle cx="12" cy="13" r="4" />
                </svg>
              }
              onClick={() => openApp("camera")}
            />

            {/* App 6: Wallpaper */}
            <AppIcon
              name="Wallpaper"
              gradient="linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)"
              icon={
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                  <circle cx="8.5" cy="8.5" r="1.5" />
                  <polyline points="21 15 16 10 5 21" />
                </svg>
              }
              onClick={() => openApp("wallpaper")}
            />

            {/* App 7: Messages */}
            <AppIcon
              name="Messages"
              gradient="linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)"
              icon={
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
              }
              onClick={() => openApp("messages")}
            />

            {/* App 8: Notes */}
            <AppIcon
              name="Notes"
              gradient="linear-gradient(135deg, #fbbf24 0%, #b45309 100%)"
              icon={
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" y1="13" x2="8" y2="13" />
                  <line x1="16" y1="17" x2="8" y2="17" />
                </svg>
              }
              onClick={() => openApp("notes")}
            />
          </div>
        </div>

        {/* ─── BOTTOM FROSTED DOCK ─── */}
        <div>
          <div
            style={{
              background: "rgba(255, 255, 255, 0.12)",
              backdropFilter: "blur(28px)",
              WebkitBackdropFilter: "blur(28px)",
              border: "1px solid rgba(255, 255, 255, 0.18)",
              borderRadius: "30px",
              padding: "10px 18px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              boxShadow:
                "0 20px 40px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.2)",
              maxWidth: "340px",
              margin: "0 auto",
            }}
          >
            {/* Dock 1: Dialer */}
            <DockIcon
              gradient="linear-gradient(135deg, #22c55e 0%, #15803d 100%)"
              icon={
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.4">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                </svg>
              }
              onClick={() => openApp("phone")}
            />

            {/* Dock 2: Messages */}
            <DockIcon
              gradient="linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)"
              icon={
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.4">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
              }
              onClick={() => openApp("messages")}
            />

            {/* Dock 3: Music */}
            <DockIcon
              gradient="linear-gradient(135deg, #f43f5e 0%, #be123c 100%)"
              icon={
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.4">
                  <path d="M9 18V5l12-2v13" />
                  <circle cx="6" cy="18" r="3" />
                  <circle cx="18" cy="16" r="3" />
                </svg>
              }
              onClick={() => openApp("music")}
            />

            {/* Dock 4: Browser */}
            <DockIcon
              gradient="linear-gradient(135deg, #06b6d4 0%, #0e7490 100%)"
              icon={
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.4">
                  <circle cx="12" cy="12" r="10" />
                  <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" fill="#fff" stroke="none" />
                </svg>
              }
              onClick={() => openApp("browser")}
            />
          </div>

          {/* Interactive Hint */}
          <div
            style={{
              textAlign: "center",
              fontSize: "11px",
              fontWeight: 600,
              color: "rgba(255, 255, 255, 0.45)",
              marginTop: "12px",
              letterSpacing: "0.05em",
              textTransform: "uppercase",
            }}
          >
            Tap apps to interact • Scroll to continue
          </div>
        </div>
      </div>

      {/* ─── FULL-BLEED ACTIVE APP MODAL ─── */}
      {activeApp !== "home" && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundColor: "#030712",
            zIndex: 50,
            display: "flex",
            flexDirection: "column",
            animation: "arvexAppLaunch 0.28s cubic-bezier(0.16, 1, 0.3, 1) forwards",
          }}
        >
          {/* App Top Navigation Bar */}
          <div
            style={{
              height: "50px",
              paddingLeft: "16px",
              paddingRight: "16px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
              background: "rgba(10, 10, 15, 0.8)",
              backdropFilter: "blur(20px)",
              WebkitBackdropFilter: "blur(20px)",
              zIndex: 10,
            }}
          >
            <button
              onClick={closeApp}
              style={{
                background: "rgba(255, 255, 255, 0.12)",
                border: "none",
                borderRadius: "12px",
                padding: "6px 12px",
                color: "#ffffff",
                fontSize: "13px",
                fontWeight: 600,
                display: "flex",
                alignItems: "center",
                gap: "4px",
                cursor: "pointer",
              }}
            >
              <span>‹</span>
              <span>Home</span>
            </button>

            <span
              style={{
                fontSize: "14px",
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                color: "rgba(255, 255, 255, 0.9)",
              }}
            >
              {activeApp}
            </span>

            <div style={{ width: "60px" }} />
          </div>

          {/* App Body Container */}
          <div style={{ flex: 1, position: "relative", overflow: "hidden" }}>
            {activeApp === "aether" && <AetherApp onBack={closeApp} />}
            {activeApp === "neural" && <NeuralApp onBack={closeApp} />}
            {activeApp === "vortex" && <VortexApp onBack={closeApp} />}
            {activeApp === "weather" && <WeatherApp onBack={closeApp} />}
            {activeApp === "camera" && (
              <CameraApp onBack={closeApp} onOpenApp={openApp} isActive={true} />
            )}
            {activeApp === "wallpaper" && (
              <WallpaperApp onBack={closeApp} onOpenApp={openApp} isActive={true} />
            )}
            {activeApp === "browser" && <BrowserApp onBack={closeApp} />}
            {activeApp === "music" && <MusicApp onBack={closeApp} />}
            {activeApp === "phone" && <PhoneDialerApp onBack={closeApp} />}
            {activeApp === "messages" && <MessagesApp onBack={closeApp} />}
            {activeApp === "notes" && <NotesApp onBack={closeApp} />}
          </div>

          {/* Bottom Native Home Bar */}
          <div
            style={{
              height: "28px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              background: "rgba(0, 0, 0, 0.9)",
            }}
            onClick={closeApp}
          >
            <div
              style={{
                width: "130px",
                height: "4px",
                borderRadius: "2px",
                backgroundColor: "rgba(255, 255, 255, 0.6)",
              }}
            />
          </div>
        </div>
      )}

      {/* Animation Styles */}
      <style jsx global>{`
        @keyframes arvexAppLaunch {
          from {
            opacity: 0;
            transform: scale(0.92) translateY(20px);
          }
          to {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }
      `}</style>
    </div>
  );
};

// ─── HELPER APP ICON COMPONENT ───
const AppIcon: React.FC<{
  name: string;
  gradient: string;
  icon: React.ReactNode;
  onClick: () => void;
}> = ({ name, gradient, icon, onClick }) => {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "6px",
        cursor: "pointer",
        touchAction: "manipulation",
      }}
      onClick={onClick}
    >
      <div
        style={{
          width: "58px",
          height: "58px",
          borderRadius: "16px",
          background: gradient,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: "0 8px 18px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.25)",
          transition: "transform 0.15s cubic-bezier(0.16, 1, 0.3, 1)",
        }}
        onTouchStart={(e) => (e.currentTarget.style.transform = "scale(0.92)")}
        onTouchEnd={(e) => (e.currentTarget.style.transform = "scale(1)")}
      >
        {icon}
      </div>
      <span
        style={{
          fontSize: "11px",
          fontWeight: 600,
          color: "rgba(255, 255, 255, 0.9)",
          letterSpacing: "-0.1px",
        }}
      >
        {name}
      </span>
    </div>
  );
};

// ─── HELPER DOCK ICON COMPONENT ───
const DockIcon: React.FC<{
  gradient: string;
  icon: React.ReactNode;
  onClick: () => void;
}> = ({ gradient, icon, onClick }) => {
  return (
    <div
      style={{
        width: "52px",
        height: "52px",
        borderRadius: "14px",
        background: gradient,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: "pointer",
        boxShadow: "0 6px 14px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.2)",
        transition: "transform 0.15s cubic-bezier(0.16, 1, 0.3, 1)",
        touchAction: "manipulation",
      }}
      onClick={onClick}
      onTouchStart={(e) => (e.currentTarget.style.transform = "scale(0.92)")}
      onTouchEnd={(e) => (e.currentTarget.style.transform = "scale(1)")}
    >
      {icon}
    </div>
  );
};
