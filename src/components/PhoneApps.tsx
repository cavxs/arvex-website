"use client";
import React, { useState, useEffect, useRef } from "react";
import {
  Map,
  Zap,
  Trophy,
  User,
  Plane,
  MapPin,
  Bot,
  Compass,
  Lightbulb,
  MessageSquare,
  MessageCircle,
  Home,
  TrendingUp,
  Calendar,
  Building,
  Building2,
  Target,
  Check,
  CheckCircle,
  Clock,
  DollarSign,
  Leaf,
  Sparkles,
  BookOpen,
  Star,
  Atom,
  Dna,
  Heart,
  FlaskConical,
  Calculator,
  Search,
  Plus,
  List,
  Edit3,
  Sun,
  Cloud,
  CloudSun,
  CloudRain,
  Moon,
  Camera,
  Download,
  Lock,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Phone,
  Globe,
  Trash2,
  RotateCw,
  RefreshCw,
  X,
  ChevronLeft,
  ChevronRight,
  Disc,
  Music,
  Radio,
  Share2,
  Settings,
  Users,
  Send,
  Pin,
  Terminal,
  Code,
  ArrowLeft,
  ArrowUp,
  ArrowRight,
  Delete,
  Flame,
  Award,
} from "lucide-react";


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

// ─── WAYVORA APP (AI TRAVEL COMPANION & FLIGHT PLANNER) ──────────────────────
export const WayvoraApp: React.FC<AppProps> = ({ onBack }) => {
  const [currentView, setCurrentView] = useState<"splash" | "home" | "itinerary" | "transport" | "chat">("home");
  const [selectedDestination, setSelectedDestination] = useState<"kyoto" | "prague" | "paris" | "ankara">("kyoto");
  const [tripVibe, setTripVibe] = useState<"all" | "chill" | "adventure" | "culture">("all");
  const [transportMode, setTransportMode] = useState<"flight" | "train" | "car">("flight");
  const [showOverviewModal, setShowOverviewModal] = useState<boolean>(false);
  const [aiPrompt, setAiPrompt] = useState<string>("");
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [bookedSuccess, setBookedSuccess] = useState<boolean>(false);

  // Chat log for AI Travel Planner
  const [chatMessages, setChatMessages] = useState<{ sender: "user" | "ai"; text: string; time: string }[]>([
    {
      sender: "ai",
      text: "Hello! I'm Wayvora, your AI Travel Companion. Where are you dreaming of going next? Chill beach escape or mountain adventure?",
      time: "07:08",
    },
  ]);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  const handleSendChat = (text?: string) => {
    const query = text || aiPrompt;
    if (!query.trim()) return;

    const now = new Date();
    const timeStr = `${now.getHours().toString().padStart(2, "0")}:${now.getMinutes().toString().padStart(2, "0")}`;
    const userMsg = { sender: "user" as const, text: query, time: timeStr };

    setChatMessages((prev) => [...prev, userMsg]);
    setAiPrompt("");
    setIsGenerating(true);

    setTimeout(() => {
      let aiResponse = `I have generated the perfect itinerary for "${query}"! Flights and 4-star boutique stays are optimized. Tap 'View Itinerary' below to see the route.`;
      if (query.toLowerCase().includes("chill")) {
        aiResponse = "Found a serene 5-day zen escape to Kyoto: tea ceremony in Arashiyama, onsen retreat, and private garden walks with direct high-speed transfers.";
      } else if (query.toLowerCase().includes("adventure")) {
        aiResponse = "Adventure locked in! 6-day multi-city trek from Ankara to Paris with panoramic rail connections, glacier climbs, and paragliding excursions.";
      }

      setChatMessages((prev) => [
        ...prev,
        { sender: "ai" as const, text: aiResponse, time: timeStr },
      ]);
      setIsGenerating(false);
      if (chatBottomRef.current) {
        chatBottomRef.current.scrollIntoView({ behavior: "smooth" });
      }
    }, 900);
  };

  const handleBookTrip = () => {
    setBookedSuccess(true);
    setTimeout(() => {
      setBookedSuccess(false);
      setCurrentView("home");
    }, 2200);
  };

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        backgroundColor: "#080e1e",
        color: "#ffffff",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        userSelect: "none",
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Inter', 'Segoe UI', sans-serif",
      }}
    >
      {/* ─── VIEW 1: SPLASH SCREEN (SCREENSHOT 5) ─── */}
      {currentView === "splash" && (
        <div
          style={{
            flex: 1,
            background: "linear-gradient(180deg, #0284c7 0%, #1d4ed8 60%, #0b1329 100%)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "40px 24px",
            textAlign: "center",
            position: "relative",
          }}
        >
          <div style={{ width: "100%", display: "flex", justifyContent: "flex-start" }}>
            <button
              onClick={onBack}
              style={{
                background: "rgba(255, 255, 255, 0.15)",
                border: "none",
                borderRadius: "10px",
                padding: "6px 12px",
                color: "#ffffff",
                fontSize: "12px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              ‹ Back
            </button>
          </div>

          <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            <div
              style={{
                width: "90px",
                height: "90px",
                borderRadius: "50%",
                background: "linear-gradient(135deg, #38bdf8 0%, #2563eb 100%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 12px 35px rgba(37, 99, 235, 0.5), inset 0 2px 4px rgba(255, 255, 255, 0.4)",
                marginBottom: "24px",
                position: "relative",
              }}
            >
              <svg width="46" height="46" viewBox="0 0 24 24" fill="#ffffff" transform="rotate(-35)">
                <path d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" />
              </svg>
            </div>

            <div
              style={{
                fontSize: "30px",
                fontWeight: 900,
                letterSpacing: "0.12em",
                color: "#ffffff",
                marginBottom: "4px",
                textShadow: "0 4px 16px rgba(0, 0, 0, 0.4)",
              }}
            >
              WAYVORA
            </div>

            <div
              style={{
                fontSize: "11px",
                fontWeight: 800,
                letterSpacing: "0.22em",
                color: "#7dd3fc",
                textTransform: "uppercase",
                position: "relative",
                paddingBottom: "8px",
              }}
            >
              EXPLORE THE WORLD
              <div
                style={{
                  position: "absolute",
                  bottom: 0,
                  left: "30%",
                  right: "30%",
                  height: "2px",
                  backgroundColor: "#38bdf8",
                  borderRadius: "2px",
                }}
              />
            </div>
          </div>

          <button
            onClick={() => setCurrentView("home")}
            style={{
              width: "100%",
              maxWidth: "260px",
              background: "#ffffff",
              border: "none",
              borderRadius: "16px",
              padding: "14px",
              color: "#0369a1",
              fontSize: "13px",
              fontWeight: 800,
              letterSpacing: "0.05em",
              cursor: "pointer",
              boxShadow: "0 8px 24px rgba(0, 0, 0, 0.35)",
            }}
          >
            START PLANNING
          </button>
        </div>
      )}

      {/* ─── VIEW 2: MAIN DASHBOARD & DESTINATIONS (SCREENSHOT 1) ─── */}
      {currentView === "home" && (
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          <div
            style={{
              background: "linear-gradient(135deg, #0284c7 0%, #1d4ed8 100%)",
              padding: "12px 16px 20px 16px",
              borderBottomLeftRadius: "24px",
              borderBottomRightRadius: "24px",
              boxShadow: "0 10px 25px rgba(2, 132, 199, 0.25)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "12px",
              }}
            >
              <button
                onClick={onBack}
                style={{
                  background: "rgba(255, 255, 255, 0.2)",
                  border: "none",
                  borderRadius: "10px",
                  padding: "4px 8px",
                  color: "#ffffff",
                  fontSize: "11px",
                  fontWeight: 600,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "2px",
                }}
              >
                <span>‹</span> Home
              </button>

              <div
                style={{
                  background: "rgba(255, 255, 255, 0.18)",
                  borderRadius: "12px",
                  padding: "3px 8px",
                  fontSize: "10px",
                  fontWeight: 700,
                  color: "#ffffff",
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "4px" }}><MapPin size={13} color="#38bdf8" /><span>Global AI Flight Hub</span></div>
              </div>
            </div>

            <div style={{ fontSize: "11px", color: "rgba(255, 255, 255, 0.8)", fontWeight: 600 }}>
              Good Evening
            </div>

            <div
              style={{
                fontSize: "24px",
                fontWeight: 900,
                letterSpacing: "-0.5px",
                color: "#ffffff",
                marginTop: "1px",
              }}
            >
              WAYVORA
            </div>

            <div style={{ fontSize: "11px", color: "#e0f2fe", fontWeight: 500 }}>
              Your AI Travel Companion
            </div>
          </div>

          <ScrollableContainer style={{ flex: 1, padding: "14px 14px 70px 14px" }}>
            <div style={{ fontSize: "13px", fontWeight: 800, color: "#ffffff", marginBottom: "10px" }}>
              Quick Actions
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "18px" }}>
              <div
                onClick={() => setCurrentView("chat")}
                style={{
                  background: "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)",
                  borderRadius: "16px",
                  padding: "12px",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  height: "95px",
                  cursor: "pointer",
                  boxShadow: "0 8px 18px rgba(2, 132, 199, 0.3)",
                  transition: "transform 0.15s ease",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.03)")}
                onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div
                    style={{
                      width: "32px",
                      height: "32px",
                      borderRadius: "10px",
                      background: "rgba(255, 255, 255, 0.2)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "16px",
                    }}
                  >
                    <Bot size={18} color="#38bdf8" />
                  </div>
                  <span style={{ color: "rgba(255,255,255,0.7)", fontSize: "14px" }}>›</span>
                </div>
                <div>
                  <div style={{ fontSize: "12px", fontWeight: 800, color: "#ffffff" }}>
                    Plan with AI
                  </div>
                  <div style={{ fontSize: "9px", color: "#e0f2fe", marginTop: "2px" }}>
                    Smart travel planning
                  </div>
                </div>
              </div>

              <div
                onClick={() => setCurrentView("itinerary")}
                style={{
                  background: "linear-gradient(135deg, #f59e0b 0%, #10b981 100%)",
                  borderRadius: "16px",
                  padding: "12px",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  height: "95px",
                  cursor: "pointer",
                  boxShadow: "0 8px 18px rgba(16, 185, 129, 0.25)",
                  transition: "transform 0.15s ease",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.03)")}
                onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div
                    style={{
                      width: "32px",
                      height: "32px",
                      borderRadius: "10px",
                      background: "rgba(255, 255, 255, 0.2)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "16px",
                    }}
                  >
                    <Compass size={18} color="#f59e0b" />
                  </div>
                  <span style={{ color: "rgba(255,255,255,0.7)", fontSize: "14px" }}>›</span>
                </div>
                <div>
                  <div style={{ fontSize: "12px", fontWeight: 800, color: "#ffffff" }}>
                    Explore Ideas
                  </div>
                  <div style={{ fontSize: "9px", color: "#fef3c7", marginTop: "2px" }}>
                    Discover destinations
                  </div>
                </div>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "10px",
              }}
            >
              <div style={{ fontSize: "13px", fontWeight: 800, color: "#ffffff" }}>
                Trending Destinations
              </div>
              <span
                onClick={() => setCurrentView("itinerary")}
                style={{ fontSize: "11px", color: "#38bdf8", fontWeight: 700, cursor: "pointer" }}
              >
                See All ›
              </span>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "18px" }}>
              <div
                onClick={() => {
                  setSelectedDestination("kyoto");
                  setCurrentView("itinerary");
                }}
                style={{
                  background: "rgba(30, 41, 59, 0.7)",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  borderRadius: "16px",
                  padding: "10px",
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                  position: "relative",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    height: "75px",
                    background: "linear-gradient(180deg, #1e293b 0%, #0f172a 100%)",
                    borderRadius: "12px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "34px",
                    marginBottom: "8px",
                    border: "1px solid rgba(255, 255, 255, 0.05)",
                  }}
                >
                  <Building2 size={18} color="#ec4899" />
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
                  <div>
                    <div style={{ fontSize: "13px", fontWeight: 800, color: "#ffffff" }}>Kyoto</div>
                    <div style={{ fontSize: "10px", color: "#94a3b8" }}>Japan</div>
                  </div>
                  <div
                    style={{
                      background: "rgba(255, 255, 255, 0.12)",
                      borderRadius: "8px",
                      padding: "2px 6px",
                      fontSize: "10px",
                      fontWeight: 700,
                      color: "#38bdf8",
                    }}
                  >
                    18°C
                  </div>
                </div>
              </div>

              <div
                onClick={() => {
                  setSelectedDestination("prague");
                  setCurrentView("itinerary");
                }}
                style={{
                  background: "rgba(30, 41, 59, 0.7)",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  borderRadius: "16px",
                  padding: "10px",
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                  position: "relative",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    height: "75px",
                    background: "linear-gradient(180deg, #1e293b 0%, #0f172a 100%)",
                    borderRadius: "12px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "34px",
                    marginBottom: "8px",
                    border: "1px solid rgba(255, 255, 255, 0.05)",
                  }}
                >
                  <Building size={18} color="#8b5cf6" />
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
                  <div>
                    <div style={{ fontSize: "13px", fontWeight: 800, color: "#ffffff" }}>Prague</div>
                    <div style={{ fontSize: "10px", color: "#94a3b8" }}>Czech Republic</div>
                  </div>
                  <div
                    style={{
                      background: "rgba(255, 255, 255, 0.12)",
                      borderRadius: "8px",
                      padding: "2px 6px",
                      fontSize: "10px",
                      fontWeight: 700,
                      color: "#f59e0b",
                    }}
                  >
                    15°C
                  </div>
                </div>
              </div>
            </div>

            <div
              style={{
                background: "linear-gradient(135deg, rgba(30, 58, 138, 0.4) 0%, rgba(15, 23, 42, 0.8) 100%)",
                border: "1px solid rgba(56, 189, 248, 0.25)",
                borderRadius: "16px",
                padding: "12px 14px",
                display: "flex",
                alignItems: "center",
                gap: "10px",
              }}
            >
              <Lightbulb size={20} color="#eab308" />
              <div>
                <div style={{ fontSize: "11px", fontWeight: 800, color: "#38bdf8" }}>
                  AI Flight Hack
                </div>
                <div style={{ fontSize: "10px", color: "#94a3b8", lineHeight: 1.4, marginTop: "2px" }}>
                  Tuesdays at 3:00 PM UTC offer the lowest multi-city flight fares with automated baggage protection.
                </div>
              </div>
            </div>
          </ScrollableContainer>

          <div
            style={{
              height: "54px",
              borderTop: "1px solid rgba(255, 255, 255, 0.08)",
              background: "#0c1527",
              display: "flex",
              justifyContent: "space-around",
              alignItems: "center",
              zIndex: 30,
              position: "relative",
            }}
          >
            <div
              onClick={() => setCurrentView("splash")}
              style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "2px", color: "#94a3b8", cursor: "pointer" }}
            >
              <span style={{ fontSize: "14px" }}>‹</span>
              <span style={{ fontSize: "9px", fontWeight: 700 }}>Back</span>
            </div>

            <div
              onClick={() => setCurrentView("chat")}
              style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "2px", color: "#94a3b8", cursor: "pointer" }}
            >
              <MessageSquare size={16} color="#38bdf8" />
              <span style={{ fontSize: "9px", fontWeight: 700 }}>Chat</span>
            </div>

            <div
              onClick={() => setCurrentView("home")}
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "50%",
                background: "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#ffffff",
                boxShadow: "0 6px 16px rgba(2, 132, 199, 0.5)",
                cursor: "pointer",
                marginTop: "-14px",
              }}
            >
              <Home size={18} color="#38bdf8" />
            </div>

            <div
              onClick={() => setCurrentView("itinerary")}
              style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "2px", color: "#94a3b8", cursor: "pointer" }}
            >
              <TrendingUp size={16} color="#94a3b8" />
              <span style={{ fontSize: "9px", fontWeight: 700 }}>Explore</span>
            </div>

            <div
              onClick={() => setCurrentView("transport")}
              style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "2px", color: "#94a3b8", cursor: "pointer" }}
            >
              <Plane size={16} color="#94a3b8" />
              <span style={{ fontSize: "9px", fontWeight: 700 }}>Flights</span>
            </div>
          </div>
        </div>
      )}

      {/* ─── VIEW 3: ITINERARIES & PLANS (SCREENSHOT 3 & 2) ─── */}
      {currentView === "itinerary" && (
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          <div
            style={{
              padding: "12px 16px",
              borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
              background: "#0c1527",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <button
              onClick={() => setCurrentView("home")}
              style={{
                background: "none",
                border: "none",
                color: "#94a3b8",
                fontSize: "13px",
                fontWeight: 700,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "4px",
              }}
            >
              <span>‹</span> WAYVORA
            </button>

            <button
              onClick={() => setShowOverviewModal(true)}
              style={{
                background: "rgba(56, 189, 248, 0.15)",
                border: "1px solid rgba(56, 189, 248, 0.3)",
                borderRadius: "10px",
                padding: "4px 10px",
                color: "#38bdf8",
                fontSize: "11px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Overview
            </button>
          </div>

          <ScrollableContainer style={{ flex: 1, padding: "14px 16px 20px 16px" }}>
            <div style={{ fontSize: "11px", color: "#94a3b8", marginBottom: "12px" }}>
              Select from the AI generated options below to view detailed route and flights:
            </div>

            <div
              style={{
                background: "rgba(30, 41, 59, 0.6)",
                border: "1px solid rgba(56, 189, 248, 0.3)",
                borderRadius: "18px",
                padding: "14px",
                marginBottom: "14px",
                boxShadow: "0 8px 20px rgba(0, 0, 0, 0.3)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                <span
                  style={{
                    background: "rgba(245, 158, 11, 0.2)",
                    color: "#fbbf24",
                    fontSize: "9px",
                    fontWeight: 800,
                    textTransform: "uppercase",
                    padding: "2px 8px",
                    borderRadius: "6px",
                  }}
                >
                  International
                </span>
                <span style={{ fontSize: "10px", color: "#38bdf8", fontWeight: 700 }}>
                  Jun 17 - Jun 21, 2025
                </span>
              </div>

              <div style={{ fontSize: "15px", fontWeight: 800, color: "#ffffff", marginBottom: "4px" }}>
                Ankara to Paris: Historical & Cultural Journey
              </div>

              <div style={{ display: "flex", gap: "10px", fontSize: "10px", color: "#94a3b8", marginBottom: "10px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "4px" }}><Calendar size={12} /><span>6 days</span></div>
                <div style={{ display: "flex", alignItems: "center", gap: "4px" }}><Building2 size={12} /><span>3 cities</span></div>
                <div style={{ display: "flex", alignItems: "center", gap: "4px", color: "#22c55e", fontWeight: 700 }}><Target size={12} /><span>$1200 Budget</span></div>
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginBottom: "12px" }}>
                {["Recommended Hotel", "Various Airlines", "Full Itinerary"].map((tag, idx) => (
                  <span
                    key={idx}
                    style={{
                      background: "rgba(255, 255, 255, 0.08)",
                      borderRadius: "8px",
                      padding: "3px 8px",
                      fontSize: "9px",
                      color: "#cbd5e1",
                    }}
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <button
                onClick={() => setCurrentView("transport")}
                style={{
                  width: "100%",
                  background: "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)",
                  border: "none",
                  borderRadius: "12px",
                  padding: "10px",
                  color: "#ffffff",
                  fontSize: "12px",
                  fontWeight: 800,
                  cursor: "pointer",
                  boxShadow: "0 4px 12px rgba(2, 132, 199, 0.35)",
                }}
              >
                Select This Plan
              </button>
            </div>

            <div
              style={{
                background: "rgba(30, 41, 59, 0.6)",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                borderRadius: "18px",
                padding: "14px",
                marginBottom: "14px",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                <span
                  style={{
                    background: "rgba(16, 185, 129, 0.2)",
                    color: "#34d399",
                    fontSize: "9px",
                    fontWeight: 800,
                    textTransform: "uppercase",
                    padding: "2px 8px",
                    borderRadius: "6px",
                  }}
                >
                  Chill & Zen
                </span>
                <span style={{ fontSize: "10px", color: "#94a3b8" }}>
                  Jul 10 - Jul 17, 2025
                </span>
              </div>

              <div style={{ fontSize: "15px", fontWeight: 800, color: "#ffffff", marginBottom: "4px" }}>
                Tokyo to Kyoto: Zen Gardens & Culinary Retreat
              </div>

              <div style={{ display: "flex", gap: "10px", fontSize: "10px", color: "#94a3b8", marginBottom: "10px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "4px" }}><Calendar size={12} /><span>7 days</span></div>
                <div style={{ display: "flex", alignItems: "center", gap: "4px" }}><Building2 size={12} /><span>2 cities</span></div>
                <div style={{ display: "flex", alignItems: "center", gap: "4px", color: "#22c55e", fontWeight: 700 }}><Target size={12} /><span>$1450 Budget</span></div>
              </div>

              <button
                onClick={() => setCurrentView("transport")}
                style={{
                  width: "100%",
                  background: "rgba(255, 255, 255, 0.1)",
                  border: "1px solid rgba(255, 255, 255, 0.15)",
                  borderRadius: "12px",
                  padding: "10px",
                  color: "#ffffff",
                  fontSize: "12px",
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                Select This Plan
              </button>
            </div>
          </ScrollableContainer>
        </div>
      )}

      {/* ─── VIEW 4: FLIGHT & TRANSPORT SELECTION (SCREENSHOT 4) ─── */}
      {currentView === "transport" && (
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          <div
            style={{
              padding: "12px 16px",
              borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
              background: "#0c1527",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <button
              onClick={() => setCurrentView("itinerary")}
              style={{
                background: "none",
                border: "none",
                color: "#94a3b8",
                fontSize: "13px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              ‹ Back
            </button>
            <span style={{ fontSize: "12px", fontWeight: 800, color: "#ffffff" }}>Flight & Transport Mode</span>
            <div style={{ width: "30px" }} />
          </div>

          <ScrollableContainer style={{ flex: 1, padding: "14px 16px" }}>
            <div
              style={{
                background: "rgba(30, 41, 59, 0.7)",
                border: "1px solid rgba(245, 158, 11, 0.4)",
                borderRadius: "20px",
                padding: "16px",
                marginBottom: "16px",
                boxShadow: "0 10px 25px rgba(245, 158, 11, 0.15)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "10px" }}>
                <div
                  style={{
                    width: "36px",
                    height: "36px",
                    borderRadius: "10px",
                    background: "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#ffffff",
                    fontSize: "18px",
                  }}
                >
                  
                </div>
                <div style={{ fontSize: "18px", fontWeight: 800, color: "#ffffff" }}>By Flight</div>
              </div>

              <div style={{ fontSize: "11px", color: "#cbd5e1", lineHeight: 1.4, marginBottom: "14px" }}>
                Maximize your vacation time with AI optimized non-stop flights between destinations.
              </div>

              <div
                style={{
                  background: "rgba(15, 23, 42, 0.6)",
                  borderRadius: "12px",
                  padding: "10px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "6px",
                  fontSize: "11px",
                  marginBottom: "14px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "4px", color: "#94a3b8" }}><Clock size={12} /><span>Est. Flight Time:</span></div>
                  <span style={{ fontWeight: 800, color: "#ffffff" }}>~3.6 hours</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "4px", color: "#94a3b8" }}><DollarSign size={12} /><span>Est. Cost:</span></div>
                  <span style={{ fontWeight: 800, color: "#22c55e" }}>248.10 USD</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "4px", color: "#94a3b8" }}><Leaf size={12} /><span>Carbon Offset:</span></div>
                  <span style={{ fontWeight: 700, color: "#38bdf8" }}>Included 100%</span>
                </div>
              </div>

              <div style={{ marginBottom: "14px" }}>
                <div style={{ fontSize: "11px", fontWeight: 800, color: "#ffffff", marginBottom: "6px" }}>
                  Benefits
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "4px", fontSize: "10px", color: "#cbd5e1" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}><CheckCircle size={12} color="#22c55e" /><span>Fastest multi-city option</span></div>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}><CheckCircle size={12} color="#22c55e" /><span>Airport lounge access pass</span></div>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}><CheckCircle size={12} color="#22c55e" /><span>Automated baggage transfers</span></div>
                </div>
              </div>

              <button
                onClick={handleBookTrip}
                style={{
                  width: "100%",
                  background: "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)",
                  border: "none",
                  borderRadius: "14px",
                  padding: "12px",
                  color: "#ffffff",
                  fontSize: "13px",
                  fontWeight: 800,
                  cursor: "pointer",
                  boxShadow: "0 4px 14px rgba(245, 158, 11, 0.4)",
                }}
              >
                {bookedSuccess ? "BOOKING CONFIRMED!" : "Choose This Mode & Book"}
              </button>
            </div>
          </ScrollableContainer>
        </div>
      )}

      {/* ─── VIEW 5: AI CHAT COMPANION (CONVERSATIONAL PLANNER) ─── */}
      {currentView === "chat" && (
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          <div
            style={{
              padding: "12px 16px",
              borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
              background: "#0c1527",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <button
              onClick={() => setCurrentView("home")}
              style={{
                background: "none",
                border: "none",
                color: "#94a3b8",
                fontSize: "13px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              ‹ Home
            </button>
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <Bot size={14} color="#38bdf8" />
              <span style={{ fontSize: "12px", fontWeight: 800, color: "#ffffff" }}>Wayvora AI Agent</span>
            </div>
            <div style={{ width: "30px" }} />
          </div>

          <ScrollableContainer style={{ flex: 1, padding: "14px 14px" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {chatMessages.map((msg, idx) => {
                const isUser = msg.sender === "user";
                return (
                  <div
                    key={idx}
                    style={{
                      alignSelf: isUser ? "flex-end" : "flex-start",
                      maxWidth: "85%",
                      background: isUser
                        ? "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)"
                        : "rgba(30, 41, 59, 0.8)",
                      border: isUser
                        ? "1px solid #38bdf8"
                        : "1px solid rgba(255, 255, 255, 0.1)",
                      borderRadius: isUser ? "14px 14px 2px 14px" : "14px 14px 14px 2px",
                      padding: "10px 12px",
                    }}
                  >
                    <div style={{ fontSize: "11px", lineHeight: 1.45, color: "#ffffff" }}>
                      {msg.text}
                    </div>
                    <div style={{ fontSize: "9px", color: "rgba(255, 255, 255, 0.4)", textAlign: "right", marginTop: "3px" }}>
                      {msg.time}
                    </div>
                  </div>
                );
              })}

              {isGenerating && (
                <div style={{ alignSelf: "flex-start", color: "#38bdf8", fontSize: "11px", fontStyle: "italic" }}>
                  Generating flight routes & stays...
                </div>
              )}
              <div ref={chatBottomRef} />
            </div>
          </ScrollableContainer>

          <div style={{ padding: "6px 12px", display: "flex", gap: "6px", overflowX: "auto", borderTop: "1px solid rgba(255,255,255,0.06)" }}>
            {[
              "Plan a chill 5-day escape",
              "Wild adventure trip in Europe",
              "Budget flight under $500",
            ].map((p, idx) => (
              <button
                key={idx}
                onClick={() => handleSendChat(p)}
                style={{
                  background: "rgba(56, 189, 248, 0.15)",
                  border: "1px solid rgba(56, 189, 248, 0.3)",
                  borderRadius: "12px",
                  padding: "4px 8px",
                  color: "#38bdf8",
                  fontSize: "10px",
                  fontWeight: 600,
                  whiteSpace: "nowrap",
                  cursor: "pointer",
                }}
              >
                {p}
              </button>
            ))}
          </div>

          <div style={{ padding: "10px 14px", display: "flex", gap: "8px", borderTop: "1px solid rgba(255,255,255,0.08)", background: "#0c1527" }}>
            <input
              type="text"
              placeholder="Tell Wayvora what trip you want..."
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSendChat()}
              style={{
                flex: 1,
                background: "rgba(255, 255, 255, 0.08)",
                border: "1px solid rgba(255, 255, 255, 0.15)",
                borderRadius: "10px",
                padding: "8px 12px",
                color: "#ffffff",
                fontSize: "11px",
                outline: "none",
              }}
            />
            <button
              onClick={() => handleSendChat()}
              style={{
                background: "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)",
                border: "none",
                borderRadius: "10px",
                padding: "8px 14px",
                color: "#ffffff",
                fontSize: "11px",
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              Send
            </button>
          </div>
        </div>
      )}

      {/* ─── TRIP OVERVIEW MODAL (SCREENSHOT 2) ─── */}
      {showOverviewModal && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "rgba(0, 0, 0, 0.75)",
            backdropFilter: "blur(8px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 60,
            padding: "16px",
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: "320px",
              background: "#ffffff",
              color: "#0f172a",
              borderRadius: "20px",
              padding: "18px",
              boxShadow: "0 20px 40px rgba(0, 0, 0, 0.5)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
              <span style={{ fontSize: "16px", fontWeight: 800, color: "#0f172a" }}>Trip Overview</span>
              <button
                onClick={() => setShowOverviewModal(false)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b", display: "flex", alignItems: "center" }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1.4fr 1fr", gap: "8px", background: "#f8fafc", padding: "10px", borderRadius: "12px", marginBottom: "14px" }}>
              <div style={{ textAlign: "center" }}>
                <Building2 size={14} color="#38bdf8" />
                <div style={{ fontSize: "12px", fontWeight: 800 }}>1</div>
                <div style={{ fontSize: "9px", color: "#64748b" }}>Cities</div>
              </div>
              <div style={{ textAlign: "center" }}>
                <Calendar size={14} color="#38bdf8" />
                <div style={{ fontSize: "10px", fontWeight: 800 }}>Jun 17 - 21</div>
                <div style={{ fontSize: "9px", color: "#64748b" }}>Duration</div>
              </div>
              <div style={{ textAlign: "center" }}>
                <Plane size={14} color="#38bdf8" />
                <div style={{ fontSize: "11px", fontWeight: 800 }}>Flight</div>
                <div style={{ fontSize: "9px", color: "#64748b" }}>Transport</div>
              </div>
            </div>

            <div style={{ fontSize: "12px", fontWeight: 800, marginBottom: "8px" }}>Day-by-Day Summary</div>
            <div style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "11px", marginBottom: "14px" }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#0284c7", fontWeight: 700 }}>Day 1 - Istanbul Arrival</span>
                <span style={{ color: "#64748b" }}>5 stops</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#0284c7", fontWeight: 700 }}>Day 2 - Historical Bosphorus</span>
                <span style={{ color: "#64748b" }}>4 stops</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#0284c7", fontWeight: 700 }}>Day 3 - Modern Art & Food</span>
                <span style={{ color: "#64748b" }}>4 stops</span>
              </div>
            </div>

            <div style={{ background: "#f1f5f9", padding: "8px 12px", borderRadius: "10px", fontSize: "10px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span>CDG 11:40</span>
              <div style={{ display: "flex", alignItems: "center", gap: "4px", color: "#0284c7", fontWeight: 800 }}><Plane size={13} /><span>3H 40M</span></div>
              <span>IST 16:20</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Backward-compatible alias
export const AetherApp = WayvoraApp;


// ─── EXAMÍNATE APP (GAMIFIED STEM & CURRICULUM ENGINE) ───────────────────────
export const ExaminateApp: React.FC<AppProps> = ({ onBack }) => {
  const [currentView, setCurrentView] = useState<"hub" | "quiz" | "tracks" | "avatar">("hub");

  // Hub & Gamification state
  const [selectedSubject, setSelectedSubject] = useState<"chemistry" | "math">("chemistry");
  const [streak] = useState(12);
  const [xp, setXp] = useState(180);
  const [hearts, setHearts] = useState(5);

  // Quiz state
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [quizStatus, setQuizStatus] = useState<"idle" | "correct" | "wrong">("idle");
  const [quizProgress, setQuizProgress] = useState(3);

  // Curriculum track state
  const [selectedTrack, setSelectedTrack] = useState<"ib" | "alevel" | "igcse">("alevel");

  // Avatar customizer state
  const [avatarTab, setAvatarTab] = useState<"hair" | "skin" | "outfits">("hair");
  const [selectedHair, setSelectedHair] = useState(11);
  const [selectedSkin, setSelectedSkin] = useState("#d49b6a");
  const [selectedOutfit, setSelectedOutfit] = useState("#ffffff");
  const [visorColor] = useState("#10b981");

  const hairColors = [
    "#8b3a1a", "#4a2a18", "#78350f", "#b45309",
    "#1e293b", "#334155", "#475569", "#cbd5e1",
    "#1c1917", "#573016", "#292524", "#1e1b4b"
  ];
  const skinTones = ["#fce7d2", "#f3c59a", "#d49b6a", "#a16207", "#5c3317"];
  const outfitColors = ["#ffffff", "#0284c7", "#10b981", "#8b5cf6", "#f43f5e"];

  const handleRandomizeAvatar = () => {
    setSelectedHair(Math.floor(Math.random() * hairColors.length));
    setSelectedSkin(skinTones[Math.floor(Math.random() * skinTones.length)]);
    setSelectedOutfit(outfitColors[Math.floor(Math.random() * outfitColors.length)]);
  };

  const handleCheckAnswer = () => {
    if (selectedOption === null) return;
    if (selectedOption === 1) {
      setQuizStatus("correct");
      setXp((prev) => prev + 20);
    } else {
      setQuizStatus("wrong");
      setHearts((prev) => Math.max(1, prev - 1));
    }
  };

  const handleNextQuestion = () => {
    setQuizStatus("idle");
    setSelectedOption(null);
    setQuizProgress((prev) => (prev >= 5 ? 1 : prev + 1));
  };

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        backgroundColor: "#0b1222",
        color: "#ffffff",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        userSelect: "none",
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Inter', 'Segoe UI', sans-serif",
      }}
    >
      {/* ═════════════════════════════════════════════════════════════════════ */}
      {/* ─── VIEW 1: MAIN LEARN HUB (MAP & ACTIVE QUESTS) ────────────────── */}
      {/* ═════════════════════════════════════════════════════════════════════ */}
      {currentView === "hub" && (
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          {/* Top Bar Stats */}
          <div
            style={{
              padding: "10px 14px 8px 14px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
              background: "#0c1527",
            }}
          >
            {/* Back to Phone Home */}
            <button
              onClick={onBack}
              style={{
                background: "rgba(255, 255, 255, 0.08)",
                border: "none",
                borderRadius: "10px",
                padding: "5px 9px",
                color: "#94a3b8",
                fontSize: "11px",
                fontWeight: 600,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "3px",
              }}
            >
              <span>‹</span> Home
            </button>

            {/* Gamification Stats */}
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              {/* Streak */}
              <div
                style={{
                  background: "rgba(245, 158, 11, 0.15)",
                  border: "1px solid rgba(245, 158, 11, 0.3)",
                  borderRadius: "14px",
                  padding: "4px 8px",
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                  fontSize: "11px",
                  fontWeight: 800,
                  color: "#fbbf24",
                }}
              >
                <Flame size={14} color="#f97316" />
                <span>{streak}</span>
              </div>

              {/* XP */}
              <div
                style={{
                  background: "rgba(56, 189, 248, 0.15)",
                  border: "1px solid rgba(56, 189, 248, 0.3)",
                  borderRadius: "14px",
                  padding: "4px 8px",
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                  fontSize: "11px",
                  fontWeight: 800,
                  color: "#38bdf8",
                }}
              >
                <Sparkles size={14} color="#38bdf8" />
                <span>{xp}</span>
              </div>

              {/* Hearts */}
              <div
                style={{
                  background: "rgba(244, 63, 94, 0.15)",
                  border: "1px solid rgba(244, 63, 94, 0.3)",
                  borderRadius: "14px",
                  padding: "4px 8px",
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                  fontSize: "11px",
                  fontWeight: 800,
                  color: "#f43f5e",
                }}
              >
                <Heart size={14} color="#ef4444" fill="#ef4444" />
                <span>{hearts}/5</span>
              </div>
            </div>

            {/* Avatar Profile Icon */}
            <div
              style={{
                width: "32px",
                height: "32px",
                borderRadius: "50%",
                background: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
                border: "2px solid #34d399",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                boxShadow: "0 2px 8px rgba(16, 185, 129, 0.4)",
              }}
              onClick={() => setCurrentView("avatar")}
            >
              <FlaskConical size={16} color="#10b981" />
            </div>
          </div>

          {/* Hub Body Scrollable */}
          <ScrollableContainer style={{ flex: 1, padding: "12px 14px 70px 14px" }}>
            {/* Subject Selector Pills */}
            <div style={{ display: "flex", gap: "8px", marginBottom: "14px" }}>
              <button
                onClick={() => setSelectedSubject("chemistry")}
                style={{
                  flex: 1,
                  background:
                    selectedSubject === "chemistry"
                      ? "rgba(16, 185, 129, 0.2)"
                      : "rgba(255, 255, 255, 0.05)",
                  border:
                    selectedSubject === "chemistry"
                      ? "1.5px solid #10b981"
                      : "1px solid rgba(255, 255, 255, 0.1)",
                  borderRadius: "20px",
                  padding: "8px 12px",
                  color: selectedSubject === "chemistry" ? "#34d399" : "#94a3b8",
                  fontSize: "11px",
                  fontWeight: 700,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                }}
              >
                <FlaskConical size={14} color="#10b981" />
                <span>Chemistry (9701)</span>
              </button>

              <button
                onClick={() => setSelectedSubject("math")}
                style={{
                  flex: 1,
                  background:
                    selectedSubject === "math"
                      ? "rgba(56, 189, 248, 0.2)"
                      : "rgba(255, 255, 255, 0.05)",
                  border:
                    selectedSubject === "math"
                      ? "1.5px solid #38bdf8"
                      : "1px solid rgba(255, 255, 255, 0.1)",
                  borderRadius: "20px",
                  padding: "8px 12px",
                  color: selectedSubject === "math" ? "#38bdf8" : "#94a3b8",
                  fontSize: "11px",
                  fontWeight: 700,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                }}
              >
                <Calculator size={14} color="#38bdf8" />
                <span>Maths (9709)</span>
              </button>
            </div>

            {/* Active Quest Hero Card */}
            <div
              style={{
                background:
                  "linear-gradient(135deg, rgba(16, 185, 129, 0.12) 0%, rgba(15, 23, 42, 0.8) 100%)",
                border: "2px solid #22c55e",
                borderRadius: "20px",
                padding: "16px",
                marginBottom: "18px",
                boxShadow: "0 10px 25px rgba(34, 197, 94, 0.15)",
                position: "relative",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "8px",
                }}
              >
                <div
                  style={{
                    background: "#15803d",
                    color: "#ffffff",
                    fontSize: "9px",
                    fontWeight: 800,
                    textTransform: "uppercase",
                    letterSpacing: "0.1em",
                    padding: "3px 8px",
                    borderRadius: "10px",
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "4px" }}><Flame size={13} color="#f97316" fill="#f97316" /><span>ACTIVE QUEST</span></div>
                </div>
                <div style={{ color: "#fbbf24", fontSize: "12px", letterSpacing: "2px" }}>
                  <div style={{ display: "flex", gap: "3px" }}><Star size={12} color="#fbbf24" fill="#fbbf24" /><Star size={12} color="#fbbf24" fill="#fbbf24" /><Star size={12} color="#fbbf24" fill="#fbbf24" /></div>
                </div>
              </div>

              <div
                style={{
                  fontSize: "10px",
                  color: "rgba(255, 255, 255, 0.65)",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  marginBottom: "2px",
                }}
              >
                ATOMIC REALM • LESSON 1
              </div>

              <div
                style={{
                  fontSize: "18px",
                  fontWeight: 800,
                  color: "#ffffff",
                  letterSpacing: "-0.5px",
                  marginBottom: "2px",
                }}
              >
                Subatomic Particles
              </div>

              <div
                style={{
                  fontSize: "11px",
                  color: "#94a3b8",
                  marginBottom: "14px",
                }}
              >
                Protons, Neutrons & Electrons
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <div
                  style={{
                    background: "rgba(255, 255, 255, 0.1)",
                    borderRadius: "12px",
                    padding: "4px 10px",
                    fontSize: "11px",
                    fontWeight: 800,
                    color: "#fbbf24",
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "4px" }}><Sparkles size={12} color="#38bdf8" /><span>+20 XP</span></div>
                </div>

                <button
                  onClick={() => setCurrentView("quiz")}
                  style={{
                    background: "linear-gradient(135deg, #22c55e 0%, #16a34a 100%)",
                    border: "none",
                    borderRadius: "14px",
                    padding: "10px 18px",
                    color: "#ffffff",
                    fontSize: "12px",
                    fontWeight: 800,
                    letterSpacing: "0.02em",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    cursor: "pointer",
                    boxShadow: "0 4px 14px rgba(22, 163, 74, 0.4)",
                    transition: "transform 0.15s ease",
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.04)")}
                  onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
                >
                  <span>▶</span> Resume Practice
                </button>
              </div>
            </div>

            {/* Realms Header */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "12px",
                paddingLeft: "4px",
                paddingRight: "4px",
              }}
            >
              <div
                style={{
                  fontSize: "13px",
                  fontWeight: 800,
                  color: "#ffffff",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "4px" }}><BookOpen size={13} color="#a855f7" /><span>9701 Realms</span></div>
              </div>
              <div
                style={{
                  background: "rgba(255, 255, 255, 0.08)",
                  borderRadius: "10px",
                  padding: "3px 8px",
                  fontSize: "10px",
                  fontWeight: 700,
                  color: "#fbbf24",
                }}
              >
                0/274 Mastered
              </div>
            </div>

            {/* Chapter List */}
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {/* Chapter 1 */}
              <div
                onClick={() => setCurrentView("quiz")}
                style={{
                  background: "rgba(30, 41, 59, 0.6)",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  borderRadius: "16px",
                  padding: "12px 14px",
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.borderColor = "#10b981")}
                onMouseLeave={(e) =>
                  (e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.1)")
                }
              >
                <div
                  style={{
                    width: "40px",
                    height: "40px",
                    borderRadius: "12px",
                    background: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "20px",
                    boxShadow: "0 4px 10px rgba(16, 185, 129, 0.3)",
                  }}
                >
                  <Atom size={20} color="#38bdf8" />
                </div>
                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      fontSize: "9px",
                      fontWeight: 800,
                      color: "#10b981",
                      textTransform: "uppercase",
                      letterSpacing: "0.08em",
                    }}
                  >
                    CHAPTER 1
                  </div>
                  <div style={{ fontSize: "13px", fontWeight: 700, color: "#ffffff" }}>
                    Atomic Realm
                  </div>
                  <div style={{ fontSize: "10px", color: "#94a3b8", marginTop: "2px" }}>
                    Subatomic Particles & Orbitals
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "12px",
                      marginTop: "6px",
                      fontSize: "9px",
                      color: "#64748b",
                      fontWeight: 600,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "4px" }}><BookOpen size={12} color="#94a3b8" /><span>3 Subchapters</span></div>
                    <div style={{ display: "flex", alignItems: "center", gap: "3px", color: "#fbbf24" }}><Star size={11} color="#fbbf24" fill="#fbbf24" /><span>0/9</span></div>
                  </div>
                </div>
                <div style={{ color: "#94a3b8", fontSize: "16px" }}>›</div>
              </div>

              {/* Chapter 2 */}
              <div
                onClick={() => setCurrentView("quiz")}
                style={{
                  background: "rgba(30, 41, 59, 0.6)",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  borderRadius: "16px",
                  padding: "12px 14px",
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.borderColor = "#38bdf8")}
                onMouseLeave={(e) =>
                  (e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.1)")
                }
              >
                <div
                  style={{
                    width: "40px",
                    height: "40px",
                    borderRadius: "12px",
                    background: "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "20px",
                    boxShadow: "0 4px 10px rgba(2, 132, 199, 0.3)",
                  }}
                >
                  ▦
                </div>
                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      fontSize: "9px",
                      fontWeight: 800,
                      color: "#38bdf8",
                      textTransform: "uppercase",
                      letterSpacing: "0.08em",
                    }}
                  >
                    CHAPTER 2
                  </div>
                  <div style={{ fontSize: "13px", fontWeight: 700, color: "#ffffff" }}>
                    Periodic Kingdom
                  </div>
                  <div style={{ fontSize: "10px", color: "#94a3b8", marginTop: "2px" }}>
                    Trends & Elemental Families
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "12px",
                      marginTop: "6px",
                      fontSize: "9px",
                      color: "#64748b",
                      fontWeight: 600,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "4px" }}><BookOpen size={12} color="#94a3b8" /><span>2 Subchapters</span></div>
                    <div style={{ display: "flex", alignItems: "center", gap: "3px", color: "#fbbf24" }}><Star size={11} color="#fbbf24" fill="#fbbf24" /><span>0/6</span></div>
                  </div>
                </div>
                <div style={{ color: "#94a3b8", fontSize: "16px" }}>›</div>
              </div>

              {/* Chapter 3 */}
              <div
                onClick={() => setCurrentView("quiz")}
                style={{
                  background: "rgba(30, 41, 59, 0.6)",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  borderRadius: "16px",
                  padding: "12px 14px",
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.borderColor = "#a855f7")}
                onMouseLeave={(e) =>
                  (e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.1)")
                }
              >
                <div
                  style={{
                    width: "40px",
                    height: "40px",
                    borderRadius: "12px",
                    background: "linear-gradient(135deg, #9333ea 0%, #7e22ce 100%)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "20px",
                    boxShadow: "0 4px 10px rgba(147, 51, 234, 0.3)",
                  }}
                >
                  <Dna size={20} color="#10b981" />
                </div>
                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      fontSize: "9px",
                      fontWeight: 800,
                      color: "#c084fc",
                      textTransform: "uppercase",
                      letterSpacing: "0.08em",
                    }}
                  >
                    CHAPTER 3
                  </div>
                  <div style={{ fontSize: "13px", fontWeight: 700, color: "#ffffff" }}>
                    Bonding Citadel
                  </div>
                  <div style={{ fontSize: "10px", color: "#94a3b8", marginTop: "2px" }}>
                    Ionic, Covalent & VSEPR
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "12px",
                      marginTop: "6px",
                      fontSize: "9px",
                      color: "#64748b",
                      fontWeight: 600,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "4px" }}><BookOpen size={12} color="#94a3b8" /><span>2 Subchapters</span></div>
                    <div style={{ display: "flex", alignItems: "center", gap: "3px", color: "#fbbf24" }}><Star size={11} color="#fbbf24" fill="#fbbf24" /><span>0/6</span></div>
                  </div>
                </div>
                <div style={{ color: "#94a3b8", fontSize: "16px" }}>›</div>
              </div>
            </div>
          </ScrollableContainer>

          {/* Floating Mascot Puppy */}
          <div
            style={{
              position: "absolute",
              right: "16px",
              bottom: "58px",
              width: "56px",
              height: "56px",
              cursor: "pointer",
              zIndex: 20,
              filter: "drop-shadow(0 6px 12px rgba(0,0,0,0.5))",
            }}
            onClick={() => setCurrentView("avatar")}
            title="Assistant Puppy"
          >
            <svg viewBox="0 0 100 100" width="100%" height="100%">
              {/* Dog Body */}
              <ellipse cx="50" cy="65" rx="30" ry="25" fill="#ffffff" />
              <ellipse cx="32" cy="68" rx="12" ry="16" fill="#8d5524" />
              {/* Dog Head */}
              <circle cx="50" cy="40" r="24" fill="#ffffff" />
              {/* Dog Ears */}
              <ellipse cx="28" cy="32" rx="8" ry="16" fill="#8d5524" transform="rotate(-15 28 32)" />
              <ellipse cx="72" cy="32" rx="8" ry="16" fill="#8d5524" transform="rotate(15 72 32)" />
              {/* Dog Eyes */}
              <circle cx="42" cy="38" r="3.5" fill="#0f172a" />
              <circle cx="58" cy="38" r="3.5" fill="#0f172a" />
              <circle cx="43" cy="37" r="1" fill="#ffffff" />
              <circle cx="59" cy="37" r="1" fill="#ffffff" />
              {/* Nose */}
              <ellipse cx="50" cy="46" rx="4" ry="3" fill="#0f172a" />
              {/* Mouth */}
              <path d="M47 48 Q50 51 53 48" stroke="#0f172a" strokeWidth="1.5" fill="none" />
              {/* Paws */}
              <ellipse cx="40" cy="85" rx="8" ry="5" fill="#ffffff" />
              <ellipse cx="60" cy="85" rx="8" ry="5" fill="#ffffff" />
            </svg>
          </div>

          {/* Bottom Navigation Bar */}
          <div
            style={{
              height: "54px",
              borderTop: "1px solid rgba(255, 255, 255, 0.08)",
              background: "#0c1527",
              display: "flex",
              justifyContent: "space-around",
              alignItems: "center",
              zIndex: 30,
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "3px",
                color: "#22c55e",
                cursor: "pointer",
              }}
              onClick={() => setCurrentView("hub")}
            >
              <Map size={18} color={currentView === "hub" ? "#22c55e" : "#94a3b8"} strokeWidth={2.2} />
              <span style={{ fontSize: "9px", fontWeight: 700 }}>Learn</span>
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "3px",
                color: "#94a3b8",
                cursor: "pointer",
              }}
              onClick={() => setCurrentView("quiz")}
            >
              <Zap size={18} color="#94a3b8" strokeWidth={2.2} />
              <span style={{ fontSize: "9px", fontWeight: 700 }}>Practice</span>
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "3px",
                color: "#94a3b8",
                cursor: "pointer",
              }}
              onClick={() => setCurrentView("tracks")}
            >
              <Trophy size={18} color="#94a3b8" strokeWidth={2.2} />
              <span style={{ fontSize: "9px", fontWeight: 700 }}>Tracks</span>
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "3px",
                color: "#94a3b8",
                cursor: "pointer",
              }}
              onClick={() => setCurrentView("avatar")}
            >
              <User size={18} color="#94a3b8" strokeWidth={2.2} />
              <span style={{ fontSize: "9px", fontWeight: 700 }}>Avatar</span>
            </div>
          </div>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════════ */}
      {/* ─── VIEW 2: INTERACTIVE PRACTICE QUIZ (SCREENSHOT 1) ────────────── */}
      {/* ═════════════════════════════════════════════════════════════════════ */}
      {currentView === "quiz" && (
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "14px 16px 18px 16px",
            overflowY: "auto",
          }}
        >
          {/* Top Quiz Header with Progress & Hearts */}
          <div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "12px",
                marginBottom: "16px",
              }}
            >
              <button
                onClick={() => setCurrentView("hub")}
                style={{
                  background: "none",
                  border: "none",
                  color: "#94a3b8",
                  fontSize: "18px",
                  fontWeight: 700,
                  cursor: "pointer",
                  padding: "4px",
                }}
              >
                
              </button>

              {/* Progress Bar */}
              <div
                style={{
                  flex: 1,
                  height: "8px",
                  background: "rgba(255, 255, 255, 0.1)",
                  borderRadius: "4px",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: `${(quizProgress / 5) * 100}%`,
                    height: "100%",
                    background: "linear-gradient(90deg, #10b981 0%, #38bdf8 100%)",
                    borderRadius: "4px",
                    transition: "width 0.3s ease",
                  }}
                />
              </div>

              {/* Hearts Badge */}
              <div
                style={{
                  background: "rgba(244, 63, 94, 0.15)",
                  border: "1px solid rgba(244, 63, 94, 0.3)",
                  borderRadius: "12px",
                  padding: "3px 8px",
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                  fontSize: "11px",
                  fontWeight: 800,
                  color: "#f43f5e",
                }}
              >
                <Heart size={14} color="#ef4444" fill="#ef4444" />
                <span>{hearts}</span>
              </div>
            </div>

            {/* Category Badges */}
            <div style={{ display: "flex", gap: "6px", marginBottom: "10px" }}>
              <span
                style={{
                  background: "rgba(16, 185, 129, 0.2)",
                  color: "#34d399",
                  border: "1px solid rgba(16, 185, 129, 0.35)",
                  borderRadius: "8px",
                  padding: "2px 8px",
                  fontSize: "9px",
                  fontWeight: 800,
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                }}
              >
                Atomic Structure
              </span>
              <span
                style={{
                  background: "rgba(2, 132, 199, 0.2)",
                  color: "#38bdf8",
                  border: "1px solid rgba(2, 132, 199, 0.35)",
                  borderRadius: "8px",
                  padding: "2px 8px",
                  fontSize: "9px",
                  fontWeight: 800,
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                }}
              >
                EASY
              </span>
            </div>

            {/* Question Heading */}
            <div
              style={{
                fontSize: "15px",
                fontWeight: 800,
                color: "#ffffff",
                lineHeight: 1.35,
                letterSpacing: "-0.3px",
                marginBottom: "14px",
              }}
            >
              Which subatomic particle is found in the nucleus and has no net electrical charge?
            </div>

            {/* Interactive SVG Atom Model */}
            <div
              style={{
                background: "rgba(15, 23, 42, 0.6)",
                border: "1px solid rgba(255, 255, 255, 0.08)",
                borderRadius: "16px",
                padding: "10px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: "16px",
                height: "100px",
              }}
            >
              <svg viewBox="0 0 200 100" width="100%" height="100%">
                {/* Outer Electron Orbit */}
                <ellipse
                  cx="100"
                  cy="50"
                  rx="75"
                  ry="25"
                  fill="none"
                  stroke="#22c55e"
                  strokeWidth="1.2"
                  strokeDasharray="3 3"
                  opacity="0.85"
                />
                {/* Inner Electron Orbit */}
                <ellipse
                  cx="100"
                  cy="50"
                  rx="45"
                  ry="16"
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="1.2"
                  strokeDasharray="3 3"
                  opacity="0.85"
                />

                {/* Nucleus Core */}
                <circle cx="100" cy="50" r="14" fill="#f97316" />
                <circle cx="100" cy="50" r="11" fill="#ea580c" />
                <text
                  x="100"
                  y="53"
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="7.5"
                  fontWeight="800"
                  fontFamily="sans-serif"
                >
                  11p+ 12n
                </text>

                {/* Electrons on orbits */}
                <circle cx="25" cy="50" r="3.5" fill="#22c55e" />
                <circle cx="175" cy="50" r="3.5" fill="#22c55e" />
                <circle cx="100" cy="25" r="3.5" fill="#22c55e" />
                <circle cx="100" cy="75" r="3.5" fill="#22c55e" />

                <circle cx="55" cy="50" r="3.5" fill="#38bdf8" />
                <circle cx="145" cy="50" r="3.5" fill="#38bdf8" />
              </svg>
            </div>

            {/* Answer Options Grid */}
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {[
                { label: "A", name: "Proton", detail: "Positive (+1)" },
                { label: "B", name: "Neutron", detail: "Neutral (0)" },
                { label: "C", "name": "Electron", detail: "Negative (-1)" },
                { label: "D", name: "Positron", detail: "Antimatter (+1)" },
              ].map((opt, idx) => {
                const isSelected = selectedOption === idx;
                const isCorrect = quizStatus === "correct" && idx === 1;
                const isWrong = quizStatus === "wrong" && isSelected;

                let borderColor = "rgba(255, 255, 255, 0.1)";
                let bgColor = "rgba(30, 41, 59, 0.5)";

                if (isSelected) {
                  borderColor = "#38bdf8";
                  bgColor = "rgba(56, 189, 248, 0.15)";
                }
                if (isCorrect) {
                  borderColor = "#22c55e";
                  bgColor = "rgba(34, 197, 94, 0.25)";
                }
                if (isWrong) {
                  borderColor = "#ef4444";
                  bgColor = "rgba(239, 68, 68, 0.25)";
                }

                return (
                  <div
                    key={idx}
                    onClick={() => {
                      if (quizStatus !== "correct") {
                        setSelectedOption(idx);
                        setQuizStatus("idle");
                      }
                    }}
                    style={{
                      border: `1.5px solid ${borderColor}`,
                      background: bgColor,
                      borderRadius: "14px",
                      padding: "10px 14px",
                      display: "flex",
                      alignItems: "center",
                      gap: "12px",
                      cursor: "pointer",
                      transition: "all 0.15s ease",
                    }}
                  >
                    <div
                      style={{
                        width: "28px",
                        height: "28px",
                        borderRadius: "8px",
                        background: isSelected
                          ? "#38bdf8"
                          : isCorrect
                          ? "#22c55e"
                          : "rgba(255, 255, 255, 0.1)",
                        color: isSelected || isCorrect ? "#0f172a" : "#ffffff",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "12px",
                        fontWeight: 800,
                      }}
                    >
                      {opt.label}
                    </div>
                    <div>
                      <div style={{ fontSize: "13px", fontWeight: 700, color: "#ffffff" }}>
                        {opt.name}
                      </div>
                      <div style={{ fontSize: "10px", color: "#94a3b8" }}>
                        {opt.detail}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bottom Action / Feedback Button */}
          <div style={{ marginTop: "14px" }}>
            {quizStatus === "correct" ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                <div
                  style={{
                    color: "#22c55e",
                    fontSize: "12px",
                    fontWeight: 800,
                    textAlign: "center",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}><Check size={16} color="#22c55e" /><span>EXCELLENT! +20 XP</span><Sparkles size={14} color="#38bdf8" /></div>
                </div>
                <button
                  onClick={handleNextQuestion}
                  style={{
                    width: "100%",
                    background: "linear-gradient(135deg, #22c55e 0%, #16a34a 100%)",
                    border: "none",
                    borderRadius: "14px",
                    padding: "12px",
                    color: "#ffffff",
                    fontSize: "13px",
                    fontWeight: 800,
                    cursor: "pointer",
                    boxShadow: "0 4px 14px rgba(34, 197, 94, 0.4)",
                  }}
                >
                  CONTINUE ▶
                </button>
              </div>
            ) : (
              <button
                onClick={handleCheckAnswer}
                disabled={selectedOption === null}
                style={{
                  width: "100%",
                  background:
                    selectedOption !== null
                      ? "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)"
                      : "rgba(255, 255, 255, 0.1)",
                  border: "none",
                  borderRadius: "14px",
                  padding: "12px",
                  color: selectedOption !== null ? "#ffffff" : "rgba(255, 255, 255, 0.4)",
                  fontSize: "13px",
                  fontWeight: 800,
                  letterSpacing: "0.05em",
                  cursor: selectedOption !== null ? "pointer" : "not-allowed",
                  boxShadow:
                    selectedOption !== null
                      ? "0 4px 14px rgba(2, 132, 199, 0.4)"
                      : "none",
                  transition: "all 0.2s ease",
                }}
              >
                CHECK ANSWER
              </button>
            )}
          </div>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════════ */}
      {/* ─── VIEW 3: CURRICULUM TRACK SELECTION (SCREENSHOT 3) ────────────── */}
      {/* ═════════════════════════════════════════════════════════════════════ */}
      {currentView === "tracks" && (
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "14px 16px 18px 16px",
            overflowY: "auto",
          }}
        >
          <div>
            {/* Top Navigation */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "14px",
              }}
            >
              <button
                onClick={() => setCurrentView("hub")}
                style={{
                  background: "none",
                  border: "none",
                  color: "#94a3b8",
                  fontSize: "13px",
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                <span>‹</span> EXAMÍNATE
              </button>

              <div
                style={{
                  width: "100px",
                  height: "6px",
                  background: "rgba(255, 255, 255, 0.1)",
                  borderRadius: "3px",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: "40%",
                    height: "100%",
                    background: "#38bdf8",
                  }}
                />
              </div>

              <span style={{ fontSize: "11px", color: "#94a3b8", fontWeight: 700 }}>
                2/5
              </span>
            </div>

            <div
              style={{
                fontSize: "9px",
                fontWeight: 800,
                color: "#38bdf8",
                textTransform: "uppercase",
                letterSpacing: "0.1em",
                marginBottom: "2px",
              }}
            >
              STEP 2 OF 5
            </div>

            <div
              style={{
                fontSize: "17px",
                fontWeight: 800,
                color: "#ffffff",
                letterSpacing: "-0.4px",
                marginBottom: "4px",
              }}
            >
              Choose Curriculum Track
            </div>

            <div
              style={{
                fontSize: "10px",
                color: "#94a3b8",
                lineHeight: 1.4,
                marginBottom: "14px",
              }}
            >
              Select your target academic curriculum. Examínate customizes questions, formula references, and past paper drills.
            </div>

            {/* Tracks List */}
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {/* Track 1: IB DP */}
              <div
                onClick={() => setSelectedTrack("ib")}
                style={{
                  border:
                    selectedTrack === "ib"
                      ? "1.5px solid #22c55e"
                      : "1px solid rgba(255, 255, 255, 0.1)",
                  background:
                    selectedTrack === "ib"
                      ? "rgba(34, 197, 94, 0.12)"
                      : "rgba(30, 41, 59, 0.4)",
                  borderRadius: "16px",
                  padding: "12px",
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: "6px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <Globe size={18} color="#38bdf8" />
                    <div>
                      <span
                        style={{
                          fontSize: "10px",
                          fontWeight: 800,
                          color: "#22c55e",
                          marginRight: "6px",
                        }}
                      >
                        IB DP
                      </span>
                      <span
                        style={{
                          background: "rgba(34, 197, 94, 0.2)",
                          color: "#4ade80",
                          fontSize: "8px",
                          fontWeight: 800,
                          padding: "2px 6px",
                          borderRadius: "6px",
                        }}
                      >
                        IB Scholar
                      </span>
                    </div>
                  </div>
                  <div
                    style={{
                      width: "18px",
                      height: "18px",
                      borderRadius: "50%",
                      border:
                        selectedTrack === "ib"
                          ? "5px solid #22c55e"
                          : "1.5px solid rgba(255, 255, 255, 0.3)",
                      background: selectedTrack === "ib" ? "#ffffff" : "transparent",
                    }}
                  />
                </div>
                <div style={{ fontSize: "12px", fontWeight: 700, color: "#ffffff" }}>
                  International Baccalaureate
                </div>
                <div style={{ fontSize: "10px", color: "#94a3b8", marginTop: "2px" }}>
                  Diploma Programme (HL & SL)
                </div>
              </div>

              {/* Track 2: A Level */}
              <div
                onClick={() => setSelectedTrack("alevel")}
                style={{
                  border:
                    selectedTrack === "alevel"
                      ? "2px solid #38bdf8"
                      : "1px solid rgba(255, 255, 255, 0.1)",
                  background:
                    selectedTrack === "alevel"
                      ? "rgba(56, 189, 248, 0.15)"
                      : "rgba(30, 41, 59, 0.4)",
                  borderRadius: "16px",
                  padding: "12px",
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                  boxShadow:
                    selectedTrack === "alevel"
                      ? "0 4px 18px rgba(56, 189, 248, 0.2)"
                      : "none",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: "6px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <Award size={18} color="#fbbf24" />
                    <div>
                      <span
                        style={{
                          fontSize: "10px",
                          fontWeight: 800,
                          color: "#38bdf8",
                          marginRight: "6px",
                        }}
                      >
                        A LEVEL
                      </span>
                      <span
                        style={{
                          background: "rgba(56, 189, 248, 0.2)",
                          color: "#7dd3fc",
                          fontSize: "8px",
                          fontWeight: 800,
                          padding: "2px 6px",
                          borderRadius: "6px",
                        }}
                      >
                        A-Level Candidate
                      </span>
                    </div>
                  </div>
                  <div
                    style={{
                      width: "18px",
                      height: "18px",
                      borderRadius: "50%",
                      background: "#38bdf8",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "#0f172a",
                      fontSize: "11px",
                      fontWeight: 800,
                    }}
                  >
                    
                  </div>
                </div>
                <div style={{ fontSize: "12px", fontWeight: 700, color: "#ffffff" }}>
                  Cambridge & Edexcel International A Level
                </div>
                <div style={{ fontSize: "10px", color: "#94a3b8", marginTop: "2px" }}>
                  Advanced Level (AS & A2) • 9701 / 9709
                </div>
              </div>

              {/* Track 3: IGCSE */}
              <div
                onClick={() => setSelectedTrack("igcse")}
                style={{
                  border:
                    selectedTrack === "igcse"
                      ? "1.5px solid #c084fc"
                      : "1px solid rgba(255, 255, 255, 0.1)",
                  background:
                    selectedTrack === "igcse"
                      ? "rgba(192, 132, 252, 0.12)"
                      : "rgba(30, 41, 59, 0.4)",
                  borderRadius: "16px",
                  padding: "12px",
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: "6px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <BookOpen size={18} color="#a855f7" />
                    <div>
                      <span
                        style={{
                          fontSize: "10px",
                          fontWeight: 800,
                          color: "#c084fc",
                          marginRight: "6px",
                        }}
                      >
                        IGCSE
                      </span>
                      <span
                        style={{
                          background: "rgba(192, 132, 252, 0.2)",
                          color: "#d8b4fe",
                          fontSize: "8px",
                          fontWeight: 800,
                          padding: "2px 6px",
                          borderRadius: "6px",
                        }}
                      >
                        IGCSE Scholar
                      </span>
                    </div>
                  </div>
                  <div
                    style={{
                      width: "18px",
                      height: "18px",
                      borderRadius: "50%",
                      border:
                        selectedTrack === "igcse"
                          ? "5px solid #c084fc"
                          : "1.5px solid rgba(255, 255, 255, 0.3)",
                      background: selectedTrack === "igcse" ? "#ffffff" : "transparent",
                    }}
                  />
                </div>
                <div style={{ fontSize: "12px", fontWeight: 700, color: "#ffffff" }}>
                  Cambridge & Pearson IGCSE / O Level
                </div>
                <div style={{ fontSize: "10px", color: "#94a3b8", marginTop: "2px" }}>
                  Core & Extended Curricula
                </div>
              </div>
            </div>
          </div>

          {/* Continue Button */}
          <button
            onClick={() => setCurrentView("hub")}
            style={{
              width: "100%",
              background: "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)",
              border: "none",
              borderRadius: "14px",
              padding: "12px",
              color: "#ffffff",
              fontSize: "12px",
              fontWeight: 800,
              letterSpacing: "0.04em",
              cursor: "pointer",
              boxShadow: "0 4px 14px rgba(2, 132, 199, 0.4)",
              marginTop: "12px",
            }}
          >
            CONTINUE TO SELECT SUBJECTS
          </button>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════════ */}
      {/* ─── VIEW 4: CREATE YOUR CHARACTER / AVATAR (SCREENSHOT 4) ───────── */}
      {/* ═════════════════════════════════════════════════════════════════════ */}
      {currentView === "avatar" && (
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "14px 16px 18px 16px",
            overflowY: "auto",
          }}
        >
          <div>
            {/* Top Navigation */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "10px",
              }}
            >
              <button
                onClick={() => setCurrentView("hub")}
                style={{
                  background: "none",
                  border: "none",
                  color: "#94a3b8",
                  fontSize: "13px",
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                <span>‹</span> EXAMÍNATE
              </button>

              <div
                style={{
                  width: "100px",
                  height: "6px",
                  background: "rgba(255, 255, 255, 0.1)",
                  borderRadius: "3px",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: "25%",
                    height: "100%",
                    background: "#22c55e",
                  }}
                />
              </div>

              <span style={{ fontSize: "11px", color: "#94a3b8", fontWeight: 700 }}>
                1/5
              </span>
            </div>

            <div
              style={{
                fontSize: "9px",
                fontWeight: 800,
                color: "#22c55e",
                textTransform: "uppercase",
                letterSpacing: "0.1em",
                marginBottom: "2px",
              }}
            >
              STEP 1 OF 4
            </div>

            <div
              style={{
                fontSize: "17px",
                fontWeight: 800,
                color: "#ffffff",
                letterSpacing: "-0.4px",
                marginBottom: "2px",
              }}
            >
              Create Your Character
            </div>

            <div
              style={{
                fontSize: "10px",
                color: "#94a3b8",
                marginBottom: "12px",
              }}
            >
              Customize your avatar and choose your display name.
            </div>

            {/* Character Preview Canvas */}
            <div
              style={{
                background: "rgba(15, 23, 42, 0.7)",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                borderRadius: "20px",
                padding: "14px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                position: "relative",
                marginBottom: "14px",
              }}
            >
              <button
                onClick={handleRandomizeAvatar}
                style={{
                  position: "absolute",
                  right: "12px",
                  top: "12px",
                  background: "rgba(56, 189, 248, 0.15)",
                  border: "1px solid rgba(56, 189, 248, 0.3)",
                  borderRadius: "10px",
                  padding: "4px 8px",
                  color: "#38bdf8",
                  fontSize: "10px",
                  fontWeight: 700,
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                  cursor: "pointer",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "5px" }}><RefreshCw size={12} color="#38bdf8" /><span>Randomize</span></div>
              </button>

              {/* Dynamic SVG Scientist Character */}
              <div style={{ width: "110px", height: "110px" }}>
                <svg viewBox="0 0 120 120" width="100%" height="100%">
                  {/* Backdrop Glow */}
                  <circle cx="60" cy="60" r="48" fill="rgba(30, 41, 59, 0.6)" />

                  {/* Body & Lab Coat */}
                  <path d="M36 120 C36 85 84 85 84 120 Z" fill={selectedOutfit} />
                  <polygon points="60,88 52,120 68,120" fill="#0f172a" opacity="0.1" />

                  {/* Stethoscope / Flask */}
                  <circle cx="60" cy="94" r="5" fill="#059669" />
                  <path d="M85 92 Q92 90 92 104 Q92 112 85 112 Z" fill="#34d399" opacity="0.9" />

                  {/* Head & Skin */}
                  <ellipse cx="60" cy="55" rx="26" ry="24" fill={selectedSkin} />

                  {/* Eyes */}
                  <circle cx="50" cy="54" r="5" fill="#ffffff" />
                  <circle cx="70" cy="54" r="5" fill="#ffffff" />
                  <circle cx="50" cy="54" r="3" fill="#0f172a" />
                  <circle cx="70" cy="54" r="3" fill="#0f172a" />

                  {/* Mouth */}
                  <path d="M57 65 Q60 67 63 65" stroke="#0f172a" strokeWidth="1.5" fill="none" />

                  {/* Hair */}
                  <path
                    d="M34 50 C34 30 86 30 86 50 C80 34 40 34 34 50 Z"
                    fill={hairColors[selectedHair % hairColors.length]}
                  />

                  {/* Visor Hat */}
                  <path d="M36 44 C36 32 84 32 84 44 Z" fill={visorColor} />
                  <rect x="42" y="38" width="36" height="4" rx="2" fill="#fbbf24" />
                  <circle cx="60" cy="36" r="2.5" fill="#38bdf8" />
                </svg>
              </div>
            </div>

            {/* Customization Tabs */}
            <div style={{ display: "flex", gap: "6px", marginBottom: "12px" }}>
              {(["hair", "skin", "outfits"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setAvatarTab(tab)}
                  style={{
                    flex: 1,
                    background:
                      avatarTab === tab ? "#22c55e" : "rgba(255, 255, 255, 0.08)",
                    border: "none",
                    borderRadius: "10px",
                    padding: "6px 0",
                    color: avatarTab === tab ? "#0f172a" : "#ffffff",
                    fontSize: "11px",
                    fontWeight: 700,
                    textTransform: "capitalize",
                    cursor: "pointer",
                  }}
                >
                  {tab === "hair" ? "Hair" : tab === "skin" ? "Skin Tone" : "Outfits"}
                </button>
              ))}
            </div>

            {/* Items Grid */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(4, 1fr)",
                gap: "8px",
                background: "rgba(15, 23, 42, 0.4)",
                border: "1px solid rgba(255, 255, 255, 0.08)",
                borderRadius: "14px",
                padding: "10px",
              }}
            >
              {avatarTab === "hair" &&
                hairColors.map((color, idx) => (
                  <div
                    key={idx}
                    onClick={() => setSelectedHair(idx)}
                    style={{
                      height: "44px",
                      borderRadius: "10px",
                      background: "rgba(30, 41, 59, 0.7)",
                      border:
                        selectedHair === idx
                          ? "2px solid #38bdf8"
                          : "1px solid rgba(255, 255, 255, 0.1)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                    }}
                  >
                    <div
                      style={{
                        width: "22px",
                        height: "22px",
                        borderRadius: "50%",
                        backgroundColor: color,
                      }}
                    />
                  </div>
                ))}

              {avatarTab === "skin" &&
                skinTones.map((color, idx) => (
                  <div
                    key={idx}
                    onClick={() => setSelectedSkin(color)}
                    style={{
                      height: "44px",
                      borderRadius: "10px",
                      background: "rgba(30, 41, 59, 0.7)",
                      border:
                        selectedSkin === color
                          ? "2px solid #22c55e"
                          : "1px solid rgba(255, 255, 255, 0.1)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                    }}
                  >
                    <div
                      style={{
                        width: "22px",
                        height: "22px",
                        borderRadius: "50%",
                        backgroundColor: color,
                      }}
                    />
                  </div>
                ))}

              {avatarTab === "outfits" &&
                outfitColors.map((color, idx) => (
                  <div
                    key={idx}
                    onClick={() => setSelectedOutfit(color)}
                    style={{
                      height: "44px",
                      borderRadius: "10px",
                      background: "rgba(30, 41, 59, 0.7)",
                      border:
                        selectedOutfit === color
                          ? "2px solid #c084fc"
                          : "1px solid rgba(255, 255, 255, 0.1)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                    }}
                  >
                    <div
                      style={{
                        width: "22px",
                        height: "22px",
                        borderRadius: "6px",
                        backgroundColor: color,
                      }}
                    />
                  </div>
                ))}
            </div>
          </div>

          {/* Confirm Button */}
          <button
            onClick={() => setCurrentView("hub")}
            style={{
              width: "100%",
              background: "linear-gradient(135deg, #22c55e 0%, #16a34a 100%)",
              border: "none",
              borderRadius: "14px",
              padding: "12px",
              color: "#ffffff",
              fontSize: "12px",
              fontWeight: 800,
              letterSpacing: "0.04em",
              cursor: "pointer",
              boxShadow: "0 4px 14px rgba(34, 197, 94, 0.4)",
              marginTop: "12px",
            }}
          >
            SAVE AVATAR & RETURN
          </button>
        </div>
      )}
    </div>
  );
};

// Backward-compatible alias
export const NeuralApp = ExaminateApp;


// ─── REBOOKD APP (SERVICE REMINDERS & REPEAT CLIENT RETENTION) ───────────────
export const RebookdApp: React.FC<AppProps> = ({ onBack }) => {
  const [currentView, setCurrentView] = useState<"splash" | "today" | "clients" | "detail">("today");
  const [activeTab, setActiveTab] = useState<"today" | "clients">("today");
  const [filterCategory, setFilterCategory] = useState<"all" | "overdue" | "due" | "noservice">("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [showWhatsAppSent, setShowWhatsAppSent] = useState<boolean>(false);

  // New client form state
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newService, setNewService] = useState("Gas Safety (CP12)");

  // Client database
  const [clients, setClients] = useState<
    {
      id: string;
      name: string;
      initials: string;
      phone: string;
      email: string;
      service: string;
      serviceInterval: string;
      nextReminder: string;
      daysRemaining: number;
      status: "ON TRACK" | "DUE SOON" | "OVERDUE";
      clientSince: string;
      lastContacted: string;
      historyCount: number;
    }[]
  >([
    {
      id: "client-1",
      name: "Anna Haro",
      initials: "AH",
      phone: "+44 7700 900243",
      email: "anna-haro@mac.com",
      service: "Gas safety (CP12)",
      serviceInterval: "Annual (12 Months)",
      nextReminder: "18 Aug 2027",
      daysRemaining: 358,
      status: "ON TRACK",
      clientSince: "2026",
      lastContacted: "Never contacted",
      historyCount: 1,
    },
    {
      id: "client-2",
      name: "David Miller",
      initials: "DM",
      phone: "+44 7822 194821",
      email: "d.miller@londonheat.co.uk",
      service: "Boiler Service & Flue Check",
      serviceInterval: "Annual (12 Months)",
      nextReminder: "30 Aug 2026",
      daysRemaining: 5,
      status: "DUE SOON",
      clientSince: "2024",
      lastContacted: "14 Jul 2025",
      historyCount: 3,
    },
    {
      id: "client-3",
      name: "Sarah Jenkins",
      initials: "SJ",
      phone: "+44 7911 340912",
      email: "s.jenkins@gmail.com",
      service: "Central Heating Powerflush",
      serviceInterval: "Bi-Annual (24 Months)",
      nextReminder: "15 Oct 2026",
      daysRemaining: 51,
      status: "ON TRACK",
      clientSince: "2025",
      lastContacted: "10 Oct 2025",
      historyCount: 2,
    },
  ]);

  const [selectedClient, setSelectedClient] = useState<typeof clients[0]>(clients[0]);

  const handleAddClient = () => {
    if (!newName.trim()) return;
    const initials = newName
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "CL";

    const newClient = {
      id: `client-${Date.now()}`,
      name: newName,
      initials: initials,
      phone: newPhone || "+44 7000 000000",
      email: `${newName.toLowerCase().replace(/ /g, ".")}@example.com`,
      service: newService,
      serviceInterval: "Annual (12 Months)",
      nextReminder: "25 Aug 2027",
      daysRemaining: 365,
      status: "ON TRACK" as const,
      clientSince: "2026",
      lastContacted: "Just added",
      historyCount: 0,
    };

    setClients([newClient, ...clients]);
    setSelectedClient(newClient);
    setNewName("");
    setNewPhone("");
    setShowAddModal(false);
    setActiveTab("clients");
    setCurrentView("clients");
  };

  const handleSendReminder = () => {
    setShowWhatsAppSent(true);
    setTimeout(() => {
      setShowWhatsAppSent(false);
    }, 2500);
  };

  const filteredClients = clients.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.phone.includes(searchQuery) ||
      c.service.toLowerCase().includes(searchQuery.toLowerCase());
    if (!matchesSearch) return false;
    if (filterCategory === "overdue") return c.status === "OVERDUE";
    if (filterCategory === "due") return c.status === "DUE SOON";
    return true;
  });

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        backgroundColor: currentView === "splash" ? "#07130e" : "#f8fafc",
        color: currentView === "splash" ? "#ffffff" : "#0f172a",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        userSelect: "none",
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Inter', 'Segoe UI', sans-serif",
      }}
    >
      {/* ═════════════════════════════════════════════════════════════════════ */}
      {/* ─── VIEW 1: ONBOARDING / SPLASH SCREEN (SCREENSHOT 4) ───────────── */}
      {/* ═════════════════════════════════════════════════════════════════════ */}
      {currentView === "splash" && (
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "24px 20px 32px 20px",
            background: "#07130e",
          }}
        >
          {/* Header Step Progress */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
              <button
                onClick={onBack}
                style={{
                  background: "rgba(255, 255, 255, 0.1)",
                  border: "none",
                  borderRadius: "8px",
                  padding: "4px 10px",
                  color: "#ffffff",
                  fontSize: "11px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                ‹ Back
              </button>
              <span style={{ fontSize: "11px", color: "#6ee7b7", fontWeight: 700 }}>Step 1 of 4</span>
            </div>

            {/* Mint Progress Line */}
            <div style={{ width: "100%", height: "3px", backgroundColor: "rgba(255, 255, 255, 0.1)", borderRadius: "2px", overflow: "hidden" }}>
              <div style={{ width: "25%", height: "100%", backgroundColor: "#10b981", borderRadius: "2px" }} />
            </div>
          </div>

          {/* Logo & Headline */}
          <div style={{ display: "flex", flexDirection: "column", gap: "16px", marginTop: "20px" }}>
            {/* Rebookd Logo Icon */}
            <div
              style={{
                width: "60px",
                height: "60px",
                borderRadius: "16px",
                background: "linear-gradient(135deg, #064e3b 0%, #022c22 100%)",
                border: "1px solid rgba(16, 185, 129, 0.4)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 8px 24px rgba(16, 185, 129, 0.25)",
              }}
            >
              <svg width="34" height="34" viewBox="0 0 24 24" fill="none">
                <path
                  d="M6 4h7a5 5 0 0 1 0 10H6V4zm0 10l7 6"
                  stroke="#34d399"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            <div>
              <div style={{ fontSize: "26px", fontWeight: 900, color: "#ffffff", letterSpacing: "-0.5px" }}>
                Re<span style={{ color: "#34d399" }}>book</span>d
              </div>
              <div style={{ fontSize: "28px", fontWeight: 900, lineHeight: 1.15, color: "#ffffff", marginTop: "8px" }}>
                Stop losing repeat business
              </div>
              <div style={{ fontSize: "13px", color: "#94a3b8", lineHeight: 1.5, marginTop: "10px" }}>
                Sign in once. We'll tell you exactly when each boiler, heating, or trade client is due to rebook.
              </div>
            </div>
          </div>

          {/* Auth Action Buttons */}
          <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginTop: "24px" }}>
            <button
              onClick={() => {
                setCurrentView("today");
                setActiveTab("today");
              }}
              style={{
                width: "100%",
                background: "#ffffff",
                border: "none",
                borderRadius: "24px",
                padding: "13px",
                color: "#0f172a",
                fontSize: "13px",
                fontWeight: 700,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
              }}
            >
              <span></span> Continue with Apple
            </button>

            <button
              onClick={() => {
                setCurrentView("today");
                setActiveTab("today");
              }}
              style={{
                width: "100%",
                background: "rgba(255, 255, 255, 0.08)",
                border: "1px solid rgba(255, 255, 255, 0.15)",
                borderRadius: "24px",
                padding: "13px",
                color: "#ffffff",
                fontSize: "13px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Continue with Google
            </button>

            <button
              onClick={() => {
                setCurrentView("today");
                setActiveTab("today");
              }}
              style={{
                width: "100%",
                background: "rgba(16, 185, 129, 0.12)",
                border: "1.5px solid #10b981",
                borderRadius: "24px",
                padding: "13px",
                color: "#34d399",
                fontSize: "13px",
                fontWeight: 700,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "5px" }}><User size={13} /><span>Explore as Guest</span></div>
            </button>
          </div>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════════ */}
      {/* ─── VIEW 2: TODAY DASHBOARD (SCREENSHOT 2) ──────────────────────── */}
      {/* ═════════════════════════════════════════════════════════════════════ */}
      {currentView === "today" && (
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", background: "#f8fafc" }}>
          {/* Header */}
          <div
            style={{
              padding: "14px 18px 12px 18px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              borderBottom: "1px solid #e2e8f0",
              background: "#ffffff",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <div
                style={{
                  width: "36px",
                  height: "36px",
                  borderRadius: "50%",
                  backgroundColor: "#164e36",
                  color: "#ffffff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "14px",
                  fontWeight: 800,
                }}
              >
                I
              </div>
              <div>
                <div style={{ fontSize: "10px", color: "#64748b", fontWeight: 600 }}>Tuesday 25 August</div>
                <div style={{ fontSize: "14px", fontWeight: 800, color: "#0f172a" }}>Good evening, Ibrahim</div>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <button
                onClick={onBack}
                style={{
                  background: "#f1f5f9",
                  border: "none",
                  borderRadius: "50%",
                  width: "32px",
                  height: "32px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  fontSize: "12px",
                  color: "#475569",
                }}
              >
                ‹
              </button>
              <button
                onClick={() => setCurrentView("splash")}
                style={{
                  background: "#f1f5f9",
                  border: "none",
                  borderRadius: "50%",
                  width: "32px",
                  height: "32px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  fontSize: "14px",
                  color: "#475569",
                }}
              >
                <Settings size={16} color="#94a3b8" />
              </button>
            </div>
          </div>

          <ScrollableContainer style={{ flex: 1, padding: "16px 16px 70px 16px" }}>
            {/* Quick Metrics Bar */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "8px", marginBottom: "16px" }}>
              <div style={{ background: "#ffffff", padding: "10px", borderRadius: "14px", border: "1px solid #e2e8f0", textAlign: "center" }}>
                <div style={{ fontSize: "16px", fontWeight: 900, color: "#164e36" }}>{clients.length}</div>
                <div style={{ fontSize: "9px", color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>Clients</div>
              </div>
              <div style={{ background: "#ffffff", padding: "10px", borderRadius: "14px", border: "1px solid #e2e8f0", textAlign: "center" }}>
                <div style={{ fontSize: "16px", fontWeight: 900, color: "#d97706" }}>1</div>
                <div style={{ fontSize: "9px", color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>Due Soon</div>
              </div>
              <div style={{ background: "#ffffff", padding: "10px", borderRadius: "14px", border: "1px solid #e2e8f0", textAlign: "center" }}>
                <div style={{ fontSize: "16px", fontWeight: 900, color: "#10b981" }}>100%</div>
                <div style={{ fontSize: "9px", color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>On Track</div>
              </div>
            </div>

            {/* Action Center Card */}
            <div
              style={{
                background: "#ffffff",
                borderRadius: "20px",
                border: "1px solid #e2e8f0",
                padding: "20px 16px",
                textAlign: "center",
                marginBottom: "16px",
                boxShadow: "0 4px 16px rgba(0, 0, 0, 0.03)",
              }}
            >
              <div
                style={{
                  width: "54px",
                  height: "54px",
                  borderRadius: "50%",
                  backgroundColor: "#e6f4ea",
                  color: "#164e36",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "24px",
                  margin: "0 auto 12px auto",
                }}
              >
                <Users size={16} color="#38bdf8" />
              </div>

              <div style={{ fontSize: "16px", fontWeight: 800, color: "#0f172a" }}>
                Boiler & Trade Reminders
              </div>
              <div style={{ fontSize: "11px", color: "#64748b", marginTop: "4px", lineHeight: 1.4 }}>
                Keep your customer list active and automate annual CP12 & maintenance notices.
              </div>

              <button
                onClick={() => setShowAddModal(true)}
                style={{
                  width: "100%",
                  background: "#164e36",
                  border: "none",
                  borderRadius: "14px",
                  padding: "12px",
                  color: "#ffffff",
                  fontSize: "12px",
                  fontWeight: 800,
                  cursor: "pointer",
                  marginTop: "16px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                  boxShadow: "0 4px 12px rgba(22, 78, 54, 0.25)",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "4px" }}><Plus size={13} /><span>Add Boiler Client</span></div>
              </button>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", marginTop: "8px" }}>
                <button
                  onClick={() => {
                    setCurrentView("clients");
                    setActiveTab("clients");
                  }}
                  style={{
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    borderRadius: "12px",
                    padding: "10px",
                    color: "#0f172a",
                    fontSize: "11px",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "4px" }}><List size={13} /><span>View Directory</span></div>
                </button>
                <button
                  onClick={() => {
                    setSelectedClient(clients[1]);
                    setCurrentView("detail");
                  }}
                  style={{
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    borderRadius: "12px",
                    padding: "10px",
                    color: "#0f172a",
                    fontSize: "11px",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "4px" }}><Zap size={13} color="#f59e0b" /><span>Next Due (David)</span></div>
                </button>
              </div>
            </div>

            {/* Upcoming Due Reminders */}
            <div style={{ fontSize: "13px", fontWeight: 800, color: "#0f172a", marginBottom: "10px" }}>
              Upcoming Reminders
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {clients.map((c) => (
                <div
                  key={c.id}
                  onClick={() => {
                    setSelectedClient(c);
                    setCurrentView("detail");
                  }}
                  style={{
                    background: "#ffffff",
                    border: "1px solid #e2e8f0",
                    borderRadius: "14px",
                    padding: "12px 14px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    cursor: "pointer",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <div
                      style={{
                        width: "38px",
                        height: "38px",
                        borderRadius: "50%",
                        backgroundColor: "#164e36",
                        color: "#ffffff",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "12px",
                        fontWeight: 800,
                      }}
                    >
                      {c.initials}
                    </div>
                    <div>
                      <div style={{ fontSize: "13px", fontWeight: 800, color: "#0f172a" }}>{c.name}</div>
                      <div style={{ fontSize: "10px", color: "#64748b" }}>
                        {c.service} • {c.daysRemaining} days left
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      background: c.status === "DUE SOON" ? "#fef3c7" : "#e6f4ea",
                      color: c.status === "DUE SOON" ? "#b45309" : "#166534",
                      fontSize: "9px",
                      fontWeight: 800,
                      padding: "3px 7px",
                      borderRadius: "6px",
                    }}
                  >
                    {c.status}
                  </div>
                </div>
              ))}
            </div>
          </ScrollableContainer>

          {/* Bottom Floating Navigation */}
          <div
            style={{
              height: "54px",
              borderTop: "1px solid #e2e8f0",
              background: "#ffffff",
              display: "flex",
              justifyContent: "space-around",
              alignItems: "center",
              zIndex: 30,
              position: "relative",
            }}
          >
            <div
              onClick={() => {
                setActiveTab("today");
                setCurrentView("today");
              }}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "2px",
                color: activeTab === "today" ? "#164e36" : "#94a3b8",
                cursor: "pointer",
              }}
            >
              <Calendar size={18} color="#94a3b8" />
              <span style={{ fontSize: "9px", fontWeight: 800 }}>Today</span>
            </div>

            {/* Big Center Add Client Button */}
            <div
              onClick={() => setShowAddModal(true)}
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "50%",
                background: "#164e36",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#ffffff",
                boxShadow: "0 6px 16px rgba(22, 78, 54, 0.4)",
                cursor: "pointer",
                marginTop: "-14px",
              }}
            >
              <span style={{ fontSize: "20px", fontWeight: 700 }}>+</span>
            </div>

            <div
              onClick={() => {
                setActiveTab("clients");
                setCurrentView("clients");
              }}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "2px",
                color: activeTab === "clients" ? "#164e36" : "#94a3b8",
                cursor: "pointer",
              }}
            >
              <Users size={18} color="#94a3b8" />
              <span style={{ fontSize: "9px", fontWeight: 800 }}>Clients</span>
            </div>
          </div>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════════ */}
      {/* ─── VIEW 3: CLIENTS DIRECTORY (SCREENSHOT 3) ────────────────────── */}
      {/* ═════════════════════════════════════════════════════════════════════ */}
      {currentView === "clients" && (
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", background: "#f8fafc" }}>
          {/* Header */}
          <div
            style={{
              padding: "14px 18px 10px 18px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              background: "#ffffff",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span style={{ fontSize: "20px", fontWeight: 900, color: "#0f172a" }}>Clients</span>
              <span style={{ fontSize: "14px", color: "#64748b", fontWeight: 700 }}>{clients.length}</span>
            </div>
            <div style={{ display: "flex", gap: "8px" }}>
              <button
                onClick={() => setCurrentView("splash")}
                style={{ background: "#f1f5f9", border: "none", borderRadius: "50%", width: "30px", height: "30px", cursor: "pointer", fontSize: "13px" }}
              >
                <Settings size={16} color="#94a3b8" />
              </button>
            </div>
          </div>

          {/* Search Bar */}
          <div style={{ padding: "0 16px 10px 16px", background: "#ffffff", borderBottom: "1px solid #e2e8f0" }}>
            <div style={{ display: "flex", alignItems: "center", background: "#f1f5f9", borderRadius: "12px", padding: "8px 12px", gap: "8px" }}>
              <Search size={14} color="#94a3b8" />
              <input
                type="text"
                placeholder="Search by name, phone or business..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  flex: 1,
                  background: "transparent",
                  border: "none",
                  fontSize: "11px",
                  color: "#0f172a",
                  outline: "none",
                }}
              />
            </div>

            {/* Filter Pills */}
            <div style={{ display: "flex", gap: "6px", overflowX: "auto", marginTop: "10px" }}>
              {[
                { id: "all", label: `All • ${clients.length}` },
                { id: "due", label: "Due Soon • 1" },
                { id: "overdue", label: "Overdue • 0" },
                { id: "noservice", label: "No Service • 0" },
              ].map((pill) => (
                <button
                  key={pill.id}
                  onClick={() => setFilterCategory(pill.id as any)}
                  style={{
                    background: filterCategory === pill.id ? "#164e36" : "#f1f5f9",
                    color: filterCategory === pill.id ? "#ffffff" : "#64748b",
                    border: "none",
                    borderRadius: "14px",
                    padding: "4px 10px",
                    fontSize: "10px",
                    fontWeight: 700,
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                  }}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          </div>

          {/* Directory List */}
          <ScrollableContainer style={{ flex: 1, padding: "12px 16px 70px 16px" }}>
            <div style={{ fontSize: "10px", color: "#94a3b8", marginBottom: "8px" }}>
              Tap a client to view reminders or send WhatsApp notices
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {filteredClients.map((c) => (
                <div
                  key={c.id}
                  onClick={() => {
                    setSelectedClient(c);
                    setCurrentView("detail");
                  }}
                  style={{
                    background: "#ffffff",
                    border: "1px solid #e2e8f0",
                    borderRadius: "16px",
                    padding: "14px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    cursor: "pointer",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <div
                      style={{
                        width: "42px",
                        height: "42px",
                        borderRadius: "50%",
                        backgroundColor: "#164e36",
                        color: "#ffffff",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "14px",
                        fontWeight: 800,
                      }}
                    >
                      {c.initials}
                    </div>
                    <div>
                      <div style={{ fontSize: "14px", fontWeight: 800, color: "#0f172a" }}>{c.name}</div>
                      <div style={{ fontSize: "11px", color: "#64748b", marginTop: "1px" }}>{c.service}</div>
                      <div style={{ fontSize: "10px", color: "#164e36", fontWeight: 700, marginTop: "2px" }}>
                        Next: {c.nextReminder}
                      </div>
                    </div>
                  </div>

                  <div style={{ textAlign: "right" }}>
                    <span
                      style={{
                        background: c.status === "DUE SOON" ? "#fef3c7" : "#e6f4ea",
                        color: c.status === "DUE SOON" ? "#b45309" : "#166534",
                        fontSize: "9px",
                        fontWeight: 800,
                        padding: "3px 8px",
                        borderRadius: "6px",
                        display: "inline-block",
                      }}
                    >
                      {c.status}
                    </span>
                    <span style={{ display: "block", fontSize: "14px", color: "#cbd5e1", marginTop: "4px" }}>›</span>
                  </div>
                </div>
              ))}
            </div>
          </ScrollableContainer>

          {/* Bottom Floating Navigation */}
          <div
            style={{
              height: "54px",
              borderTop: "1px solid #e2e8f0",
              background: "#ffffff",
              display: "flex",
              justifyContent: "space-around",
              alignItems: "center",
              zIndex: 30,
              position: "relative",
            }}
          >
            <div
              onClick={() => {
                setActiveTab("today");
                setCurrentView("today");
              }}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "2px",
                color: "#94a3b8",
                cursor: "pointer",
              }}
            >
              <Calendar size={18} color="#94a3b8" />
              <span style={{ fontSize: "9px", fontWeight: 800 }}>Today</span>
            </div>

            <div
              onClick={() => setShowAddModal(true)}
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "50%",
                background: "#164e36",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#ffffff",
                boxShadow: "0 6px 16px rgba(22, 78, 54, 0.4)",
                cursor: "pointer",
                marginTop: "-14px",
              }}
            >
              <span style={{ fontSize: "20px", fontWeight: 700 }}>+</span>
            </div>

            <div
              onClick={() => {
                setActiveTab("clients");
                setCurrentView("clients");
              }}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "2px",
                color: "#164e36",
                cursor: "pointer",
              }}
            >
              <Users size={18} color="#94a3b8" />
              <span style={{ fontSize: "9px", fontWeight: 800 }}>Clients</span>
            </div>
          </div>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════════ */}
      {/* ─── VIEW 4: CUSTOMER DETAIL & REMINDER (SCREENSHOT 1) ───────────── */}
      {/* ═════════════════════════════════════════════════════════════════════ */}
      {currentView === "detail" && selectedClient && (
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", background: "#f8fafc" }}>
          {/* Header */}
          <div
            style={{
              padding: "14px 16px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              background: "#ffffff",
              borderBottom: "1px solid #e2e8f0",
            }}
          >
            <button
              onClick={() => setCurrentView("clients")}
              style={{
                background: "none",
                border: "none",
                fontSize: "18px",
                color: "#0f172a",
                cursor: "pointer",
                fontWeight: 700,
              }}
            >
              ‹
            </button>
            <span style={{ fontSize: "12px", fontWeight: 800, color: "#0f172a" }}>Client File</span>
            <button
              style={{
                background: "#f1f5f9",
                border: "none",
                borderRadius: "8px",
                padding: "4px 8px",
                fontSize: "11px",
                fontWeight: 700,
                color: "#164e36",
                cursor: "pointer",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "4px" }}><Edit3 size={12} /><span>Edit</span></div>
            </button>
          </div>

          <ScrollableContainer style={{ flex: 1, padding: "18px 16px 24px 16px" }}>
            {/* Top Profile Hero */}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", marginBottom: "16px" }}>
              <div
                style={{
                  width: "72px",
                  height: "72px",
                  borderRadius: "50%",
                  backgroundColor: "#164e36",
                  color: "#ffffff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "24px",
                  fontWeight: 900,
                  marginBottom: "10px",
                  boxShadow: "0 8px 20px rgba(22, 78, 54, 0.25)",
                }}
              >
                {selectedClient.initials}
              </div>

              <div style={{ fontSize: "20px", fontWeight: 900, color: "#0f172a" }}>
                {selectedClient.name}
              </div>
              <div style={{ fontSize: "11px", color: "#64748b", marginTop: "2px" }}>
                1 service • next reminder in {selectedClient.daysRemaining} days
              </div>

              <span
                style={{
                  background: selectedClient.status === "DUE SOON" ? "#fef3c7" : "#e6f4ea",
                  color: selectedClient.status === "DUE SOON" ? "#b45309" : "#166534",
                  fontSize: "9px",
                  fontWeight: 800,
                  padding: "4px 10px",
                  borderRadius: "8px",
                  marginTop: "8px",
                  letterSpacing: "0.05em",
                }}
              >
                {selectedClient.status}
              </span>
            </div>

            {/* Primary Action Button: WhatsApp */}
            <button
              onClick={handleSendReminder}
              style={{
                width: "100%",
                background: "#164e36",
                border: "none",
                borderRadius: "14px",
                padding: "13px",
                color: "#ffffff",
                fontSize: "13px",
                fontWeight: 800,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                boxShadow: "0 4px 14px rgba(22, 78, 54, 0.3)",
              }}
            >
              {showWhatsAppSent ? "REMINDER SENT ON WHATSAPP!" : "Send Message via WhatsApp"}
            </button>

            <div style={{ textAlign: "center", fontSize: "10px", color: "#94a3b8", marginTop: "6px", marginBottom: "16px" }}>
              via WhatsApp • Other ways to contact ▼
            </div>

            {/* Client Info Card */}
            <div
              style={{
                background: "#ffffff",
                borderRadius: "18px",
                border: "1px solid #e2e8f0",
                padding: "14px 16px",
                display: "flex",
                flexDirection: "column",
                gap: "12px",
                marginBottom: "16px",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px" }}>
                <span style={{ color: "#64748b" }}>Phone Number</span>
                <span style={{ fontWeight: 800, color: "#164e36" }}>{selectedClient.phone}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px" }}>
                <span style={{ color: "#64748b" }}>Email</span>
                <span style={{ fontWeight: 600, color: "#0f172a" }}>{selectedClient.email}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px" }}>
                <span style={{ color: "#64748b" }}>Last Contacted</span>
                <span style={{ fontWeight: 600, color: "#0f172a" }}>{selectedClient.lastContacted}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px" }}>
                <span style={{ color: "#64748b" }}>Client Since</span>
                <span style={{ fontWeight: 800, color: "#0f172a" }}>{selectedClient.clientSince}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px" }}>
                <span style={{ color: "#64748b" }}>Service History</span>
                <span style={{ fontWeight: 800, color: "#10b981" }}>{selectedClient.historyCount} completed</span>
              </div>
            </div>

            {/* Services Card */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
              <span style={{ fontSize: "12px", fontWeight: 800, color: "#0f172a" }}>Services</span>
              <span style={{ background: "#e6f4ea", color: "#166534", fontSize: "9px", fontWeight: 800, padding: "2px 6px", borderRadius: "6px" }}>
                1 active
              </span>
            </div>

            <div
              style={{
                background: "#ffffff",
                borderRadius: "16px",
                border: "1px solid #e2e8f0",
                padding: "14px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <div style={{ fontSize: "13px", fontWeight: 800, color: "#0f172a" }}>{selectedClient.service}</div>
                <div style={{ fontSize: "10px", color: "#64748b", marginTop: "2px" }}>
                  Reminder Date: {selectedClient.nextReminder}
                </div>
              </div>
              <Edit3 size={12} color="#64748b" />
            </div>
          </ScrollableContainer>
        </div>
      )}

      {/* ─── ADD CLIENT MODAL ─── */}
      {showAddModal && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "rgba(0, 0, 0, 0.7)",
            backdropFilter: "blur(6px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 60,
            padding: "16px",
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: "320px",
              background: "#ffffff",
              borderRadius: "20px",
              padding: "18px",
              color: "#0f172a",
              boxShadow: "0 20px 40px rgba(0, 0, 0, 0.4)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
              <span style={{ fontSize: "15px", fontWeight: 800 }}>Add New Client</span>
              <button
                onClick={() => setShowAddModal(false)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b", display: "flex", alignItems: "center" }}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginBottom: "14px" }}>
              <div>
                <div style={{ fontSize: "10px", color: "#64748b", fontWeight: 700, marginBottom: "4px" }}>CLIENT NAME</div>
                <input
                  type="text"
                  placeholder="e.g. John Smith"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: "10px",
                    border: "1px solid #cbd5e1",
                    fontSize: "12px",
                    outline: "none",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div>
                <div style={{ fontSize: "10px", color: "#64748b", fontWeight: 700, marginBottom: "4px" }}>PHONE NUMBER</div>
                <input
                  type="text"
                  placeholder="e.g. +44 7700 900123"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: "10px",
                    border: "1px solid #cbd5e1",
                    fontSize: "12px",
                    outline: "none",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div>
                <div style={{ fontSize: "10px", color: "#64748b", fontWeight: 700, marginBottom: "4px" }}>SERVICE TYPE</div>
                <select
                  value={newService}
                  onChange={(e) => setNewService(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: "10px",
                    border: "1px solid #cbd5e1",
                    fontSize: "12px",
                    outline: "none",
                    boxSizing: "border-box",
                  }}
                >
                  <option value="Gas Safety (CP12)">Gas Safety (CP12)</option>
                  <option value="Boiler Annual Service">Boiler Annual Service</option>
                  <option value="Central Heating Powerflush">Central Heating Powerflush</option>
                  <option value="Heat Pump Inspection">Heat Pump Inspection</option>
                </select>
              </div>
            </div>

            <button
              onClick={handleAddClient}
              style={{
                width: "100%",
                background: "#164e36",
                border: "none",
                borderRadius: "12px",
                padding: "12px",
                color: "#ffffff",
                fontSize: "12px",
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              Save Client & Schedule Notice
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// Backward-compatible alias
export const VortexApp = RebookdApp;


// ─── WEATHER APP ─────────────────────────────────────────────────────────────
const renderWeatherIcon = (iconName: string, size = 18) => {
  switch (iconName) {
    case "sun":
      return <Sun size={size} color="#fbbf24" />;
    case "cloud-sun":
      return <CloudSun size={size} color="#fbbf24" />;
    case "cloud":
      return <Cloud size={size} color="#94a3b8" />;
    case "moon":
      return <Moon size={size} color="#93c5fd" />;
    case "cloud-rain":
      return <CloudRain size={size} color="#60a5fa" />;
    default:
      return <Sun size={size} color="#fbbf24" />;
  }
};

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
    { time: "Now", temp: current.temp, icon: "sun" },
    { time: "1PM", temp: current.temp + 2, icon: "sun" },
    { time: "2PM", temp: current.temp + 4, icon: "cloud-sun" },
    { time: "3PM", temp: current.temp + 3, icon: "sun" },
    { time: "4PM", temp: current.temp + 1, icon: "cloud-sun" },
    { time: "5PM", temp: current.temp - 1, icon: "cloud" },
    { time: "6PM", temp: current.temp - 3, icon: "moon" },
    { time: "7PM", temp: current.temp - 5, icon: "moon" },
  ];

  const fiveDay = [
    { day: "Today", icon: "sun", low: current.low, high: current.high },
    { day: "Thu", icon: "cloud-sun", low: current.low - 2, high: current.high - 1 },
    { day: "Fri", icon: "sun", low: current.low + 1, high: current.high + 3 },
    { day: "Sat", icon: "cloud-rain", low: current.low - 4, high: current.high - 6 },
    { day: "Sun", icon: "cloud-sun", low: current.low - 1, high: current.high - 2 },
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
        ctx.fillText("●", width / 2, height / 2 - 55);

        // Holographic Badge: YOU
        ctx.fillStyle = "#38bdf8";
        ctx.font = "900 24px sans-serif";
        ctx.fillText("YOU", width / 2, height / 2 + 75);

        ctx.fillStyle = "rgba(255,255,255,0.75)";
        ctx.font = "700 12px sans-serif";
        ctx.fillText("AUTHENTICATED ARV3X IDENTITY", width / 2, height / 2 + 102);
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
      ctx.fillText("TAKEN THROUGH ARV3X OS", width / 2, height - 36);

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
    a.download = "taken-through-arv3x-os.png";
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
            {viewingGallery ? "Camera" : `Gallery (${photos.length})`}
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
              alt="Taken through ARV3X OS"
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
              Set as Phone Wallpaper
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
                Save Photo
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
                Take Another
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
            <Lock size={12} color="#94a3b8" />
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
                <User size={44} color="#94a3b8" />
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
          Customize your ARV3X OS background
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
              <Camera size={18} color="#38bdf8" />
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
                    <div style={{ position: "absolute", bottom: "6px", right: "6px", background: "#38bdf8", borderRadius: "50%", width: "18px", height: "18px", display: "flex", alignItems: "center", justifyContent: "center", color: "#ffffff" }}>
                      <Check size={11} strokeWidth={3} />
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
                  <span style={{ fontSize: "10px", color: "#38bdf8", fontWeight: "bold" }}>ACTIVE</span>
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
const renderBrowserIcon = (iconName: string) => {
  switch (iconName) {
    case "globe":
      return <Globe size={18} color="#38bdf8" />;
    case "code":
      return <Code size={18} color="#10b981" />;
    default:
      return <Search size={18} color="#38bdf8" />;
  }
};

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
    { name: "Google", url: "https://www.google.com/search?igu=1", icon: "search" },
    { name: "Wikipedia", url: "https://en.m.wikipedia.org", icon: "globe" },
    { name: "DuckDuckGo", url: "https://html.duckduckgo.com/html/", icon: "search" },
    { name: "W3Schools", url: "https://www.w3schools.com", icon: "code" },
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
              <Lock size={11} color="#94a3b8" />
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
                <Clock size={11} color="#94a3b8" />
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
            title="ARV3X OS Browser"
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
          <RotateCw size={14} color="#ffffff" />
        </span>
        <span onClick={onBack} style={{ fontSize: "14px", cursor: "pointer", opacity: 0.9 }}>
          <Home size={14} color="#ffffff" />
        </span>
      </div>
    </div>
  );
};

// ─── MUSIC APP ──────────────────────────────────────────────────────────────
const renderMusicIcon = (iconName: string) => {
  switch (iconName) {
    case "music":
      return <Music size={18} color="#ffffff" />;
    case "radio":
      return <Radio size={18} color="#ffffff" />;
    case "zap":
      return <Zap size={18} color="#ffffff" />;
    default:
      return <Disc size={18} color="#ffffff" />;
  }
};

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
      title: "ARV3X Clearer View",
      artist: "ARV3X Sound System",
      album: "ARV3X Originals",
      duration: "00:45",
      totalSeconds: 45,
      bpm: "88 BPM",
      audioSrc: "/assets/music/Arvex_Clearer_View.mp3",
      coverGradient:
        "linear-gradient(135deg, #6366f1 0%, #a855f7 50%, #ec4899 100%)",
      accentColor: "#a855f7",
      icon: "disc",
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
      icon: "music",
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
      icon: "radio",
    },
    {
      title: "ARV3X On The Scene",
      artist: "Deep Core DSP",
      album: "ARV3X Originals",
      duration: "00:45",
      totalSeconds: 45,
      bpm: "96 BPM",
      audioSrc: "/assets/music/Arvex_on_the_Scene.mp3",
      coverGradient: "linear-gradient(135deg, #06b6d4 0%, #3b82f6 50%, #6366f1 100%)",
      accentColor: "#38bdf8",
      icon: "zap",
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
          <Heart size={18} color={isLiked ? "#ef4444" : "#94a3b8"} fill={isLiked ? "#ef4444" : "none"} />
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
          <SkipBack size={18} color="#ffffff" />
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
          {isPlaying ? <Pause size={18} color="#ffffff" fill="#ffffff" /> : <Play size={18} color="#ffffff" fill="#ffffff" />}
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
          <SkipForward size={18} color="#ffffff" />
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
          <VolumeX size={13} color="#94a3b8" />
          <input
            type="range"
            min="0"
            max="100"
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            style={{ flex: 1, accentColor: currentTrack.accentColor, cursor: "pointer", height: "4px" }}
          />
          <Volume2 size={13} color="#94a3b8" />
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
          ARV3X PHONE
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
            <div style={{ fontSize: "18px", fontWeight: "800", marginBottom: "4px" }}>ARV3X Technologies HQ</div>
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
            <Phone size={18} color="#ffffff" />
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
              <div style={{ fontSize: "12px", fontWeight: "700" }}>ARV3X HQ Direct Line</div>
              <div style={{ fontSize: "10px", color: "rgba(255,255,255,0.6)" }}>contact@arv3x.ai • San Francisco</div>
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
              <Phone size={18} color="#ffffff" />
            </div>
            {dialedNumber.length > 0 && (
              <span
                onClick={() => setDialedNumber((prev) => prev.slice(0, -1))}
                style={{ fontSize: "16px", cursor: "pointer", opacity: 0.7 }}
              >
                <Delete size={18} color="#ffffff" />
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
      text: "Hey! Welcome to ARV3X HQ. Send us a message or brief about your project, and drop your email below so we can get right back to you!",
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
        reply = `Got it! We received your message and sent a confirmation. Our team will review your project details and follow up directly at ${extractedEmail}!`;
      } else if (
        userMsg.toLowerCase().includes("service") ||
        userMsg.toLowerCase().includes("build")
      ) {
        reply =
          "We offer 3D WebGL Development, Custom Mobile Systems, and AI Integrations. Drop your email so our engineers can send over tailored proposals!";
      } else if (
        userMsg.toLowerCase().includes("price") ||
        userMsg.toLowerCase().includes("cost")
      ) {
        reply =
          "We tailor custom proposals depending on project scope. Drop your email and we'll send a quick estimate right over!";
      } else {
        reply =
          "Message received! What's the best email address for our team to follow up with you on?";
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
          <div style={{ fontSize: "12px", fontWeight: "700" }}>ARV3X AI Assistant</div>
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
            ARV3X is typing...
          </div>
        )}
      </ScrollableContainer>

      {/* Quick Prompts */}
      <div style={{ padding: "0 14px 6px 14px", display: "flex", gap: "6px", overflowX: "auto" }}>
        {["Services", "Start Project", "Contact Team"].map((p) => (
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
      title: "ARV3X HQ Specs & Contact",
      content: "ARV3X OS v2.4 • High-Performance 3D Web Systems & Native Mobile Engines.\n\nEmail: contact@arv3x.ai\nLocation: San Francisco, CA",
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



