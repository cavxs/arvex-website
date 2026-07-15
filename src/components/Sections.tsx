"use client";
import { useRef, useEffect, useState, useCallback } from "react";
import gsap from "gsap";
import ScrollTrigger from "gsap/dist/ScrollTrigger";
import { SITE_CONFIG } from "@/config/site";

gsap.registerPlugin(ScrollTrigger);

export const Hero = ({
  bgWebsiteRef,
}: {
  bgWebsiteRef: React.RefObject<HTMLDivElement | null>;
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const buildDreamRef = useRef<HTMLSpanElement>(null);
  const reelSlotRef = useRef<HTMLSpanElement>(null);
  const reelListRef = useRef<HTMLSpanElement>(null);
  const wordItemsRef = useRef<(HTMLSpanElement | null)[]>([]);

  const baseWords = SITE_CONFIG.hero.baseWords;
  const finalWordLower = SITE_CONFIG.hero.finalWord.toLowerCase();

  // Repeating words to create the spinning reel effect, ending with finalWord
  const words: string[] = [];
  for (let i = 0; i < 5; i++) words.push(...baseWords);
  words.push(finalWordLower);

  const itemH = 1.2; // em

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const ctx = gsap.context(() => {
      // Safe entry animation
      gsap.set(rowRef.current, { y: 60, opacity: 0 });
      gsap.to(rowRef.current, {
        y: 0,
        opacity: 1,
        duration: 1.2,
        ease: "power4.out",
        delay: 3.2,
      });

      const total = words.length;
      const lastIdx = total - 1;
      const endY = -((total - 1) / total) * 100;

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: `+=${SITE_CONFIG.hero.pinDurationPercent}%`,
          scrub: true,
          pin: true,
          anticipatePin: 1,
        },
      });

      const spinRatio = SITE_CONFIG.hero.spinDurationRatio;
      const zoomDuration = 0.95 - spinRatio;
      const swapTime = 0.95;

      // ── Phase 1 (0 → spinRatio): spin through all words ──
      tl.to(
        reelListRef.current,
        {
          yPercent: endY,
          ease: "none",
          duration: spinRatio,
        },
        0,
      );

      // Flash each word on/off as it flies by
      words.forEach((_, i) => {
        const el = wordItemsRef.current[i];
        if (!el) return;
        gsap.set(el, { opacity: i === 0 ? 1 : 0.15 });
        const pos = (i / total) * spinRatio;
        const next = ((i + 1) / total) * spinRatio;
        if (i > 0) tl.to(el, { opacity: 1, duration: 0.001 }, pos);
        if (i < total - 1) tl.to(el, { opacity: 0.15, duration: 0.001 }, next);
      });

      // ── Phase 2 (spinRatio → swapTime): zoom into last word ──
      const websiteEl = wordItemsRef.current[lastIdx];

      // Fade all reel words except the last one
      words.forEach((_, i) => {
        if (i < lastIdx) {
          const el = wordItemsRef.current[i];
          if (el) tl.to(el, { opacity: 0, duration: 0.1 }, spinRatio);
        }
      });

      if (websiteEl) {
        // Animate websiteEl directly to its final zoomed state
        tl.to(
          websiteEl,
          {
            scale: 5,
            duration: zoomDuration,
            ease: "power2.in",
            x: () => {
              if (!websiteEl || !reelSlotRef.current || !sectionRef.current)
                return 0;
              const rect = reelSlotRef.current.getBoundingClientRect();
              const secRect = sectionRef.current.getBoundingClientRect();
              const viewW = window.innerWidth;
              const slotCenterX = rect.left + rect.width / 2 - secRect.left;
              return viewW / 2 - slotCenterX;
            },
            y: () => {
              if (!websiteEl || !reelSlotRef.current || !sectionRef.current)
                return 0;
              const rect = reelSlotRef.current.getBoundingClientRect();
              const secRect = sectionRef.current.getBoundingClientRect();
              const viewH = window.innerHeight;
              const slotCenterY = rect.top + rect.height / 2 - secRect.top;
              return viewH * 0.35 - slotCenterY;
            },
          },
          spinRatio,
        );

        // Simulate camera zoom for "Build your dream" by scaling and translating it
        tl.to(
          buildDreamRef.current,
          {
            scale: 5,
            duration: zoomDuration,
            ease: "power2.in",
            x: () => {
              if (
                !buildDreamRef.current ||
                !reelSlotRef.current ||
                !sectionRef.current
              )
                return 0;
              const webRect = reelSlotRef.current.getBoundingClientRect();
              const buildRect = buildDreamRef.current.getBoundingClientRect();
              const secRect = sectionRef.current.getBoundingClientRect();

              const webCenterX =
                webRect.left + webRect.width / 2 - secRect.left;
              const buildCenterX =
                buildRect.left + buildRect.width / 2 - secRect.left;

              const initialDist = buildCenterX - webCenterX;
              const targetDist = initialDist * 5;

              const finalWebCenterX = window.innerWidth / 2;
              const finalBuildCenterX = finalWebCenterX + targetDist;

              return finalBuildCenterX - buildCenterX;
            },
            y: () => {
              if (
                !buildDreamRef.current ||
                !reelSlotRef.current ||
                !sectionRef.current
              )
                return 0;
              const webRect = reelSlotRef.current.getBoundingClientRect();
              const buildRect = buildDreamRef.current.getBoundingClientRect();
              const secRect = sectionRef.current.getBoundingClientRect();

              const webCenterY = webRect.top + webRect.height / 2 - secRect.top;
              const buildCenterY =
                buildRect.top + buildRect.height / 2 - secRect.top;

              const initialDistY = buildCenterY - webCenterY;
              const targetDistY = initialDistY * 5;

              const finalWebCenterY = window.innerHeight * 0.35;
              const finalBuildCenterY = finalWebCenterY + targetDistY;

              return finalBuildCenterY - buildCenterY;
            },
          },
          spinRatio,
        );

        // Seamless swap to the persistent watermark background
        tl.set(websiteEl, { opacity: 0 }, swapTime);
        tl.set(bgWebsiteRef.current, { opacity: 1 }, swapTime);
      }
    }, section);

    return () => ctx.revert();
  }, [bgWebsiteRef, words.length]);

  return (
    <section
      ref={sectionRef}
      style={{
        height: "100vh",
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
        paddingBottom: "12vh",
        overflow: "hidden",
        position: "relative",
      }}
    >
      <div
        ref={rowRef}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "0.2em",
          fontSize: "clamp(2rem, 5.5vw, 3.8rem)",
          fontWeight: 800,
          letterSpacing: "-0.03em",
          color: "#0a0a0c",
          lineHeight: 1,
          position: "relative",
          zIndex: 2,
        }}
      >
        <span
          ref={buildDreamRef}
          style={{ whiteSpace: "nowrap", transformOrigin: "center center" }}
        >
          Build your dream
        </span>

        <span
          ref={reelSlotRef}
          style={{
            display: "inline-block",
            position: "relative",
            height: `${itemH}em`,
            overflow: "visible",
            minWidth: "9ch",
            textAlign: "center",
            willChange: "opacity",
          }}
        >
          <span
            ref={reelListRef}
            style={{
              position: "absolute",
              inset: "0 0 auto 0",
              display: "flex",
              flexDirection: "column",
              willChange: "transform",
            }}
          >
            {words.map((w, i) => (
              <span
                key={i}
                ref={(el) => {
                  wordItemsRef.current[i] = el;
                }}
                style={{
                  height: `${itemH}em`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  textTransform: "uppercase",
                  fontWeight: 800,
                  transformOrigin: "center center",
                }}
              >
                {i === words.length - 1 ? (
                  <svg
                    viewBox="0 0 400 100"
                    style={{ width: "4em", height: "1em", overflow: "visible" }}
                  >
                    <text
                      x="50%"
                      y="50%"
                      dominantBaseline="central"
                      textAnchor="middle"
                      fill="currentColor"
                      fontWeight="800"
                      fontSize="85"
                      letterSpacing="-0.03em"
                      fontFamily="inherit"
                    >
                      {w.toUpperCase()}
                    </text>
                  </svg>
                ) : (
                  w
                )}
              </span>
            ))}
          </span>
        </span>
      </div>
    </section>
  );
};

const GLYPHS = "!@#$%^&*()_+{}|:<>?-=[]\\;',./ABCDEFGH0123456789";

const scrambleText = (element: HTMLElement, targetText: string, durationMs = 600) => {
  const startTime = performance.now();
  const length = targetText.length;
  let animId: number;

  const animate = (now: number) => {
    const elapsed = now - startTime;
    const progress = Math.min(1.0, elapsed / durationMs);
    const resolvedCount = Math.floor(progress * length);

    let result = "";
    for (let i = 0; i < length; i++) {
      if (i < resolvedCount) {
        result += targetText[i];
      } else {
        if (targetText[i] === " ") {
          result += " ";
        } else {
          const charIndex = Math.floor(Math.random() * GLYPHS.length);
          result += GLYPHS[charIndex];
        }
      }
    }

    element.innerText = result;

    if (progress < 1.0) {
      animId = requestAnimationFrame(animate);
    } else {
      element.innerText = targetText;
    }
  };

  animId = requestAnimationFrame(animate);
  return () => {
    cancelAnimationFrame(animId);
    element.innerText = targetText;
  };
};

export const Works = ({
  bgWebsiteRef,
}: {
  bgWebsiteRef: React.RefObject<HTMLDivElement | null>;
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const horizontalRef = useRef<HTMLDivElement>(null);
  const cardsRef = useRef<(HTMLDivElement | null)[]>([]);
  const activeCardRef = useRef<number | null>(null);

  const categoryRef = useRef<HTMLDivElement>(null);
  const descriptionRef = useRef<HTMLDivElement>(null);
  const cancelCatScramble = useRef<(() => void) | null>(null);
  const cancelDescScramble = useRef<(() => void) | null>(null);

  useEffect(() => {
    const handleActiveWebsite = (e: Event) => {
      const item = (e as CustomEvent).detail;
      if (!item) {
        if (categoryRef.current) categoryRef.current.innerText = "";
        if (descriptionRef.current) descriptionRef.current.innerText = "";
        return;
      }

      const category = `${item.number} / ${item.category}`;
      const description = item.description;

      if (categoryRef.current) {
        if (cancelCatScramble.current) cancelCatScramble.current();
        cancelCatScramble.current = scrambleText(categoryRef.current, category, 400);
      }

      if (descriptionRef.current) {
        if (cancelDescScramble.current) cancelDescScramble.current();
        cancelDescScramble.current = scrambleText(descriptionRef.current, description, 600);
      }
    };

    window.addEventListener("active-website", handleActiveWebsite);
    return () => {
      window.removeEventListener("active-website", handleActiveWebsite);
      if (cancelCatScramble.current) cancelCatScramble.current();
      if (cancelDescScramble.current) cancelDescScramble.current();
    };
  }, []);

  useEffect(() => {
    const section = containerRef.current;
    if (!section) return;

    const items = SITE_CONFIG.works.items;

    // Overwrite stale GSAP values and enforce correct React centering
    const validCards = cardsRef.current.filter(Boolean);
    gsap.set(validCards, { 
      transform: "translate(-50%, -50%)", 
      clearProps: "opacity" 
    });

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: `+=${SITE_CONFIG.works.scrollDurationPercent}%`,
          scrub: true,
          pin: true,
          onUpdate: () => {
            const windowCenter = typeof window !== "undefined" ? window.innerWidth / 2 : 400;
            let closestIdx = -1;
            let minVal = 999999;
            // Wait threshold: Only change when the card is within 18vw of the center of the viewport
            const threshold = typeof window !== "undefined" ? window.innerWidth * 0.18 : 200;

            items.forEach((_, idx) => {
              const cardEl = cardsRef.current[idx];
              if (!cardEl) return;

              const rect = cardEl.getBoundingClientRect();
              const cardCenter = rect.left + rect.width / 2;
              const absDist = Math.abs(cardCenter - windowCenter);

              if (absDist < minVal) {
                minVal = absDist;
                if (absDist < threshold) {
                  closestIdx = idx;
                }
              }
            });

            // Trigger text update on active card change (allow resetting to null/offscreen)
            if (closestIdx !== activeCardRef.current) {
              activeCardRef.current = closestIdx;
              const item = closestIdx !== -1 ? items[closestIdx] : null;
              window.dispatchEvent(new CustomEvent("active-website", { detail: item }));
            }
          }
        },
      });

      // Start position: Offscreen to the right (using window.innerWidth)
      tl.set(horizontalRef.current, { x: () => typeof window !== "undefined" ? window.innerWidth : 1000 });

      // 1. First card slides in from the right (0 to 0.25 of timeline)
      tl.to(horizontalRef.current, {
        x: 0,
        ease: "power2.out",
        duration: 0.25,
      }, 0);

      // 2. Continuous Horizontal Scroll for the rest of the cards (0.25 to 1.0 of timeline)
      tl.to(horizontalRef.current, {
        x: () => {
          if (!horizontalRef.current) return 0;
          return -(horizontalRef.current.scrollWidth - window.innerWidth);
        },
        ease: "none",
        duration: 0.75,
      }, 0.25);

      // 1.5 Transition to Dark Theme only when sliding out to Apps
      // This ensures the website section remains white/light, and only fades to dark when transitioning to Apps
      const slideOutStart = 1.0;
      const slideOutDuration = 0.5;
      const darkThemeObj = { progress: 0 };
      tl.to(darkThemeObj, {
        progress: 1,
        ease: "power2.inOut",
        duration: slideOutDuration,
        onUpdate: () => {
          window.dispatchEvent(new CustomEvent("dark-progress", { detail: darkThemeObj.progress }));
          
          if (darkThemeObj.progress > 0.5) {
            document.documentElement.classList.add("dark-theme");
          } else {
            document.documentElement.classList.remove("dark-theme");
          }
        }
      }, slideOutStart);

      // Slide the white background (#white-bg-window) to transparent immediately as Works begins
      // Since canvas-container is transparent, this reveals the white body background with fluid simulation on top
      const whiteBg = document.getElementById("white-bg-window");
      if (whiteBg) {
        tl.to(whiteBg, {
          opacity: 0,
          ease: "power2.inOut",
          duration: 0.25,
        }, 0);
        
        // Instantly move it off-screen at the end of the fade so pointer events and Algorithms work normally
        tl.set(whiteBg, {
          x: "-100vw",
          opacity: 1,
        }, 0.25);
      }

      // Slide-out phase: From 1.0 to 1.5 in the timeline
      
      // 1. Slide the website window (horizontalRef) to the left completely off-screen
      tl.to(horizontalRef.current, {
        x: () => {
          if (!horizontalRef.current) return 0;
          return -(horizontalRef.current.scrollWidth + window.innerWidth);
        },
        ease: "power2.inOut",
        duration: slideOutDuration,
      }, slideOutStart);

      // 3. Slide the website watermark (bgWebsiteRef) to the left without fading
      if (bgWebsiteRef.current) {
        tl.to(bgWebsiteRef.current, {
          x: "-100vw",
          ease: "power2.inOut",
          duration: slideOutDuration,
        }, slideOutStart);
      }

    }, containerRef);

    return () => {
      ctx.revert();
      // Revert website text when unmounted or leaving completely
      window.dispatchEvent(new CustomEvent("active-website", { detail: null }));
    };
  }, [bgWebsiteRef]);

  return (
    <div
      id="works"
      ref={containerRef}
      style={{
        position: "relative",
        height: "100vh",
        width: "100%",
        overflow: "hidden",
        backgroundColor: "transparent",
      }}
    >
      <div
        ref={horizontalRef}
        style={{
          display: "flex",
          gap: "4vw",
          paddingLeft: "2vw",
          paddingRight: "2vw",
          width: "max-content",
          height: "100%",
          willChange: "transform",
          transform: "translateX(100vw)", // Set default off-screen to prevent vertical scroll leak before pinning
        }}
      >
        {SITE_CONFIG.works.items.map((item, idx) => (
          <div
            key={item.id}
            style={{
              width: "96vw",
              minWidth: "96vw", // Enforce minimum width to prevent flex squishing
              height: "100%",
              position: "relative",
              flexShrink: 0,
            }}
          >
            <div
              style={{
                position: "absolute",
                inset: 0,
                transformOrigin: "center center",
              }}
            >
              {/* Interactive wrapper mapping the website card size */}
              <div
                id={`work-card-${idx}`}
                ref={(el) => {
                  cardsRef.current[idx] = el;
                }}
                style={{
                  position: "absolute",
                  left: "50%",
                  top: "50%",
                  transform: "translate(-50%, -50%)",
                  transformOrigin: "center center",
                  width: "96vw",
                  minWidth: "96vw", // Enforce minimum width
                  height: "90vh",
                  minHeight: "90vh", // Enforce minimum height
                  borderRadius: "20px",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                {/* Website Image Container - empty & transparent to reveal WebGL plane behind it */}
                <div 
                  style={{ flex: 1, position: "relative", overflow: "hidden", cursor: "pointer" }}
                  onMouseEnter={() => {
                    window.dispatchEvent(new CustomEvent("card-hover", { detail: { index: idx, hovered: true } }));
                  }}
                  onMouseLeave={() => {
                    window.dispatchEvent(new CustomEvent("card-hover", { detail: { index: idx, hovered: false } }));
                  }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Dynamic bottom-right text that glitch-scrambles for the active website */}
      <div
        style={{
          position: "absolute",
          bottom: "8vh",
          right: "4vw",
          zIndex: 10,
          maxWidth: "380px",
          textAlign: "right",
          color: "#ffffff",
          mixBlendMode: "difference",
          pointerEvents: "none",
        }}
      >
        <div
          ref={categoryRef}
          style={{
            fontSize: "0.8rem",
            fontWeight: 800,
            textTransform: "uppercase",
            letterSpacing: "0.2em",
            marginBottom: "0.75rem",
            color: "#ffffff",
            height: "1.2rem",
          }}
        />
        <div
          ref={descriptionRef}
          style={{
            fontSize: "0.95rem",
            lineHeight: "1.6",
            color: "#ffffff",
            minHeight: "4.8rem",
          }}
        />
      </div>
    </div>
  );
};

export const Apps = ({
  bgAppsRef,
}: {
  bgAppsRef: React.RefObject<HTMLDivElement | null>;
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = containerRef.current;
    if (!section) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: "+=150%", // Pins for 1.5 * vh of scroll
          scrub: true,
          pin: true,
        },
      });

      // 1. Adjust the "APPS" watermark to the right side of the screen
      if (bgAppsRef.current) {
        tl.to(bgAppsRef.current, {
          x: "22vw", // Slide right
          scale: 3.2, // Scale down slightly
          ease: "power2.inOut",
          duration: 1.0,
        }, 0);
      }

      // 2. Fade in and slide up text
      tl.fromTo(
        textRef.current,
        { opacity: 0, y: 40 },
        { opacity: 1, y: 0, ease: "power2.out", duration: 0.8 },
        0.2
      );

      // 3. Broadcast apps-progress
      const appsProgressObj = { progress: 0 };
      tl.to(appsProgressObj, {
        progress: 1,
        ease: "none",
        duration: 1.0,
        onUpdate: () => {
          window.dispatchEvent(
            new CustomEvent("apps-progress", { detail: appsProgressObj.progress })
          );
        },
      }, 0);
    }, containerRef);

    return () => ctx.revert();
  }, [bgAppsRef]);

  return (
    <div
      id="apps"
      ref={containerRef}
      style={{
        position: "relative",
        height: "100vh",
        width: "100%",
        overflow: "hidden",
        backgroundColor: "transparent",
        display: "flex",
        alignItems: "center",
        justifyContent: "flex-end",
        paddingRight: "10vw",
      }}
    >
      <div
        ref={textRef}
        style={{
          maxWidth: "460px",
          color: "#ffffff",
          position: "relative",
          zIndex: 2,
        }}
      >
        <span
          style={{
            fontSize: "0.75rem",
            textTransform: "uppercase",
            letterSpacing: "0.25em",
            color: "var(--accent-light, #18181b)",
            display: "block",
            marginBottom: "1rem",
            fontWeight: 700,
          }}
        >
          02 / MOBILE SYSTEMS
        </span>
        <h2
          style={{
            fontSize: "clamp(2rem, 4vw, 3rem)",
            fontWeight: 800,
            marginBottom: "1.5rem",
            color: "#ffffff",
            letterSpacing: "-0.02em",
            lineHeight: 1.1,
          }}
        >
          Next-Gen Apps
        </h2>
        <p
          style={{
            fontSize: "0.95rem",
            color: "#94a3b8",
            lineHeight: 1.7,
            marginBottom: "2rem",
          }}
        >
          We design and build bespoke, high-performance mobile systems. From micro-interactions to custom native integrations, our apps offer unmatched responsiveness and fluid layouts.
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {[
            { name: "AETHER APP", desc: "Native iOS spatial controls & real-time interface" },
            { name: "NEURAL MOBILE", desc: "Interactive AI graph nodes & visualization" },
            { name: "VORTEX PAY", desc: "Secure 3D transactional wallet & dashboard" }
          ].map((app, idx) => (
            <div key={idx} style={{ borderLeft: "2px solid rgba(255, 255, 255, 0.15)", paddingLeft: "1rem" }}>
              <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "#ffffff", display: "block" }}>{app.name}</span>
              <span style={{ fontSize: "0.75rem", color: "#64748b" }}>{app.desc}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const About = () => {
  return (
    <section
      id="about"
      className="section"
      style={{
        minHeight: "80vh",
        display: "flex",
        alignItems: "center",
        backgroundColor: "var(--about-bg)",
        backdropFilter: "blur(10px)",
        borderTop: "1px solid var(--about-border)",
        borderBottom: "1px solid var(--about-border)",
        transition: "background-color 0.6s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.6s cubic-bezier(0.16, 1, 0.3, 1)",
      }}
    >
      <div className="container">
        <h2
          style={{
            fontSize: "clamp(2rem, 6vw, 4.5rem)",
            lineHeight: 1.15,
            maxWidth: "1000px",
            fontWeight: 700,
            color: "var(--about-text)",
            transition: "color 0.6s cubic-bezier(0.16, 1, 0.3, 1)",
          }}
        >
          We believe in the poetry of code. Every pixel is intentional, every
          interaction is a dialogue.
        </h2>
        <p
          style={{
            marginTop: "3rem",
            fontSize: "1.25rem",
            color: "var(--about-text-muted)",
            maxWidth: "500px",
            lineHeight: 1.7,
            transition: "color 0.6s cubic-bezier(0.16, 1, 0.3, 1)",
          }}
        >
          Based in the digital ether, Arvex is a collective of designers and
          engineers pushing the boundaries of web experiences.
        </p>
      </div>
    </section>
  );
};

export const Footer = () => {
  return (
    <footer
      style={{
        padding: "5rem 0",
        backgroundColor: "var(--footer-bg)",
        borderTop: "1px solid var(--footer-border)",
        color: "var(--footer-text)",
        transition: "background-color 0.6s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.6s cubic-bezier(0.16, 1, 0.3, 1), color 0.6s cubic-bezier(0.16, 1, 0.3, 1)",
      }}
    >
      <div
        className="container"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "2rem",
        }}
      >
        <div>
          <h2
            style={{
              fontSize: "2rem",
              marginBottom: "0.5rem",
              fontWeight: 800,
              letterSpacing: "0.05em",
            }}
          >
            ARVEX
          </h2>
          <p style={{ color: "var(--footer-text-muted)", transition: "color 0.6s cubic-bezier(0.16, 1, 0.3, 1)" }}>
            © 2026 Arvex Business. All rights reserved.
          </p>
        </div>
        <div style={{ display: "flex", gap: "2rem" }}>
          <a
            href="#"
            style={{ color: "var(--footer-text-muted)", transition: "color 0.2s" }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "var(--footer-text)")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "var(--footer-text-muted)")}
          >
            Twitter
          </a>
          <a
            href="#"
            style={{ color: "var(--footer-text-muted)", transition: "color 0.2s" }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "var(--footer-text)")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "var(--footer-text-muted)")}
          >
            Instagram
          </a>
          <a
            href="#"
            style={{ color: "var(--footer-text-muted)", transition: "color 0.2s" }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "var(--footer-text)")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "var(--footer-text-muted)")}
          >
            LinkedIn
          </a>
        </div>
      </div>
    </footer>
  );
};
