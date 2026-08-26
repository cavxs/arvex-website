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
  const [currentTab, setCurrentTab] = useState<"flight" | "itinerary" | "chat">("flight");
  const [selectedCity, setSelectedCity] = useState<"kyoto" | "paris" | "prague" | "amalfi">("kyoto");
  const [activeItineraryDay, setActiveItineraryDay] = useState<number>(1);
  const [aiPrompt, setAiPrompt] = useState<string>("");
  const [isAiTyping, setIsAiTyping] = useState<boolean>(false);
  const [bookingSuccess, setBookingSuccess] = useState<boolean>(false);
  const [chatMessages, setChatMessages] = useState<{ sender: "user" | "ai"; text: string; time: string }[]>([
    {
      sender: "ai",
      text: "Kon'nichiwa! I'm your Wayvora AI travel architect. I've optimized your Kyoto trip: private morning access at Fushimi Inari, reserved matcha master class in Gion, and direct Shinkansen transfers. How can I tailor your journey?",
      time: "09:42",
    },
  ]);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const cityData = {
    kyoto: {
      name: "Kyoto, Japan",
      tagline: "Ancient Zen & Bamboo Sanctuaries",
      flightCode: "WV-804",
      route: "HND ➔ CDG",
      depTime: "09:40",
      arrTime: "16:25",
      gate: "14B",
      seat: "2A Suite",
      temp: "72°F",
      weather: "Sunny ☀️",
      status: "ON SCHEDULE",
      itinerary: [
        {
          time: "07:30",
          title: "Sunrise at Fushimi Inari Torii",
          desc: "VIP early sunrise walk through 10,000 vermilion shrine gates without crowds.",
          tag: "Iconic Culture",
          duration: "2h 30m",
        },
        {
          time: "11:00",
          title: "Private Bamboo Rickshaw Tour",
          desc: "Scenic guided cruise through secluded groves of Arashiyama with personal master driver.",
          tag: "Exclusive",
          duration: "1h 45m",
        },
        {
          time: "15:30",
          title: "Authentic Gion Tea Ceremony",
          desc: "Private 15th-generation tea master tasting and artisanal seasonal wagashi.",
          tag: "Gastronomy",
          duration: "1h 15m",
        },
      ],
    },
    paris: {
      name: "Paris, France",
      tagline: "Haute Couture & Midnight Seine",
      flightCode: "AF-112",
      route: "JFK ➔ CDG",
      depTime: "18:20",
      arrTime: "07:45",
      gate: "04A",
      seat: "1F Suite",
      temp: "68°F",
      weather: "Mild ⛅",
      status: "BOARDING",
      itinerary: [
        {
          time: "09:00",
          title: "Private Louvre Before-Hours Access",
          desc: "Experience Mona Lisa and Grand Gallery before museum opens to the public.",
          tag: "Fine Art",
          duration: "2h 00m",
        },
        {
          time: "13:30",
          title: "Michelin Gastronomy at Le Gabriel",
          desc: "3-star tasting menu overlooking Champs-Élysées with sommelier pairings.",
          tag: "Michelin 3★",
          duration: "2h 15m",
        },
        {
          time: "19:00",
          title: "Private Seine Champagne Cruise",
          desc: "Vintage salon cruiser passing lit monuments and sparkling Eiffel Tower.",
          tag: "Sunset Cruise",
          duration: "1h 30m",
        },
      ],
    },
    prague: {
      name: "Prague, Czechia",
      tagline: "Gothic Spires & Bohemian Castles",
      flightCode: "OK-402",
      route: "LHR ➔ PRG",
      depTime: "11:15",
      arrTime: "14:10",
      gate: "22C",
      seat: "3C First",
      temp: "64°F",
      weather: "Crisp 🌤️",
      status: "ON SCHEDULE",
      itinerary: [
        {
          time: "08:30",
          title: "Charles Bridge Dawn Photography",
          desc: "Atmospheric dawn stroll with private historical archivist and photographer.",
          tag: "Heritage",
          duration: "2h 00m",
        },
        {
          time: "12:00",
          title: "Prague Castle St. Vitus Cathedral",
          desc: "Skip-the-line royal palace tour including golden lane and secret libraries.",
          tag: "Royal Historic",
          duration: "2h 30m",
        },
        {
          time: "18:00",
          title: "Old Town Cellar Symphony",
          desc: "Candlelit chamber quartet performance in 12th-century Romanesque vaults.",
          tag: "Classical",
          duration: "1h 45m",
        },
      ],
    },
    amalfi: {
      name: "Amalfi Coast, Italy",
      tagline: "Cliffside Lemon Groves & Azure Waters",
      flightCode: "AZ-620",
      route: "MXP ➔ NAP",
      depTime: "08:10",
      arrTime: "09:35",
      gate: "09D",
      seat: "1A Suite",
      temp: "79°F",
      weather: "Warm ☀️",
      status: "ON SCHEDULE",
      itinerary: [
        {
          time: "09:30",
          title: "Riva Speedboat Cruise to Capri",
          desc: "Private mahogany speedboat navigating Faraglioni rocks & Blue Grotto.",
          tag: "Nautical",
          duration: "4h 00m",
        },
        {
          time: "14:30",
          title: "Cliffside Lunch at Da Adolfo",
          desc: "Fresh catch of the day, grilled mozzarella on lemon leaves, and chilled local Greco.",
          tag: "Seaside Dining",
          duration: "2h 00m",
        },
        {
          time: "18:00",
          title: "Ravello Villa Cimbrone Sunset",
          desc: "Cocktails at Infinity Terrace perched 1,200ft above the Mediterranean.",
          tag: "Panoramic",
          duration: "2h 00m",
        },
      ],
    },
  };

  const current = cityData[selectedCity];

  const handleSendPrompt = (text?: string) => {
    const q = text || aiPrompt;
    if (!q.trim()) return;

    const now = new Date();
    const timeStr = `${now.getHours().toString().padStart(2, "0")}:${now.getMinutes().toString().padStart(2, "0")}`;
    setChatMessages((prev) => [...prev, { sender: "user", text: q, time: timeStr }]);
    setAiPrompt("");
    setIsAiTyping(true);

    setTimeout(() => {
      let reply = `I've personalized your ${current.name} journey for "${q}"! All VIP reservations and private transfers are synced to your boarding pass.`;
      if (q.toLowerCase().includes("ramen") || q.toLowerCase().includes("food")) {
        reply = "Booked a secluded 8-seat omakase counter in Gion known for 48-hour slow-simmered rich dashi and seasonal truffle ramen. Added to Day 2 at 19:30.";
      } else if (q.toLowerCase().includes("pass") || q.toLowerCase().includes("rail")) {
        reply = "Green Car Shinkansen express pass issued directly to your Apple Wallet. Direct seat 4A on Hikari 508 with seamless Tokyo-Kyoto transit.";
      } else if (q.toLowerCase().includes("onsen") || q.toLowerCase().includes("hotel")) {
        reply = "Reserved a private cedarwood onsen suite with Mount Hiei views at Suiran Luxury Collection Ryokan. Check-in concierge notified.";
      }

      setChatMessages((prev) => [...prev, { sender: "ai", text: reply, time: timeStr }]);
      setIsAiTyping(false);
      if (chatEndRef.current) {
        chatEndRef.current.scrollIntoView({ behavior: "smooth" });
      }
    }, 750);
  };

  const handleBookFlight = () => {
    setBookingSuccess(true);
    setTimeout(() => setBookingSuccess(false), 2200);
  };

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        backgroundColor: "#060a14",
        color: "#ffffff",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        userSelect: "none",
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Inter Custom', 'SF Pro Display', sans-serif",
      }}
    >
      {/* ─── TOP APP HEADER ─── */}
      <div
        style={{
          background: "linear-gradient(180deg, rgba(8, 15, 30, 0.98) 0%, rgba(6, 10, 20, 0.95) 100%)",
          padding: "10px 14px 10px 14px",
          borderBottom: "1px solid rgba(56, 189, 248, 0.15)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          zIndex: 20,
        }}
      >
        <button
          onClick={onBack}
          style={{
            background: "rgba(255, 255, 255, 0.08)",
            border: "1px solid rgba(255, 255, 255, 0.15)",
            borderRadius: "10px",
            padding: "5px 10px",
            color: "#ffffff",
            fontSize: "11px",
            fontWeight: 700,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "3px",
          }}
        >
          <span>‹</span> Home
        </button>

        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <div
            style={{
              width: "7px",
              height: "7px",
              borderRadius: "50%",
              backgroundColor: "#22c55e",
              boxShadow: "0 0 8px #22c55e",
            }}
          />
          <span style={{ fontSize: "11px", fontWeight: 800, letterSpacing: "0.08em", color: "#38bdf8" }}>
            WAYVORA AI
          </span>
        </div>

        <div
          style={{
            background: "rgba(56, 189, 248, 0.12)",
            border: "1px solid rgba(56, 189, 248, 0.3)",
            borderRadius: "12px",
            padding: "4px 8px",
            fontSize: "10px",
            fontWeight: 700,
            color: "#e0f2fe",
          }}
        >
          {current.temp} {current.weather.split(" ")[1]}
        </div>
      </div>

      {/* ─── DESTINATION SELECTOR CHIPS ─── */}
      <div
        style={{
          display: "flex",
          gap: "6px",
          padding: "8px 12px",
          background: "rgba(10, 18, 36, 0.6)",
          borderBottom: "1px solid rgba(255, 255, 255, 0.05)",
          overflowX: "auto",
        }}
      >
        {(["kyoto", "paris", "prague", "amalfi"] as const).map((cityKey) => {
          const isSelected = selectedCity === cityKey;
          const label =
            cityKey === "kyoto"
              ? "Kyoto ⛩️"
              : cityKey === "paris"
              ? "Paris 🗼"
              : cityKey === "prague"
              ? "Prague 🏰"
              : "Amalfi 🌊";
          return (
            <button
              key={cityKey}
              onClick={() => setSelectedCity(cityKey)}
              style={{
                background: isSelected
                  ? "linear-gradient(135deg, #0284c7 0%, #2563eb 100%)"
                  : "rgba(255, 255, 255, 0.06)",
                border: isSelected ? "1px solid #38bdf8" : "1px solid rgba(255, 255, 255, 0.1)",
                borderRadius: "18px",
                padding: "4px 11px",
                color: "#ffffff",
                fontSize: "10.5px",
                fontWeight: isSelected ? 800 : 600,
                cursor: "pointer",
                whiteSpace: "nowrap",
                boxShadow: isSelected ? "0 4px 12px rgba(2, 132, 199, 0.4)" : "none",
                transition: "all 0.2s ease",
              }}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* ─── MAIN APP CONTENT AREA ─── */}
      <ScrollableContainer style={{ flex: 1, padding: "12px 12px 65px 12px" }}>
        {/* ── TAB 1: FLIGHT & RADAR VIEW ── */}
        {currentTab === "flight" && (
          <div>
            {/* Dynamic Glassmorphic Boarding Pass */}
            <div
              style={{
                background: "linear-gradient(145deg, rgba(14, 28, 54, 0.95) 0%, rgba(9, 16, 32, 0.98) 100%)",
                border: "1px solid rgba(56, 189, 248, 0.35)",
                borderRadius: "20px",
                padding: "16px",
                boxShadow: "0 12px 30px rgba(0, 0, 0, 0.6), inset 0 1px 1px rgba(255, 255, 255, 0.15)",
                position: "relative",
                overflow: "hidden",
                marginBottom: "14px",
              }}
            >
              {/* Top Boarding Pass Bar */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
                <div>
                  <div style={{ fontSize: "10px", fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                    Global Flight Hub
                  </div>
                  <div style={{ fontSize: "17px", fontWeight: 900, color: "#ffffff", letterSpacing: "-0.02em" }}>
                    {current.name}
                  </div>
                </div>
                <div
                  style={{
                    background: "rgba(34, 197, 94, 0.15)",
                    border: "1px solid rgba(34, 197, 94, 0.4)",
                    borderRadius: "12px",
                    padding: "3px 8px",
                    fontSize: "9.5px",
                    fontWeight: 800,
                    color: "#4ade80",
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <div style={{ width: "5px", height: "5px", borderRadius: "50%", backgroundColor: "#4ade80" }} />
                  {current.status}
                </div>
              </div>

              {/* Departure ➔ Arrival Flight Route */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", margin: "10px 0" }}>
                <div>
                  <div style={{ fontSize: "22px", fontWeight: 900, color: "#ffffff", letterSpacing: "-0.5px" }}>
                    {current.route.split(" ")[0]}
                  </div>
                  <div style={{ fontSize: "11px", fontWeight: 600, color: "#94a3b8" }}>{current.depTime}</div>
                </div>

                {/* Animated Flight Path Line */}
                <div style={{ flex: 1, padding: "0 14px", display: "flex", flexDirection: "column", alignItems: "center" }}>
                  <div style={{ fontSize: "9px", color: "#38bdf8", fontWeight: 700, marginBottom: "3px" }}>
                    {current.flightCode} · Non-Stop
                  </div>
                  <div style={{ position: "relative", width: "100%", height: "2px", backgroundColor: "rgba(56, 189, 248, 0.25)" }}>
                    <div
                      style={{
                        position: "absolute",
                        top: "-5px",
                        left: "50%",
                        transform: "translateX(-50%)",
                        background: "#0284c7",
                        width: "12px",
                        height: "12px",
                        borderRadius: "50%",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        boxShadow: "0 0 8px #38bdf8",
                      }}
                    >
                      <Plane size={8} color="#ffffff" />
                    </div>
                  </div>
                  <div style={{ fontSize: "8.5px", color: "#64748b", marginTop: "4px" }}>Dreamliner B787-9</div>
                </div>

                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: "22px", fontWeight: 900, color: "#ffffff", letterSpacing: "-0.5px" }}>
                    {current.route.split(" ")[2]}
                  </div>
                  <div style={{ fontSize: "11px", fontWeight: 600, color: "#94a3b8" }}>{current.arrTime}</div>
                </div>
              </div>

              {/* Dotted Perforated Divider */}
              <div
                style={{
                  height: "1px",
                  borderTop: "1px dashed rgba(255, 255, 255, 0.15)",
                  margin: "12px 0",
                }}
              />

              {/* Boarding Details: Gate, Seat, Class */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px", textAlign: "center" }}>
                <div style={{ background: "rgba(255, 255, 255, 0.04)", borderRadius: "10px", padding: "6px 4px" }}>
                  <div style={{ fontSize: "8.5px", color: "#94a3b8", fontWeight: 600 }}>GATE</div>
                  <div style={{ fontSize: "12px", fontWeight: 800, color: "#38bdf8" }}>{current.gate}</div>
                </div>
                <div style={{ background: "rgba(255, 255, 255, 0.04)", borderRadius: "10px", padding: "6px 4px" }}>
                  <div style={{ fontSize: "8.5px", color: "#94a3b8", fontWeight: 600 }}>SEAT</div>
                  <div style={{ fontSize: "12px", fontWeight: 800, color: "#ffffff" }}>{current.seat}</div>
                </div>
                <div style={{ background: "rgba(255, 255, 255, 0.04)", borderRadius: "10px", padding: "6px 4px" }}>
                  <div style={{ fontSize: "8.5px", color: "#94a3b8", fontWeight: 600 }}>CLASS</div>
                  <div style={{ fontSize: "12px", fontWeight: 800, color: "#fbbf24" }}>First VIP</div>
                </div>
              </div>

              {/* 1-Tap Book Flight Action */}
              <button
                onClick={handleBookFlight}
                style={{
                  width: "100%",
                  marginTop: "12px",
                  background: bookingSuccess
                    ? "linear-gradient(135deg, #15803d 0%, #22c55e 100%)"
                    : "linear-gradient(135deg, #0284c7 0%, #2563eb 100%)",
                  border: "none",
                  borderRadius: "12px",
                  padding: "10px",
                  color: "#ffffff",
                  fontSize: "11.5px",
                  fontWeight: 800,
                  letterSpacing: "0.04em",
                  cursor: "pointer",
                  boxShadow: "0 6px 16px rgba(2, 132, 199, 0.4)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                  transition: "all 0.25s ease",
                }}
              >
                {bookingSuccess ? (
                  <>
                    <Check size={14} /> Confirmed in Apple Wallet!
                  </>
                ) : (
                  <>
                    <Zap size={14} /> 1-Tap Sync to Apple Wallet
                  </>
                )}
              </button>
            </div>

            {/* Quick Actions Grid */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
              <div
                onClick={() => setCurrentTab("itinerary")}
                style={{
                  background: "rgba(15, 23, 42, 0.85)",
                  border: "1px solid rgba(255, 255, 255, 0.08)",
                  borderRadius: "14px",
                  padding: "12px",
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  height: "80px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <MapPin size={16} color="#38bdf8" />
                  <span style={{ fontSize: "10px", fontWeight: 700, color: "#38bdf8" }}>3 Days</span>
                </div>
                <div>
                  <div style={{ fontSize: "11.5px", fontWeight: 800, color: "#ffffff" }}>VIP Itinerary</div>
                  <div style={{ fontSize: "9px", color: "#94a3b8" }}>Day-by-day tailored</div>
                </div>
              </div>

              <div
                onClick={() => setCurrentTab("chat")}
                style={{
                  background: "rgba(15, 23, 42, 0.85)",
                  border: "1px solid rgba(255, 255, 255, 0.08)",
                  borderRadius: "14px",
                  padding: "12px",
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  height: "80px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <Bot size={16} color="#4ade80" />
                  <span style={{ fontSize: "10px", fontWeight: 700, color: "#4ade80" }}>Online</span>
                </div>
                <div>
                  <div style={{ fontSize: "11.5px", fontWeight: 800, color: "#ffffff" }}>AI Travel Agent</div>
                  <div style={{ fontSize: "9px", color: "#94a3b8" }}>Ask custom requests</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 2: ITINERARY VIEW ── */}
        {currentTab === "itinerary" && (
          <div>
            <div style={{ fontSize: "14px", fontWeight: 900, color: "#ffffff", marginBottom: "4px" }}>
              {current.name} Highlights
            </div>
            <div style={{ fontSize: "10px", color: "#94a3b8", marginBottom: "12px" }}>
              {current.tagline}
            </div>

            {/* Day Selector Pills */}
            <div style={{ display: "flex", gap: "6px", marginBottom: "12px" }}>
              {[1, 2, 3].map((d) => (
                <button
                  key={d}
                  onClick={() => setActiveItineraryDay(d)}
                  style={{
                    flex: 1,
                    background: activeItineraryDay === d ? "#0284c7" : "rgba(255, 255, 255, 0.06)",
                    border: activeItineraryDay === d ? "1px solid #38bdf8" : "1px solid rgba(255, 255, 255, 0.08)",
                    borderRadius: "10px",
                    padding: "6px",
                    color: "#ffffff",
                    fontSize: "10px",
                    fontWeight: 800,
                    cursor: "pointer",
                  }}
                >
                  Day {d}
                </button>
              ))}
            </div>

            {/* Itinerary Timeline Cards */}
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {current.itinerary.map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    background: "rgba(15, 23, 42, 0.9)",
                    border: "1px solid rgba(56, 189, 248, 0.2)",
                    borderRadius: "14px",
                    padding: "12px",
                    position: "relative",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                    <span style={{ fontSize: "11px", fontWeight: 800, color: "#38bdf8" }}>{item.time}</span>
                    <span
                      style={{
                        background: "rgba(56, 189, 248, 0.12)",
                        borderRadius: "8px",
                        padding: "2px 6px",
                        fontSize: "8.5px",
                        fontWeight: 700,
                        color: "#7dd3fc",
                      }}
                    >
                      {item.tag} · {item.duration}
                    </span>
                  </div>
                  <div style={{ fontSize: "12px", fontWeight: 800, color: "#ffffff", marginBottom: "3px" }}>
                    {item.title}
                  </div>
                  <div style={{ fontSize: "9.5px", color: "#cbd5e1", lineHeight: 1.4 }}>
                    {item.desc}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── TAB 3: AI CHAT COMPANION ── */}
        {currentTab === "chat" && (
          <div style={{ display: "flex", flexDirection: "column", height: "100%", minHeight: "360px" }}>
            <div style={{ fontSize: "13px", fontWeight: 900, color: "#ffffff", marginBottom: "8px" }}>
              Wayvora AI Travel Architect
            </div>

            {/* Chat message bubbles */}
            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "8px", marginBottom: "10px" }}>
              {chatMessages.map((msg, idx) => {
                const isUser = msg.sender === "user";
                return (
                  <div
                    key={idx}
                    style={{
                      alignSelf: isUser ? "flex-end" : "flex-start",
                      maxWidth: "86%",
                      background: isUser
                        ? "linear-gradient(135deg, #0284c7 0%, #2563eb 100%)"
                        : "rgba(15, 23, 42, 0.95)",
                      border: isUser ? "none" : "1px solid rgba(56, 189, 248, 0.2)",
                      borderRadius: "14px",
                      padding: "9px 12px",
                      fontSize: "10.5px",
                      color: "#ffffff",
                      lineHeight: 1.45,
                      boxShadow: "0 4px 12px rgba(0, 0, 0, 0.3)",
                    }}
                  >
                    <div>{msg.text}</div>
                    <div style={{ fontSize: "8px", color: isUser ? "#bae6fd" : "#64748b", marginTop: "3px", textAlign: "right" }}>
                      {msg.time}
                    </div>
                  </div>
                );
              })}
              {isAiTyping && (
                <div
                  style={{
                    alignSelf: "flex-start",
                    background: "rgba(15, 23, 42, 0.95)",
                    border: "1px solid rgba(56, 189, 248, 0.2)",
                    borderRadius: "14px",
                    padding: "8px 12px",
                    fontSize: "10px",
                    color: "#38bdf8",
                    fontWeight: 700,
                  }}
                >
                  ⚡ Wayvora is optimizing route...
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Suggested Smart Prompt Chips */}
            <div style={{ display: "flex", gap: "4px", overflowX: "auto", paddingBottom: "6px" }}>
              {[
                "🍜 Best ramen spots in Gion",
                "🚅 JR Pass optimization",
                "🏔️ Private mountain onsen",
              ].map((chip, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendPrompt(chip)}
                  style={{
                    background: "rgba(255, 255, 255, 0.05)",
                    border: "1px solid rgba(56, 189, 248, 0.25)",
                    borderRadius: "12px",
                    padding: "4px 8px",
                    color: "#7dd3fc",
                    fontSize: "9px",
                    fontWeight: 700,
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                  }}
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* Chat Input Bar */}
            <div style={{ display: "flex", gap: "6px", marginTop: "4px" }}>
              <input
                type="text"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSendPrompt()}
                placeholder="Ask Wayvora travel planner..."
                style={{
                  flex: 1,
                  background: "rgba(15, 23, 42, 0.9)",
                  border: "1px solid rgba(56, 189, 248, 0.3)",
                  borderRadius: "12px",
                  padding: "8px 12px",
                  color: "#ffffff",
                  fontSize: "10.5px",
                  outline: "none",
                }}
              />
              <button
                onClick={() => handleSendPrompt()}
                style={{
                  background: "#0284c7",
                  border: "none",
                  borderRadius: "12px",
                  padding: "0 12px",
                  color: "#ffffff",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Send size={13} />
              </button>
            </div>
          </div>
        )}
      </ScrollableContainer>

      {/* ─── BOTTOM APP NAVIGATION DOCK ─── */}
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: "52px",
          background: "rgba(6, 10, 20, 0.96)",
          backdropFilter: "blur(20px)",
          WebkitBackdropFilter: "blur(20px)",
          borderTop: "1px solid rgba(56, 189, 248, 0.2)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-around",
          padding: "0 8px",
          zIndex: 30,
        }}
      >
        <button
          onClick={() => setCurrentTab("flight")}
          style={{
            background: "none",
            border: "none",
            color: currentTab === "flight" ? "#38bdf8" : "#64748b",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "2px",
            fontSize: "9px",
            fontWeight: 800,
            cursor: "pointer",
          }}
        >
          <Plane size={15} />
          <span>Flight</span>
        </button>

        <button
          onClick={() => setCurrentTab("itinerary")}
          style={{
            background: "none",
            border: "none",
            color: currentTab === "itinerary" ? "#38bdf8" : "#64748b",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "2px",
            fontSize: "9px",
            fontWeight: 800,
            cursor: "pointer",
          }}
        >
          <MapPin size={15} />
          <span>Itinerary</span>
        </button>

        <button
          onClick={() => setCurrentTab("chat")}
          style={{
            background: "none",
            border: "none",
            color: currentTab === "chat" ? "#38bdf8" : "#64748b",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "2px",
            fontSize: "9px",
            fontWeight: 800,
            cursor: "pointer",
          }}
        >
          <Bot size={15} />
          <span>AI Agent</span>
        </button>
      </div>
    </div>
  );
};

// Backward-compatible alias
export const AetherApp = WayvoraApp;


// ─── EXAMÍNATE APP (GAMIFIED STEM & CURRICULUM ENGINE) ───────────────────────
export const ExaminateApp: React.FC<AppProps> = ({ onBack }) => {
  const [currentTab, setCurrentTab] = useState<"hub" | "quiz">("hub");
  const [selectedSubject, setSelectedSubject] = useState<"quantum" | "chem" | "math" | "genetics">("quantum");
  const [streak] = useState(14);
  const [xp, setXp] = useState(840);
  const [hearts, setHearts] = useState(5);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [quizStatus, setQuizStatus] = useState<"idle" | "correct" | "wrong">("idle");
  const [quizIndex, setQuizIndex] = useState(0);

  const subjects = {
    quantum: {
      name: "Quantum Mechanics",
      code: "PHYS-401",
      topic: "Wave-Particle Duality",
      mastery: "94%",
      color: "#10b981",
      icon: Atom,
      question: "According to the de Broglie hypothesis, what is the wavelength λ of a particle with momentum p?",
      options: [
        "λ = h / p",
        "λ = p / h",
        "λ = h · p",
        "λ = h / (2π · p)",
      ],
      correctIndex: 0,
      explanation: "λ = h/p relates particle momentum to wave characteristics via Planck's constant h.",
    },
    chem: {
      name: "Organic Chemistry",
      code: "CHEM-302",
      topic: "Chirality & Stereoisomers",
      mastery: "88%",
      color: "#38bdf8",
      icon: FlaskConical,
      question: "How many stereocenters are present in a molecule with 2 non-superimposable chiral carbons?",
      options: [
        "1 stereocenter",
        "2 stereocenters (2ⁿ = 4 max isomers)",
        "3 stereocenters",
        "0 stereocenters",
      ],
      correctIndex: 1,
      explanation: "Each chiral carbon constitutes a stereocenter, yielding up to 2² = 4 possible stereoisomers.",
    },
    math: {
      name: "Multivariable Calculus",
      code: "MATH-501",
      topic: "Divergence & Flux Integrals",
      mastery: "91%",
      color: "#f59e0b",
      icon: Calculator,
      question: "Which theorem equates the flux of a vector field across a closed surface to volume divergence?",
      options: [
        "Green's Theorem",
        "Stokes' Theorem",
        "Gauss's Divergence Theorem",
        "Cauchy-Schwarz Inequality",
      ],
      correctIndex: 2,
      explanation: "Gauss's Divergence Theorem states ∬_S (F · n) dS = ∭_V (∇ · F) dV.",
    },
    genetics: {
      name: "Molecular Genetics",
      code: "BIO-404",
      topic: "CRISPR-Cas9 Gene Editing",
      mastery: "86%",
      color: "#a855f7",
      icon: Dna,
      question: "What guides the Cas9 endonuclease to the target genomic cleavage sequence?",
      options: [
        "Single Guide RNA (sgRNA)",
        "DNA Polymerase III",
        "Transfer RNA (tRNA)",
        "Ribosomal Subunit 60S",
      ],
      correctIndex: 0,
      explanation: "A complementary sgRNA sequence pairs with the target genomic DNA, guiding Cas9 double-strand break.",
    },
  };

  const current = subjects[selectedSubject];

  const handleCheckAnswer = () => {
    if (selectedOption === null) return;
    if (selectedOption === current.correctIndex) {
      setQuizStatus("correct");
      setXp((prev) => prev + 40);
    } else {
      setQuizStatus("wrong");
      setHearts((prev) => Math.max(1, prev - 1));
    }
  };

  const handleNextQuestion = () => {
    setQuizStatus("idle");
    setSelectedOption(null);
    setQuizIndex((prev) => prev + 1);
  };

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        backgroundColor: "#070d18",
        color: "#ffffff",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        userSelect: "none",
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Inter Custom', 'SF Pro Display', sans-serif",
      }}
    >
      {/* ─── GAMIFIED TOP BAR ─── */}
      <div
        style={{
          background: "linear-gradient(180deg, rgba(11, 21, 38, 0.98) 0%, rgba(7, 13, 24, 0.95) 100%)",
          padding: "10px 14px 8px 14px",
          borderBottom: "1px solid rgba(16, 185, 129, 0.2)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          zIndex: 20,
        }}
      >
        <button
          onClick={onBack}
          style={{
            background: "rgba(255, 255, 255, 0.08)",
            border: "1px solid rgba(255, 255, 255, 0.15)",
            borderRadius: "10px",
            padding: "5px 10px",
            color: "#ffffff",
            fontSize: "11px",
            fontWeight: 700,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "3px",
          }}
        >
          <span>‹</span> Home
        </button>

        {/* Gamification Stats: Streak, XP, Hearts */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <div
            style={{
              background: "rgba(245, 158, 11, 0.15)",
              border: "1px solid rgba(245, 158, 11, 0.35)",
              borderRadius: "12px",
              padding: "3px 7px",
              display: "flex",
              alignItems: "center",
              gap: "3px",
              fontSize: "10px",
              fontWeight: 800,
              color: "#fbbf24",
            }}
          >
            <Flame size={12} color="#f59e0b" />
            <span>{streak}d</span>
          </div>

          <div
            style={{
              background: "rgba(16, 185, 129, 0.15)",
              border: "1px solid rgba(16, 185, 129, 0.35)",
              borderRadius: "12px",
              padding: "3px 7px",
              display: "flex",
              alignItems: "center",
              gap: "3px",
              fontSize: "10px",
              fontWeight: 800,
              color: "#34d399",
            }}
          >
            <Zap size={12} color="#10b981" />
            <span>{xp} XP</span>
          </div>

          <div
            style={{
              background: "rgba(239, 68, 68, 0.15)",
              border: "1px solid rgba(239, 68, 68, 0.35)",
              borderRadius: "12px",
              padding: "3px 7px",
              display: "flex",
              alignItems: "center",
              gap: "3px",
              fontSize: "10px",
              fontWeight: 800,
              color: "#f87171",
            }}
          >
            <Heart size={12} color="#ef4444" fill="#ef4444" />
            <span>{hearts}</span>
          </div>
        </div>
      </div>

      {/* ─── SUBJECT SELECTOR RAILS ─── */}
      <div
        style={{
          display: "flex",
          gap: "6px",
          padding: "8px 12px",
          background: "rgba(11, 21, 38, 0.6)",
          borderBottom: "1px solid rgba(255, 255, 255, 0.05)",
          overflowX: "auto",
        }}
      >
        {(["quantum", "chem", "math", "genetics"] as const).map((subKey) => {
          const isSelected = selectedSubject === subKey;
          const sub = subjects[subKey];
          const SubIcon = sub.icon;
          return (
            <button
              key={subKey}
              onClick={() => {
                setSelectedSubject(subKey);
                setQuizStatus("idle");
                setSelectedOption(null);
              }}
              style={{
                background: isSelected
                  ? `linear-gradient(135deg, ${sub.color}22 0%, ${sub.color}44 100%)`
                  : "rgba(255, 255, 255, 0.04)",
                border: isSelected ? `1px solid ${sub.color}` : "1px solid rgba(255, 255, 255, 0.08)",
                borderRadius: "14px",
                padding: "4px 9px",
                color: isSelected ? "#ffffff" : "#94a3b8",
                fontSize: "10px",
                fontWeight: isSelected ? 800 : 600,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "4px",
                whiteSpace: "nowrap",
                transition: "all 0.2s ease",
              }}
            >
              <SubIcon size={12} color={sub.color} />
              <span>{sub.name.split(" ")[0]}</span>
            </button>
          );
        })}
      </div>

      {/* ─── MAIN HUB CONTENT ─── */}
      <ScrollableContainer style={{ flex: 1, padding: "12px 12px 65px 12px" }}>
        {/* ── VIEW 1: HUB / MASTERY OVERVIEW ── */}
        {currentTab === "hub" && (
          <div>
            {/* Active Quest Card */}
            <div
              style={{
                background: "linear-gradient(145deg, rgba(16, 185, 129, 0.12) 0%, rgba(6, 182, 212, 0.08) 100%)",
                border: `1px solid ${current.color}55`,
                borderRadius: "18px",
                padding: "14px",
                boxShadow: `0 10px 25px ${current.color}15`,
                marginBottom: "12px",
                position: "relative",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                <span style={{ fontSize: "9.5px", fontWeight: 800, color: current.color, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                  Active STEM Mastery
                </span>
                <span
                  style={{
                    background: `${current.color}22`,
                    border: `1px solid ${current.color}44`,
                    borderRadius: "10px",
                    padding: "2px 7px",
                    fontSize: "9px",
                    fontWeight: 800,
                    color: current.color,
                  }}
                >
                  {current.mastery} Mastered
                </span>
              </div>

              <div style={{ fontSize: "16px", fontWeight: 900, color: "#ffffff", marginBottom: "2px" }}>
                {current.name}
              </div>
              <div style={{ fontSize: "11px", color: "#cbd5e1", marginBottom: "12px" }}>
                Topic: {current.topic}
              </div>

              {/* Progress bar */}
              <div style={{ width: "100%", height: "6px", backgroundColor: "rgba(255, 255, 255, 0.1)", borderRadius: "3px", overflow: "hidden", marginBottom: "12px" }}>
                <div
                  style={{
                    width: current.mastery,
                    height: "100%",
                    background: `linear-gradient(90deg, ${current.color} 0%, #38bdf8 100%)`,
                    borderRadius: "3px",
                  }}
                />
              </div>

              <button
                onClick={() => setCurrentTab("quiz")}
                style={{
                  width: "100%",
                  background: `linear-gradient(135deg, ${current.color} 0%, #059669 100%)`,
                  border: "none",
                  borderRadius: "12px",
                  padding: "10px",
                  color: "#ffffff",
                  fontSize: "11.5px",
                  fontWeight: 800,
                  letterSpacing: "0.04em",
                  cursor: "pointer",
                  boxShadow: `0 6px 18px ${current.color}40`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                }}
              >
                <Zap size={14} /> Start Adaptive Drill (+40 XP)
              </button>
            </div>

            {/* Curricula Standards Card */}
            <div
              style={{
                background: "rgba(15, 23, 42, 0.85)",
                border: "1px solid rgba(255, 255, 255, 0.08)",
                borderRadius: "16px",
                padding: "12px",
                marginBottom: "12px",
              }}
            >
              <div style={{ fontSize: "11.5px", fontWeight: 800, color: "#ffffff", marginBottom: "10px" }}>
                Target Examination Standards
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "rgba(255, 255, 255, 0.03)", padding: "8px 10px", borderRadius: "10px" }}>
                  <div>
                    <div style={{ fontSize: "11px", fontWeight: 700, color: "#ffffff" }}>Cambridge CIE A-Levels</div>
                    <div style={{ fontSize: "9px", color: "#94a3b8" }}>Paper 4 & 5 Exam Drills</div>
                  </div>
                  <span style={{ fontSize: "11px", fontWeight: 800, color: "#10b981" }}>94%</span>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "rgba(255, 255, 255, 0.03)", padding: "8px 10px", borderRadius: "10px" }}>
                  <div>
                    <div style={{ fontSize: "11px", fontWeight: 700, color: "#ffffff" }}>International Baccalaureate (IB)</div>
                    <div style={{ fontSize: "9px", color: "#94a3b8" }}>Higher Level (HL) Core</div>
                  </div>
                  <span style={{ fontSize: "11px", fontWeight: 800, color: "#38bdf8" }}>89%</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── VIEW 2: ADAPTIVE STEM QUIZ DRILL ── */}
        {currentTab === "quiz" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
              <span style={{ fontSize: "10px", fontWeight: 800, color: current.color }}>
                {current.name.toUpperCase()} · DRILL #{quizIndex + 1}
              </span>
              <span style={{ fontSize: "9.5px", color: "#94a3b8" }}>+40 XP</span>
            </div>

            {/* Question Card */}
            <div
              style={{
                background: "linear-gradient(145deg, rgba(15, 23, 42, 0.95) 0%, rgba(9, 14, 26, 0.98) 100%)",
                border: "1px solid rgba(56, 189, 248, 0.25)",
                borderRadius: "16px",
                padding: "14px",
                marginBottom: "12px",
                boxShadow: "0 8px 24px rgba(0, 0, 0, 0.4)",
              }}
            >
              <div style={{ fontSize: "12px", fontWeight: 800, color: "#ffffff", lineHeight: 1.5 }}>
                {current.question}
              </div>
            </div>

            {/* 4 Interactive Option Cards */}
            <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "14px" }}>
              {current.options.map((opt, idx) => {
                const isSelected = selectedOption === idx;
                let optBorder = "1px solid rgba(255, 255, 255, 0.1)";
                let optBg = "rgba(15, 23, 42, 0.7)";

                if (isSelected) {
                  optBorder = `1px solid ${current.color}`;
                  optBg = `${current.color}18`;
                }

                if (quizStatus !== "idle" && idx === current.correctIndex) {
                  optBorder = "1px solid #10b981";
                  optBg = "rgba(16, 185, 129, 0.2)";
                } else if (quizStatus === "wrong" && isSelected) {
                  optBorder = "1px solid #ef4444";
                  optBg = "rgba(239, 68, 68, 0.2)";
                }

                return (
                  <div
                    key={idx}
                    onClick={() => {
                      if (quizStatus === "idle") setSelectedOption(idx);
                    }}
                    style={{
                      background: optBg,
                      border: optBorder,
                      borderRadius: "12px",
                      padding: "10px 12px",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      transition: "all 0.2s ease",
                    }}
                  >
                    <div
                      style={{
                        width: "20px",
                        height: "20px",
                        borderRadius: "50%",
                        border: isSelected ? `2px solid ${current.color}` : "1px solid rgba(255, 255, 255, 0.3)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "9.5px",
                        fontWeight: 800,
                        color: isSelected ? current.color : "#94a3b8",
                      }}
                    >
                      {String.fromCharCode(65 + idx)}
                    </div>
                    <div style={{ fontSize: "11px", color: "#ffffff", fontWeight: isSelected ? 700 : 500 }}>
                      {opt}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Feedback & Explanation Card */}
            {quizStatus !== "idle" && (
              <div
                style={{
                  background: quizStatus === "correct" ? "rgba(16, 185, 129, 0.15)" : "rgba(239, 68, 68, 0.15)",
                  border: quizStatus === "correct" ? "1px solid #10b981" : "1px solid #ef4444",
                  borderRadius: "12px",
                  padding: "10px 12px",
                  marginBottom: "12px",
                }}
              >
                <div style={{ fontSize: "11.5px", fontWeight: 800, color: quizStatus === "correct" ? "#34d399" : "#f87171", marginBottom: "3px" }}>
                  {quizStatus === "correct" ? "✨ Correct! +40 XP" : "⚠️ Incorrect (-1 Heart)"}
                </div>
                <div style={{ fontSize: "9.5px", color: "#cbd5e1", lineHeight: 1.4 }}>
                  {current.explanation}
                </div>
              </div>
            )}

            {/* Check / Next Action Button */}
            {quizStatus === "idle" ? (
              <button
                onClick={handleCheckAnswer}
                disabled={selectedOption === null}
                style={{
                  width: "100%",
                  background: selectedOption !== null ? "linear-gradient(135deg, #10b981 0%, #059669 100%)" : "rgba(255, 255, 255, 0.08)",
                  border: "none",
                  borderRadius: "12px",
                  padding: "11px",
                  color: "#ffffff",
                  fontSize: "11.5px",
                  fontWeight: 800,
                  cursor: selectedOption !== null ? "pointer" : "default",
                  opacity: selectedOption !== null ? 1 : 0.5,
                  boxShadow: selectedOption !== null ? "0 6px 18px rgba(16, 185, 129, 0.35)" : "none",
                }}
              >
                Check Answer
              </button>
            ) : (
              <button
                onClick={handleNextQuestion}
                style={{
                  width: "100%",
                  background: "linear-gradient(135deg, #0284c7 0%, #2563eb 100%)",
                  border: "none",
                  borderRadius: "12px",
                  padding: "11px",
                  color: "#ffffff",
                  fontSize: "11.5px",
                  fontWeight: 800,
                  cursor: "pointer",
                  boxShadow: "0 6px 18px rgba(2, 132, 199, 0.35)",
                }}
              >
                Next STEM Drill →
              </button>
            )}
          </div>
        )}
      </ScrollableContainer>

      {/* ─── BOTTOM DOCK ─── */}
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: "52px",
          background: "rgba(7, 13, 24, 0.96)",
          backdropFilter: "blur(20px)",
          WebkitBackdropFilter: "blur(20px)",
          borderTop: "1px solid rgba(16, 185, 129, 0.2)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-around",
          padding: "0 8px",
          zIndex: 30,
        }}
      >
        <button
          onClick={() => setCurrentTab("hub")}
          style={{
            background: "none",
            border: "none",
            color: currentTab === "hub" ? "#10b981" : "#64748b",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "2px",
            fontSize: "9px",
            fontWeight: 800,
            cursor: "pointer",
          }}
        >
          <Target size={15} />
          <span>Hub</span>
        </button>

        <button
          onClick={() => setCurrentTab("quiz")}
          style={{
            background: "none",
            border: "none",
            color: currentTab === "quiz" ? "#10b981" : "#64748b",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "2px",
            fontSize: "9px",
            fontWeight: 800,
            cursor: "pointer",
          }}
        >
          <Zap size={15} />
          <span>Drill</span>
        </button>
      </div>
    </div>
  );
};

// Backward-compatible alias
export const NeuralApp = ExaminateApp;


// ─── REBOOKD APP (SERVICE REMINDERS & REPEAT CLIENT RETENTION) ───────────────
export const RebookdApp: React.FC<AppProps> = ({ onBack }) => {
  const [currentTab, setCurrentTab] = useState<"dashboard" | "clients">("dashboard");
  const [selectedCategory, setSelectedCategory] = useState<"all" | "due" | "overdue">("all");
  const [sentNoticeId, setSentNoticeId] = useState<string | null>(null);

  const [clients, setClients] = useState([
    {
      id: "c1",
      name: "David Miller",
      property: "14 Oakfield Road, London",
      service: "Boiler Annual Service & Flue Check",
      price: "£160",
      daysLeft: 3,
      status: "DUE SOON",
      statusColor: "#fbbf24",
      phone: "+44 7822 194821",
    },
    {
      id: "c2",
      name: "Sarah Jenkins",
      property: "88 Highbury Crescent, London",
      service: "Gas Safety Certificate (CP12)",
      price: "£120",
      daysLeft: 8,
      status: "ON TRACK",
      statusColor: "#10b981",
      phone: "+44 7911 340912",
    },
    {
      id: "c3",
      name: "Michael Chang",
      property: "22 Kensington Park Road",
      service: "Heat Pump Efficiency Audit",
      price: "£240",
      daysLeft: -2,
      status: "OVERDUE",
      statusColor: "#ef4444",
      phone: "+44 7700 900243",
    },
    {
      id: "c4",
      name: "Emma Watson",
      property: "5 Chelsea Manor Street",
      service: "Central Heating Powerflush",
      price: "£450",
      daysLeft: 14,
      status: "ON TRACK",
      statusColor: "#10b981",
      phone: "+44 7933 812049",
    },
  ]);

  const handleSendWhatsApp = (id: string) => {
    setSentNoticeId(id);
    setTimeout(() => {
      setSentNoticeId(null);
    }, 2400);
  };

  const filteredClients = clients.filter((c) => {
    if (selectedCategory === "due") return c.status === "DUE SOON";
    if (selectedCategory === "overdue") return c.status === "OVERDUE";
    return true;
  });

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        backgroundColor: "#08090e",
        color: "#ffffff",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        userSelect: "none",
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Inter Custom', 'SF Pro Display', sans-serif",
      }}
    >
      {/* ─── TOP APP HEADER ─── */}
      <div
        style={{
          background: "linear-gradient(180deg, rgba(14, 16, 24, 0.98) 0%, rgba(8, 9, 14, 0.95) 100%)",
          padding: "10px 14px 8px 14px",
          borderBottom: "1px solid rgba(251, 191, 36, 0.2)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          zIndex: 20,
        }}
      >
        <button
          onClick={onBack}
          style={{
            background: "rgba(255, 255, 255, 0.08)",
            border: "1px solid rgba(255, 255, 255, 0.15)",
            borderRadius: "10px",
            padding: "5px 10px",
            color: "#ffffff",
            fontSize: "11px",
            fontWeight: 700,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "3px",
          }}
        >
          <span>‹</span> Home
        </button>

        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <div
            style={{
              width: "7px",
              height: "7px",
              borderRadius: "50%",
              backgroundColor: "#fbbf24",
              boxShadow: "0 0 8px #fbbf24",
            }}
          />
          <span style={{ fontSize: "11px", fontWeight: 800, letterSpacing: "0.08em", color: "#fbbf24" }}>
            REBOOKD CRM
          </span>
        </div>

        <div
          style={{
            background: "rgba(251, 191, 36, 0.15)",
            border: "1px solid rgba(251, 191, 36, 0.35)",
            borderRadius: "12px",
            padding: "4px 8px",
            fontSize: "10px",
            fontWeight: 800,
            color: "#fbbf24",
          }}
        >
          98.6% Retention
        </div>
      </div>

      {/* ─── MAIN CRM DASHBOARD ─── */}
      <ScrollableContainer style={{ flex: 1, padding: "12px 12px 65px 12px" }}>
        {/* Revenue Analytics Banner */}
        <div
          style={{
            background: "linear-gradient(145deg, rgba(28, 22, 12, 0.9) 0%, rgba(14, 16, 24, 0.98) 100%)",
            border: "1px solid rgba(251, 191, 36, 0.3)",
            borderRadius: "18px",
            padding: "14px",
            marginBottom: "12px",
            boxShadow: "0 10px 25px rgba(251, 191, 36, 0.1)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
            <span style={{ fontSize: "9.5px", fontWeight: 800, color: "#fbbf24", letterSpacing: "0.08em" }}>
              MONTHLY RECURRING REVENUE
            </span>
            <span style={{ fontSize: "10px", fontWeight: 800, color: "#22c55e" }}>
              +34% YoY ↑
            </span>
          </div>

          <div style={{ fontSize: "24px", fontWeight: 900, color: "#ffffff", letterSpacing: "-0.03em" }}>
            £14,280<span style={{ fontSize: "13px", fontWeight: 600, color: "#94a3b8" }}> / mo</span>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", marginTop: "12px" }}>
            <div style={{ background: "rgba(255, 255, 255, 0.04)", borderRadius: "10px", padding: "8px" }}>
              <div style={{ fontSize: "8.5px", color: "#94a3b8", fontWeight: 600 }}>ACTIVE CONTRACTS</div>
              <div style={{ fontSize: "13px", fontWeight: 800, color: "#ffffff" }}>148 Properties</div>
            </div>
            <div style={{ background: "rgba(255, 255, 255, 0.04)", borderRadius: "10px", padding: "8px" }}>
              <div style={{ fontSize: "8.5px", color: "#94a3b8", fontWeight: 600 }}>DUE THIS WEEK</div>
              <div style={{ fontSize: "13px", fontWeight: 800, color: "#fbbf24" }}>12 Rebookings</div>
            </div>
          </div>
        </div>

        {/* Pipeline Filter Tabs */}
        <div style={{ display: "flex", gap: "6px", marginBottom: "12px" }}>
          {(["all", "due", "overdue"] as const).map((cat) => {
            const isSelected = selectedCategory === cat;
            const label = cat === "all" ? "All (148)" : cat === "due" ? "Due in 7d (12)" : "Overdue (3)";
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                style={{
                  flex: 1,
                  background: isSelected ? "#fbbf24" : "rgba(255, 255, 255, 0.05)",
                  border: isSelected ? "none" : "1px solid rgba(255, 255, 255, 0.08)",
                  borderRadius: "10px",
                  padding: "6px",
                  color: isSelected ? "#000000" : "#ffffff",
                  fontSize: "10px",
                  fontWeight: 800,
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                }}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Client Pipeline Cards */}
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {filteredClients.map((client) => {
            const isSent = sentNoticeId === client.id;
            return (
              <div
                key={client.id}
                style={{
                  background: "rgba(16, 18, 28, 0.85)",
                  border: "1px solid rgba(255, 255, 255, 0.08)",
                  borderRadius: "14px",
                  padding: "12px",
                  position: "relative",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "4px" }}>
                  <div>
                    <div style={{ fontSize: "12.5px", fontWeight: 800, color: "#ffffff" }}>{client.name}</div>
                    <div style={{ fontSize: "9px", color: "#94a3b8" }}>{client.property}</div>
                  </div>
                  <span
                    style={{
                      background: `${client.statusColor}22`,
                      border: `1px solid ${client.statusColor}55`,
                      borderRadius: "8px",
                      padding: "2px 6px",
                      fontSize: "8.5px",
                      fontWeight: 800,
                      color: client.statusColor,
                    }}
                  >
                    {client.status}
                  </span>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "8px 0 10px 0" }}>
                  <span style={{ fontSize: "10px", color: "#e2e8f0" }}>{client.service}</span>
                  <span style={{ fontSize: "11.5px", fontWeight: 800, color: "#fbbf24" }}>{client.price}</span>
                </div>

                {/* 1-Tap Automated WhatsApp Dispatcher */}
                <button
                  onClick={() => handleSendWhatsApp(client.id)}
                  style={{
                    width: "100%",
                    background: isSent
                      ? "linear-gradient(135deg, #15803d 0%, #22c55e 100%)"
                      : "linear-gradient(135deg, #25d366 0%, #128c7e 100%)",
                    border: "none",
                    borderRadius: "10px",
                    padding: "7px 10px",
                    color: "#ffffff",
                    fontSize: "10.5px",
                    fontWeight: 800,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px",
                    boxShadow: "0 4px 12px rgba(37, 211, 102, 0.3)",
                    transition: "all 0.2s ease",
                  }}
                >
                  {isSent ? (
                    <>
                      <Check size={13} /> Notice Sent via WhatsApp!
                    </>
                  ) : (
                    <>
                      <MessageCircle size={13} /> Dispatch WhatsApp Reminder →
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </ScrollableContainer>

      {/* ─── BOTTOM APP DOCK ─── */}
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: "52px",
          background: "rgba(8, 9, 14, 0.96)",
          backdropFilter: "blur(20px)",
          WebkitBackdropFilter: "blur(20px)",
          borderTop: "1px solid rgba(251, 191, 36, 0.2)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-around",
          padding: "0 8px",
          zIndex: 30,
        }}
      >
        <button
          onClick={() => setCurrentTab("dashboard")}
          style={{
            background: "none",
            border: "none",
            color: currentTab === "dashboard" ? "#fbbf24" : "#64748b",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "2px",
            fontSize: "9px",
            fontWeight: 800,
            cursor: "pointer",
          }}
        >
          <TrendingUp size={15} />
          <span>Revenue</span>
        </button>

        <button
          onClick={() => setCurrentTab("clients")}
          style={{
            background: "none",
            border: "none",
            color: currentTab === "clients" ? "#fbbf24" : "#64748b",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "2px",
            fontSize: "9px",
            fontWeight: 800,
            cursor: "pointer",
          }}
        >
          <Users size={15} />
          <span>Clients</span>
        </button>
      </div>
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



