"use client";

import { useEffect, useState, useRef } from "react";
import gsap from "gsap";
import ScrollTrigger from "gsap/dist/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

interface SectionItem {
  id: string;
  name: string;
  num: string;
}

const SECTIONS: SectionItem[] = [
  { id: "hero", name: "HERO", num: "01" },
  { id: "works", name: "WORKS", num: "02" },
  { id: "apps", name: "APPS", num: "03" },
  { id: "algorithms", name: "ALGO", num: "04" },
  { id: "team", name: "FOUNDERS", num: "05" },
  { id: "footer", name: "CONTACT", num: "06" },
];

export default function ScrollTimelineBar() {
  const [activeSectionId, setActiveSectionId] = useState<string>("hero");
  const [isDark, setIsDark] = useState<boolean>(false);
  const [inFooter, setInFooter] = useState<boolean>(false);
  const [atBottom, setAtBottom] = useState<boolean>(false);
  const [mounted, setMounted] = useState<boolean>(false);
  const [visible, setVisible] = useState<boolean>(false);

  // Direct DOM refs for 60/120 FPS sub-pixel updates without React state lag
  const desktopFillRef = useRef<HTMLDivElement>(null);
  const mobileFillRef = useRef<HTMLDivElement>(null);
  const desktopPercentRef = useRef<HTMLDivElement>(null);
  const mobileLabelRef = useRef<HTMLSpanElement>(null);
  const mobilePercentRef = useRef<HTMLSpanElement>(null);

  const inFooterRef = useRef<boolean>(false);
  const atBottomRef = useRef<boolean>(false);
  const activeSectionRef = useRef<string>("hero");
  const rangesRef = useRef<{ id: string; start: number; end: number }[]>([]);

  useEffect(() => {
    setMounted(true);

    const handleDarkProgress = (e: Event) => {
      const p = (e as CustomEvent).detail;
      setIsDark(p > 0.05);
    };

    const handleInFooter = (e: Event) => {
      const isFoot = Boolean((e as CustomEvent).detail);
      inFooterRef.current = isFoot;
      setInFooter(isFoot);
      if (isFoot) {
        setIsDark(false);
        activeSectionRef.current = "footer";
        setActiveSectionId("footer");
      }
    };

    const handleLoaderComplete = () => {
      setVisible(true);
      ScrollTrigger.refresh();
      updateRanges();
    };

    const updateRanges = () => {
      const allTriggers = ScrollTrigger.getAll();
      const maxScroll = ScrollTrigger.maxScroll(window);
      const vh = window.innerHeight;

      // Find triggers for each section
      const getTriggerFor = (id: string) => {
        const el = document.getElementById(id);
        if (!el) return null;
        return allTriggers.find(
          (t) => t.trigger === el || (t.vars && t.vars.trigger === el),
        );
      };

      const heroSt = getTriggerFor("hero");
      const worksSt = getTriggerFor("works");
      const appsSt = getTriggerFor("apps");
      const algoSt = getTriggerFor("algorithms");
      const teamSt = getTriggerFor("team");
      const isMobile =
        typeof window !== "undefined"
          ? window.innerWidth < 768 ||
            window.matchMedia("(pointer: coarse)").matches
          : false;

      const heroEnd = worksSt ? worksSt.start : (heroSt ? heroSt.end : vh * 1.5);
      const worksEnd = appsSt ? appsSt.start : (worksSt ? worksSt.end : heroEnd + vh * 5);
      const appsEnd = algoSt ? algoSt.start : (appsSt ? appsSt.end : worksEnd + vh * 8);
      const algoEnd = teamSt ? teamSt.start : (algoSt ? algoSt.end : appsEnd + vh * 6);
      const teamEnd = teamSt ? teamSt.end : algoEnd + vh * 4;
      const footerDisintegrateEnd = teamEnd + (isMobile ? vh * 0.45 : vh * 0.75);

      rangesRef.current = [
        { id: "hero", start: 0, end: heroEnd },
        { id: "works", start: heroEnd, end: worksEnd },
        { id: "apps", start: worksEnd, end: appsEnd },
        { id: "algorithms", start: appsEnd, end: algoEnd },
        { id: "team", start: algoEnd, end: teamEnd },
        { id: "footer", start: teamEnd, end: Math.max(footerDisintegrateEnd, maxScroll) },
      ];
    };

    window.addEventListener("dark-progress", handleDarkProgress);
    window.addEventListener("in-footer", handleInFooter);
    window.addEventListener("loader-complete", handleLoaderComplete);

    const fallbackTimer = setTimeout(() => {
      setVisible(true);
      ScrollTrigger.refresh();
      updateRanges();
    }, 3200);

    return () => {
      window.removeEventListener("dark-progress", handleDarkProgress);
      window.removeEventListener("in-footer", handleInFooter);
      window.removeEventListener("loader-complete", handleLoaderComplete);
      clearTimeout(fallbackTimer);
    };
  }, []);

  useEffect(() => {
    if (!mounted) return;

    // High-performance per-frame update loop hooked to gsap.ticker
    const onTick = () => {
      const scrollY =
        (window as any).lenis?.scroll ??
        window.scrollY ??
        window.pageYOffset ??
        0;

      const totalSections = SECTIONS.length;
      let matchedIdx = 0;
      let secProgress = 0;

      const ranges = rangesRef.current;
      if (ranges && ranges.length === totalSections) {
        // Find current section by scroll range
        for (let i = 0; i < ranges.length; i++) {
          const r = ranges[i];
          if (scrollY >= r.start && (scrollY < r.end || i === ranges.length - 1)) {
            matchedIdx = i;
            const span = Math.max(1, r.end - r.start);
            secProgress = Math.min(1.0, Math.max(0.0, (scrollY - r.start) / span));
            break;
          }
        }
      } else {
        // Fallback before ScrollTriggers finish indexing
        const totalDocHeight = document.documentElement.scrollHeight;
        const viewHeight = window.innerHeight;
        const maxScroll = Math.max(1, totalDocHeight - viewHeight);
        const rawP = Math.min(1, Math.max(0, scrollY / maxScroll));
        matchedIdx = Math.min(totalSections - 1, Math.floor(rawP * totalSections));
        secProgress = (rawP * totalSections) - matchedIdx;
      }

      // Section-normalized progress: Dot i is at (i / (N-1)), and inside section i the line travels toward Dot i+1!
      const normalizedProgress = Math.min(
        1.0,
        Math.max(0.0, (matchedIdx + secProgress) / (totalSections - 1)),
      );
      const percentageInt = Math.round(normalizedProgress * 100);

      // 1. Update Desktop Vertical Fill Bar
      if (desktopFillRef.current) {
        desktopFillRef.current.style.height = `${normalizedProgress * 100}%`;
      }
      if (desktopPercentRef.current) {
        desktopPercentRef.current.textContent = `${percentageInt}%`;
      }

      // 2. Update Mobile Horizontal Fill Bar & Percentage
      if (mobileFillRef.current) {
        mobileFillRef.current.style.width = `${normalizedProgress * 100}%`;
      }
      if (mobilePercentRef.current) {
        mobilePercentRef.current.textContent = `${percentageInt}%`;
      }

      // 3. Update Active Section State
      const currentActive = SECTIONS[matchedIdx].id;
      if (currentActive !== activeSectionRef.current) {
        activeSectionRef.current = currentActive;
        setActiveSectionId(currentActive);

        const secObj = SECTIONS[matchedIdx];
        if (mobileLabelRef.current && secObj) {
          mobileLabelRef.current.textContent = `${secObj.num} ${secObj.name}`;
        }
      }

      // 4. Update Bottom & Footer Detection
      const totalDocHeight = document.documentElement.scrollHeight;
      const viewHeight = window.innerHeight;
      const maxScroll = Math.max(1, totalDocHeight - viewHeight);
      const isNearBottom =
        inFooterRef.current ||
        (maxScroll > 100 && scrollY >= maxScroll - 40);

      if (isNearBottom !== atBottomRef.current) {
        atBottomRef.current = isNearBottom;
        setAtBottom(isNearBottom);
      }
    };

    gsap.ticker.add(onTick);
    window.addEventListener("scroll", onTick, { passive: true });

    return () => {
      gsap.ticker.remove(onTick);
      window.removeEventListener("scroll", onTick);
    };
  }, [mounted]);

  const isTimelineVisible =
    mounted &&
    visible &&
    !inFooter &&
    !atBottom;
  const isDarkMode = isDark;

  // Dynamic contrast colors
  const trackColor = isDarkMode
    ? "rgba(255, 255, 255, 0.16)"
    : "rgba(10, 10, 12, 0.16)";
  const fillColor = isDarkMode ? "#ffffff" : "#0a0a0c";
  const inactiveDotBg = isDarkMode ? "#050508" : "#ffffff";
  const inactiveDotBorder = isDarkMode
    ? "rgba(255, 255, 255, 0.35)"
    : "rgba(10, 10, 12, 0.35)";
  const labelBg = isDarkMode
    ? "rgba(15, 15, 20, 0.88)"
    : "rgba(255, 255, 255, 0.92)";
  const labelBorder = isDarkMode
    ? "1px solid rgba(255, 255, 255, 0.2)"
    : "1px solid rgba(10, 10, 12, 0.18)";
  const labelTextColor = isDarkMode ? "#ffffff" : "#0a0a0c";

  // Mobile container styling
  const mobileContainerBg = isDarkMode
    ? "rgba(255, 255, 255, 0.08)"
    : "rgba(0, 0, 0, 0.06)";
  const mobileContainerBorder = isDarkMode
    ? "1px solid rgba(255, 255, 255, 0.16)"
    : "1px solid rgba(0, 0, 0, 0.12)";

  const activeSecObj =
    SECTIONS.find((s) => s.id === activeSectionId) || SECTIONS[0];

  return (
    <>
      {/* ─────────────────────────────────────────────────────────────
          1. DESKTOP VIEW: Vertical Timeline Bar on Right Edge
      ───────────────────────────────────────────────────────────── */}
      <aside
        aria-label="Scroll Progress Timeline"
        className="timeline-desktop-container"
        style={{
          position: "fixed",
          right: "2rem",
          top: "50%",
          transform: isTimelineVisible
            ? "translateY(-50%)"
            : "translateY(-50%) scale(0.85)",
          zIndex: 1000,
          opacity: isTimelineVisible ? 1 : 0,
          pointerEvents: "none", // Strictly non-interactable per user request
          transition:
            "opacity 0.45s cubic-bezier(0.16, 1, 0.3, 1), transform 0.45s cubic-bezier(0.16, 1, 0.3, 1)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          userSelect: "none",
        }}
      >
        <div
          style={{
            position: "relative",
            width: "24px",
            height: "240px",
            display: "flex",
            justifyContent: "center",
          }}
        >
          {/* Vertical Track Line */}
          <div
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              width: "2px",
              background: trackColor,
              borderRadius: "2px",
              transition: "background 0.35s ease",
            }}
          />

          {/* Real-time Section-Synchronized Progress Fill */}
          <div
            ref={desktopFillRef}
            style={{
              position: "absolute",
              top: 0,
              width: "2px",
              height: "0%",
              background: fillColor,
              borderRadius: "2px",
              boxShadow: isDarkMode
                ? "0 0 10px rgba(255, 255, 255, 0.85)"
                : "0 0 8px rgba(10, 10, 12, 0.5)",
              willChange: "height",
              transition: "background 0.35s ease",
            }}
          />

          {/* Section Milestone Dots & Floating Active Label */}
          {SECTIONS.map((sec, idx) => {
            const isActive = sec.id === activeSectionId;
            const topPercent = (idx / (SECTIONS.length - 1)) * 100;

            return (
              <div
                key={sec.id}
                style={{
                  position: "absolute",
                  top: `${topPercent}%`,
                  transform: "translateY(-50%)",
                  width: "24px",
                  height: "24px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {/* Milestone Dot */}
                <div
                  style={{
                    width: isActive ? "10px" : "6px",
                    height: isActive ? "10px" : "6px",
                    borderRadius: "50%",
                    backgroundColor: isActive ? fillColor : inactiveDotBg,
                    border: isActive
                      ? `2px solid ${fillColor}`
                      : `1.5px solid ${inactiveDotBorder}`,
                    boxShadow: isActive
                      ? isDarkMode
                        ? "0 0 14px rgba(255, 255, 255, 0.95), 0 0 0 3px rgba(255, 255, 255, 0.25)"
                        : "0 0 12px rgba(10, 10, 12, 0.7), 0 0 0 3px rgba(10, 10, 12, 0.2)"
                      : "none",
                    transition: "all 0.3s cubic-bezier(0.16, 1, 0.3, 1)",
                  }}
                />

                {/* Floating Active Section Label Pill */}
                {isActive && (
                  <div
                    style={{
                      position: "absolute",
                      right: "26px",
                      background: labelBg,
                      border: labelBorder,
                      borderRadius: "100px",
                      padding: "4px 10px",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      color: labelTextColor,
                      boxShadow: isDarkMode
                        ? "0 4px 20px rgba(0, 0, 0, 0.7)"
                        : "0 4px 20px rgba(0, 0, 0, 0.15)",
                      backdropFilter: "blur(12px)",
                      WebkitBackdropFilter: "blur(12px)",
                      whiteSpace: "nowrap",
                      animation: "fadeInLabel 0.25s ease-out forwards",
                    }}
                  >
                    <span
                      style={{
                        fontSize: "0.62rem",
                        fontWeight: 800,
                        letterSpacing: "0.14em",
                        opacity: 0.6,
                        fontFamily: "'Inter Custom', -apple-system, sans-serif",
                      }}
                    >
                      {sec.num}
                    </span>
                    <span
                      style={{
                        fontSize: "0.68rem",
                        fontWeight: 800,
                        letterSpacing: "0.16em",
                        textTransform: "uppercase",
                        fontFamily: "'Inter Custom', -apple-system, sans-serif",
                      }}
                    >
                      {sec.name}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Live Scroll Percentage Readout */}
        <div
          ref={desktopPercentRef}
          style={{
            marginTop: "14px",
            fontSize: "0.65rem",
            fontWeight: 800,
            letterSpacing: "0.14em",
            color: fillColor,
            opacity: 0.8,
            fontFamily: "'Inter Custom', monospace, sans-serif",
            transition: "color 0.35s ease",
          }}
        >
          0%
        </div>
      </aside>

      {/* ─────────────────────────────────────────────────────────────
          2. MOBILE VIEW: Horizontal Prominent Bar Between E Logo & Contact Button
      ───────────────────────────────────────────────────────────── */}
      <header
        aria-label="Mobile Scroll Timeline Navigation"
        className="timeline-mobile-container"
        style={{
          position: "fixed",
          top: "1.5rem",
          left: "calc(4vw + 52px)",
          right: "calc(4vw + 52px)",
          height: "42px",
          zIndex: 1000,
          opacity: isTimelineVisible ? 1 : 0,
          transform: isTimelineVisible ? "translateY(0)" : "translateY(-14px)",
          pointerEvents: "none", // Non-interactable per user request
          transition:
            "opacity 0.45s cubic-bezier(0.16, 1, 0.3, 1), transform 0.45s cubic-bezier(0.16, 1, 0.3, 1)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          userSelect: "none",
        }}
      >
        {/* Sleek Minimalist Glass Capsule */}
        <div
          style={{
            position: "relative",
            width: "100%",
            height: "100%",
            background: mobileContainerBg,
            border: mobileContainerBorder,
            borderRadius: "30px",
            backdropFilter: "blur(16px)",
            WebkitBackdropFilter: "blur(16px)",
            padding: "0 14px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            overflow: "hidden",
            boxShadow: isDarkMode
              ? "0 8px 25px rgba(0, 0, 0, 0.45)"
              : "0 8px 25px rgba(0, 0, 0, 0.08)",
            transition:
              "background 0.35s ease, border-color 0.35s ease, box-shadow 0.35s ease",
          }}
        >
          {/* Section Indicator: Micro Status Dot + Section Name */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              minWidth: 0,
              flexShrink: 1,
            }}
          >
            {/* Active Section Pulse Dot */}
            <span
              style={{
                width: "6px",
                height: "6px",
                borderRadius: "50%",
                backgroundColor: fillColor,
                boxShadow: isDarkMode
                  ? "0 0 8px rgba(255, 255, 255, 0.9)"
                  : "0 0 6px rgba(10, 10, 12, 0.6)",
                flexShrink: 0,
                transition: "background-color 0.35s ease, box-shadow 0.35s ease",
              }}
            />

            <span
              ref={mobileLabelRef}
              style={{
                fontSize: "0.68rem",
                fontWeight: 800,
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                color: fillColor,
                fontFamily: "'Inter Custom', -apple-system, sans-serif",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
                transition: "color 0.35s ease",
              }}
            >
              {activeSecObj.num} {activeSecObj.name}
            </span>
          </div>

          {/* Live Scroll Percentage Readout */}
          <span
            ref={mobilePercentRef}
            style={{
              fontSize: "0.66rem",
              fontWeight: 800,
              letterSpacing: "0.1em",
              color: fillColor,
              opacity: 0.8,
              fontFamily: "'Inter Custom', monospace, sans-serif",
              whiteSpace: "nowrap",
              flexShrink: 0,
              paddingLeft: "6px",
              transition: "color 0.35s ease",
            }}
          >
            0%
          </span>

          {/* Integrated Hairline Progress Indicator at the bottom edge */}
          <div
            style={{
              position: "absolute",
              bottom: 0,
              left: 0,
              right: 0,
              height: "2px",
              background: trackColor,
            }}
          >
            <div
              ref={mobileFillRef}
              style={{
                height: "100%",
                width: "0%",
                background: fillColor,
                boxShadow: isDarkMode
                  ? "0 0 10px rgba(255, 255, 255, 0.95)"
                  : "0 0 8px rgba(10, 10, 12, 0.6)",
                willChange: "width",
                transition: "background 0.35s ease",
              }}
            />
          </div>
        </div>
      </header>

      <style jsx global>{`
        @keyframes fadeInLabel {
          from {
            opacity: 0;
            transform: translateX(8px) scale(0.95);
          }
          to {
            opacity: 1;
            transform: translateX(0) scale(1);
          }
        }

        /* Desktop: Show vertical on right, hide mobile top bar */
        @media (min-width: 769px) {
          .timeline-desktop-container {
            display: flex !important;
          }
          .timeline-mobile-container {
            display: none !important;
          }
        }

        /* Mobile: Show horizontal at top between buttons, hide vertical on right */
        @media (max-width: 768px) {
          .timeline-desktop-container {
            display: none !important;
          }
          .timeline-mobile-container {
            display: flex !important;
          }
        }
      `}</style>
    </>
  );
}
