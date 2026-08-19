"use client";
import React, { useState, useEffect, useRef } from "react";

// ─── IN-MEMORY RAM PHOTO STORE ────────────────────────────────────────────────
const ramPhotosStore: string[] = [];

export const addPhotoToRAM = (photoUrl: string) => {
  if (!ramPhotosStore.includes(photoUrl)) {
    ramPhotosStore.unshift(photoUrl);
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("arvex-ram-photos-updated", { detail: [...ramPhotosStore] })
    );
  }
};

export const getRAMPhotos = (): string[] => {
  return [...ramPhotosStore];
};

interface AppProps {
  onBack: () => void;
  onOpenApp?: (app: string) => void;
  isActive?: boolean;
}

// ─── SCROLLABLE CONTAINER (DRAG-SCROLL & WHEEL ISOLATION) ───────────────────
export const ScrollableContainer: React.FC<{
  children: React.ReactNode;
  style?: React.CSSProperties;
  className?: string;
}> = ({ children, style, className }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);
  const startYRef = useRef(0);
  const scrollTopRef = useRef(0);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!containerRef.current) return;
    isDraggingRef.current = true;
    startYRef.current = e.pageY - containerRef.current.offsetTop;
    scrollTopRef.current = containerRef.current.scrollTop;
    containerRef.current.style.cursor = "grabbing";
    containerRef.current.style.userSelect = "none";
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDraggingRef.current || !containerRef.current) return;
    e.preventDefault();
    const y = e.pageY - containerRef.current.offsetTop;
    const walk = (y - startYRef.current) * 1.5;
    containerRef.current.scrollTop = scrollTopRef.current - walk;
  };

  const handleMouseUp = () => {
    isDraggingRef.current = false;
    if (containerRef.current) {
      containerRef.current.style.cursor = "grab";
      containerRef.current.style.removeProperty("user-select");
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.stopPropagation();
  };

  return (
    <div
      ref={containerRef}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onWheel={handleWheel}
      className={className}
      style={{
        overflowY: "auto",
        cursor: "grab",
        touchAction: "pan-y",
        WebkitOverflowScrolling: "touch",
        ...style,
      }}
    >
      {children}
    </div>
  );
};

// ─── AETHER APP (AUDIO ENGINE & CONTROL) ───────────────────────────────────────
export const AetherApp: React.FC<AppProps> = ({ onBack }) => {
  const [activeTab, setActiveTab] = useState<"controls" | "spatial" | "logs">("controls");
  const [volume, setVolume] = useState<number>(75);
  const [bass, setBass] = useState<number>(60);
  const [reverb, setReverb] = useState<number>(30);
  const [spatialWidth, setSpatialWidth] = useState<number>(50);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [preset, setPreset] = useState<string>("default");

  // Spatial audio positioning
  const [sourcePos, setSourcePos] = useState<{ x: number; y: number }>({ x: 120, y: 70 });
  const spatialContainerRef = useRef<HTMLDivElement>(null);

  // Diagnostics log terminal
  const [logs, setLogs] = useState<string[]>([
    "AETHER DSP ENGINE INITIALIZED",
    "CORE COMPILER: CLANG v16.0",
    "BUFFER RESOLUTION: 32-BIT FLOAT",
    "SAMPLE RATE: 96000 HZ",
    "STATUS: RUNNING - OK",
  ]);
  const [isCalibrating, setIsCalibrating] = useState<boolean>(false);
  const logsEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll logs
  useEffect(() => {
    if (logsEndRef.current) {
      logsEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [logs]);

  // Handle Preset changes
  const applyPreset = (pName: string) => {
    setPreset(pName);
    if (pName === "ambient") {
      setVolume(60);
      setBass(25);
      setReverb(85);
      setSpatialWidth(90);
    } else if (pName === "bass") {
      setVolume(90);
      setBass(95);
      setReverb(20);
      setSpatialWidth(40);
    } else if (pName === "spatial") {
      setVolume(80);
      setBass(50);
      setReverb(65);
      setSpatialWidth(100);
    } else if (pName === "synth") {
      setVolume(85);
      setBass(75);
      setReverb(45);
      setSpatialWidth(70);
    } else {
      setVolume(75);
      setBass(60);
      setReverb(30);
      setSpatialWidth(50);
    }
  };

  // Run calibration routine
  const runCalibration = () => {
    if (isCalibrating) return;
    setIsCalibrating(true);
    setLogs((prev) => [...prev, "", ">> CALIBRATION ROUTINE INITIATED..."]);

    const steps = [
      "SYNTHESIZING 1000HZ PILOT TONE...",
      "SAMPLING STEREO INPUT PHASE DRIFT: 0.04 DEG - OK",
      "COMPUTING FINITE IMPULSE RESPONSE (FIR) COEFFICIENTS...",
      "ADJUSTING ACOUSTIC CORRECTION FILTER MATRIX...",
      "ALLOCATING ZERO-LATENCY DMA RING BUFFER...",
      "CALIBRATION CONCLUDED successfully.",
    ];

    steps.forEach((step, idx) => {
      setTimeout(() => {
        setLogs((prev) => [...prev, `[DSP] ${step}`]);
        if (idx === steps.length - 1) {
          setIsCalibrating(false);
        }
      }, (idx + 1) * 800);
    });
  };

  // Calculate Spatial values
  const listenerPos = { x: 130, y: 110 }; // Centered on grid
  const dx = sourcePos.x - listenerPos.x;
  const dy = sourcePos.y - listenerPos.y;
  const distance = Math.sqrt(dx * dx + dy * dy);
  const distanceMeters = (distance / 20).toFixed(1);
  
  const balanceLeft = Math.max(0, Math.min(100, Math.round(50 - (dx / 130) * 50)));
  const balanceRight = 100 - balanceLeft;

  const handleSpatialClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!spatialContainerRef.current) return;
    const rect = spatialContainerRef.current.getBoundingClientRect();
    const x = Math.max(10, Math.min(250, e.clientX - rect.left));
    const y = Math.max(10, Math.min(190, e.clientY - rect.top));
    setSourcePos({ x, y });
  };

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        height: "100%",
        background: "linear-gradient(180deg, #150f24 0%, #0c0817 100%)",
        boxSizing: "border-box",
        borderRadius: "32px",
        overflow: "hidden",
      }}
    >
      {/* Header */}
      <div style={{ padding: "20px 20px 10px 20px" }}>
        <div
          onClick={onBack}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            fontSize: "11px",
            opacity: 0.6,
            marginBottom: "12px",
            fontWeight: "bold",
            letterSpacing: "1px",
            cursor: "pointer",
            transition: "opacity 0.2s",
          }}
          onMouseEnter={(e) => (e.currentTarget.style.opacity = "1")}
          onMouseLeave={(e) => (e.currentTarget.style.opacity = "0.6")}
        >
          <span>← BACK TO SYSTEMS</span>
        </div>
        <span
          style={{
            fontSize: "10px",
            color: "#c084fc",
            fontWeight: "bold",
            letterSpacing: "2px",
          }}
        >
          01 / AUDIO CONTROL
        </span>
        <h2
          style={{
            fontSize: "22px",
            margin: "4px 0",
            fontWeight: "800",
            letterSpacing: "-0.5px",
          }}
        >
          Aether Engine
        </h2>
      </div>

      {/* Tabs */}
      <div
        style={{
          display: "flex",
          borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
          margin: "0 16px",
          paddingBottom: "8px",
          gap: "12px",
        }}
      >
        {(["controls", "spatial", "logs"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              background: "none",
              border: "none",
              color: activeTab === tab ? "#c084fc" : "rgba(255,255,255,0.4)",
              fontWeight: "bold",
              fontSize: "12px",
              cursor: "pointer",
              padding: "4px 6px",
              position: "relative",
              textTransform: "capitalize",
              outline: "none",
            }}
          >
            {tab}
            {activeTab === tab && (
              <span
                style={{
                  position: "absolute",
                  bottom: "-9px",
                  left: 0,
                  right: 0,
                  height: "2px",
                  backgroundColor: "#c084fc",
                  borderRadius: "1px",
                }}
              />
            )}
          </button>
        ))}
      </div>

      {/* Content Body */}
      <div
        style={{
          flex: 1,
          padding: "16px",
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          gap: "14px",
          boxSizing: "border-box",
        }}
      >
        {activeTab === "controls" && (
          <>
            {/* Waveform Visualization */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "5px",
                height: "85px",
                background: "rgba(0,0,0,0.35)",
                borderRadius: "14px",
                border: "1px solid rgba(192, 132, 252, 0.15)",
                position: "relative",
                overflow: "hidden",
              }}
            >
              {[
                0.7, 0.4, 0.9, 0.6, 0.3, 0.75, 0.95, 0.5, 0.85, 0.4,
                0.6, 0.3, 0.7, 0.9, 0.55, 0.8, 0.4, 0.7, 0.65, 0.3,
              ].map((val, i) => {
                const activeAmp = isPlaying ? (val * (volume / 100) * (0.6 + (bass / 100) * 0.4)) : 0.08;
                const duration = isPlaying ? `${0.5 + (100 - bass) * 0.005}s` : "0s";
                return (
                  <div
                    key={i}
                    style={{
                      width: "5px",
                      height: `${activeAmp * 90}%`,
                      background: isPlaying
                        ? "linear-gradient(to top, #7c3aed, #c084fc)"
                        : "rgba(255,255,255,0.15)",
                      borderRadius: "2px",
                      transformOrigin: "center",
                      animation: isPlaying
                        ? `bounce-eq ${duration} ease-in-out infinite alternate`
                        : "none",
                      animationDelay: isPlaying ? `${i * 0.04}s` : "0s",
                      transition: "height 0.2s ease, background-color 0.2s",
                    }}
                  />
                );
              })}

              {/* Central Play Indicator */}
              <button
                onClick={() => setIsPlaying(!isPlaying)}
                style={{
                  position: "absolute",
                  width: "36px",
                  height: "36px",
                  borderRadius: "50%",
                  backgroundColor: "rgba(192, 132, 252, 0.9)",
                  border: "1px solid rgba(255, 255, 255, 0.2)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  color: "#000",
                  outline: "none",
                  boxShadow: "0 4px 12px rgba(124, 58, 237, 0.3)",
                  transition: "transform 0.1s active",
                }}
              >
                {isPlaying ? (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                    <rect x="6" y="4" width="4" height="16" />
                    <rect x="14" y="4" width="4" height="16" />
                  </svg>
                ) : (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                    <polygon points="5 3 19 12 5 21 5 3" />
                  </svg>
                )}
              </button>
            </div>

            {/* Presets Grid */}
            <div>
              <span style={{ fontSize: "10px", color: "rgba(255,255,255,0.4)", fontWeight: "bold", letterSpacing: "1px" }}>
                DSP SOUND PRESETS
              </span>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(2, 1fr)",
                  gap: "8px",
                  marginTop: "6px",
                }}
              >
                {[
                  { id: "default", label: "Default EQ" },
                  { id: "ambient", label: "Ambient Space" },
                  { id: "bass", label: "Cyberpunk Bass" },
                  { id: "spatial", label: "Spatial 3D" },
                  { id: "synth", label: "Synth Core" },
                ].map((p) => (
                  <button
                    key={p.id}
                    onClick={() => applyPreset(p.id)}
                    style={{
                      background: preset === p.id ? "rgba(192, 132, 252, 0.2)" : "rgba(255,255,255,0.03)",
                      border: preset === p.id ? "1px solid #c084fc" : "1px solid rgba(255,255,255,0.08)",
                      borderRadius: "8px",
                      color: preset === p.id ? "#c084fc" : "rgba(255,255,255,0.8)",
                      padding: "8px 6px",
                      fontSize: "11px",
                      fontWeight: "bold",
                      cursor: "pointer",
                      textAlign: "center",
                      transition: "all 0.2s",
                      outline: "none",
                    }}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Sliders */}
            <div style={{ display: "flex", flexDirection: "column", gap: "12px", background: "rgba(0,0,0,0.2)", padding: "12px", borderRadius: "12px", border: "1px solid rgba(255,255,255,0.03)" }}>
              {/* Volume Slider */}
              <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px" }}>
                  <span style={{ opacity: 0.6 }}>Engine Volume</span>
                  <span style={{ color: "#c084fc", fontWeight: "bold" }}>{volume}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={volume}
                  onChange={(e) => {
                    setVolume(parseInt(e.target.value));
                    setPreset("custom");
                  }}
                  style={{
                    width: "100%",
                    accentColor: "#c084fc",
                    cursor: "pointer",
                  }}
                />
              </div>

              {/* Bass Boost */}
              <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px" }}>
                  <span style={{ opacity: 0.6 }}>Dynamic Bass Boost</span>
                  <span style={{ color: "#c084fc", fontWeight: "bold" }}>{bass}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={bass}
                  onChange={(e) => {
                    setBass(parseInt(e.target.value));
                    setPreset("custom");
                  }}
                  style={{
                    width: "100%",
                    accentColor: "#c084fc",
                    cursor: "pointer",
                  }}
                />
              </div>

              {/* Reverb Size */}
              <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px" }}>
                  <span style={{ opacity: 0.6 }}>Acoustic Reverb Decay</span>
                  <span style={{ color: "#c084fc", fontWeight: "bold" }}>{reverb}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={reverb}
                  onChange={(e) => {
                    setReverb(parseInt(e.target.value));
                    setPreset("custom");
                  }}
                  style={{
                    width: "100%",
                    accentColor: "#c084fc",
                    cursor: "pointer",
                  }}
                />
              </div>
            </div>
          </>
        )}

        {/* Spatial tab */}
        {activeTab === "spatial" && (
          <>
            <div style={{ fontSize: "11px", opacity: 0.6, lineHeight: "1.4" }}>
              Drag or tap the audio source (purple dot) to reposition the 3D spatial field.
            </div>

            {/* Radar Field Wrapper */}
            <div
              ref={spatialContainerRef}
              onClick={handleSpatialClick}
              style={{
                position: "relative",
                height: "200px",
                background: "radial-gradient(circle, #25163f 0%, #0d081b 90%)",
                borderRadius: "14px",
                border: "1px solid rgba(192, 132, 252, 0.25)",
                overflow: "hidden",
                cursor: "crosshair",
              }}
            >
              {/* Radar circular rings */}
              <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)", width: "160px", height: "160px", borderRadius: "50%", border: "1px dashed rgba(192,132,252,0.15)", pointerEvents: "none" }} />
              <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)", width: "100px", height: "100px", borderRadius: "50%", border: "1px dashed rgba(192,132,252,0.2)", pointerEvents: "none" }} />
              <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)", width: "40px", height: "40px", borderRadius: "50%", border: "1px dashed rgba(192,132,252,0.3)", pointerEvents: "none" }} />

              {/* Grid axes */}
              <div style={{ position: "absolute", top: "50%", left: 0, right: 0, height: "1px", backgroundColor: "rgba(192,132,252,0.1)", pointerEvents: "none" }} />
              <div style={{ position: "absolute", left: "50%", top: 0, bottom: 0, width: "1px", backgroundColor: "rgba(192,132,252,0.1)", pointerEvents: "none" }} />

              {/* Listener Node (fixed center) */}
              <div
                style={{
                  position: "absolute",
                  left: `${listenerPos.x}px`,
                  top: `${listenerPos.y}px`,
                  width: "12px",
                  height: "12px",
                  borderRadius: "50%",
                  backgroundColor: "#ffffff",
                  transform: "translate(-50%, -50%)",
                  boxShadow: "0 0 10px #fff",
                  zIndex: 2,
                  pointerEvents: "none",
                }}
              >
                <div style={{ position: "absolute", inset: "-6px", border: "1px solid rgba(255,255,255,0.4)", borderRadius: "50%", animation: "pulse-ring 1.8s infinite" }} />
              </div>

              {/* Draggable Source Node */}
              <div
                style={{
                  position: "absolute",
                  left: `${sourcePos.x}px`,
                  top: `${sourcePos.y}px`,
                  width: "14px",
                  height: "14px",
                  borderRadius: "50%",
                  backgroundColor: "#c084fc",
                  transform: "translate(-50%, -50%)",
                  boxShadow: "0 0 12px #c084fc",
                  zIndex: 3,
                  pointerEvents: "none",
                  transition: "left 0.1s ease-out, top 0.1s ease-out",
                }}
              >
                <span style={{ position: "absolute", top: "-18px", left: "50%", transform: "translateX(-50%)", fontSize: "8px", fontWeight: "bold", whiteSpace: "nowrap", background: "rgba(0,0,0,0.75)", padding: "1px 4px", borderRadius: "3px", border: "1px solid rgba(192,132,252,0.4)" }}>
                  SOURCE
                </span>
              </div>

              {/* Pulsing connections */}
              <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}>
                <line
                  x1={listenerPos.x}
                  y1={listenerPos.y}
                  x2={sourcePos.x}
                  y2={sourcePos.y}
                  stroke="rgba(192, 132, 252, 0.4)"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                />
              </svg>
            </div>

            {/* Spatial Stats card */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "10px", background: "rgba(0,0,0,0.3)", padding: "10px", borderRadius: "10px", fontSize: "11px", border: "1px solid rgba(255,255,255,0.05)" }}>
              <div>
                <span style={{ opacity: 0.5, display: "block" }}>DISTANCE</span>
                <span style={{ fontWeight: "bold", fontSize: "13px", color: "#c084fc" }}>{distanceMeters} meters</span>
              </div>
              <div>
                <span style={{ opacity: 0.5, display: "block" }}>STEREO BALANCE</span>
                <span style={{ fontWeight: "bold", fontSize: "12px", fontFamily: "monospace" }}>
                  L: {balanceLeft}% / R: {balanceRight}%
                </span>
              </div>
            </div>
          </>
        )}

        {/* Logs Console tab */}
        {activeTab === "logs" && (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "10px", color: "rgba(255,255,255,0.4)", fontWeight: "bold" }}>
                REAL-TIME DSP BUFFER FEED
              </span>
              <button
                onClick={runCalibration}
                disabled={isCalibrating}
                style={{
                  background: isCalibrating ? "rgba(255,255,255,0.05)" : "rgba(192, 132, 252, 0.15)",
                  border: isCalibrating ? "1px solid rgba(255,255,255,0.1)" : "1px solid rgba(192, 132, 252, 0.4)",
                  borderRadius: "6px",
                  color: isCalibrating ? "rgba(255,255,255,0.3)" : "#c084fc",
                  fontSize: "9px",
                  fontWeight: "bold",
                  padding: "4px 8px",
                  cursor: isCalibrating ? "not-allowed" : "pointer",
                  outline: "none",
                }}
              >
                {isCalibrating ? "RUNNING..." : "CALIBRATE"}
              </button>
            </div>

            {/* Console */}
            <div
              style={{
                flex: 1,
                minHeight: "180px",
                background: "#030206",
                border: "1px solid rgba(255,255,255,0.08)",
                borderRadius: "10px",
                padding: "10px",
                fontFamily: "monospace",
                fontSize: "10px",
                lineHeight: "1.4",
                color: "#10b981",
                overflowY: "auto",
                boxSizing: "border-box",
                display: "flex",
                flexDirection: "column",
                gap: "4px",
              }}
            >
              {logs.map((log, index) => (
                <div key={index} style={{ wordBreak: "break-all" }}>
                  {log.startsWith(">>") || log.includes("successfully") ? (
                    <span style={{ color: "#c084fc" }}>{log}</span>
                  ) : log.includes("DSP") ? (
                    <span style={{ color: "#34d399" }}>{log}</span>
                  ) : (
                    <span style={{ color: "rgba(255,255,255,0.6)" }}>{log}</span>
                  )}
                </div>
              ))}
              <div ref={logsEndRef} />
            </div>
          </>
        )}
      </div>

      {/* Footer Info */}
      <div
        style={{
          borderTop: "1px solid rgba(255,255,255,0.08)",
          padding: "12px 20px",
          display: "flex",
          justifyContent: "space-between",
          fontSize: "11px",
          opacity: 0.8,
          fontFamily: "monospace",
          background: "rgba(0,0,0,0.2)",
        }}
      >
        <span>DSP MODE: STEREO_HD</span>
        <span style={{ color: "#34d399" }}>RUNNING</span>
      </div>
    </div>
  );
};


// ─── NEURAL APP (AI SEMANTIC ENGINE) ──────────────────────────────────────────
export const NeuralApp: React.FC<AppProps> = ({ onBack }) => {
  const [activeTab, setActiveTab] = useState<"network" | "terminal" | "diagnostics">("network");
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [isComputing, setIsComputing] = useState<boolean>(false);
  const [computeProgress, setComputeProgress] = useState<number>(0);
  const [accuracy, setAccuracy] = useState<number>(98.42);

  // Chat/Terminal system
  const [promptInput, setPromptInput] = useState<string>("");
  const [chatLog, setChatLog] = useState<{ sender: "user" | "core"; text: string; time: string }[]>([
    { sender: "core", text: "NEURAL COGNITIVE CLUSTER ONLINE. Ready for query routing.", time: "20:30" }
  ]);
  const [isTypingResponse, setIsTypingResponse] = useState<boolean>(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Live fluctuating diagnostics
  const [flops, setFlops] = useState<number>(92.4);
  const [temp, setTemp] = useState<number>(62.5);
  const [gpuLoad, setGpuLoad] = useState<number>(72);
  const [tpuLoad, setTpuLoad] = useState<number>(44);
  const [vram, setVram] = useState<number>(9.8);
  const [isPurging, setIsPurging] = useState<boolean>(false);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [chatLog, isTypingResponse]);

  // Periodic fluctuation simulation
  useEffect(() => {
    const interval = setInterval(() => {
      if (!isPurging) {
        setFlops((prev) => parseFloat((prev + (Math.random() - 0.5) * 1.2).toFixed(1)));
        setTemp((prev) => parseFloat((prev + (Math.random() - 0.5) * 0.4).toFixed(1)));
        setGpuLoad((prev) => Math.max(30, Math.min(100, Math.round(prev + (Math.random() - 0.5) * 6))));
        setTpuLoad((prev) => Math.max(20, Math.min(100, Math.round(prev + (Math.random() - 0.5) * 4))));
        setVram((prev) => parseFloat(Math.max(6.0, Math.min(16.0, prev + (Math.random() - 0.5) * 0.15)).toFixed(1)));
      }
    }, 2000);
    return () => clearInterval(interval);
  }, [isPurging]);

  // Purge Cache action
  const runPurge = () => {
    if (isPurging) return;
    setIsPurging(true);
    setFlops(24.5);
    setTemp(48.2);
    setGpuLoad(5);
    setTpuLoad(2);
    setVram(3.1);
    
    setTimeout(() => {
      setIsPurging(false);
      setFlops(91.8);
      setTemp(56.4);
      setGpuLoad(68);
      setTpuLoad(40);
      setVram(8.2);
    }, 1200);
  };

  // Run forward pass sequence
  const computeForwardPass = () => {
    if (isComputing) return;
    setIsComputing(true);
    setComputeProgress(0);
    
    const interval = setInterval(() => {
      setComputeProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setTimeout(() => {
            setIsComputing(false);
            setAccuracy(parseFloat((97.5 + Math.random() * 2.3).toFixed(2)));
          }, 400);
          return 100;
        }
        return prev + 25;
      });
    }, 200);
  };

  // Send AI Prompt
  const handleSendPrompt = (textToSend?: string) => {
    const rawInput = textToSend || promptInput;
    if (!rawInput.trim() || isTypingResponse) return;

    const userMsg = rawInput.trim();
    if (!textToSend) setPromptInput("");

    const now = new Date();
    const timeStr = `${now.getHours()}:${now.getMinutes().toString().padStart(2, "0")}`;
    setChatLog((prev) => [...prev, { sender: "user", text: userMsg, time: timeStr }]);
    
    setIsTypingResponse(true);

    setTimeout(() => {
      let responseText = "Query routed. No optimization triggers needed.";
      if (userMsg.toLowerCase().includes("optimize")) {
        responseText = "[ROUTER] Re-sharding complete. Latency down by -12.4%. Weights pruned: 8.5M.";
      } else if (userMsg.toLowerCase().includes("scale")) {
        responseText = "[CLUSTER] Dynamic scaling successful. Spin-up of 4 additional TPUs completed. Available FLOPs: 140.2 TFLOPS.";
      } else if (userMsg.toLowerCase().includes("purge")) {
        responseText = "[VRAM] Executed garbage collection in cache sectors. Purged 6.42 GB obsolete descriptors.";
      } else {
        responseText = `[INFERENCE] Core responded: Process ID 0x9f. Accuracy metrics: ${accuracy}%. Load threshold safe.`;
      }

      setChatLog((prev) => [...prev, { sender: "core", text: responseText, time: timeStr }]);
      setIsTypingResponse(false);
    }, 1000);
  };

  // Preset prompts
  const suggestions = [
    { label: "Optimize Latency", cmd: "Optimize routing paths & prune weights." },
    { label: "Scale TPU Core", cmd: "Scale clusters on TPU Node instances." },
    { label: "Purge Cache", cmd: "Purge VRAM descriptors & clear thread pools." }
  ];

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        height: "100%",
        background: "linear-gradient(180deg, #0b1329 0%, #060a17 100%)",
        boxSizing: "border-box",
        borderRadius: "32px",
        overflow: "hidden",
      }}
    >
      {/* Header */}
      <div style={{ padding: "20px 20px 10px 20px" }}>
        <div
          onClick={onBack}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            fontSize: "11px",
            opacity: 0.6,
            marginBottom: "12px",
            fontWeight: "bold",
            letterSpacing: "1px",
            cursor: "pointer",
            transition: "opacity 0.2s",
          }}
          onMouseEnter={(e) => (e.currentTarget.style.opacity = "1")}
          onMouseLeave={(e) => (e.currentTarget.style.opacity = "0.6")}
        >
          <span>← BACK TO SYSTEMS</span>
        </div>
        <span
          style={{
            fontSize: "10px",
            color: "#60a5fa",
            fontWeight: "bold",
            letterSpacing: "2px",
          }}
        >
          02 / AI SEMANTICS
        </span>
        <h2
          style={{
            fontSize: "22px",
            margin: "4px 0",
            fontWeight: "800",
            letterSpacing: "-0.5px",
          }}
        >
          Neural Core
        </h2>
      </div>

      {/* Tabs */}
      <div
        style={{
          display: "flex",
          borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
          margin: "0 16px",
          paddingBottom: "8px",
          gap: "12px",
        }}
      >
        {(["network", "terminal", "diagnostics"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              background: "none",
              border: "none",
              color: activeTab === tab ? "#60a5fa" : "rgba(255,255,255,0.4)",
              fontWeight: "bold",
              fontSize: "12px",
              cursor: "pointer",
              padding: "4px 6px",
              position: "relative",
              textTransform: "capitalize",
              outline: "none",
            }}
          >
            {tab}
            {activeTab === tab && (
              <span
                style={{
                  position: "absolute",
                  bottom: "-9px",
                  left: 0,
                  right: 0,
                  height: "2px",
                  backgroundColor: "#60a5fa",
                  borderRadius: "1px",
                }}
              />
            )}
          </button>
        ))}
      </div>

      {/* Content Body */}
      <div
        style={{
          flex: 1,
          padding: "16px",
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          gap: "14px",
          boxSizing: "border-box",
        }}
      >
        {activeTab === "network" && (
          <>
            <div style={{ fontSize: "11px", opacity: 0.6, lineHeight: "1.4" }}>
              Click nodes to trace activation parameters or run dynamic inference testing.
            </div>

            {/* Neural Net SVG */}
            <div
              style={{
                height: "170px",
                background: "rgba(0,0,0,0.3)",
                border: "1px solid rgba(96, 165, 250, 0.15)",
                borderRadius: "12px",
                position: "relative",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <svg width="240" height="150" style={{ pointerEvents: "none", position: "absolute" }}>
                <line x1="40" y1="40" x2="120" y2="25" stroke={isComputing && computeProgress >= 25 ? "#60a5fa" : "rgba(96,165,250,0.15)"} strokeWidth={isComputing && computeProgress >= 25 ? "2" : "1"} />
                <line x1="40" y1="40" x2="120" y2="75" stroke={isComputing && computeProgress >= 25 ? "#60a5fa" : "rgba(96,165,250,0.15)"} strokeWidth={isComputing && computeProgress >= 25 ? "2" : "1"} />
                <line x1="40" y1="40" x2="120" y2="125" stroke={isComputing && computeProgress >= 25 ? "#60a5fa" : "rgba(96,165,250,0.15)"} strokeWidth={isComputing && computeProgress >= 25 ? "2" : "1"} />

                <line x1="40" y1="110" x2="120" y2="25" stroke={isComputing && computeProgress >= 25 ? "#60a5fa" : "rgba(96,165,250,0.15)"} strokeWidth={isComputing && computeProgress >= 25 ? "2" : "1"} />
                <line x1="40" y1="110" x2="120" y2="75" stroke={isComputing && computeProgress >= 25 ? "#60a5fa" : "rgba(96,165,250,0.15)"} strokeWidth={isComputing && computeProgress >= 25 ? "2" : "1"} />
                <line x1="40" y1="110" x2="120" y2="125" stroke={isComputing && computeProgress >= 25 ? "#60a5fa" : "rgba(96,165,250,0.15)"} strokeWidth={isComputing && computeProgress >= 25 ? "2" : "1"} />

                <line x1="120" y1="25" x2="200" y2="75" stroke={isComputing && computeProgress >= 75 ? "#60a5fa" : "rgba(96,165,250,0.15)"} strokeWidth={isComputing && computeProgress >= 75 ? "2" : "1"} />
                <line x1="120" y1="75" x2="200" y2="75" stroke={isComputing && computeProgress >= 75 ? "#60a5fa" : "rgba(96,165,250,0.15)"} strokeWidth={isComputing && computeProgress >= 75 ? "2" : "1"} />
                <line x1="120" y1="125" x2="200" y2="75" stroke={isComputing && computeProgress >= 75 ? "#60a5fa" : "rgba(96,165,250,0.15)"} strokeWidth={isComputing && computeProgress >= 75 ? "2" : "1"} />
              </svg>

              {/* Layer 1 Nodes (Inputs) */}
              <div onClick={() => setSelectedNode("Input Node A\n• Layer: Input\n• Bias: N/A\n• Weight Vector: [0.82, 0.44]")} style={{ position: "absolute", left: "28px", top: "28px", width: "24px", height: "24px", borderRadius: "50%", background: selectedNode?.includes("Input Node A") ? "#60a5fa" : "#1e3a8a", border: "2px solid #60a5fa", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "8px", fontWeight: "bold" }}>InA</div>
              <div onClick={() => setSelectedNode("Input Node B\n• Layer: Input\n• Bias: N/A\n• Weight Vector: [0.91, 0.12]")} style={{ position: "absolute", left: "28px", top: "98px", width: "24px", height: "24px", borderRadius: "50%", background: selectedNode?.includes("Input Node B") ? "#60a5fa" : "#1e3a8a", border: "2px solid #60a5fa", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "8px", fontWeight: "bold" }}>InB</div>

              {/* Layer 2 Nodes (Hidden) */}
              <div onClick={() => setSelectedNode("Hidden Node 1\n• Layer: Hidden 1\n• Bias: +0.25\n• Weight Vector: [0.55]")} style={{ position: "absolute", left: "108px", top: "13px", width: "24px", height: "24px", borderRadius: "50%", background: selectedNode?.includes("Hidden Node 1") ? "#60a5fa" : "#1e3a8a", border: "2px solid #60a5fa", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "8px", fontWeight: "bold" }}>H1</div>
              <div onClick={() => setSelectedNode("Hidden Node 2\n• Layer: Hidden 1\n• Bias: -0.12\n• Weight Vector: [0.72]")} style={{ position: "absolute", left: "108px", top: "63px", width: "24px", height: "24px", borderRadius: "50%", background: selectedNode?.includes("Hidden Node 2") ? "#60a5fa" : "#1e3a8a", border: "2px solid #60a5fa", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "8px", fontWeight: "bold" }}>H2</div>
              <div onClick={() => setSelectedNode("Hidden Node 3\n• Layer: Hidden 1\n• Bias: +0.08\n• Weight Vector: [0.19]")} style={{ position: "absolute", left: "108px", top: "113px", width: "24px", height: "24px", borderRadius: "50%", background: selectedNode?.includes("Hidden Node 3") ? "#60a5fa" : "#1e3a8a", border: "2px solid #60a5fa", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "8px", fontWeight: "bold" }}>H3</div>

              {/* Layer 3 Node (Output) */}
              <div onClick={() => setSelectedNode("Output Node\n• Layer: Output\n• Bias: +0.42\n• Activation Function: Softmax")} style={{ position: "absolute", left: "188px", top: "63px", width: "24px", height: "24px", borderRadius: "50%", background: selectedNode?.includes("Output Node") ? "#60a5fa" : "#1e3a8a", border: "2px solid #60a5fa", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "8px", fontWeight: "bold" }}>Out</div>
              
              {/* Computing Overlay */}
              {isComputing && (
                <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.6)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "8px", borderRadius: "12px" }}>
                  <span style={{ fontSize: "10px", fontWeight: "bold", color: "#60a5fa", letterSpacing: "1px" }}>PROCESSING INFERENCE...</span>
                  <div style={{ width: "120px", height: "4px", backgroundColor: "rgba(255,255,255,0.1)", borderRadius: "2px", overflow: "hidden" }}>
                    <div style={{ width: `${computeProgress}%`, height: "100%", backgroundColor: "#60a5fa", transition: "width 0.2s" }} />
                  </div>
                </div>
              )}
            </div>

            {/* Selected Node Details Box */}
            <div style={{ background: "rgba(0,0,0,0.25)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: "10px", padding: "10px", minHeight: "68px", display: "flex", flexDirection: "column", justifyContent: "center" }}>
              {selectedNode ? (
                <div style={{ whiteSpace: "pre-line", fontSize: "10px", fontFamily: "monospace", color: "#60a5fa", lineHeight: "1.4" }}>
                  {selectedNode}
                </div>
              ) : (
                <div style={{ textAlign: "center", fontSize: "11px", opacity: 0.4 }}>
                  No node selected. Click nodes above to inspect.
                </div>
              )}
            </div>

            {/* Action Trigger */}
            <button
              onClick={computeForwardPass}
              disabled={isComputing}
              style={{
                width: "100%",
                background: "linear-gradient(135deg, #1e40af 0%, #2563eb 100%)",
                border: "none",
                borderRadius: "10px",
                color: "#ffffff",
                fontWeight: "bold",
                fontSize: "12px",
                padding: "10px 0",
                cursor: isComputing ? "not-allowed" : "pointer",
                boxShadow: "0 6px 16px rgba(37,99,235,0.25)",
                outline: "none",
              }}
            >
              {isComputing ? "CALCULATING FORWARD PASS..." : "COMPUTE FORWARD PASS"}
            </button>
          </>
        )}

        {activeTab === "terminal" && (
          <>
            <div
              style={{
                flex: 1,
                minHeight: "180px",
                background: "#030409",
                border: "1px solid rgba(255,255,255,0.08)",
                borderRadius: "12px",
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
                boxSizing: "border-box",
              }}
            >
              {/* Message log */}
              <div
                style={{
                  flex: 1,
                  padding: "10px",
                  overflowY: "auto",
                  fontSize: "10.5px",
                  lineHeight: "1.4",
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                }}
              >
                {chatLog.map((msg, index) => (
                  <div
                    key={index}
                    style={{
                      alignSelf: msg.sender === "user" ? "flex-end" : "flex-start",
                      maxWidth: "85%",
                      background: msg.sender === "user" ? "#1e3a8a" : "rgba(255,255,255,0.05)",
                      borderRadius: "10px",
                      padding: "8px 10px",
                      color: msg.sender === "user" ? "#ffffff" : "rgba(255,255,255,0.85)",
                      border: msg.sender === "user" ? "1px solid rgba(96,165,250,0.3)" : "1px solid rgba(255,255,255,0.05)",
                    }}
                  >
                    <div style={{ fontWeight: "bold", fontSize: "9px", opacity: 0.5, marginBottom: "2px" }}>
                      {msg.sender === "user" ? "LOCAL_USER" : "COGNITIVE_CORE"} ({msg.time})
                    </div>
                    <div>{msg.text}</div>
                  </div>
                ))}
                
                {isTypingResponse && (
                  <div style={{ alignSelf: "flex-start", background: "rgba(255,255,255,0.03)", borderRadius: "10px", padding: "8px 10px", color: "#60a5fa", animation: "pulse-ring 1s infinite", fontSize: "10px" }}>
                    CORE COMPUTING TRANSFORMS...
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Suggestions chips row */}
              <div style={{ display: "flex", gap: "6px", overflowX: "auto", padding: "6px 10px", borderTop: "1px solid rgba(255,255,255,0.05)", background: "rgba(0,0,0,0.2)" }}>
                {suggestions.map((s, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSendPrompt(s.cmd)}
                    style={{
                      flexShrink: 0,
                      background: "rgba(96,165,250,0.12)",
                      border: "1px solid rgba(96,165,250,0.25)",
                      borderRadius: "6px",
                      color: "#60a5fa",
                      fontSize: "9px",
                      padding: "3px 6px",
                      cursor: "pointer",
                      outline: "none",
                    }}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              {/* Form Input */}
              <div
                style={{
                  display: "flex",
                  borderTop: "1px solid rgba(255,255,255,0.08)",
                  background: "#080b13",
                }}
              >
                <input
                  type="text"
                  placeholder="Ask Neural Core..."
                  value={promptInput}
                  onChange={(e) => setPromptInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSendPrompt()}
                  style={{
                    flex: 1,
                    background: "none",
                    border: "none",
                    padding: "10px 12px",
                    color: "#ffffff",
                    fontSize: "11px",
                    outline: "none",
                  }}
                />
                <button
                  onClick={() => handleSendPrompt()}
                  style={{
                    background: "none",
                    border: "none",
                    color: "#60a5fa",
                    padding: "0 14px",
                    fontSize: "11px",
                    fontWeight: "bold",
                    cursor: "pointer",
                    outline: "none",
                  }}
                >
                  SEND
                </button>
              </div>
            </div>
          </>
        )}

        {activeTab === "diagnostics" && (
          <>
            {/* Cluster Stats Grid */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "10px" }}>
              <div style={{ background: "rgba(0,0,0,0.25)", padding: "10px", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.04)" }}>
                <span style={{ fontSize: "9px", opacity: 0.5, display: "block" }}>TENSORS CAP</span>
                <span style={{ fontSize: "15px", fontWeight: "bold", color: "#60a5fa", fontFamily: "monospace" }}>{flops} TFLOPS</span>
              </div>
              <div style={{ background: "rgba(0,0,0,0.25)", padding: "10px", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.04)" }}>
                <span style={{ fontSize: "9px", opacity: 0.5, display: "block" }}>CORE TEMP</span>
                <span style={{ fontSize: "15px", fontWeight: "bold", color: temp > 65 ? "#f43f5e" : "#60a5fa", fontFamily: "monospace" }}>{temp} °C</span>
              </div>
            </div>

            {/* Visual Load Gauges */}
            <div style={{ display: "flex", flexDirection: "column", gap: "12px", background: "rgba(0,0,0,0.15)", padding: "12px", borderRadius: "12px", border: "1px solid rgba(255,255,255,0.04)" }}>
              {/* GPU Load */}
              <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "10px" }}>
                  <span style={{ opacity: 0.6 }}>GPU Cluster load</span>
                  <span style={{ fontWeight: "bold", color: "#60a5fa" }}>{gpuLoad}%</span>
                </div>
                <div style={{ height: "6px", backgroundColor: "rgba(255,255,255,0.05)", borderRadius: "3px", overflow: "hidden" }}>
                  <div style={{ width: `${gpuLoad}%`, height: "100%", backgroundColor: "#60a5fa", borderRadius: "3px", transition: "width 0.5s" }} />
                </div>
              </div>

              {/* TPU Load */}
              <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "10px" }}>
                  <span style={{ opacity: 0.6 }}>TPU Semantic load</span>
                  <span style={{ fontWeight: "bold", color: "#60a5fa" }}>{tpuLoad}%</span>
                </div>
                <div style={{ height: "6px", backgroundColor: "rgba(255,255,255,0.05)", borderRadius: "3px", overflow: "hidden" }}>
                  <div style={{ width: `${tpuLoad}%`, height: "100%", backgroundColor: "#60a5fa", borderRadius: "3px", transition: "width 0.5s" }} />
                </div>
              </div>

              {/* VRAM memory */}
              <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "10px" }}>
                  <span style={{ opacity: 0.6 }}>Active VRAM usage</span>
                  <span style={{ fontWeight: "bold", color: "#60a5fa" }}>{vram} GB / 16.0 GB</span>
                </div>
                <div style={{ height: "6px", backgroundColor: "rgba(255,255,255,0.05)", borderRadius: "3px", overflow: "hidden" }}>
                  <div style={{ width: `${(vram / 16) * 100}%`, height: "100%", backgroundColor: "#60a5fa", borderRadius: "3px", transition: "width 0.5s" }} />
                </div>
              </div>
            </div>

            {/* Clear cache action */}
            <button
              onClick={runPurge}
              disabled={isPurging}
              style={{
                background: "rgba(96,165,250,0.12)",
                border: "1px solid rgba(96,165,250,0.3)",
                borderRadius: "10px",
                color: "#60a5fa",
                fontSize: "11px",
                fontWeight: "bold",
                padding: "8px 0",
                cursor: isPurging ? "not-allowed" : "pointer",
                outline: "none",
              }}
            >
              {isPurging ? "PURGING THREAD DIRECTORY..." : "PURGE RESOURCE CACHE"}
            </button>
          </>
        )}
      </div>

      {/* Footer Info */}
      <div
        style={{
          borderTop: "1px solid rgba(255,255,255,0.08)",
          padding: "12px 20px",
          display: "flex",
          justifyContent: "space-between",
          fontSize: "11px",
          opacity: 0.8,
          fontFamily: "monospace",
          background: "rgba(0,0,0,0.2)",
        }}
      >
        <span>NODE RESOLUTION: ACTIVE</span>
        <span style={{ color: "#34d399" }}>ONLINE</span>
      </div>
    </div>
  );
};


// ─── VORTEX APP (DEFI WALLET & PAY) ────────────────────────────────────────────
export const VortexApp: React.FC<AppProps> = ({ onBack }) => {
  const [activeTab, setActiveTab] = useState<"wallet" | "history" | "market">("wallet");
  const [selectedAsset, setSelectedAsset] = useState<"BTC" | "ETH" | "ARX">("BTC");

  // Wallet balances
  const [balances, setBalances] = useState<{ BTC: number; ETH: number; ARX: number }>({
    BTC: 12.435,
    ETH: 142.88,
    ARX: 52400.0,
  });

  // Swap Drawer state
  const [swapFrom, setSwapFrom] = useState<"BTC" | "ETH" | "ARX">("BTC");
  const [swapTo, setSwapTo] = useState<"BTC" | "ETH" | "ARX">("ETH");
  const [swapAmount, setSwapAmount] = useState<string>("");
  const [isSwapping, setIsSwapping] = useState<boolean>(false);
  const [showToast, setShowToast] = useState<string | null>(null);

  // Transaction state
  const [transactions, setTransactions] = useState<
    { type: "send" | "receive" | "swap"; asset: string; amt: string; date: string; status: string; hash: string }[]
  >([
    { type: "receive", asset: "BTC", amt: "+1.5 BTC", date: "Jul 18", status: "CONFIRMED", hash: "0x8f28d82a3bc9511ae883cde6b9f2" },
    { type: "send", asset: "ETH", amt: "-4.2 ETH", date: "Jul 16", status: "CONFIRMED", hash: "0x7a28e82d3cd9511ef982cde6b7e1" },
    { type: "swap", asset: "ARX", amt: "+5,000 ARX", date: "Jul 12", status: "CONFIRMED", hash: "0x4f29d92b3cc9511ae884cde6b9f2" },
  ]);
  const [selectedTx, setSelectedTx] = useState<typeof transactions[0] | null>(null);

  // Market Rates Watchlist
  const [rates, setRates] = useState<{ BTC: number; ETH: number; ARX: number; SOL: number }>({
    BTC: 64230,
    ETH: 3450,
    ARX: 1.25,
    SOL: 138.6,
  });
  const [rateDirections, setRateDirections] = useState<{ [key: string]: "up" | "down" }>({});

  // Market rate fluctuation simulation
  useEffect(() => {
    const interval = setInterval(() => {
      const tokens = ["BTC", "ETH", "ARX", "SOL"] as const;
      const t = tokens[Math.floor(Math.random() * tokens.length)];
      const percent = (Math.random() - 0.5) * 0.002;
      const direction = percent >= 0 ? "up" : "down";

      setRates((prev) => {
        const currentVal = prev[t];
        const newVal = parseFloat((currentVal + currentVal * percent).toFixed(t === "ARX" ? 3 : 1));
        return { ...prev, [t]: newVal };
      });
      setRateDirections((prev) => ({ ...prev, [t]: direction }));

      setTimeout(() => {
        setRateDirections((prev) => {
          const next = { ...prev };
          delete next[t];
          return next;
        });
      }, 1000);
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  // Calculate swap math
  const getConversionRate = (from: string, to: string) => {
    const usdValues = { BTC: 64000, ETH: 3400, ARX: 1.25 };
    const fromUsd = usdValues[from as keyof typeof usdValues];
    const toUsd = usdValues[to as keyof typeof usdValues];
    return fromUsd / toUsd;
  };

  const currentSwapOutput = () => {
    const amt = parseFloat(swapAmount);
    if (isNaN(amt) || amt <= 0) return "0.00";
    const factor = getConversionRate(swapFrom, swapTo);
    return (amt * factor).toFixed(swapTo === "ARX" ? 2 : 5);
  };

  // Perform transaction swap
  const executeSwap = () => {
    const amt = parseFloat(swapAmount);
    if (isNaN(amt) || amt <= 0) return;
    if (balances[swapFrom] < amt) {
      alert("Insufficient Balance!");
      return;
    }

    setIsSwapping(true);

    setTimeout(() => {
      const outputVal = parseFloat(currentSwapOutput());
      
      setBalances((prev) => ({
        ...prev,
        [swapFrom]: parseFloat((prev[swapFrom] - amt).toFixed(swapFrom === "ARX" ? 2 : 5)),
        [swapTo]: parseFloat((prev[swapTo] + outputVal).toFixed(swapTo === "ARX" ? 2 : 5)),
      }));

      const hashHex = "0x" + Math.random().toString(16).substr(2, 26);
      const newTx = {
        type: "swap" as const,
        asset: swapTo,
        amt: `+${outputVal.toLocaleString()} ${swapTo}`,
        date: "Today",
        status: "CONFIRMED",
        hash: hashHex,
      };

      setTransactions((prev) => [newTx, ...prev]);
      setSwapAmount("");
      setIsSwapping(false);
      
      setShowToast(`Swapped ${amt} ${swapFrom} successfully!`);
      setTimeout(() => setShowToast(null), 3000);
    }, 1500);
  };

  const getCardTheme = () => {
    if (selectedAsset === "BTC") {
      return {
        grad: "linear-gradient(135deg, #f59e0b 0%, #b45309 100%)",
        text: "Bitcoin Portfolio",
        symbol: "BTC",
        qty: balances.BTC,
        estUsd: (balances.BTC * rates.BTC).toLocaleString(undefined, { maximumFractionDigits: 0 }),
      };
    } else if (selectedAsset === "ETH") {
      return {
        grad: "linear-gradient(135deg, #6366f1 0%, #312e81 100%)",
        text: "Ethereum Portfolio",
        symbol: "ETH",
        qty: balances.ETH,
        estUsd: (balances.ETH * rates.ETH).toLocaleString(undefined, { maximumFractionDigits: 0 }),
      };
    } else {
      return {
        grad: "linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)",
        text: "Arvex Token Portfolio",
        symbol: "ARX",
        qty: balances.ARX,
        estUsd: (balances.ARX * rates.ARX).toLocaleString(undefined, { maximumFractionDigits: 0 }),
      };
    }
  };

  const cardTheme = getCardTheme();

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        height: "100%",
        background: "linear-gradient(180deg, #24180f 0%, #170f08 100%)",
        boxSizing: "border-box",
        borderRadius: "32px",
        overflow: "hidden",
      }}
    >
      {/* Header */}
      <div style={{ padding: "20px 20px 10px 20px" }}>
        <div
          onClick={onBack}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            fontSize: "11px",
            opacity: 0.6,
            marginBottom: "12px",
            fontWeight: "bold",
            letterSpacing: "1px",
            cursor: "pointer",
            transition: "opacity 0.2s",
          }}
          onMouseEnter={(e) => (e.currentTarget.style.opacity = "1")}
          onMouseLeave={(e) => (e.currentTarget.style.opacity = "0.6")}
        >
          <span>← BACK TO SYSTEMS</span>
        </div>
        <span
          style={{
            fontSize: "10px",
            color: "#fbbf24",
            fontWeight: "bold",
            letterSpacing: "2px",
          }}
        >
          03 / SECURE WALLET
        </span>
        <h2
          style={{
            fontSize: "22px",
            margin: "4px 0",
            fontWeight: "800",
            letterSpacing: "-0.5px",
          }}
        >
          Vortex Wallet
        </h2>
      </div>

      {/* Tabs */}
      <div
        style={{
          display: "flex",
          borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
          margin: "0 16px",
          paddingBottom: "8px",
          gap: "12px",
        }}
      >
        {(["wallet", "history", "market"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              background: "none",
              border: "none",
              color: activeTab === tab ? "#fbbf24" : "rgba(255,255,255,0.4)",
              fontWeight: "bold",
              fontSize: "12px",
              cursor: "pointer",
              padding: "4px 6px",
              position: "relative",
              textTransform: "capitalize",
              outline: "none",
            }}
          >
            {tab}
            {activeTab === tab && (
              <span
                style={{
                  position: "absolute",
                  bottom: "-9px",
                  left: 0,
                  right: 0,
                  height: "2px",
                  backgroundColor: "#fbbf24",
                  borderRadius: "1px",
                }}
              />
            )}
          </button>
        ))}
      </div>

      {/* Content Body */}
      <div
        style={{
          flex: 1,
          padding: "16px",
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          gap: "14px",
          boxSizing: "border-box",
          position: "relative",
        }}
      >
        {showToast && (
          <div style={{ position: "absolute", top: "10px", left: "16px", right: "16px", background: "#059669", color: "#fff", border: "1px solid rgba(255,255,255,0.2)", borderRadius: "8px", padding: "8px 12px", fontSize: "10.5px", fontWeight: "bold", zIndex: 10, textAlign: "center", boxShadow: "0 4px 12px rgba(0,0,0,0.5)" }}>
            {showToast}
          </div>
        )}

        {activeTab === "wallet" && (
          <>
            {/* Asset Selector */}
            <div style={{ display: "flex", gap: "8px" }}>
              {(["BTC", "ETH", "ARX"] as const).map((asset) => (
                <button
                  key={asset}
                  onClick={() => setSelectedAsset(asset)}
                  style={{
                    flex: 1,
                    background: selectedAsset === asset ? "rgba(251, 191, 36, 0.15)" : "rgba(255,255,255,0.03)",
                    border: selectedAsset === asset ? "1px solid #fbbf24" : "1px solid rgba(255,255,255,0.06)",
                    borderRadius: "8px",
                    color: selectedAsset === asset ? "#fbbf24" : "rgba(255,255,255,0.6)",
                    padding: "6px 0",
                    fontSize: "10.5px",
                    fontWeight: "bold",
                    cursor: "pointer",
                    outline: "none",
                  }}
                >
                  {asset}
                </button>
              ))}
            </div>

            {/* Interactive Card */}
            <div
              style={{
                background: cardTheme.grad,
                borderRadius: "16px",
                padding: "16px",
                boxShadow: "0 10px 25px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.2)",
                display: "flex",
                flexDirection: "column",
                height: "125px",
                justifyContent: "space-between",
                boxSizing: "border-box",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <span style={{ fontSize: "11px", fontWeight: "600", opacity: 0.8 }}>{cardTheme.text}</span>
                <span style={{ fontSize: "14px", fontWeight: "800", fontFamily: "monospace", letterSpacing: "1px" }}>VORTEX</span>
              </div>

              <div>
                <span style={{ fontSize: "9px", opacity: 0.6, display: "block" }}>CURRENT BALANCE</span>
                <span style={{ fontSize: "20px", fontWeight: "bold", fontFamily: "monospace" }}>
                  {cardTheme.qty.toLocaleString()} {cardTheme.symbol}
                </span>
                <span style={{ fontSize: "11px", opacity: 0.75, display: "block", marginTop: "2px" }}>
                  ≈ ${cardTheme.estUsd} USD
                </span>
              </div>
            </div>

            {/* Quick Swap Drawer Interface */}
            <div style={{ background: "rgba(0,0,0,0.25)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: "12px", padding: "12px", display: "flex", flexDirection: "column", gap: "10px" }}>
              <span style={{ fontSize: "10px", color: "rgba(255,255,255,0.4)", fontWeight: "bold" }}>
                DECENTRALIZED QUICK SWAP
              </span>
              
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                {/* Swap From */}
                <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "4px" }}>
                  <label style={{ fontSize: "9px", opacity: 0.5 }}>From</label>
                  <select
                    value={swapFrom}
                    onChange={(e) => setSwapFrom(e.target.value as any)}
                    style={{ background: "#110b06", color: "#fff", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "6px", padding: "6px", fontSize: "11px", outline: "none" }}
                  >
                    <option value="BTC">BTC</option>
                    <option value="ETH">ETH</option>
                    <option value="ARX">ARX</option>
                  </select>
                </div>

                <div style={{ fontSize: "14px", opacity: 0.4, marginTop: "12px" }}>⇄</div>

                {/* Swap To */}
                <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "4px" }}>
                  <label style={{ fontSize: "9px", opacity: 0.5 }}>To</label>
                  <select
                    value={swapTo}
                    onChange={(e) => setSwapTo(e.target.value as any)}
                    style={{ background: "#110b06", color: "#fff", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "6px", padding: "6px", fontSize: "11px", outline: "none" }}
                  >
                    <option value="BTC">BTC</option>
                    <option value="ETH">ETH</option>
                    <option value="ARX">ARX</option>
                  </select>
                </div>
              </div>

              {/* Amount input */}
              <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "9.5px", opacity: 0.6 }}>
                  <span>Swap Amount</span>
                  <span>Available: {balances[swapFrom]} {swapFrom}</span>
                </div>
                <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                  <input
                    type="number"
                    placeholder="0.00"
                    value={swapAmount}
                    onChange={(e) => setSwapAmount(e.target.value)}
                    style={{
                      width: "100%",
                      background: "#110b06",
                      border: "1px solid rgba(255,255,255,0.1)",
                      borderRadius: "6px",
                      padding: "8px 10px",
                      color: "#fff",
                      fontSize: "11px",
                      outline: "none",
                      boxSizing: "border-box",
                    }}
                  />
                  <span style={{ position: "absolute", right: "10px", fontSize: "10px", fontWeight: "bold", color: "#fbbf24" }}>
                    {swapFrom}
                  </span>
                </div>
              </div>

              {/* Conversion Preview */}
              {parseFloat(swapAmount) > 0 && swapFrom !== swapTo && (
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "10.5px", background: "rgba(0,0,0,0.3)", padding: "8px", borderRadius: "6px", border: "1px solid rgba(251,191,36,0.1)" }}>
                  <span style={{ opacity: 0.6 }}>Estimated Output</span>
                  <span style={{ fontWeight: "bold", color: "#fbbf24", fontFamily: "monospace" }}>
                    {currentSwapOutput()} {swapTo}
                  </span>
                </div>
              )}

              {/* Swap CTA */}
              <button
                onClick={executeSwap}
                disabled={isSwapping || !swapAmount || swapFrom === swapTo}
                style={{
                  width: "100%",
                  background: isSwapping || swapFrom === swapTo ? "rgba(255,255,255,0.05)" : "linear-gradient(135deg, #d97706 0%, #fbbf24 100%)",
                  border: "none",
                  borderRadius: "8px",
                  color: isSwapping || swapFrom === swapTo ? "rgba(255,255,255,0.3)" : "#000000",
                  fontWeight: "bold",
                  fontSize: "11px",
                  padding: "9px 0",
                  cursor: isSwapping || swapFrom === swapTo ? "not-allowed" : "pointer",
                  outline: "none",
                  boxShadow: isSwapping || swapFrom === swapTo ? "none" : "0 4px 12px rgba(217,119,6,0.25)",
                }}
              >
                {isSwapping ? "SWAPPING CRYPTO..." : swapFrom === swapTo ? "CHOOSE DIFFERENT PAIR" : "CONFIRM SWAP ASSETS"}
              </button>
            </div>
          </>
        )}

        {/* History Tab */}
        {activeTab === "history" && (
          <>
            <div style={{ fontSize: "10px", color: "rgba(255,255,255,0.4)", fontWeight: "bold" }}>
              RECENT WALLET OPERATIONS
            </div>

            {/* Scrollable list */}
            <div style={{ display: "flex", flexDirection: "column", gap: "8px", overflowY: "auto", flex: 1 }}>
              {transactions.map((tx, idx) => (
                <div
                  key={idx}
                  onClick={() => setSelectedTx(tx)}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    background: "rgba(255,255,255,0.03)",
                    border: "1px solid rgba(255,255,255,0.05)",
                    borderRadius: "10px",
                    padding: "10px 12px",
                    cursor: "pointer",
                    transition: "background-color 0.2s",
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "rgba(255,255,255,0.06)")}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "rgba(255,255,255,0.03)")}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <div style={{ width: "26px", height: "26px", borderRadius: "50%", background: tx.type === "receive" ? "rgba(16,185,129,0.15)" : "rgba(239,68,68,0.15)", display: "flex", alignItems: "center", justifyItems: "center", justifyContent: "center" }}>
                      {tx.type === "receive" ? (
                        <span style={{ color: "#10b981", fontSize: "14px", fontWeight: "bold" }}>↓</span>
                      ) : tx.type === "send" ? (
                        <span style={{ color: "#ef4444", fontSize: "14px", fontWeight: "bold" }}>↑</span>
                      ) : (
                        <span style={{ color: "#fbbf24", fontSize: "12px", fontWeight: "bold" }}>⇄</span>
                      )}
                    </div>
                    <div>
                      <span style={{ fontSize: "11px", fontWeight: "bold", display: "block", color: "#fff" }}>
                        {tx.type === "swap" ? "Assets Swap" : tx.type === "receive" ? "Received Token" : "Sent Token"}
                      </span>
                      <span style={{ fontSize: "9px", opacity: 0.4 }}>{tx.date}</span>
                    </div>
                  </div>

                  <div style={{ textAlign: "right" }}>
                    <span style={{ fontSize: "11px", fontWeight: "bold", fontFamily: "monospace", color: tx.type === "receive" ? "#10b981" : "#fff", display: "block" }}>
                      {tx.amt}
                    </span>
                    <span style={{ fontSize: "8px", fontWeight: "bold", color: "#10b981" }}>{tx.status}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Overlay sheet */}
            {selectedTx && (
              <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.85)", display: "flex", alignItems: "flex-end", zIndex: 12 }}>
                <div style={{ width: "100%", background: "#1b120c", borderTop: "2px solid #fbbf24", borderRadius: "16px 16px 0 0", padding: "18px", boxSizing: "border-box", display: "flex", flexDirection: "column", gap: "12px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: "11px", fontWeight: "bold", color: "#fbbf24" }}>TRANSACTION DETAILS</span>
                    <button onClick={() => setSelectedTx(null)} style={{ background: "none", border: "none", color: "#fff", cursor: "pointer", fontSize: "12px", outline: "none" }}>✕ CLOSE</button>
                  </div>
                  
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px", fontSize: "10.5px", fontFamily: "monospace", color: "rgba(255,255,255,0.8)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid rgba(255,255,255,0.06)", paddingBottom: "6px" }}>
                      <span style={{ opacity: 0.5 }}>Operation</span>
                      <span>{selectedTx.type.toUpperCase()}</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid rgba(255,255,255,0.06)", paddingBottom: "6px" }}>
                      <span style={{ opacity: 0.5 }}>Transfer Sum</span>
                      <span style={{ color: "#fbbf24" }}>{selectedTx.amt}</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid rgba(255,255,255,0.06)", paddingBottom: "6px" }}>
                      <span style={{ opacity: 0.5 }}>Date/Timestamp</span>
                      <span>{selectedTx.date}, 2026</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid rgba(255,255,255,0.06)", paddingBottom: "6px" }}>
                      <span style={{ opacity: 0.5 }}>Network status</span>
                      <span style={{ color: "#10b981" }}>{selectedTx.status}</span>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                      <span style={{ opacity: 0.5 }}>Blockchain TX Hash</span>
                      <span style={{ wordBreak: "break-all", color: "#fbbf24", fontSize: "9.5px", padding: "4px", background: "rgba(0,0,0,0.25)", borderRadius: "4px" }}>{selectedTx.hash}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* Watchlist tab */}
        {activeTab === "market" && (
          <>
            <div style={{ fontSize: "10px", color: "rgba(255,255,255,0.4)", fontWeight: "bold" }}>
              DEFI WATCHLIST & TICKER FEED
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {[
                { name: "Bitcoin", symbol: "BTC", val: rates.BTC, prefix: "$", pct: "+0.45%" },
                { name: "Ethereum", symbol: "ETH", val: rates.ETH, prefix: "$", pct: "-0.12%" },
                { name: "Arvex Token", symbol: "ARX", val: rates.ARX, prefix: "$", pct: "+5.82%" },
                { name: "Solana", symbol: "SOL", val: rates.SOL, prefix: "$", pct: "+1.25%" },
              ].map((token) => {
                const dir = rateDirections[token.symbol];
                const bgFlash = dir === "up" ? "rgba(16,185,129,0.18)" : dir === "down" ? "rgba(239,68,68,0.18)" : "transparent";
                const isPositive = !token.pct.startsWith("-");

                return (
                  <div
                    key={token.symbol}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      background: "rgba(0,0,0,0.25)",
                      border: "1px solid rgba(255,255,255,0.04)",
                      borderRadius: "10px",
                      padding: "10px 12px",
                      backgroundColor: bgFlash,
                      transition: "background-color 0.2s ease",
                    }}
                  >
                    <div>
                      <span style={{ fontSize: "11px", fontWeight: "bold", display: "block", color: "#fff" }}>
                        {token.name}
                      </span>
                      <span style={{ fontSize: "9px", opacity: 0.4 }}>{token.symbol} / USD</span>
                    </div>

                    {/* Sparkline mini chart */}
                    <div style={{ width: "40px", height: "18px" }}>
                      <svg width="40" height="18" viewBox="0 0 40 18">
                        <path
                          d={
                            token.symbol === "BTC"
                              ? "M0,9 Q10,12 20,4 T40,11"
                              : token.symbol === "ETH"
                              ? "M0,4 Q10,2 20,12 T40,6"
                              : token.symbol === "ARX"
                              ? "M0,14 L10,11 L20,8 L30,4 L40,2"
                              : "M0,12 L10,8 Q20,14 30,6 L40,4"
                          }
                          fill="none"
                          stroke={isPositive ? "#10b981" : "#ef4444"}
                          strokeWidth="1.5"
                        />
                      </svg>
                    </div>

                    <div style={{ textAlign: "right" }}>
                      <span style={{ fontSize: "11.5px", fontWeight: "bold", fontFamily: "monospace", display: "block" }}>
                        {token.prefix}
                        {token.val.toLocaleString()}
                      </span>
                      <span style={{ fontSize: "9.5px", fontWeight: "bold", color: isPositive ? "#10b981" : "#ef4444" }}>
                        {token.pct}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Footer Info */}
      <div
        style={{
          borderTop: "1px solid rgba(255,255,255,0.08)",
          padding: "12px 20px",
          display: "flex",
          justifyContent: "space-between",
          fontSize: "11px",
          opacity: 0.8,
          fontFamily: "monospace",
          background: "rgba(0,0,0,0.2)",
        }}
      >
        <span>LEDGER STATE: SYNCED</span>
        <span style={{ color: "#34d399" }}>SECURE</span>
      </div>
    </div>
  );
};

// ─── WEATHER APP ─────────────────────────────────────────────────────────────
export const WeatherApp: React.FC<AppProps> = ({ onBack }) => {
  const cities = [
    { name: "San Francisco", temp: 72, condition: "Sunny", high: 76, low: 58, humidity: 48, wind: "8 mph NW", uv: "6 (High)", bg: "linear-gradient(180deg, #0284c7 0%, #0369a1 50%, #0f172a 100%)" },
    { name: "New York", temp: 68, condition: "Partly Cloudy", high: 72, low: 55, humidity: 55, wind: "12 mph E", uv: "4 (Moderate)", bg: "linear-gradient(180deg, #38bdf8 0%, #1e40af 50%, #0f172a 100%)" },
    { name: "Tokyo", temp: 78, condition: "Clear Sky", high: 82, low: 64, humidity: 62, wind: "5 mph S", uv: "7 (High)", bg: "linear-gradient(180deg, #0284c7 0%, #312e81 50%, #090d16 100%)" },
    { name: "London", temp: 61, condition: "Light Rain", high: 64, low: 50, humidity: 78, wind: "14 mph SW", uv: "2 (Low)", bg: "linear-gradient(180deg, #475569 0%, #1e293b 50%, #0f172a 100%)" },
    { name: "Paris", temp: 65, condition: "Mostly Sunny", high: 70, low: 52, humidity: 50, wind: "7 mph W", uv: "5 (Moderate)", bg: "linear-gradient(180deg, #0369a1 0%, #1e3a8a 50%, #090d16 100%)" },
  ];

  const [selectedCityIdx, setSelectedCityIdx] = useState<number>(0);
  const [unit, setUnit] = useState<"F" | "C">("F");

  const current = cities[selectedCityIdx];

  const convertTemp = (f: number) => {
    if (unit === "C") return Math.round(((f - 32) * 5) / 9);
    return f;
  };

  const hourly = [
    { time: "Now", temp: current.temp, icon: "☀️" },
    { time: "1PM", temp: current.temp + 2, icon: "☀️" },
    { time: "2PM", temp: current.temp + 4, icon: "🌤️" },
    { time: "3PM", temp: current.temp + 3, icon: "☀️" },
    { time: "4PM", temp: current.temp + 1, icon: "🌤️" },
    { time: "5PM", temp: current.temp - 1, icon: "🌥️" },
    { time: "6PM", temp: current.temp - 3, icon: "🌙" },
    { time: "7PM", temp: current.temp - 5, icon: "🌙" },
  ];

  const fiveDay = [
    { day: "Today", icon: "☀️", low: current.low, high: current.high },
    { day: "Thu", icon: "🌤️", low: current.low - 2, high: current.high - 1 },
    { day: "Fri", icon: "☀️", low: current.low + 1, high: current.high + 3 },
    { day: "Sat", icon: "🌧️", low: current.low - 4, high: current.high - 6 },
    { day: "Sun", icon: "🌤️", low: current.low - 1, high: current.high - 2 },
  ];

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        height: "100%",
        background: current.bg,
        boxSizing: "border-box",
        borderRadius: "32px",
        overflow: "hidden",
        color: "#ffffff",
        transition: "background 0.5s ease",
      }}
    >
      {/* Header Bar */}
      <div
        style={{
          padding: "20px 20px 10px 20px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          zIndex: 10,
        }}
      >
        <div
          onClick={onBack}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            fontSize: "12px",
            fontWeight: "700",
            color: "rgba(255,255,255,0.85)",
            cursor: "pointer",
            padding: "6px 12px",
            borderRadius: "20px",
            background: "rgba(255,255,255,0.15)",
            backdropFilter: "blur(8px)",
          }}
        >
          <span>← Home</span>
        </div>

        {/* F / C Switcher */}
        <div
          style={{
            display: "flex",
            background: "rgba(255,255,255,0.15)",
            backdropFilter: "blur(8px)",
            borderRadius: "16px",
            padding: "2px",
            fontSize: "11px",
            fontWeight: "bold",
          }}
        >
          <button
            onClick={() => setUnit("F")}
            style={{
              background: unit === "F" ? "rgba(255,255,255,0.3)" : "transparent",
              border: "none",
              color: "#fff",
              borderRadius: "14px",
              padding: "4px 8px",
              cursor: "pointer",
            }}
          >
            °F
          </button>
          <button
            onClick={() => setUnit("C")}
            style={{
              background: unit === "C" ? "rgba(255,255,255,0.3)" : "transparent",
              border: "none",
              color: "#fff",
              borderRadius: "14px",
              padding: "4px 8px",
              cursor: "pointer",
            }}
          >
            °C
          </button>
        </div>
      </div>

      {/* City Selector Tabs */}
      <div
        style={{
          display: "flex",
          gap: "8px",
          padding: "0 20px 10px 20px",
          overflowX: "auto",
          scrollbarWidth: "none",
        }}
      >
        {cities.map((c, i) => (
          <button
            key={c.name}
            onClick={() => setSelectedCityIdx(i)}
            style={{
              background: selectedCityIdx === i ? "rgba(255,255,255,0.25)" : "rgba(255,255,255,0.08)",
              border: selectedCityIdx === i ? "1px solid rgba(255,255,255,0.4)" : "1px solid transparent",
              color: "#fff",
              borderRadius: "20px",
              padding: "5px 12px",
              fontSize: "11px",
              fontWeight: "600",
              whiteSpace: "nowrap",
              cursor: "pointer",
              transition: "all 0.2s ease",
            }}
          >
            {c.name}
          </button>
        ))}
      </div>

      {/* Main Weather Display */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          padding: "10px 20px",
          textAlign: "center",
        }}
      >
        <h2 style={{ fontSize: "22px", fontWeight: "600", margin: "0 0 2px 0", letterSpacing: "-0.5px" }}>
          {current.name}
        </h2>
        <div style={{ fontSize: "54px", fontWeight: "200", letterSpacing: "-2px", lineHeight: "1.1" }}>
          {convertTemp(current.temp)}°
        </div>
        <div style={{ fontSize: "13px", fontWeight: "500", color: "rgba(255,255,255,0.85)", marginTop: "2px" }}>
          {current.condition}
        </div>
        <div style={{ fontSize: "11px", color: "rgba(255,255,255,0.6)", marginTop: "4px" }}>
          H: {convertTemp(current.high)}°  L: {convertTemp(current.low)}°
        </div>
      </div>

      {/* Content Container (Scrollable with Drag & Wheel Isolation) */}
      <ScrollableContainer
        style={{
          flex: 1,
          padding: "0 16px 20px 16px",
          display: "flex",
          flexDirection: "column",
          gap: "12px",
        }}
      >
        {/* Hourly Forecast Pill Strip */}
        <div
          style={{
            background: "rgba(255, 255, 255, 0.1)",
            backdropFilter: "blur(12px)",
            border: "1px solid rgba(255, 255, 255, 0.15)",
            borderRadius: "20px",
            padding: "12px 14px",
          }}
        >
          <div style={{ fontSize: "10px", fontWeight: "700", textTransform: "uppercase", letterSpacing: "1px", color: "rgba(255,255,255,0.6)", marginBottom: "10px" }}>
            HOURLY FORECAST
          </div>
          <div style={{ display: "flex", gap: "16px", overflowX: "auto", paddingBottom: "4px", scrollbarWidth: "none" }}>
            {hourly.map((h, i) => (
              <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "4px", minWidth: "36px" }}>
                <span style={{ fontSize: "10px", color: "rgba(255,255,255,0.7)" }}>{h.time}</span>
                <span style={{ fontSize: "18px" }}>{h.icon}</span>
                <span style={{ fontSize: "12px", fontWeight: "600" }}>{convertTemp(h.temp)}°</span>
              </div>
            ))}
          </div>
        </div>

        {/* 5-Day Forecast */}
        <div
          style={{
            background: "rgba(255, 255, 255, 0.1)",
            backdropFilter: "blur(12px)",
            border: "1px solid rgba(255, 255, 255, 0.15)",
            borderRadius: "20px",
            padding: "12px 14px",
          }}
        >
          <div style={{ fontSize: "10px", fontWeight: "700", textTransform: "uppercase", letterSpacing: "1px", color: "rgba(255,255,255,0.6)", marginBottom: "10px" }}>
            5-DAY FORECAST
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {fiveDay.map((d, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "12px" }}>
                <span style={{ width: "45px", fontWeight: "500" }}>{d.day}</span>
                <span style={{ fontSize: "16px" }}>{d.icon}</span>
                <span style={{ fontSize: "11px", color: "rgba(255,255,255,0.5)", width: "30px", textAlign: "right" }}>{convertTemp(d.low)}°</span>
                <div style={{ flex: 1, margin: "0 10px", height: "4px", borderRadius: "2px", background: "rgba(255,255,255,0.2)", overflow: "hidden" }}>
                  <div style={{ width: "70%", height: "100%", borderRadius: "2px", background: "linear-gradient(90deg, #38bdf8, #fbbf24)" }} />
                </div>
                <span style={{ fontSize: "11px", fontWeight: "600", width: "30px" }}>{convertTemp(d.high)}°</span>
              </div>
            ))}
          </div>
        </div>

        {/* Metrics Grid */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
          <div style={{ background: "rgba(255, 255, 255, 0.1)", backdropFilter: "blur(12px)", border: "1px solid rgba(255,255,255,0.15)", borderRadius: "18px", padding: "10px 12px" }}>
            <span style={{ fontSize: "9px", color: "rgba(255,255,255,0.6)", fontWeight: "700", textTransform: "uppercase", display: "block" }}>WIND</span>
            <span style={{ fontSize: "15px", fontWeight: "700", marginTop: "4px", display: "block" }}>{current.wind}</span>
          </div>
          <div style={{ background: "rgba(255, 255, 255, 0.1)", backdropFilter: "blur(12px)", border: "1px solid rgba(255,255,255,0.15)", borderRadius: "18px", padding: "10px 12px" }}>
            <span style={{ fontSize: "9px", color: "rgba(255,255,255,0.6)", fontWeight: "700", textTransform: "uppercase", display: "block" }}>HUMIDITY</span>
            <span style={{ fontSize: "15px", fontWeight: "700", marginTop: "4px", display: "block" }}>{current.humidity}%</span>
          </div>
          <div style={{ background: "rgba(255, 255, 255, 0.1)", backdropFilter: "blur(12px)", border: "1px solid rgba(255,255,255,0.15)", borderRadius: "18px", padding: "10px 12px" }}>
            <span style={{ fontSize: "9px", color: "rgba(255,255,255,0.6)", fontWeight: "700", textTransform: "uppercase", display: "block" }}>UV INDEX</span>
            <span style={{ fontSize: "15px", fontWeight: "700", marginTop: "4px", display: "block" }}>{current.uv}</span>
          </div>
          <div style={{ background: "rgba(255, 255, 255, 0.1)", backdropFilter: "blur(12px)", border: "1px solid rgba(255,255,255,0.15)", borderRadius: "18px", padding: "10px 12px" }}>
            <span style={{ fontSize: "9px", color: "rgba(255,255,255,0.6)", fontWeight: "700", textTransform: "uppercase", display: "block" }}>AIR QUALITY</span>
            <span style={{ fontSize: "15px", fontWeight: "700", marginTop: "4px", display: "block", color: "#4ade80" }}>32 • Good</span>
          </div>
        </div>
      </ScrollableContainer>
    </div>
  );
};

// ─── CAMERA APP ─────────────────────────────────────────────────────────────
export const CameraApp: React.FC<AppProps> = ({ onBack, onOpenApp, isActive }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<boolean>(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [isFlashing, setIsFlashing] = useState<boolean>(false);
  const [photos, setPhotos] = useState<string[]>(getRAMPhotos);
  const [viewingGallery, setViewingGallery] = useState<boolean>(false);

  useEffect(() => {
    const handleRamUpdate = () => {
      setPhotos(getRAMPhotos());
    };
    window.addEventListener("arvex-ram-photos-updated", handleRamUpdate);
    return () => {
      window.removeEventListener("arvex-ram-photos-updated", handleRamUpdate);
    };
  }, []);

  const startCamera = async () => {
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user" },
          audio: false,
        });
        setStream(mediaStream);
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
        }
      } else {
        setCameraError(true);
      }
    } catch (err) {
      console.warn("Camera access unavailable:", err);
      setCameraError(true);
    }
  };

  useEffect(() => {
    if (!isActive) {
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
        setStream(null);
      }
      return;
    }

    startCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [isActive]);

  const takePhoto = () => {
    setIsFlashing(true);
    setTimeout(() => setIsFlashing(false), 200);

    const canvas = document.createElement("canvas");
    const width = 400;
    const height = 710;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");

    if (ctx) {
      if (videoRef.current && !cameraError && stream) {
        ctx.drawImage(videoRef.current, 0, 0, width, height);
      } else {
        // Fallback snapshot styling: Stylized Holographic Face Portrait
        const grad = ctx.createLinearGradient(0, 0, width, height);
        grad.addColorStop(0, "#090d16");
        grad.addColorStop(0.35, "#1e1b4b");
        grad.addColorStop(0.75, "#312e81");
        grad.addColorStop(1, "#030712");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);

        // Glowing Holographic Portrait Frame
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 4;
        ctx.shadowColor = "#38bdf8";
        ctx.shadowBlur = 24;
        ctx.beginPath();
        ctx.arc(width / 2, height / 2 - 50, 95, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Avatar Face Graphic
        ctx.font = "80px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("👤", width / 2, height / 2 - 55);

        // Holographic Badge: YOU
        ctx.fillStyle = "#38bdf8";
        ctx.font = "900 24px sans-serif";
        ctx.fillText("YOU", width / 2, height / 2 + 75);

        ctx.fillStyle = "rgba(255,255,255,0.75)";
        ctx.font = "700 12px sans-serif";
        ctx.fillText("AUTHENTICATED ARVEX IDENTITY", width / 2, height / 2 + 102);
      }

      // Watermark Footer
      const waterGrad = ctx.createLinearGradient(0, height - 90, 0, height);
      waterGrad.addColorStop(0, "rgba(0,0,0,0)");
      waterGrad.addColorStop(1, "rgba(0,0,0,0.85)");
      ctx.fillStyle = waterGrad;
      ctx.fillRect(0, height - 90, width, height);

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 13px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("📷 TAKEN THROUGH ARVEX OS", width / 2, height - 36);

      ctx.fillStyle = "rgba(255,255,255,0.6)";
      ctx.font = "10px monospace";
      const timeStr = new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
      ctx.fillText(
        `AUTHENTICATED CAPTURE • ${timeStr}`,
        width / 2,
        height - 18,
      );

      const dataUrl = canvas.toDataURL("image/png");
      setCapturedImage(dataUrl);
      addPhotoToRAM(dataUrl);
      setPhotos(getRAMPhotos());
      window.dispatchEvent(new CustomEvent("camera-photo-taken"));
    }
  };

  const retakePhoto = () => {
    setCapturedImage(null);
    setViewingGallery(false);
    window.dispatchEvent(new CustomEvent("camera-photo-reset"));
    // Restart video element stream
    setTimeout(() => {
      if (stream && videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(() => {});
      } else {
        startCamera();
      }
    }, 50);
  };

  const setAsWallpaper = (imgUrl: string) => {
    addPhotoToRAM(imgUrl);
    window.dispatchEvent(new CustomEvent("set-wallpaper", { detail: imgUrl }));
    window.dispatchEvent(new CustomEvent("wallpaper-set-complete"));
    onBack();
  };

  const downloadPhoto = (imgUrl: string) => {
    const a = document.createElement("a");
    a.href = imgUrl;
    a.download = "taken-through-arvex-os.png";
    a.click();
  };

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        height: "100%",
        background: "#000000",
        boxSizing: "border-box",
        borderRadius: "32px",
        overflow: "hidden",
        color: "#ffffff",
      }}
    >
      {/* Flash Overlay */}
      {isFlashing && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "#ffffff",
            zIndex: 100,
            pointerEvents: "none",
          }}
        />
      )}

      {/* Header Controls */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          padding: "20px 20px 10px 20px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          zIndex: 30,
          background: "linear-gradient(180deg, rgba(0,0,0,0.85) 0%, transparent 100%)",
        }}
      >
        <div
          onClick={onBack}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            fontSize: "12px",
            fontWeight: "700",
            color: "rgba(255,255,255,0.9)",
            cursor: "pointer",
            padding: "6px 12px",
            borderRadius: "20px",
            background: "rgba(255,255,255,0.15)",
            backdropFilter: "blur(8px)",
          }}
        >
          <span>← Home</span>
        </div>

        {photos.length > 0 && (
          <div
            onClick={() => {
              setCapturedImage(null);
              setViewingGallery(!viewingGallery);
            }}
            style={{
              fontSize: "11px",
              fontWeight: "600",
              color: "#38bdf8",
              cursor: "pointer",
              padding: "6px 12px",
              borderRadius: "20px",
              background: "rgba(0,0,0,0.5)",
              border: "1px solid rgba(56, 189, 248, 0.4)",
              backdropFilter: "blur(8px)",
            }}
          >
            {viewingGallery ? "Camera 📷" : `Gallery (${photos.length})`}
          </div>
        )}
      </div>

      {/* 1. Captured Photo Preview Mode */}
      {capturedImage ? (
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            padding: "54px 14px 16px 14px",
            background: "#050508",
            zIndex: 15,
            boxSizing: "border-box",
            overflowY: "auto",
          }}
        >
          {/* Photo Preview Container (Shows Full Uncropped Portrait Image) */}
          <div
            style={{
              width: "100%",
              height: "360px",
              borderRadius: "20px",
              overflow: "hidden",
              border: "1px solid rgba(255,255,255,0.2)",
              position: "relative",
              background: "#000000",
              boxShadow: "0 10px 30px rgba(0,0,0,0.8)",
              flexShrink: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <img
              src={capturedImage}
              alt="Taken through Arvex OS"
              style={{ width: "100%", height: "100%", objectFit: "contain" }}
            />
          </div>

          {/* Action Buttons Container */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "8px",
              width: "100%",
              marginTop: "12px",
              flexShrink: 0,
            }}
          >
            <button
              id="camera-set-wallpaper-btn"
              onClick={() => setAsWallpaper(capturedImage)}
              style={{
                background: "linear-gradient(135deg, #38bdf8 0%, #0284c7 100%)",
                border: "none",
                color: "#ffffff",
                fontWeight: "700",
                fontSize: "12px",
                padding: "11px",
                borderRadius: "14px",
                cursor: "pointer",
                boxShadow: "0 4px 15px rgba(2, 132, 199, 0.4)",
              }}
            >
              Set as Phone Wallpaper ✨
            </button>

            <div style={{ display: "flex", gap: "8px" }}>
              <button
                onClick={() => downloadPhoto(capturedImage)}
                style={{
                  flex: 1,
                  background: "rgba(255,255,255,0.12)",
                  border: "1px solid rgba(255,255,255,0.25)",
                  color: "#ffffff",
                  fontWeight: "600",
                  fontSize: "11px",
                  padding: "10px",
                  borderRadius: "12px",
                  cursor: "pointer",
                }}
              >
                Save Photo 💾
              </button>
              <button
                onClick={retakePhoto}
                style={{
                  flex: 1,
                  background: "rgba(255,255,255,0.12)",
                  border: "1px solid rgba(255,255,255,0.25)",
                  color: "#ffffff",
                  fontWeight: "600",
                  fontSize: "11px",
                  padding: "10px",
                  borderRadius: "12px",
                  cursor: "pointer",
                }}
              >
                Take Another 📸
              </button>
            </div>
          </div>
        </div>
      ) : viewingGallery ? (
        /* 2. Gallery Grid Mode */
        <div
          style={{
            flex: 1,
            padding: "60px 14px 16px 14px",
            background: "#050508",
            overflowY: "auto",
            zIndex: 15,
            display: "flex",
            flexDirection: "column",
            gap: "12px",
          }}
        >
          <div style={{ fontSize: "11px", color: "rgba(255,255,255,0.6)", fontWeight: "600" }}>
            SAVED CAMERA PHOTOS ({photos.length})
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
            {photos.map((photo, idx) => (
              <div
                key={idx}
                onClick={() => setCapturedImage(photo)}
                style={{
                  height: "120px",
                  borderRadius: "16px",
                  overflow: "hidden",
                  border: "1px solid rgba(255,255,255,0.2)",
                  position: "relative",
                  cursor: "pointer",
                }}
              >
                <img src={photo} alt={`Photo ${idx}`} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              </div>
            ))}
          </div>

          <button
            onClick={() => setViewingGallery(false)}
            style={{
              marginTop: "auto",
              background: "rgba(255,255,255,0.1)",
              border: "1px solid rgba(255,255,255,0.2)",
              color: "#fff",
              padding: "10px",
              borderRadius: "12px",
              fontSize: "12px",
              fontWeight: "600",
              cursor: "pointer",
            }}
          >
            ← Return to Camera
          </button>
        </div>
      ) : (
        /* 3. Live Camera Viewfinder Mode */
        <div style={{ position: "relative", width: "100%", height: "100%", display: "flex", flexDirection: "column" }}>
          {/* Privacy Notice Pill */}
          <div
            style={{
              position: "absolute",
              top: "60px",
              left: "50%",
              transform: "translateX(-50%)",
              background: "rgba(0, 0, 0, 0.65)",
              backdropFilter: "blur(12px)",
              WebkitBackdropFilter: "blur(12px)",
              border: "1px solid rgba(255, 255, 255, 0.15)",
              borderRadius: "20px",
              padding: "5px 12px",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              fontSize: "10px",
              fontWeight: "600",
              color: "rgba(255, 255, 255, 0.85)",
              zIndex: 25,
              whiteSpace: "nowrap",
              pointerEvents: "none",
            }}
          >
            <span>🔒</span>
            <span>100% On-Device · We never store images</span>
          </div>

          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              display: cameraError ? "none" : "block",
            }}
          />

          {cameraError && (
            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                background: "radial-gradient(circle at 50% 40%, #1e1b4b 0%, #090d16 80%, #030712 100%)",
                padding: "20px",
                textAlign: "center",
                position: "relative",
                overflow: "hidden",
              }}
            >
              {/* Stylized Face Silhouette Frame */}
              <div
                style={{
                  width: "130px",
                  height: "130px",
                  borderRadius: "50%",
                  border: "2px solid #38bdf8",
                  boxShadow: "0 0 35px rgba(56, 189, 248, 0.4), inset 0 0 25px rgba(56, 189, 248, 0.2)",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: "14px",
                  background: "rgba(15, 23, 42, 0.6)",
                  position: "relative",
                }}
              >
                <span style={{ fontSize: "44px" }}>👤</span>
                <span
                  style={{
                    position: "absolute",
                    bottom: "-10px",
                    background: "linear-gradient(135deg, #38bdf8 0%, #0284c7 100%)",
                    color: "#ffffff",
                    fontSize: "10px",
                    fontWeight: 900,
                    letterSpacing: "0.12em",
                    padding: "2px 10px",
                    borderRadius: "8px",
                    boxShadow: "0 2px 8px rgba(0,0,0,0.5)",
                  }}
                >
                  YOU
                </span>
              </div>

              <h3 style={{ fontSize: "14px", fontWeight: "800", margin: "8px 0 4px 0", letterSpacing: "0.06em" }}>
                CAMERA PRESET READY
              </h3>
              <p style={{ fontSize: "11px", color: "rgba(255,255,255,0.6)", maxWidth: "220px", margin: 0 }}>
                Tap the shutter below to snap your photo & set your custom phone wallpaper!
              </p>
            </div>
          )}

          {/* Camera Shutter Button Control Bar */}
          <div
            style={{
              position: "absolute",
              bottom: 0,
              left: 0,
              right: 0,
              padding: "20px",
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              background: "linear-gradient(0deg, rgba(0,0,0,0.8) 0%, transparent 100%)",
              zIndex: 20,
            }}
          >
            {/* Large Shutter Button */}
            <div
              id="camera-shutter-btn"
              onClick={takePhoto}
              style={{
                width: "68px",
                height: "68px",
                borderRadius: "50%",
                border: "4px solid #ffffff",
                padding: "4px",
                cursor: "pointer",
                boxSizing: "border-box",
                transition: "transform 0.15s ease",
              }}
              onMouseDown={(e) => (e.currentTarget.style.transform = "scale(0.92)")}
              onMouseUp={(e) => (e.currentTarget.style.transform = "scale(1)")}
            >
              <div
                style={{
                  width: "100%",
                  height: "100%",
                  borderRadius: "50%",
                  background: "#ffffff",
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── WALLPAPER APP ─────────────────────────────────────────────────────────
export const WallpaperApp: React.FC<AppProps> = ({ onBack, onOpenApp, isActive }) => {
  const [savedPhotos, setSavedPhotos] = useState<string[]>(getRAMPhotos);
  const [activeWallpaper, setActiveWallpaper] = useState<string>("/phone-bg.png");

  useEffect(() => {
    const refreshPhotos = () => {
      setSavedPhotos(getRAMPhotos());
    };
    refreshPhotos();

    const handleRamUpdate = (e: Event) => {
      const updated = (e as CustomEvent).detail;
      if (Array.isArray(updated)) {
        setSavedPhotos(updated);
      } else {
        refreshPhotos();
      }
    };

    const handleSetWallpaper = (e: Event) => {
      refreshPhotos();
      const bg = (e as CustomEvent).detail;
      if (bg) {
        setActiveWallpaper(bg);
      }
    };

    window.addEventListener("arvex-ram-photos-updated", handleRamUpdate);
    window.addEventListener("set-wallpaper", handleSetWallpaper);
    return () => {
      window.removeEventListener("arvex-ram-photos-updated", handleRamUpdate);
      window.removeEventListener("set-wallpaper", handleSetWallpaper);
    };
  }, [isActive]);

  const presets = [
    { name: "Obsidian", value: "/phone-bg.png", bg: "#090a0f" },
    { name: "Deep Space", value: "linear-gradient(135deg, #090d16 0%, #1e1b4b 100%)", bg: "linear-gradient(135deg, #090d16 0%, #1e1b4b 100%)" },
    { name: "Cyberpunk", value: "linear-gradient(135deg, #2e1065 0%, #701a75 100%)", bg: "linear-gradient(135deg, #2e1065 0%, #701a75 100%)" },
    { name: "Electric Cyan", value: "linear-gradient(135deg, #0f172a 0%, #0369a1 100%)", bg: "linear-gradient(135deg, #0f172a 0%, #0369a1 100%)" },
  ];

  const applyWallpaper = (val: string) => {
    setActiveWallpaper(val);
    window.dispatchEvent(new CustomEvent("set-wallpaper", { detail: val }));
  };

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        height: "100%",
        background: "linear-gradient(180deg, #0f172a 0%, #020617 100%)",
        boxSizing: "border-box",
        borderRadius: "32px",
        overflow: "hidden",
        color: "#ffffff",
      }}
    >
      {/* Header */}
      <div style={{ padding: "20px 20px 10px 20px" }}>
        <div
          onClick={onBack}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            fontSize: "12px",
            fontWeight: "700",
            color: "rgba(255,255,255,0.85)",
            cursor: "pointer",
            padding: "6px 12px",
            borderRadius: "20px",
            background: "rgba(255,255,255,0.15)",
            backdropFilter: "blur(8px)",
            width: "fit-content",
            marginBottom: "12px",
          }}
        >
          <span>← Home</span>
        </div>
        <h2 style={{ fontSize: "22px", fontWeight: "700", margin: "0", letterSpacing: "-0.5px" }}>
          Wallpapers
        </h2>
        <span style={{ fontSize: "11px", color: "rgba(255,255,255,0.5)" }}>
          Customize your Arvex OS background
        </span>
      </div>

      {/* Main Content Area (Scrollable with Drag & Wheel Isolation) */}
      <ScrollableContainer
        style={{
          flex: 1,
          padding: "10px 16px 20px 16px",
          display: "flex",
          flexDirection: "column",
          gap: "16px",
        }}
      >
        {/* Take Photo with Camera Button */}
        <div
          onClick={() => {
            if (onOpenApp) {
              onOpenApp("camera");
            } else {
              window.dispatchEvent(new CustomEvent("open-app-direct", { detail: "camera" }));
            }
          }}
          style={{
            background: "linear-gradient(135deg, #38bdf8 0%, #0284c7 100%)",
            borderRadius: "20px",
            padding: "16px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            cursor: "pointer",
            boxShadow: "0 8px 20px rgba(2, 132, 199, 0.35)",
            transition: "transform 0.2s ease",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: "42px",
                height: "42px",
                borderRadius: "14px",
                background: "rgba(255,255,255,0.2)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "20px",
              }}
            >
              📸
            </div>
            <div>
              <div style={{ fontSize: "13px", fontWeight: "700" }}>Take Photo with Camera</div>
              <div style={{ fontSize: "10px", color: "rgba(255,255,255,0.8)" }}>
                Snap a picture & set as wallpaper
              </div>
            </div>
          </div>
          <span style={{ fontSize: "16px", fontWeight: "bold" }}>→</span>
        </div>

        {/* Camera Snapshots Gallery (if available) */}
        {savedPhotos.length > 0 && (
          <div>
            <div style={{ fontSize: "10px", fontWeight: "700", textTransform: "uppercase", letterSpacing: "1px", color: "rgba(255,255,255,0.6)", marginBottom: "8px" }}>
              CAMERA PHOTOS ({savedPhotos.length})
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
              {savedPhotos.map((photo, i) => (
                <div
                  key={i}
                  onClick={() => applyWallpaper(photo)}
                  style={{
                    height: "110px",
                    borderRadius: "16px",
                    overflow: "hidden",
                    border: activeWallpaper === photo ? "2px solid #38bdf8" : "1px solid rgba(255,255,255,0.15)",
                    cursor: "pointer",
                    position: "relative",
                  }}
                >
                  <img src={photo} alt={`Photo ${i}`} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  {activeWallpaper === photo && (
                    <div style={{ position: "absolute", bottom: "6px", right: "6px", background: "#38bdf8", borderRadius: "50%", width: "18px", height: "18px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "10px", fontWeight: "bold" }}>
                      ✓
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Presets */}
        <div>
          <div style={{ fontSize: "10px", fontWeight: "700", textTransform: "uppercase", letterSpacing: "1px", color: "rgba(255,255,255,0.6)", marginBottom: "8px" }}>
            OS SYSTEM PRESETS
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
            {presets.map((p) => (
              <div
                key={p.name}
                onClick={() => applyWallpaper(p.value)}
                style={{
                  height: "90px",
                  borderRadius: "16px",
                  background: p.bg,
                  border: activeWallpaper === p.value ? "2px solid #38bdf8" : "1px solid rgba(255,255,255,0.15)",
                  padding: "10px",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  cursor: "pointer",
                  boxSizing: "border-box",
                }}
              >
                <div style={{ fontSize: "11px", fontWeight: "700" }}>{p.name}</div>
                {activeWallpaper === p.value && (
                  <span style={{ fontSize: "10px", color: "#38bdf8", fontWeight: "bold" }}>ACTIVE ✓</span>
                )}
              </div>
            ))}
          </div>
        </div>
      </ScrollableContainer>
    </div>
  );
};

// ─── BROWSER APP ─────────────────────────────────────────────────────────────
export const BrowserApp: React.FC<AppProps> = ({ onBack }) => {
  const [urlInput, setUrlInput] = useState<string>("https://www.google.com/search?igu=1");
  const [activeUrl, setActiveUrl] = useState<string>("https://www.google.com/search?igu=1");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [history, setHistory] = useState<string[]>(["https://www.google.com/search?igu=1"]);
  const [historyIdx, setHistoryIdx] = useState<number>(0);
  const [iframeInteractive, setIframeInteractive] = useState<boolean>(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const [isMouseInIframe, setIsMouseInIframe] = useState(false);

  useEffect(() => {
    const handleMouseLeave = (e: MouseEvent) => {
      if (!e.relatedTarget && containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        if (
          e.clientX >= rect.left &&
          e.clientX <= rect.right &&
          e.clientY >= rect.top &&
          e.clientY <= rect.bottom
        ) {
          setIsMouseInIframe(true);
        }
      }
    };
    const handleMouseEnter = () => setIsMouseInIframe(false);

    document.addEventListener("mouseleave", handleMouseLeave);
    document.addEventListener("mouseenter", handleMouseEnter);
    return () => {
      document.removeEventListener("mouseleave", handleMouseLeave);
      document.removeEventListener("mouseenter", handleMouseEnter);
    };
  }, []);

  const bookmarks = [
    { name: "Google", url: "https://www.google.com/search?igu=1", icon: "🔍" },
    { name: "Wikipedia", url: "https://en.m.wikipedia.org", icon: "🌐" },
    { name: "DuckDuckGo", url: "https://html.duckduckgo.com/html/", icon: "🦆" },
    { name: "W3Schools", url: "https://www.w3schools.com", icon: "💻" },
  ];

  const navigateTo = (newUrl: string) => {
    let target = newUrl.trim();
    if (!target) return;

    if (!target.startsWith("http://") && !target.startsWith("https://")) {
      if (target.includes(".") && !target.includes(" ")) {
        target = "https://" + target;
      } else {
        target = `https://www.google.com/search?igu=1&q=${encodeURIComponent(target)}`;
      }
    }
    setUrlInput(target);
    setActiveUrl(target);
    setIsLoading(true);
    setTimeout(() => setIsLoading(false), 800);

    const newHist = history.slice(0, historyIdx + 1);
    newHist.push(target);
    setHistory(newHist);
    setHistoryIdx(newHist.length - 1);
  };

  const goBackHistory = () => {
    if (historyIdx > 0) {
      const prev = history[historyIdx - 1];
      setHistoryIdx(historyIdx - 1);
      setUrlInput(prev);
      setActiveUrl(prev);
    }
  };

  const goForwardHistory = () => {
    if (historyIdx < history.length - 1) {
      const next = history[historyIdx + 1];
      setHistoryIdx(historyIdx + 1);
      setUrlInput(next);
      setActiveUrl(next);
    }
  };

  const refreshPage = () => {
    setIsLoading(true);
    const curr = activeUrl;
    setActiveUrl("");
    setTimeout(() => {
      setActiveUrl(curr);
      setIsLoading(false);
    }, 300);
  };

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        height: "100%",
        background: "#0f172a",
        boxSizing: "border-box",
        borderRadius: "32px",
        overflow: "hidden",
        color: "#ffffff",
      }}
    >
      {/* Top Safari Bar */}
      <div
        style={{
          padding: "14px 12px 8px 12px",
          background: "rgba(15, 23, 42, 0.95)",
          backdropFilter: "blur(12px)",
          borderBottom: "1px solid rgba(255, 255, 255, 0.1)",
          display: "flex",
          flexDirection: "column",
          gap: "8px",
          zIndex: 20,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <div
            onClick={onBack}
            style={{
              fontSize: "11px",
              fontWeight: "700",
              color: "rgba(255,255,255,0.85)",
              cursor: "pointer",
              padding: "5px 10px",
              borderRadius: "14px",
              background: "rgba(255,255,255,0.1)",
              whiteSpace: "nowrap",
            }}
          >
            ← Home
          </div>

          {/* URL Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              navigateTo(urlInput);
            }}
            style={{ flex: 1, display: "flex", margin: 0 }}
          >
            <div
              style={{
                width: "100%",
                background: "rgba(255,255,255,0.12)",
                borderRadius: "16px",
                padding: "6px 10px",
                display: "flex",
                alignItems: "center",
                gap: "6px",
                border: "1px solid rgba(255,255,255,0.15)",
              }}
            >
              <span style={{ fontSize: "10px", opacity: 0.6 }}>🔒</span>
              <input
                type="text"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                style={{
                  flex: 1,
                  background: "transparent",
                  border: "none",
                  outline: "none",
                  color: "#ffffff",
                  fontSize: "11px",
                  fontWeight: "500",
                }}
                placeholder="Search or enter website URL..."
              />
              {isLoading ? (
                <div style={{ fontSize: "10px" }}>⌛</div>
              ) : (
                <span onClick={() => navigateTo(urlInput)} style={{ cursor: "pointer", fontSize: "11px", opacity: 0.7 }}>
                  →
                </span>
              )}
            </div>
          </form>
        </div>

        {/* Quick Launch Bookmark Pills */}
        <div style={{ display: "flex", gap: "6px", overflowX: "auto", paddingBottom: "2px" }}>
          {bookmarks.map((bm) => (
            <div
              key={bm.name}
              onClick={() => navigateTo(bm.url)}
              style={{
                fontSize: "10px",
                fontWeight: "600",
                color: activeUrl === bm.url ? "#38bdf8" : "rgba(255,255,255,0.8)",
                background: activeUrl === bm.url ? "rgba(56, 189, 248, 0.2)" : "rgba(255,255,255,0.08)",
                border: activeUrl === bm.url ? "1px solid rgba(56, 189, 248, 0.4)" : "1px solid rgba(255,255,255,0.1)",
                padding: "3px 8px",
                borderRadius: "12px",
                cursor: "pointer",
                whiteSpace: "nowrap",
                display: "flex",
                alignItems: "center",
                gap: "4px",
              }}
            >
              <span>{bm.icon}</span>
              <span>{bm.name}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Progress Loading Bar */}
      {isLoading && (
        <div style={{ width: "100%", height: "2px", background: "rgba(255,255,255,0.1)" }}>
          <div
            style={{
              width: "70%",
              height: "100%",
              background: "#38bdf8",
              transition: "width 0.8s ease",
            }}
          />
        </div>
      )}

      {/* iFrame Viewport Container */}
      <div
        ref={containerRef}
        onWheel={(e) => e.stopPropagation()}
        style={{
          flex: 1,
          position: "relative",
          background: "#ffffff",
          overflowY: "auto",
        }}
      >
        {activeUrl ? (
          <iframe
            src={activeUrl}
            title="Arvex OS Browser"
            style={{
              width: "100%",
              height: "100%",
              border: "none",
              background: "#ffffff",
              pointerEvents: "auto",
            }}
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          />
        ) : null}

        {/* Fading Indicator for native Iframe mouse capture */}
        <div
          style={{
            position: "absolute",
            bottom: "16px",
            left: "50%",
            transform: "translateX(-50%)",
            background: "rgba(0,0,0,0.75)",
            backdropFilter: "blur(8px)",
            padding: "8px 16px",
            borderRadius: "20px",
            color: "#ffffff",
            fontSize: "12px",
            fontWeight: 600,
            opacity: isMouseInIframe ? 1 : 0,
            pointerEvents: "none",
            transition: "opacity 0.4s ease",
            zIndex: 30,
            whiteSpace: "nowrap",
            boxShadow: "0 4px 12px rgba(0,0,0,0.3)"
          }}
        >
          Using Browser Cursor
        </div>
      </div>

      {/* Bottom Safari Controls Bar */}
      <div
        style={{
          padding: "10px 16px",
          background: "rgba(15, 23, 42, 0.95)",
          backdropFilter: "blur(12px)",
          borderTop: "1px solid rgba(255, 255, 255, 0.1)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          zIndex: 20,
        }}
      >
        <span
          onClick={goBackHistory}
          style={{
            fontSize: "16px",
            opacity: historyIdx > 0 ? 0.9 : 0.3,
            cursor: historyIdx > 0 ? "pointer" : "default",
          }}
        >
          ◀
        </span>
        <span
          onClick={goForwardHistory}
          style={{
            fontSize: "16px",
            opacity: historyIdx < history.length - 1 ? 0.9 : 0.3,
            cursor: historyIdx < history.length - 1 ? "pointer" : "default",
          }}
        >
          ▶
        </span>
        <span onClick={refreshPage} style={{ fontSize: "16px", cursor: "pointer", opacity: 0.9 }}>
          🔄
        </span>
        <span onClick={onBack} style={{ fontSize: "14px", cursor: "pointer", opacity: 0.9 }}>
          🏠
        </span>
      </div>
    </div>
  );
};

// ─── MUSIC APP ──────────────────────────────────────────────────────────────
export const MusicApp: React.FC<AppProps> = ({ onBack }) => {
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [trackIdx, setTrackIdx] = useState<number>(0);
  const [volume, setVolume] = useState<number>(80);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(45);
  const [isLiked, setIsLiked] = useState<boolean>(false);
  const [isShuffle, setIsShuffle] = useState<boolean>(false);
  const [isLoop, setIsLoop] = useState<boolean>(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const seekBarRef = useRef<HTMLDivElement>(null);
  const isDraggingSeek = useRef<boolean>(false);

  const playlist = [
    {
      title: "Arvex Clearer View",
      artist: "Arvex Sound System",
      album: "Arvex Originals",
      duration: "00:45",
      totalSeconds: 45,
      bpm: "88 BPM",
      audioSrc: "/assets/music/Arvex_Clearer_View.mp3",
      coverGradient:
        "linear-gradient(135deg, #6366f1 0%, #a855f7 50%, #ec4899 100%)",
      accentColor: "#a855f7",
      icon: "🌌",
    },
    {
      title: "Peaceful Piano",
      artist: "Aether Acoustic",
      album: "Serenity Sessions",
      duration: "00:45",
      totalSeconds: 45,
      bpm: "64 BPM",
      audioSrc: "/assets/music/peaceful_piano.mp3",
      coverGradient:
        "linear-gradient(135deg, #10b981 0%, #059669 50%, #0f172a 100%)",
      accentColor: "#34d399",
      icon: "🎹",
    },
    {
      title: "Rock Music",
      artist: "Overdrive Pulse",
      album: "Electric Distortion",
      duration: "00:45",
      totalSeconds: 45,
      bpm: "128 BPM",
      audioSrc: "/assets/music/rock_music.mp3",
      coverGradient: "linear-gradient(135deg, #f43f5e 0%, #e11d48 50%, #881337 100%)",
      accentColor: "#f43f5e",
      icon: "🎸",
    },
    {
      title: "Arvex On The Scene",
      artist: "Deep Core DSP",
      album: "Arvex Originals",
      duration: "00:45",
      totalSeconds: 45,
      bpm: "96 BPM",
      audioSrc: "/assets/music/Arvex_on_the_Scene.mp3",
      coverGradient: "linear-gradient(135deg, #06b6d4 0%, #3b82f6 50%, #6366f1 100%)",
      accentColor: "#38bdf8",
      icon: "⚡",
    },
  ];

  const currentTrack = playlist[trackIdx];

  // Volume sync
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume / 100;
    }
  }, [volume]);

  // Track change sync
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.src = currentTrack.audioSrc;
      setCurrentTime(0);
      if (isPlaying) {
        audioRef.current.play().catch((err) => console.warn(err));
      }
    }
  }, [trackIdx]);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
      window.dispatchEvent(
        new CustomEvent("music-playing-state", { detail: false }),
      );
    } else {
      audioRef.current
        .play()
        .then(() => {
          setIsPlaying(true);
          window.dispatchEvent(
            new CustomEvent("music-playing-state", { detail: true }),
          );
        })
        .catch((err) => console.warn(err));
    }
  };

  const nextTrack = () => {
    let nextIdx = (trackIdx + 1) % playlist.length;
    if (isShuffle) {
      nextIdx = Math.floor(Math.random() * playlist.length);
    }
    setTrackIdx(nextIdx);
  };

  const prevTrack = () => {
    const prevIdx = trackIdx > 0 ? trackIdx - 1 : playlist.length - 1;
    setTrackIdx(prevIdx);
  };

  const formatTime = (seconds: number) => {
    if (!seconds || isNaN(seconds)) return "00:00";
    const mins = Math.floor(seconds / 60).toString().padStart(2, "0");
    const secs = Math.floor(seconds % 60).toString().padStart(2, "0");
    return `${mins}:${secs}`;
  };

  // Seek bar drag handling
  const updateSeekFromEvent = (clientX: number) => {
    if (!seekBarRef.current || !duration) return;
    const rect = seekBarRef.current.getBoundingClientRect();
    const clickX = clientX - rect.left;
    const pct = Math.max(0, Math.min(1, clickX / rect.width));
    const newTime = pct * duration;
    setCurrentTime(newTime);
    if (audioRef.current) {
      audioRef.current.currentTime = newTime;
    }
  };

  const handleSeekMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    isDraggingSeek.current = true;
    updateSeekFromEvent(e.clientX);
  };

  const handleSeekMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isDraggingSeek.current) {
      updateSeekFromEvent(e.clientX);
    }
  };

  const handleSeekMouseUp = () => {
    isDraggingSeek.current = false;
  };

  const handleTouchSeek = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches && e.touches[0]) {
      updateSeekFromEvent(e.touches[0].clientX);
    }
  };

  const activeDuration = duration || currentTrack.totalSeconds;
  const progressPct = Math.min(100, Math.max(0, (currentTime / activeDuration) * 100));

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        height: "100%",
        background: "linear-gradient(180deg, #0f172a 0%, #020617 100%)",
        boxSizing: "border-box",
        borderRadius: "32px",
        overflow: "hidden",
        color: "#ffffff",
        padding: "16px 14px",
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
    >
      {/* HTML5 Audio Element - MANDATORY AUTO-REPEAT CURRENT SONG */}
      <audio
        ref={audioRef}
        src={currentTrack.audioSrc}
        onTimeUpdate={() => {
          if (!isDraggingSeek.current && audioRef.current) {
            setCurrentTime(audioRef.current.currentTime);
          }
        }}
        onLoadedMetadata={() => {
          if (audioRef.current) {
            setDuration(audioRef.current.duration || 45);
          }
        }}
        onEnded={() => {
          // ALWAYS repeat the current track from start - no auto skipping
          if (audioRef.current) {
            audioRef.current.currentTime = 0;
            audioRef.current.play().catch((err) => console.warn(err));
          }
        }}
      />

      {/* Dynamic Ambient Blur Glow behind Album */}
      <div
        style={{
          position: "absolute",
          top: "-20px",
          left: "50%",
          transform: "translateX(-50%)",
          width: "200px",
          height: "200px",
          background: currentTrack.coverGradient,
          filter: "blur(60px)",
          opacity: 0.35,
          borderRadius: "50%",
          pointerEvents: "none",
        }}
      />

      {/* Top Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "12px",
          zIndex: 10,
        }}
      >
        <div
          id="music-back-btn"
          onClick={onBack}
          style={{
            fontSize: "11px",
            fontWeight: "600",
            color: "rgba(255,255,255,0.9)",
            cursor: "pointer",
            padding: "5px 12px",
            borderRadius: "16px",
            background: "rgba(255,255,255,0.1)",
            backdropFilter: "blur(12px)",
            border: "1px solid rgba(255,255,255,0.15)",
            display: "flex",
            alignItems: "center",
            gap: "4px",
          }}
        >
          <span>←</span>
          <span>Apps</span>
        </div>

        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: "9px", fontWeight: "700", letterSpacing: "1.2px", color: "rgba(255,255,255,0.5)", textTransform: "uppercase" }}>
            PLAYING FROM PLAYLIST
          </div>
          <div style={{ fontSize: "11px", fontWeight: "700", color: "#ffffff" }}>
            {currentTrack.album}
          </div>
        </div>

        <div
          onClick={() => setIsLiked(!isLiked)}
          style={{
            fontSize: "15px",
            cursor: "pointer",
            padding: "4px 8px",
            borderRadius: "50%",
            background: "rgba(255,255,255,0.1)",
            transition: "transform 0.2s ease",
          }}
        >
          {isLiked ? "❤️" : "🤍"}
        </div>
      </div>

      {/* Main Album Vinyl Artwork Card */}
      <div
        style={{
          width: "100%",
          height: "170px",
          borderRadius: "22px",
          background: currentTrack.coverGradient,
          boxShadow: `0 14px 35px ${currentTrack.accentColor}40, inset 0 1px 0 rgba(255,255,255,0.3)`,
          marginBottom: "12px",
          position: "relative",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
          border: "1px solid rgba(255,255,255,0.2)",
          zIndex: 5,
        }}
      >
        {/* Decorative Grid Lines */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage: "radial-gradient(circle at 50% 50%, rgba(255,255,255,0.15) 1px, transparent 1px)",
            backgroundSize: "16px 16px",
            opacity: 0.6,
          }}
        />

        {/* Rotating Vinyl Record */}
        <div
          style={{
            width: "105px",
            height: "105px",
            borderRadius: "50%",
            background: "radial-gradient(circle, #18181b 30%, #09090b 70%, #27272a 100%)",
            border: "4px solid rgba(255,255,255,0.15)",
            boxShadow: "0 8px 25px rgba(0,0,0,0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            transform: isPlaying ? "rotate(360deg)" : "rotate(0deg)",
            transition: isPlaying ? "transform 6s linear infinite" : "transform 0.5s ease",
          }}
        >
          <div
            style={{
              width: "36px",
              height: "36px",
              borderRadius: "50%",
              background: currentTrack.coverGradient,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "18px",
              border: "2px solid #18181b",
            }}
          >
            {currentTrack.icon}
          </div>
        </div>

        {/* Lossless Quality Badge */}
        <div
          style={{
            position: "absolute",
            top: "10px",
            right: "10px",
            background: "rgba(0,0,0,0.4)",
            backdropFilter: "blur(8px)",
            padding: "3px 8px",
            borderRadius: "10px",
            fontSize: "8px",
            fontWeight: "700",
            letterSpacing: "0.5px",
            border: "1px solid rgba(255,255,255,0.15)",
          }}
        >
          REPEAT MODE • 45s
        </div>

        {/* Animated Spectrum Equalizer Bars */}
        {isPlaying && (
          <div style={{ position: "absolute", bottom: "10px", right: "12px", display: "flex", gap: "3px" }}>
            {[14, 22, 16, 26, 12].map((h, i) => (
              <div
                key={i}
                style={{
                  width: "3px",
                  height: `${h}px`,
                  background: "#ffffff",
                  borderRadius: "2px",
                  opacity: 0.9,
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Track Title & Artist Info */}
      <div style={{ marginBottom: "10px", textAlign: "left" }}>
        <div style={{ fontSize: "15px", fontWeight: "800", color: "#ffffff", letterSpacing: "-0.3px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {currentTrack.title}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "6px", marginTop: "3px" }}>
          <span style={{ fontSize: "11px", fontWeight: "500", color: "rgba(255,255,255,0.7)" }}>
            {currentTrack.artist}
          </span>
          <span style={{ fontSize: "9px", background: "rgba(255,255,255,0.12)", padding: "1px 6px", borderRadius: "8px", color: "rgba(255,255,255,0.8)", fontWeight: "600" }}>
            {currentTrack.bpm}
          </span>
        </div>
      </div>

      {/* Large Accessible & Drag-Adjustable Seek Bar */}
      <div style={{ marginBottom: "14px" }}>
        <div
          ref={seekBarRef}
          onMouseDown={handleSeekMouseDown}
          onMouseMove={handleSeekMouseMove}
          onMouseUp={handleSeekMouseUp}
          onMouseLeave={handleSeekMouseUp}
          onTouchStart={handleTouchSeek}
          onTouchMove={handleTouchSeek}
          style={{
            width: "100%",
            height: "14px",
            background: "rgba(255, 255, 255, 0.12)",
            border: "1px solid rgba(255, 255, 255, 0.2)",
            borderRadius: "8px",
            cursor: "pointer",
            position: "relative",
            display: "flex",
            alignItems: "center",
            padding: "0 2px",
            boxSizing: "border-box",
            touchAction: "none",
          }}
        >
          <div
            style={{
              width: `${progressPct}%`,
              height: "100%",
              background: currentTrack.coverGradient,
              borderRadius: "6px",
              boxShadow: `0 0 12px ${currentTrack.accentColor}`,
              position: "relative",
              transition: isDraggingSeek.current ? "none" : "width 0.1s linear",
            }}
          >
            {/* Accessible Large Drag Thumb Handle */}
            <div
              style={{
                position: "absolute",
                right: "-8px",
                top: "50%",
                transform: "translateY(-50%)",
                width: "20px",
                height: "20px",
                borderRadius: "50%",
                background: "#ffffff",
                boxShadow: `0 0 12px ${currentTrack.accentColor}, 0 2px 8px rgba(0,0,0,0.5)`,
                border: `2px solid ${currentTrack.accentColor}`,
                cursor: "pointer",
              }}
            />
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", fontWeight: "700", color: "rgba(255,255,255,0.6)", marginTop: "6px" }}>
          <span>{formatTime(currentTime)}</span>
          <span>{formatTime(activeDuration)}</span>
        </div>
      </div>

      {/* Media Action Buttons with Clean Vector SVG Icons */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "12px",
          padding: "0 8px",
        }}
      >
        {/* Shuffle Vector SVG */}
        <div
          onClick={() => setIsShuffle(!isShuffle)}
          style={{
            cursor: "pointer",
            opacity: isShuffle ? 1 : 0.4,
            color: isShuffle ? currentTrack.accentColor : "#ffffff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "6px",
            transition: "all 0.2s ease",
          }}
          title="Toggle Shuffle"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="16 3 21 3 21 8" />
            <line x1="4" y1="20" x2="21" y2="3" />
            <polyline points="21 16 21 21 16 21" />
            <line x1="15" y1="15" x2="21" y2="21" />
            <line x1="4" y1="4" x2="9" y2="9" />
          </svg>
        </div>

        <span
          onClick={prevTrack}
          style={{
            fontSize: "20px",
            cursor: "pointer",
            opacity: 0.85,
            transition: "transform 0.1s ease",
          }}
        >
          ⏮
        </span>

        <div
          id="music-play-btn"
          onClick={togglePlay}
          style={{
            width: "52px",
            height: "52px",
            borderRadius: "50%",
            background: currentTrack.coverGradient,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "20px",
            cursor: "pointer",
            boxShadow: `0 8px 24px ${currentTrack.accentColor}60`,
            transition: "transform 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
          }}
        >
          {isPlaying ? "⏸" : "▶"}
        </div>

        <span
          onClick={nextTrack}
          style={{
            fontSize: "20px",
            cursor: "pointer",
            opacity: 0.85,
            transition: "transform 0.1s ease",
          }}
        >
          ⏭
        </span>

        {/* Repeat Vector SVG (Always Active/Highlighted) */}
        <div
          style={{
            cursor: "pointer",
            opacity: 1,
            color: currentTrack.accentColor,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "6px",
            transition: "all 0.2s ease",
          }}
          title="Repeat Always Active"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17 2l4 4-4 4" />
            <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
            <path d="M7 22l-4-4 4-4" />
            <path d="M21 13v1a4 4 0 0 1-4 4H3" />
          </svg>
        </div>
      </div>

      {/* Playlist Quick Select Pills */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
        <div style={{ fontSize: "9px", fontWeight: "700", letterSpacing: "1px", color: "rgba(255,255,255,0.4)", marginBottom: "6px", textTransform: "uppercase" }}>
          QUICK TRACK SWITCHER ({playlist.length})
        </div>
        <div style={{ display: "flex", gap: "6px", overflowX: "auto", paddingBottom: "4px", scrollbarWidth: "none" }}>
          {playlist.map((t, idx) => (
            <div
              key={t.title}
              onClick={() => {
                setTrackIdx(idx);
                setIsPlaying(true);
              }}
              style={{
                background: trackIdx === idx ? "rgba(255,255,255,0.18)" : "rgba(255,255,255,0.06)",
                border: trackIdx === idx ? `1px solid ${t.accentColor}` : "1px solid rgba(255,255,255,0.08)",
                borderRadius: "12px",
                padding: "5px 10px",
                fontSize: "10px",
                fontWeight: "600",
                color: trackIdx === idx ? "#ffffff" : "rgba(255,255,255,0.6)",
                cursor: "pointer",
                whiteSpace: "nowrap",
                display: "flex",
                alignItems: "center",
                gap: "5px",
              }}
            >
              <span>{t.icon}</span>
              <span>{t.title.split(" ")[0]}</span>
            </div>
          ))}
        </div>

        {/* Volume Slider Bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            background: "rgba(255,255,255,0.06)",
            padding: "6px 12px",
            borderRadius: "14px",
            marginTop: "8px",
            border: "1px solid rgba(255,255,255,0.08)",
          }}
        >
          <span style={{ fontSize: "10px", opacity: 0.6 }}>🔈</span>
          <input
            type="range"
            min="0"
            max="100"
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            style={{ flex: 1, accentColor: currentTrack.accentColor, cursor: "pointer", height: "4px" }}
          />
          <span style={{ fontSize: "10px", opacity: 0.6 }}>🔊</span>
        </div>
      </div>
    </div>
  );
};

// ─── PHONE DIALER APP ────────────────────────────────────────────────────────
export const PhoneDialerApp: React.FC<AppProps> = ({ onBack }) => {
  const [dialedNumber, setDialedNumber] = useState<string>("+1 (800) 555-2783");
  const [isCalling, setIsCalling] = useState<boolean>(false);
  const [callTimer, setCallTimer] = useState<number>(0);

  useEffect(() => {
    let timer: any;
    if (isCalling) {
      timer = setInterval(() => setCallTimer((prev) => prev + 1), 1000);
    } else {
      setCallTimer(0);
    }
    return () => clearInterval(timer);
  }, [isCalling]);

  const playTone = (freq1: number, freq2: number) => {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioContextClass();
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.frequency.value = freq1;
      osc2.frequency.value = freq2;
      gain.gain.value = 0.1;

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      osc1.start();
      osc2.start();
      setTimeout(() => {
        osc1.stop();
        osc2.stop();
      }, 150);
    } catch (e) {}
  };

  const keys = [
    { num: "1", sub: "" }, { num: "2", sub: "ABC" }, { num: "3", sub: "DEF" },
    { num: "4", sub: "GHI" }, { num: "5", sub: "JKL" }, { num: "6", sub: "MNO" },
    { num: "7", sub: "PQRS" }, { num: "8", sub: "TUV" }, { num: "9", sub: "WXYZ" },
    { num: "*", sub: "" }, { num: "0", sub: "+" }, { num: "#", sub: "" },
  ];

  const handleKeyPress = (digit: string) => {
    playTone(941, 1336);
    setDialedNumber((prev) => (prev.length > 20 ? prev : prev + digit));
  };

  const formatTimer = (s: number) => {
    const mins = Math.floor(s / 60).toString().padStart(2, "0");
    const secs = (s % 60).toString().padStart(2, "0");
    return `${mins}:${secs}`;
  };

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        height: "100%",
        background: "linear-gradient(180deg, #090d16 0%, #030712 100%)",
        boxSizing: "border-box",
        borderRadius: "32px",
        overflow: "hidden",
        color: "#ffffff",
        padding: "20px 16px",
      }}
    >
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
        <div
          onClick={onBack}
          style={{
            fontSize: "11px",
            fontWeight: "700",
            color: "rgba(255,255,255,0.85)",
            cursor: "pointer",
            padding: "5px 10px",
            borderRadius: "14px",
            background: "rgba(255,255,255,0.12)",
          }}
        >
          ← Home
        </div>
        <span style={{ fontSize: "12px", fontWeight: "700", color: "#4ade80", letterSpacing: "1px" }}>
          ARVEX PHONE
        </span>
      </div>

      {/* Active Call Modal Overlay */}
      {isCalling ? (
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "30px 10px",
            background: "linear-gradient(180deg, #064e3b 0%, #022c22 100%)",
            borderRadius: "24px",
          }}
        >
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: "18px", fontWeight: "800", marginBottom: "4px" }}>Arvex Technologies HQ</div>
            <div style={{ fontSize: "13px", color: "rgba(255,255,255,0.8)" }}>{dialedNumber}</div>
            <div style={{ fontSize: "14px", color: "#4ade80", marginTop: "12px", fontWeight: "600" }}>
              Connected • {formatTimer(callTimer)}
            </div>
          </div>

          <div
            onClick={() => setIsCalling(false)}
            style={{
              width: "64px",
              height: "64px",
              borderRadius: "50%",
              background: "#ef4444",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "24px",
              cursor: "pointer",
              boxShadow: "0 8px 20px rgba(239, 68, 68, 0.4)",
            }}
          >
            📞
          </div>
        </div>
      ) : (
        <>
          {/* Contact Card Info */}
          <div
            style={{
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.12)",
              borderRadius: "18px",
              padding: "10px 14px",
              marginBottom: "12px",
              display: "flex",
              alignItems: "center",
              gap: "10px",
            }}
          >
            <div style={{ width: "36px", height: "36px", borderRadius: "50%", background: "#4ade80", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "800", color: "#000", fontSize: "14px" }}>
              AX
            </div>
            <div>
              <div style={{ fontSize: "12px", fontWeight: "700" }}>Arvex HQ Direct Line</div>
              <div style={{ fontSize: "10px", color: "rgba(255,255,255,0.6)" }}>contact@arvex.ai • San Francisco</div>
            </div>
          </div>

          {/* Dial Display Bar */}
          <div style={{ textAlign: "center", margin: "8px 0 16px 0", minHeight: "32px" }}>
            <span style={{ fontSize: "20px", fontWeight: "700", letterSpacing: "1px" }}>{dialedNumber}</span>
          </div>

          {/* Keypad Grid */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "10px", marginBottom: "16px" }}>
            {keys.map((k) => (
              <div
                key={k.num}
                onClick={() => handleKeyPress(k.num)}
                style={{
                  height: "50px",
                  borderRadius: "50%",
                  background: "rgba(255,255,255,0.12)",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  transition: "transform 0.1s ease",
                }}
                onMouseDown={(e) => (e.currentTarget.style.transform = "scale(0.92)")}
                onMouseUp={(e) => (e.currentTarget.style.transform = "scale(1)")}
              >
                <span style={{ fontSize: "18px", fontWeight: "700" }}>{k.num}</span>
                {k.sub && <span style={{ fontSize: "8px", color: "rgba(255,255,255,0.5)", fontWeight: "600" }}>{k.sub}</span>}
              </div>
            ))}
          </div>

          {/* Call & Backspace Controls */}
          <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: "20px" }}>
            <div
              onClick={() => setIsCalling(true)}
              style={{
                width: "56px",
                height: "56px",
                borderRadius: "50%",
                background: "#22c55e",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "22px",
                cursor: "pointer",
                boxShadow: "0 6px 20px rgba(34, 197, 94, 0.4)",
              }}
            >
              📞
            </div>
            {dialedNumber.length > 0 && (
              <span
                onClick={() => setDialedNumber((prev) => prev.slice(0, -1))}
                style={{ fontSize: "16px", cursor: "pointer", opacity: 0.7 }}
              >
                ⌫
              </span>
            )}
          </div>
        </>
      )}
    </div>
  );
};

// ─── MESSAGES APP ───────────────────────────────────────────────────────────
export const MessagesApp: React.FC<AppProps> = ({ onBack }) => {
  const [inputText, setInputText] = useState<string>("");
  const [messages, setMessages] = useState<
    Array<{ sender: "bot" | "user"; text: string }>
  >([
    {
      sender: "bot",
      text: "Hey! 👋 Welcome to Arvex HQ. Send us a message or brief about your project, and drop your email below so we can get right back to you!",
    },
  ]);
  const [isTyping, setIsTyping] = useState<boolean>(false);

  const sendMsg = (txt: string) => {
    if (!txt.trim()) return;
    const userMsg = txt.trim();
    setMessages((prev) => [...prev, { sender: "user", text: userMsg }]);
    setInputText("");
    setIsTyping(true);

    const emailMatch = userMsg.match(
      /([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/i,
    );
    const extractedEmail = emailMatch ? emailMatch[0] : undefined;

    // Send to backend API
    fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: userMsg, email: extractedEmail }),
    }).catch((err) => console.warn("Failed to store message:", err));

    window.dispatchEvent(new CustomEvent("message-sent-complete"));

    setTimeout(() => {
      let reply = "";
      if (extractedEmail) {
        reply = `Got it! We received your message and sent a confirmation. Our team will review your project details and follow up directly at ${extractedEmail}! 🚀`;
      } else if (
        userMsg.toLowerCase().includes("service") ||
        userMsg.toLowerCase().includes("build")
      ) {
        reply =
          "We offer 3D WebGL Development, Custom Mobile Systems, and AI Integrations. Drop your email so our engineers can send over tailored proposals! 📬";
      } else if (
        userMsg.toLowerCase().includes("price") ||
        userMsg.toLowerCase().includes("cost")
      ) {
        reply =
          "We tailor custom proposals depending on project scope. Drop your email and we'll send a quick estimate right over!";
      } else {
        reply =
          "Message received! 📬 What's the best email address for our team to follow up with you on?";
      }
      setMessages((prev) => [...prev, { sender: "bot", text: reply }]);
      setIsTyping(false);
    }, 900);
  };

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        height: "100%",
        background: "#090d16",
        boxSizing: "border-box",
        borderRadius: "32px",
        overflow: "hidden",
        color: "#ffffff",
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: "16px 14px 10px 14px",
          background: "rgba(15, 23, 42, 0.95)",
          borderBottom: "1px solid rgba(255,255,255,0.1)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div
          onClick={onBack}
          style={{
            fontSize: "11px",
            fontWeight: "700",
            color: "rgba(255,255,255,0.85)",
            cursor: "pointer",
            padding: "5px 10px",
            borderRadius: "14px",
            background: "rgba(255,255,255,0.12)",
          }}
        >
          ← Home
        </div>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: "12px", fontWeight: "700" }}>Arvex AI Assistant</div>
          <div style={{ fontSize: "9px", color: "#4ade80", fontWeight: "600" }}>● Online</div>
        </div>
        <div style={{ width: "40px" }} />
      </div>

      {/* Messages List (Scrollable with Drag & Wheel Isolation) */}
      <ScrollableContainer
        style={{
          flex: 1,
          padding: "14px",
          display: "flex",
          flexDirection: "column",
          gap: "10px",
        }}
      >
        {messages.map((m, i) => (
          <div
            key={i}
            style={{
              alignSelf: m.sender === "user" ? "flex-end" : "flex-start",
              maxWidth: "80%",
              background: m.sender === "user" ? "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)" : "rgba(255, 255, 255, 0.1)",
              padding: "10px 14px",
              borderRadius: m.sender === "user" ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
              fontSize: "11px",
              lineHeight: 1.4,
              boxShadow: "0 2px 8px rgba(0,0,0,0.3)",
            }}
          >
            {m.text}
          </div>
        ))}
        {isTyping && (
          <div style={{ alignSelf: "flex-start", background: "rgba(255,255,255,0.1)", padding: "8px 14px", borderRadius: "16px", fontSize: "11px", color: "rgba(255,255,255,0.6)" }}>
            Arvex is typing...
          </div>
        )}
      </ScrollableContainer>

      {/* Quick Prompts */}
      <div style={{ padding: "0 14px 6px 14px", display: "flex", gap: "6px", overflowX: "auto" }}>
        {["🚀 Services?", "⚡ Start Project", "📬 Contact Team"].map((p) => (
          <div
            key={p}
            onClick={() => sendMsg(p)}
            style={{
              fontSize: "10px",
              background: "rgba(56, 189, 248, 0.15)",
              border: "1px solid rgba(56, 189, 248, 0.3)",
              color: "#38bdf8",
              padding: "4px 10px",
              borderRadius: "12px",
              cursor: "pointer",
              whiteSpace: "nowrap",
            }}
          >
            {p}
          </div>
        ))}
      </div>

      {/* Input Bar */}
      <div style={{ padding: "10px 14px 16px 14px", background: "rgba(15, 23, 42, 0.95)", display: "flex", gap: "8px" }}>
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && sendMsg(inputText)}
          placeholder="iMessage..."
          style={{
            flex: 1,
            background: "rgba(255,255,255,0.1)",
            border: "1px solid rgba(255,255,255,0.15)",
            borderRadius: "18px",
            padding: "8px 12px",
            color: "#ffffff",
            fontSize: "11px",
            outline: "none",
          }}
        />
        <button
          onClick={() => sendMsg(inputText)}
          style={{
            background: "#38bdf8",
            border: "none",
            borderRadius: "50%",
            width: "32px",
            height: "32px",
            color: "#ffffff",
            fontWeight: "bold",
            cursor: "pointer",
          }}
        >
          ↑
        </button>
      </div>
    </div>
  );
};

// ─── NOTES APP ──────────────────────────────────────────────────────────────
export const NotesApp: React.FC<AppProps> = ({ onBack }) => {
  const [notes, setNotes] = useState<Array<{ id: number; title: string; content: string }>>([
    {
      id: 1,
      title: "📌 Arvex HQ Specs & Contact",
      content: "Arvex OS v2.4 • High-Performance 3D Web Systems & Native Mobile Engines.\n\nEmail: contact@arvex.ai\nLocation: San Francisco, CA",
    },
  ]);
  const [activeNoteId, setActiveNoteId] = useState<number | null>(1);
  const [newTitle, setNewTitle] = useState<string>("");
  const [newContent, setNewContent] = useState<string>("");

  const activeNote = notes.find((n) => n.id === activeNoteId);

  const addNote = () => {
    const newNote = {
      id: Date.now(),
      title: "New Note",
      content: "Type your notes here...",
    };
    setNotes([newNote, ...notes]);
    setActiveNoteId(newNote.id);
  };

  const updateContent = (val: string) => {
    if (!activeNoteId) return;
    setNotes((prev) =>
      prev.map((n) => (n.id === activeNoteId ? { ...n, content: val, title: val.split("\n")[0] || "Untitled Note" } : n))
    );
  };

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        height: "100%",
        background: "#090d16",
        boxSizing: "border-box",
        borderRadius: "32px",
        overflow: "hidden",
        color: "#ffffff",
        padding: "16px 14px",
      }}
    >
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
        <div
          onClick={onBack}
          style={{
            fontSize: "11px",
            fontWeight: "700",
            color: "rgba(255,255,255,0.85)",
            cursor: "pointer",
            padding: "5px 10px",
            borderRadius: "14px",
            background: "rgba(255,255,255,0.12)",
          }}
        >
          ← Home
        </div>
        <span style={{ fontSize: "13px", fontWeight: "700", color: "#fbbf24" }}>NOTES</span>
        <button
          onClick={addNote}
          style={{
            background: "rgba(251, 191, 36, 0.2)",
            border: "1px solid rgba(251, 191, 36, 0.4)",
            color: "#fbbf24",
            padding: "4px 10px",
            borderRadius: "12px",
            fontSize: "11px",
            fontWeight: "700",
            cursor: "pointer",
          }}
        >
          + New Note
        </button>
      </div>

      {/* Main Content Area */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "10px" }}>
        {/* Notes Selector Pills */}
        <div style={{ display: "flex", gap: "6px", overflowX: "auto", paddingBottom: "4px" }}>
          {notes.map((n) => (
            <div
              key={n.id}
              onClick={() => setActiveNoteId(n.id)}
              style={{
                fontSize: "10px",
                fontWeight: "600",
                color: activeNoteId === n.id ? "#fbbf24" : "rgba(255,255,255,0.7)",
                background: activeNoteId === n.id ? "rgba(251, 191, 36, 0.15)" : "rgba(255,255,255,0.08)",
                border: activeNoteId === n.id ? "1px solid rgba(251, 191, 36, 0.4)" : "1px solid rgba(255,255,255,0.1)",
                padding: "4px 10px",
                borderRadius: "12px",
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              {n.title.slice(0, 16)}...
            </div>
          ))}
        </div>

        {/* Note Editor Area */}
        {activeNote ? (
          <textarea
            value={activeNote.content}
            onChange={(e) => updateContent(e.target.value)}
            onWheel={(e) => e.stopPropagation()}
            style={{
              flex: 1,
              background: "rgba(255, 255, 255, 0.05)",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              borderRadius: "16px",
              padding: "12px",
              color: "#ffffff",
              fontSize: "12px",
              lineHeight: 1.5,
              outline: "none",
              resize: "none",
            }}
          />
        ) : (
          <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", color: "rgba(255,255,255,0.4)", fontSize: "12px" }}>
            No notes selected. Tap + New Note above.
          </div>
        )}
      </div>
    </div>
  );
};



