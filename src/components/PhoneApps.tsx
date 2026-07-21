"use client";
import React, { useState, useEffect, useRef } from "react";

interface AppProps {
  onBack: () => void;
}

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
