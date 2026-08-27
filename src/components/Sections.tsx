"use client";
import { useRef, useEffect, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import dynamic from "next/dynamic";
import gsap from "gsap";
import ScrollTrigger from "gsap/dist/ScrollTrigger";
import { SITE_CONFIG } from "@/config/site";
import { getParallaxState } from "@/utils/parallaxInput";
import { isMobilePhone, useIsMobilePhone } from "@/hooks/useIsMobilePhone";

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
  const [isMobileDevice, setIsMobileDevice] = useState(false);
  useEffect(() => {
    setIsMobileDevice(window.innerWidth < 768);
  }, []);

  const repeatCount = isMobileDevice ? 1 : 4;
  const words: string[] = [];
  for (let i = 0; i < repeatCount; i++) words.push(...baseWords);
  words.push(finalWordLower);

  const itemH = 1.2; // em

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const ctx = gsap.context(() => {
      const isMobile = window.innerWidth < 768;
      const total = words.length;
      const lastIdx = total - 1;
      const endY = -((total - 1) / total) * 100;
      const websiteEl = wordItemsRef.current[lastIdx];

      // Clear any previous transforms from hot-reload/stale states before calculating measurements
      const validEls = [
        buildDreamRef.current,
        websiteEl,
        reelListRef.current,
        rowRef.current,
      ].filter(Boolean);
      gsap.set(validEls, {
        clearProps: "transform,scale,x,y,opacity",
      });

      // Safe entry animation
      gsap.set(rowRef.current, { y: 60, opacity: 0 });
      gsap.to(rowRef.current, {
        y: 0,
        opacity: 1,
        duration: 1.2,
        ease: "power4.out",
        delay: 3.2,
      });

      const pinDuration = isMobile
        ? (SITE_CONFIG.hero.mobilePinDurationPercent ?? 100)
        : SITE_CONFIG.hero.pinDurationPercent;

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: `+=${pinDuration}%`,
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

      // Smoothly cross-fade each word as it enters and leaves focus
      const wordStep = (1 / total) * spinRatio;
      const fadeDur = Math.max(0.005, wordStep * 0.4);
      words.forEach((_, i) => {
        const el = wordItemsRef.current[i];
        if (!el) return;
        gsap.set(el, { opacity: i === 0 ? 1 : 0.18 });
        const pos = (i / total) * spinRatio;
        if (i > 0) {
          tl.to(
            el,
            { opacity: 1, duration: fadeDur, ease: "power1.out" },
            Math.max(0, pos - fadeDur * 0.5),
          );
        }
        if (i < total - 1) {
          tl.to(
            el,
            { opacity: 0.18, duration: fadeDur, ease: "power1.in" },
            pos + fadeDur * 0.5,
          );
        }
      });

      // ── Phase 2 (spinRatio → swapTime): zoom into last word ──
      // Fade all reel words except the last one
      words.forEach((_, i) => {
        if (i < lastIdx) {
          const el = wordItemsRef.current[i];
          if (el) tl.to(el, { opacity: 0, duration: 0.1 }, spinRatio);
        }
      });

      if (websiteEl) {
        const targetScale = 4.0;

        // Animate websiteEl from natural 1x size to its final zoomed state
        tl.to(
          websiteEl,
          {
            scale: targetScale,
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
              return viewH * 0.22 - slotCenterY;
            },
          },
          spinRatio,
        );

        // Simulate camera zoom for "Build your dream" by scaling and translating it
        tl.to(
          buildDreamRef.current,
          {
            scale: targetScale,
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
              const targetDist = initialDist * targetScale;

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
              const targetDistY = initialDistY * targetScale;

              const finalWebCenterY = window.innerHeight * 0.22;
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
        height: "100dvh",
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
        paddingBottom: isMobileDevice ? "3.5vh" : "12vh",
        overflow: isMobileDevice ? "visible" : "hidden",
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
          fontSize: "clamp(1.4rem, 5.5vw, 3.8rem)",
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
                {w}
              </span>
            ))}
          </span>
        </span>
      </div>
    </section>
  );
};

const GLYPHS = "!@#$%^&*()_+{}|:<>?-=[]\\;',./ABCDEFGH0123456789";

const scrambleText = (
  element: HTMLElement,
  targetText: string,
  durationMs = 600,
) => {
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
  const isMobile = useIsMobilePhone();
  const containerRef = useRef<HTMLDivElement>(null);
  const horizontalRef = useRef<HTMLDivElement>(null);
  const cardsRef = useRef<(HTMLDivElement | null)[]>([]);
  const activeCardRef = useRef<number>(-1);

  const categoryRef = useRef<HTMLDivElement>(null);
  const descriptionRef = useRef<HTMLDivElement>(null);
  const descContainerRef = useRef<HTMLDivElement>(null);
  const cancelCatScramble = useRef<(() => void) | null>(null);
  const cancelDescScramble = useRef<(() => void) | null>(null);

  useEffect(() => {
    const updateTextColor = (itemId?: string) => {
      if (!isMobile) {
        if (descContainerRef.current) {
          descContainerRef.current.style.color = "#ffffff";
          descContainerRef.current.style.mixBlendMode = "difference";
        }
        if (categoryRef.current) categoryRef.current.style.color = "#ffffff";
        if (descriptionRef.current) descriptionRef.current.style.color = "#ffffff";
        return;
      }

      // On mobile: Card 1 (aether) & Card 3 (vortex) are black, Card 2 (neural) is white
      const isBlack = !itemId || itemId === "aether" || itemId === "vortex";
      const targetColor = isBlack ? "#000000" : "#ffffff";

      if (descContainerRef.current) {
        descContainerRef.current.style.color = targetColor;
        descContainerRef.current.style.mixBlendMode = "normal";
      }
      if (categoryRef.current) {
        categoryRef.current.style.color = targetColor;
      }
      if (descriptionRef.current) {
        descriptionRef.current.style.color = targetColor;
      }
    };

    const handleActiveWebsite = (e: Event) => {
      const item = (e as CustomEvent).detail;
      if (!item) {
        const first = SITE_CONFIG.works.items[0];
        if (categoryRef.current) {
          categoryRef.current.innerText = `${first.number} / ${first.category}`;
        }
        if (descriptionRef.current) {
          descriptionRef.current.innerText = first.description;
        }
        updateTextColor(first.id);
        return;
      }

      const category = `${item.number} / ${item.category}`;
      const description = item.description;
      updateTextColor(item.id);

      if (categoryRef.current && categoryRef.current.innerText !== category) {
        if (cancelCatScramble.current) cancelCatScramble.current();
        cancelCatScramble.current = scrambleText(
          categoryRef.current,
          category,
          400,
        );
      }

      if (
        descriptionRef.current &&
        descriptionRef.current.innerText !== description
      ) {
        if (cancelDescScramble.current) cancelDescScramble.current();
        cancelDescScramble.current = scrambleText(
          descriptionRef.current,
          description,
          600,
        );
      }
    };

    updateTextColor(SITE_CONFIG.works.items[0].id);

    window.addEventListener("active-website", handleActiveWebsite);
    return () => {
      window.removeEventListener("active-website", handleActiveWebsite);
      if (cancelCatScramble.current) cancelCatScramble.current();
      if (cancelDescScramble.current) cancelDescScramble.current();
    };
  }, [isMobile]);

  useEffect(() => {
    const section = containerRef.current;
    if (!section) return;

    const items = SITE_CONFIG.works.items;

    // Overwrite stale GSAP values and enforce correct React centering
    const validCards = cardsRef.current.filter(Boolean);
    gsap.set(validCards, {
      transform: "translate(-50%, -50%)",
      clearProps: "opacity",
    });

    const ctx = gsap.context(() => {
      const isMobile = window.innerWidth < 768;
      const cardEntranceStart = 0.0;
      const cardEntranceDuration = 0.25;
      const firstCardEnd = cardEntranceStart + cardEntranceDuration;
      const descFadeStart = isMobile ? 0.02 : 0.05;
      const descFadeDuration = isMobile ? 0.18 : 0.2;
      const scrollDuration = 1.0 - firstCardEnd;
      const scrambleThreshold = isMobile ? 0.04 : 0.05;

      const worksScrollDuration = isMobile
        ? (SITE_CONFIG.works.mobileScrollDurationPercent ?? 360)
        : SITE_CONFIG.works.scrollDurationPercent;

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: `+=${worksScrollDuration}%`,
          scrub: true,
          pin: true,
          onUpdate: (self) => {
            const windowCenter =
              typeof window !== "undefined" ? window.innerWidth / 2 : 400;

            // Before first card reaches center view, keep watermark as WEBSITE
            if (self.progress < scrambleThreshold) {
              if (activeCardRef.current !== -1) {
                activeCardRef.current = -1;
                window.dispatchEvent(
                  new CustomEvent("active-website", { detail: null }),
                );
              }
              return;
            }

            let closestIdx = 0;
            let minVal = 999999;

            items.forEach((_, idx) => {
              const cardEl = cardsRef.current[idx];
              if (!cardEl) return;

              const rect = cardEl.getBoundingClientRect();
              const cardCenter = rect.left + rect.width / 2;
              const absDist = Math.abs(cardCenter - windowCenter);

              if (absDist < minVal) {
                minVal = absDist;
                closestIdx = idx;
              }
            });

            // Trigger text update on active card change smoothly
            if (closestIdx !== activeCardRef.current) {
              activeCardRef.current = closestIdx;
              const item = items[closestIdx];
              window.dispatchEvent(
                new CustomEvent("active-website", { detail: item }),
              );
            }
          },
          onLeaveBack: () => {
            activeCardRef.current = -1;
            window.dispatchEvent(
              new CustomEvent("active-website", { detail: null }),
            );
          },
        },
      });

      // Start position: Offscreen to the right (using window.innerWidth)
      tl.set(horizontalRef.current, {
        x: () => (typeof window !== "undefined" ? window.innerWidth : 1000),
      });

      // 1. First card slides in from the right
      tl.to(
        horizontalRef.current,
        {
          x: 0,
          ease: "power2.out",
          duration: cardEntranceDuration,
        },
        cardEntranceStart,
      );

      // Smooth fade-in entrance for the category & description text as the first card arrives
      if (descContainerRef.current) {
        tl.fromTo(
          descContainerRef.current,
          {
            opacity: 0,
            y: 15,
          },
          {
            opacity: 1,
            y: 0,
            ease: "power2.out",
            duration: descFadeDuration,
          },
          descFadeStart,
        );
      }

      // 2. Continuous Horizontal Scroll for the rest of the cards
      tl.to(
        horizontalRef.current,
        {
          x: () => {
            if (!horizontalRef.current) return 0;
            return -(horizontalRef.current.scrollWidth - window.innerWidth);
          },
          ease: "none",
          duration: scrollDuration,
        },
        firstCardEnd,
      );

      // 1.5 Transition to Dark Theme only when sliding out to Apps
      // This ensures the website section remains white/light, and only fades to dark when transitioning to Apps
      const slideOutStart = SITE_CONFIG.works.slideOutStart;
      const slideOutDuration = SITE_CONFIG.works.slideOutDuration;
      const darkThemeObj = { progress: 0 };
      tl.to(
        darkThemeObj,
        {
          progress: 1,
          ease: "power1.inOut",
          duration: slideOutDuration,
          onUpdate: () => {
            window.dispatchEvent(
              new CustomEvent("dark-progress", {
                detail: darkThemeObj.progress,
              }),
            );

            if (darkThemeObj.progress > 0.2) {
              document.documentElement.classList.add("dark-theme");
            } else {
              document.documentElement.classList.remove("dark-theme");
            }
          },
        },
        slideOutStart,
      );

      // Slide the dark panel in from the right smoothly
      const darkSlider = document.querySelector(".dark-slider");
      if (darkSlider) {
        tl.to(
          darkSlider,
          {
            x: "0vw",
            ease: "power2.inOut",
            duration: slideOutDuration,
          },
          slideOutStart,
        );
      }

      // Slide-out phase: From 1.0 to 1.35 in the timeline

      // 0. Fade out the category/description text container smoothly
      if (descContainerRef.current) {
        tl.to(
          descContainerRef.current,
          {
            opacity: 0,
            ease: "power2.out",
            duration: 0.2,
          },
          slideOutStart,
        );
      }

      // 1. Slide the website window (horizontalRef) to the left completely off-screen with smooth speed
      tl.to(
        horizontalRef.current,
        {
          x: () => {
            if (!horizontalRef.current) return 0;
            return -(horizontalRef.current.scrollWidth + window.innerWidth);
          },
          ease: "power1.inOut",
          duration: slideOutDuration,
        },
        slideOutStart,
      );

      // 3. Slide the website watermark (bgWebsiteRef) to the left with smooth speed
      if (bgWebsiteRef.current) {
        const isMobilePhone =
          typeof window !== "undefined" && window.innerWidth < 768;
        tl.to(
          bgWebsiteRef.current,
          {
            x: isMobilePhone ? "-250vw" : "-100vw",
            opacity: 0,
            ease: "power1.inOut",
            duration: slideOutDuration,
          },
          slideOutStart,
        );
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
        height: "100dvh",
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
                  style={{
                    flex: 1,
                    position: "relative",
                    overflow: "hidden",
                    cursor: "pointer",
                  }}
                  onMouseEnter={() => {
                    window.dispatchEvent(
                      new CustomEvent("card-hover", {
                        detail: { index: idx, hovered: true },
                      }),
                    );
                  }}
                  onMouseLeave={() => {
                    window.dispatchEvent(
                      new CustomEvent("card-hover", {
                        detail: { index: idx, hovered: false },
                      }),
                    );
                  }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Dynamic bottom-right text that glitch-scrambles for the active website */}
      <div
        ref={descContainerRef}
        style={{
          position: "absolute",
          bottom: "8vh",
          right: "4vw",
          zIndex: 10,
          maxWidth: "380px",
          textAlign: "right",
          color: isMobile ? "#000000" : "#ffffff",
          mixBlendMode: isMobile ? "normal" : "difference",
          pointerEvents: "none",
          opacity: 0,
          transition: "color 0.3s ease",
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
            color: isMobile ? "#000000" : "#ffffff",
            height: "1.2rem",
            transition: "color 0.3s ease",
          }}
        >
          {`${SITE_CONFIG.works.items[0].number} / ${SITE_CONFIG.works.items[0].category}`}
        </div>
        <div
          ref={descriptionRef}
          style={{
            fontSize: "0.95rem",
            lineHeight: "1.6",
            color: isMobile ? "#000000" : "#ffffff",
            minHeight: "4.8rem",
            transition: "color 0.3s ease",
          }}
        >
          {SITE_CONFIG.works.items[0].description}
        </div>
      </div>
    </div>
  );
};

const splitTextIntoLetters = (text: string) => {
  return text.split(" ").map((word, wordIdx, wordsArray) => {
    return (
      <span
        key={wordIdx}
        style={{ display: "inline-block", whiteSpace: "nowrap" }}
      >
        {word.split("").map((char, charIdx) => (
          <span
            key={charIdx}
            className="char-outer"
            style={{
              display: "inline-block",
              overflow: "hidden",
              verticalAlign: "bottom",
            }}
          >
            <span
              className="char-inner"
              style={{
                display: "inline-block",
              }}
            >
              {char}
            </span>
          </span>
        ))}
        {wordIdx < wordsArray.length - 1 && (
          <span style={{ display: "inline-block" }}>&nbsp;</span>
        )}
      </span>
    );
  });
};

const splitTextIntoGlitchChars = (text: string) => {
  return text.split(" ").map((word, wordIdx, wordsArray) => {
    return (
      <span
        key={wordIdx}
        style={{ display: "inline-block", whiteSpace: "nowrap" }}
      >
        {word.split("").map((char, charIdx) => (
          <span
            key={charIdx}
            className="char-glitch"
            style={{
              display: "inline",
            }}
          >
            {char}
          </span>
        ))}
        {wordIdx < wordsArray.length - 1 && (
          <span style={{ display: "inline-block" }}>&nbsp;</span>
        )}
      </span>
    );
  });
};

const APP_CONTENT: Record<
  string,
  { subheader: string; heading: string; paragraph: string }
> = {
  home: {
    subheader: "02 / MOBILE SYSTEMS",
    heading: "Next-Gen Apps",
    paragraph:
      "We design and build bespoke, high-performance mobile systems. From micro-interactions to custom native integrations, our apps offer unmatched responsiveness and fluid layouts.",
  },
  aether: {
    subheader: "01 / AI TRAVEL COMPANION",
    heading: "Wayvora",
    paragraph:
      "Autonomous AI trip builder and flight coordinator. Generates instant multi-city itineraries, live flight routing, and personalized day-by-day travel plans.",
  },
  neural: {
    subheader: "02 / STEM MASTERY",
    heading: "Examínate",
    paragraph:
      "Gamified academic learning engine with interactive particle models, custom avatar progression, and syllabus-targeted exam drills for Cambridge & IB curricula.",
  },
  vortex: {
    subheader: "03 / CLIENT RETENTION",
    heading: "Rebookd",
    paragraph:
      "Automated service reminders and client retention for tradespeople. Tracks recurring maintenance dates and sends timely WhatsApp rebooking notices.",
  },
  weather: {
    subheader: "02 / EASTER EGG APP",
    heading: "Custom App",
    paragraph:
      "Interactive mini-application built directly into ARV3X OS. Explore hidden easter eggs and custom features across the mobile interface.",
  },
  camera: {
    subheader: "02 / EASTER EGG APP",
    heading: "Custom App",
    paragraph:
      "Interactive mini-application built directly into ARV3X OS. Explore hidden easter eggs and custom features across the mobile interface.",
  },
  wallpaper: {
    subheader: "02 / EASTER EGG APP",
    heading: "Custom App",
    paragraph:
      "Interactive mini-application built directly into ARV3X OS. Explore hidden easter eggs and custom features across the mobile interface.",
  },
  browser: {
    subheader: "02 / EASTER EGG APP",
    heading: "Custom App",
    paragraph:
      "Interactive mini-application built directly into ARV3X OS. Explore hidden easter eggs and custom features across the mobile interface.",
  },
  music: {
    subheader: "02 / EASTER EGG APP",
    heading: "Custom App",
    paragraph:
      "Interactive mini-application built directly into ARV3X OS. Explore hidden easter eggs and custom features across the mobile interface.",
  },
  phone: {
    subheader: "02 / EASTER EGG APP",
    heading: "Custom App",
    paragraph:
      "Interactive mini-application built directly into ARV3X OS. Explore hidden easter eggs and custom features across the mobile interface.",
  },
  messages: {
    subheader: "02 / EASTER EGG APP",
    heading: "Custom App",
    paragraph:
      "Interactive mini-application built directly into ARV3X OS. Explore hidden easter eggs and custom features across the mobile interface.",
  },
  notes: {
    subheader: "02 / EASTER EGG APP",
    heading: "Custom App",
    paragraph:
      "Interactive mini-application built directly into ARV3X OS. Explore hidden easter eggs and custom features across the mobile interface.",
  },
  explore: {
    subheader: "04 / INTERACTIVE OS",
    heading: "Explore ARV3X OS",
    paragraph:
      "Your turn. Click around, discover the hidden easter eggs, and try taking a picture with the Camera app before we dive deeper into the core algorithms.",
  },
};

export const Apps = ({
  bgAppsRef,
}: {
  bgAppsRef: React.RefObject<HTMLDivElement | null>;
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const textWrapperRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const cardsContainerRef = useRef<HTMLDivElement>(null);

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const [currentApp, setCurrentApp] = useState<string>("home");
  const isPinnedRef = useRef(false);
  const entranceTriggeredRef = useRef(false);
  const progressRef = useRef(0);
  const darkProgressRef = useRef(0);

  const mouseRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isMobilePhone()) return;
      mouseRef.current.targetX = (e.clientX / window.innerWidth) * 2 - 1;
      mouseRef.current.targetY = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  useEffect(() => {
    let animId: number;
    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

    const animateTextMouse = () => {
      const parallax = getParallaxState();
      if (isMobilePhone()) {
        mouseRef.current.targetX = parallax.isGyroActive ? parallax.targetX : 0;
        mouseRef.current.targetY = parallax.isGyroActive ? parallax.targetY : 0;
      } else if (parallax.isGyroActive) {
        mouseRef.current.targetX = parallax.targetX;
        mouseRef.current.targetY = parallax.targetY;
      }

      mouseRef.current.x = lerp(
        mouseRef.current.x,
        mouseRef.current.targetX,
        0.05,
      );
      mouseRef.current.y = lerp(
        mouseRef.current.y,
        mouseRef.current.targetY,
        0.05,
      );

      const mx = mouseRef.current.x;
      const my = mouseRef.current.y;
      const p = progressRef.current;
      const dp = darkProgressRef.current;

      // Mouse influence ramps up smoothly with darkProgress [0.20 -> 0.95] from the start,
      // remains fully active (1.0) while pinned in Apps, and smoothly ramps down during phone zoom (p >= zoomStart)
      const isMobile = isMobilePhone();
      const zoomStart = isMobile
        ? SITE_CONFIG.apps.mobileZoomStart
        : SITE_CONFIG.apps.zoomStart;
      const zoomDuration = isMobile
        ? SITE_CONFIG.apps.mobileZoomDuration
        : SITE_CONFIG.apps.zoomDuration;
      const darkInfluence = isPinnedRef.current
        ? 1.0
        : Math.max(0.0, Math.min(1.0, (dp - 0.2) / 0.75));
      const smoothedEntry = 1.0 - Math.pow(1.0 - darkInfluence, 2);
      const zoomShutoff = Math.max(
        0.0,
        1.0 - Math.max(0.0, (p - zoomStart) / zoomDuration),
      );
      const activeInfluence = smoothedEntry * zoomShutoff;

      if (activeInfluence > 0.005) {
        const textRotY = mx * 8.0 * activeInfluence;
        const textRotX = -my * 5.0 * activeInfluence;
        const textTransX = mx * 12.0 * activeInfluence;
        const textTransY = -my * 8.0 * activeInfluence;

        if (textWrapperRef.current) {
          if (isMobile) {
            textWrapperRef.current.style.transform = `translateX(-50%) translate3d(${textTransX.toFixed(1)}px, ${textTransY.toFixed(1)}px, 0px) rotateX(${textRotX.toFixed(2)}deg) rotateY(${textRotY.toFixed(2)}deg)`;
          } else {
            textWrapperRef.current.style.transform = `translate3d(${textTransX.toFixed(1)}px, ${textTransY.toFixed(1)}px, 0px) rotateX(${textRotX.toFixed(2)}deg) rotateY(${textRotY.toFixed(2)}deg)`;
          }
        }

        if (bgAppsRef.current) {
          const bgRotY = mx * 12.0 * activeInfluence;
          const bgRotX = -my * 7.0 * activeInfluence;
          const bgTransX = mx * -18.0 * activeInfluence;
          const bgTransY = -my * -12.0 * activeInfluence;

          if (isMobile) {
            bgAppsRef.current.style.transform = `translateX(-50%) translate3d(${bgTransX.toFixed(1)}px, ${bgTransY.toFixed(1)}px, 0px) rotateX(${bgRotX.toFixed(2)}deg) rotateY(${bgRotY.toFixed(2)}deg)`;
          } else {
            bgAppsRef.current.style.transform = `translate3d(${bgTransX.toFixed(1)}px, ${bgTransY.toFixed(1)}px, 0px) rotateX(${bgRotX.toFixed(2)}deg) rotateY(${bgRotY.toFixed(2)}deg)`;
          }
        }
      } else {
        if (textWrapperRef.current) {
          textWrapperRef.current.style.transform = isMobile
            ? "translateX(-50%) translate3d(0,0,0) rotateX(0deg) rotateY(0deg)"
            : "translate3d(0,0,0) rotateX(0deg) rotateY(0deg)";
        }
        if (bgAppsRef.current) {
          bgAppsRef.current.style.transform = isMobile
            ? "translateX(-50%) translate3d(0,0,0) rotateX(0deg) rotateY(0deg)"
            : "translate3d(0,0,0) rotateX(0deg) rotateY(0deg)";
        }
      }

      animId = requestAnimationFrame(animateTextMouse);
    };

    animId = requestAnimationFrame(animateTextMouse);
    return () => cancelAnimationFrame(animId);
  }, [bgAppsRef]);

  useEffect(() => {
    const handleDarkProgress = (e: Event) => {
      const isMobile = isMobilePhone();
      const zoomStart = isMobile
        ? SITE_CONFIG.apps.mobileZoomStart
        : SITE_CONFIG.apps.zoomStart;
      // If we are past the Apps text visibility range, ignore
      if (progressRef.current >= zoomStart + 0.03) return;

      const p =
        typeof (e as CustomEvent).detail === "number"
          ? (e as CustomEvent).detail
          : 0;
      darkProgressRef.current = p;

      const watermarkChars = document.querySelectorAll(".bg-apps-char-inner");

      // If the Apps section is currently pinned and active, keep text & watermark fully visible before zoom phase
      if (isPinnedRef.current) {
        if (textRef.current && progressRef.current < zoomStart) {
          textRef.current.style.opacity = "1";
        }
        if (bgAppsRef.current && progressRef.current < zoomStart) {
          bgAppsRef.current.style.display = "flex";
          bgAppsRef.current.style.opacity = "0.85";
        }
        if (watermarkChars.length > 0 && progressRef.current < zoomStart) {
          watermarkChars.forEach((el) => {
            (el as HTMLElement).style.transform = "translateY(0%)";
          });
        }
        return;
      }

      // Smoothly fade in bgAppsRef watermark container as dark slider glides in
      if (bgAppsRef.current) {
        if (p > 0.05) {
          bgAppsRef.current.style.display = "flex";
          const bgOpacity = Math.max(
            0.0,
            Math.min(0.85, ((p - 0.2) / 0.5) * 0.85),
          );
          bgAppsRef.current.style.opacity = bgOpacity.toFixed(3);
        } else {
          bgAppsRef.current.style.display = "none";
          bgAppsRef.current.style.opacity = "0";
        }
      }

      // Staggered slide up of "A", "P", "P", "S" letters as dark panel slides in
      if (watermarkChars.length > 0) {
        watermarkChars.forEach((el, idx) => {
          const charStart = 0.3 + idx * 0.08;
          const charDuration = 0.35;
          const rawCharP = Math.max(
            0.0,
            Math.min(1.0, (p - charStart) / charDuration),
          );
          const charEased = 1.0 - Math.pow(1.0 - rawCharP, 2);
          const yPercent = (1.0 - charEased) * 100;
          (el as HTMLElement).style.transform =
            `translateY(${yPercent.toFixed(1)}%)`;
        });
      }

      // Smoothly interpolate text entrance across configured darkProgress range
      const textEntry = Math.max(
        0.0,
        Math.min(
          1.0,
          (p - SITE_CONFIG.apps.textEntranceStart) /
            SITE_CONFIG.apps.textEntranceDuration,
        ),
      );
      const smoothed = 1.0 - Math.pow(1.0 - textEntry, 2);

      if (textRef.current) {
        textRef.current.style.opacity = smoothed.toFixed(3);
        const slideY = (1.0 - smoothed) * 25;
        textRef.current.style.transform = `translateY(${slideY.toFixed(1)}px)`;
      }
    };
    window.addEventListener("dark-progress", handleDarkProgress);
    return () =>
      window.removeEventListener("dark-progress", handleDarkProgress);
  }, []);

  // Listen for active app change event from Canvas3D
  useEffect(() => {
    const handleAppChange = (e: Event) => {
      const isMobile = isMobilePhone();
      const zoomStart = isMobile
        ? SITE_CONFIG.apps.mobileZoomStart
        : SITE_CONFIG.apps.zoomStart;
      const app = (e as CustomEvent).detail as string;
      if (progressRef.current < zoomStart + 0.03 && app) {
        setCurrentApp(app);
      }
    };
    window.addEventListener("active-app-change", handleAppChange);
    return () =>
      window.removeEventListener("active-app-change", handleAppChange);
  }, []);

  // 4. Setup ScrollTrigger and pinned timeline
  useEffect(() => {
    const section = containerRef.current;
    if (!section) return;

    const ctx = gsap.context(() => {
      const isMobileDevice =
        isMobilePhone() ||
        (typeof window !== "undefined" && window.innerWidth < 900);
      const scrollDuration = isMobileDevice
        ? SITE_CONFIG.apps.mobileScrollDurationPercent
        : SITE_CONFIG.apps.scrollDurationPercent;
      const zoomStart = isMobileDevice
        ? SITE_CONFIG.apps.mobileZoomStart
        : SITE_CONFIG.apps.zoomStart;
      const zoomDuration = isMobileDevice
        ? SITE_CONFIG.apps.mobileZoomDuration
        : SITE_CONFIG.apps.zoomDuration;
      const activeRanges = isMobileDevice
        ? SITE_CONFIG.apps.mobileAppRanges
        : SITE_CONFIG.apps.appRanges;

      // Set initial states for clean page mount (all apps' texts and cards)
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: `+=${scrollDuration}%`,
          scrub: true,
          pin: true,
          invalidateOnRefresh: true,
          anticipatePin: 1,
          onToggle: (self) => {
            isPinnedRef.current = self.isActive;
            window.dispatchEvent(
              new CustomEvent("apps-visibility", { detail: self.isActive }),
            );
            if (self.isActive) {
              entranceTriggeredRef.current = true;
              if (textRef.current && progressRef.current < zoomStart) {
                textRef.current.style.opacity = "1";
              }
            }
          },
          onLeave: () => {
            if (textRef.current) textRef.current.style.opacity = "0";
            if (bgAppsRef.current) {
              gsap.to(bgAppsRef.current, {
                opacity: 0,
                duration: 0.2,
                onComplete: () => {
                  if (bgAppsRef.current)
                    bgAppsRef.current.style.display = "none";
                },
              });
            }
          },
          onLeaveBack: () => {
            // Unpinned on reverse scroll into Works: handleDarkProgress continuously scrubs text opacity
          },
          onEnterBack: () => {
            if (bgAppsRef.current) {
              gsap.killTweensOf(bgAppsRef.current);
              bgAppsRef.current.style.display = "flex";
              gsap.to(bgAppsRef.current, { opacity: 0.85, duration: 0.2 });
            }
          },
          onUpdate: (self) => {
            const p = self.progress;
            progressRef.current = p; // Store active scroll progress

            // Dispatch apps-progress on every scroll frame
            window.dispatchEvent(
              new CustomEvent("apps-progress", { detail: p }),
            );

            // Update per-app vertical & mobile horizontal progress lines continuously on every scroll tick
            activeRanges.forEach((app) => {
              const rawP = (p - app.start) / (app.end - app.start);
              const fillP = Math.max(0, Math.min(1, rawP));
              const fillEl = document.getElementById(`progress-fill-${app.id}`);
              const mobFillEl = document.getElementById(
                `mobile-progress-fill-${app.id}`,
              );
              if (fillEl) {
                fillEl.style.height = `${(fillP * 100).toFixed(1)}%`;
              }
              if (mobFillEl) {
                mobFillEl.style.width = `${(fillP * 100).toFixed(1)}%`;
              }
            });

            const exitP = Math.max(
              0.0,
              Math.min(1.0, (p - zoomStart) / zoomDuration),
            );

            // 1. Watermark chars ('A', 'P', 'P', 'S') slide down yPercent 0 -> 100
            const watermarkChars = document.querySelectorAll(
              ".bg-apps-char-inner",
            );
            watermarkChars.forEach((el, idx) => {
              const charDelay = idx * 0.08;
              const charP = Math.max(
                0,
                Math.min(1, (exitP - charDelay) / (1 - charDelay)),
              );
              (el as HTMLElement).style.transform =
                `translateY(${charP * 100}%)`;
            });

            // Smoothly fade out text and cards during the zoom phase (and restore in reverse)
            if (bgAppsRef.current) bgAppsRef.current.style.opacity = "0.85";
            if (textRef.current) {
              if (isMobileDevice && p >= zoomStart) {
                textRef.current.style.opacity = "0";
                textRef.current.style.pointerEvents = "none";
                textRef.current.style.visibility = "hidden";
              } else {
                textRef.current.style.visibility = "visible";
                textRef.current.style.opacity = (1.0 - exitP).toFixed(3);
                const slideY = exitP * 30;
                textRef.current.style.transform = `translateY(${slideY.toFixed(1)}px)`;
                textRef.current.style.pointerEvents =
                  exitP > 0.5 ? "none" : "auto";
              }
            }
            if (textWrapperRef.current && isMobileDevice) {
              textWrapperRef.current.style.opacity = p >= zoomStart ? "0" : "1";
              textWrapperRef.current.style.pointerEvents =
                p >= zoomStart ? "none" : "auto";
            }
          },
        },
      });
    }, containerRef);

    return () => ctx.revert();
  }, [bgAppsRef]);

  return (
    <div
      id="apps"
      ref={containerRef}
      style={{
        position: "relative",
        height: "100dvh",
        width: "100%",
        overflow: "hidden",
        backgroundColor: "transparent",
      }}
    >
      {mounted &&
        createPortal(
          <div
            ref={textWrapperRef}
            className="apps-text-wrapper"
            style={{
              position: "fixed",
              right: "18vw",
              top: "41vh",
              zIndex: 2,
              pointerEvents: "none",
            }}
          >
            <div
              ref={textRef}
              className="apps-text-container"
              style={{
                maxWidth: "460px",
                color: "#ffffff",
                opacity: 0,
                willChange: "opacity, transform",
              }}
            >
              {(
                Object.keys(APP_CONTENT) as Array<keyof typeof APP_CONTENT>
              ).map((appKey) => {
                const content = APP_CONTENT[appKey];
                const isActive = currentApp === appKey;

                return (
                  <div
                    key={appKey}
                    id={`content-${appKey}`}
                    className="app-content-block"
                    style={{
                      position: appKey === "home" ? "relative" : "absolute",
                      top: appKey === "home" ? "auto" : 0,
                      left: appKey === "home" ? "auto" : 0,
                      width: "100%",
                      opacity: isActive ? 1 : 0,
                      transform: isActive
                        ? "translateY(0px) scale(1.0)"
                        : "translateY(12px) scale(0.98)",
                      transition:
                        "opacity 0.4s cubic-bezier(0.16, 1, 0.3, 1), transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)",
                      pointerEvents: isActive ? "auto" : "none",
                      visibility: isActive ? "visible" : "hidden",
                    }}
                  >
                    <span
                      className={`subheader-${appKey}`}
                      style={{
                        fontSize: "0.75rem",
                        textTransform: "uppercase",
                        letterSpacing: "0.25em",
                        color: "var(--text-muted, #94a3b8)",
                        display: "block",
                        marginBottom: "1rem",
                        fontWeight: 700,
                      }}
                    >
                      {splitTextIntoLetters(content.subheader)}
                    </span>
                    <h2
                      className={`heading-${appKey}`}
                      style={{
                        fontSize: "clamp(1.3rem, 4vw, 3rem)",
                        fontWeight: 800,
                        marginBottom: "1.5rem",
                        color: "#ffffff",
                        WebkitMaskImage:
                          "linear-gradient(to right, rgba(0,0,0,1) 0%, rgba(0,0,0,0.25) 100%)",
                        letterSpacing: "-0.02em",
                        lineHeight: 1.1,
                      }}
                    >
                      {splitTextIntoLetters(content.heading)}
                    </h2>
                    <p
                      className={`paragraph-${appKey}`}
                      style={{
                        fontSize: "0.95rem",
                        color: "#94a3b8",
                        WebkitMaskImage:
                          "linear-gradient(to right, rgba(0,0,0,1) 0%, rgba(0,0,0,0.25) 100%)",
                        lineHeight: 1.7,
                        marginBottom: "2rem",
                      }}
                    >
                      {splitTextIntoGlitchChars(content.paragraph)}
                    </p>
                  </div>
                );
              })}

              <div
                ref={cardsContainerRef}
                className="apps-cards-list"
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "1.25rem",
                  pointerEvents: "auto",
                  WebkitMaskImage:
                    "linear-gradient(to right, rgba(0,0,0,1) 0%, rgba(0,0,0,0.25) 100%)",
                }}
              >
                {SITE_CONFIG.apps.appRanges.map((app, idx) => {
                  const isActive = currentApp === app.id;
                  const isAnyActive = currentApp !== "home";
                  const opacity = isAnyActive ? (isActive ? 1.0 : 0.4) : 1.0;

                  return (
                    <div
                      key={idx}
                      className="app-card"
                      style={{
                        position: "relative",
                        paddingLeft: "1.25rem",
                        transition: "opacity 0.4s ease",
                        opacity: opacity,
                      }}
                    >
                      {/* Vertical Scroll Progress Line Indicator */}
                      <div
                        className="app-card-progress-line"
                        style={{
                          position: "absolute",
                          left: 0,
                          top: 0,
                          bottom: 0,
                          width: "2px",
                          borderRadius: "1px",
                          background: "rgba(255, 255, 255, 0.15)",
                          overflow: "hidden",
                          transition: "opacity 0.3s ease",
                        }}
                      >
                        <div
                          id={`progress-fill-${app.id}`}
                          style={{
                            position: "absolute",
                            left: 0,
                            top: 0,
                            width: "100%",
                            height: "0%",
                            background: "#ffffff",
                            boxShadow: isActive
                              ? "0 0 8px rgba(255, 255, 255, 0.8)"
                              : "none",
                          }}
                        />
                      </div>

                      <span
                        className="app-card-title"
                        style={{
                          fontSize: "0.85rem",
                          fontWeight: 700,
                          color: "#ffffff",
                          display: "block",
                          letterSpacing: "0.05em",
                        }}
                      >
                        {splitTextIntoLetters(app.name)}
                      </span>

                      <span
                        className="app-card-desc"
                        style={{
                          fontSize: "0.75rem",
                          color: "#64748b",
                          display: "block",
                          marginTop: "3px",
                        }}
                      >
                        {splitTextIntoLetters(app.desc)}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Mobile-Only Horizontal Segmented Progress Bar (Inside textRef so it fades & hides simultaneously) */}
              <div className="mobile-apps-progress-container">
                {SITE_CONFIG.apps.mobileAppRanges.map((app) => {
                  const isActive = currentApp === app.id;
                  return (
                    <div
                      key={app.id}
                      className="mobile-apps-progress-track"
                      style={{
                        flex: 1,
                        height: "3px",
                        background: "rgba(255, 255, 255, 0.15)",
                        borderRadius: "9999px",
                        overflow: "hidden",
                        position: "relative",
                        transition: "background 0.3s ease",
                      }}
                    >
                      <div
                        id={`mobile-progress-fill-${app.id}`}
                        style={{
                          position: "absolute",
                          left: 0,
                          top: 0,
                          bottom: 0,
                          width: "0%",
                          background: "#ffffff",
                          borderRadius: "9999px",
                          boxShadow: isActive
                            ? "0 0 8px rgba(255, 255, 255, 0.9)"
                            : "none",
                        }}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>,
          document.body,
        )}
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
        transition:
          "background-color 0.6s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.6s cubic-bezier(0.16, 1, 0.3, 1)",
      }}
    >
      <div className="container">
        <h2
          style={{
            fontSize: "clamp(1.4rem, 6vw, 4.5rem)",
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
          Based in the digital ether, ARV3X is a collective of designers and
          engineers pushing the boundaries of web experiences.
        </p>
      </div>
    </section>
  );
};

export const Footer = () => {
  const [activated, setActivated] = useState(false);
  const activatedRef = useRef(false);
  const [hovered, setHovered] = useState(false);
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);
  const [linkPositions, setLinkPositions] = useState<
    { x: number; y: number }[]
  >([]);
  const footerRef = useRef<HTMLElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const taglineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handlePositions = (e: Event) => {
      setLinkPositions((e as CustomEvent).detail);
    };
    window.addEventListener("social-links-positions", handlePositions);
    return () => {
      window.removeEventListener("social-links-positions", handlePositions);
    };
  }, []);

  useEffect(() => {
    const darkSlider = document.querySelector(".dark-slider");

    let lastInFooter = false;

    const trigger = ScrollTrigger.create({
      trigger: footerRef.current,
      start: "top bottom",
      end: "bottom bottom",
      scrub: true,
      onEnter: () => {
        // Do not force in-footer here; let onUpdate determine when the threshold is reached
      },
      onLeaveBack: () => {
        lastInFooter = false;
        activatedRef.current = false;
        setActivated(false);
        document.documentElement.classList.add("dark-theme");
        window.dispatchEvent(new CustomEvent("dark-progress", { detail: 1.0 }));
        window.dispatchEvent(
          new CustomEvent("footer-contact-click", { detail: false }),
        );
        window.dispatchEvent(
          new CustomEvent("team-particles", {
            detail: {
              active: true,
              shape: "team2",
              opacity: 0.95,
              scatterProgress: 0.0,
              yOffset: 0,
            },
          }),
        );
        window.dispatchEvent(new CustomEvent("in-footer", { detail: false }));
      },
      onUpdate: (self) => {
        const p = self.progress;
        window.dispatchEvent(new CustomEvent("footer-progress", { detail: p }));

        // As user scrolls UP from contact mode: activate team-particles for progressive breakdown
        if (self.direction === -1 && activatedRef.current) {
          window.dispatchEvent(
            new CustomEvent("team-particles", {
              detail: {
                active: true,
                shape: "team2",
                opacity: 0.95,
                scatterProgress: 0.0,
                yOffset: 0,
              },
            }),
          );
          if (p < 0.82) {
            activatedRef.current = false;
            setActivated(false);
            window.dispatchEvent(
              new CustomEvent("footer-contact-click", { detail: false }),
            );
          }
        }

        // If user scrolls back down into the bottom of the footer without contact active, reset to idle fluid pool
        if (
          self.direction === 1 &&
          p > (SITE_CONFIG.footer?.fluidDispersionThreshold ?? 0.25) &&
          !activatedRef.current
        ) {
          window.dispatchEvent(new CustomEvent("in-footer", { detail: true }));
        }

        const isInFooterNow =
          p > (SITE_CONFIG.footer?.fluidDispersionThreshold ?? 0.25);
        if (isInFooterNow !== lastInFooter) {
          lastInFooter = isInFooterNow;
          if (isInFooterNow) {
            document.documentElement.classList.remove("dark-theme");
            window.dispatchEvent(
              new CustomEvent("dark-progress", { detail: 0.0 }),
            );
            window.dispatchEvent(
              new CustomEvent("in-footer", { detail: true }),
            );
          } else {
            document.documentElement.classList.add("dark-theme");
            activatedRef.current = false;
            setActivated(false);
            window.dispatchEvent(
              new CustomEvent("footer-contact-click", { detail: false }),
            );
            window.dispatchEvent(
              new CustomEvent("dark-progress", { detail: 1.0 }),
            );
            window.dispatchEvent(
              new CustomEvent("team-particles", {
                detail: {
                  active: true,
                  shape: "team2",
                  opacity: 0.95,
                  scatterProgress: 0.0,
                  yOffset: 0,
                },
              }),
            );
            window.dispatchEvent(
              new CustomEvent("in-footer", { detail: false }),
            );
          }
        }
      },
    });

    return () => {
      trigger.kill();
    };
  }, []);

  return (
    <footer
      id="footer"
      ref={footerRef}
      style={{
        position: "relative",
        width: "100vw",
        maxWidth: "100vw",
        minHeight: "100dvh",
        height: "100dvh",
        backgroundColor: "#ffffff",
        borderTop: "none",
        color: "#0a0a0c",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        zIndex: 50,
        pointerEvents: "none",
      }}
    >
      {/* ── Top bar: branding + social links ── */}
      <div
        style={{
          position: "relative",
          zIndex: 2,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "clamp(1.5rem, 4vh, 2.5rem) clamp(1.2rem, 5vw, 3rem)",
          borderBottom: "none",
        }}
      >
        <span
          style={{
            fontSize: "0.65rem",
            fontWeight: 700,
            letterSpacing: "0.3em",
            textTransform: "uppercase",
            color: "#666666",
          }}
        >
          © 2026 ARV3X Business
        </span>
      </div>

      {/* ── Center: Typographic split header + social links ── */}
      <div
        style={{
          position: "relative",
          zIndex: 2,
          flex: 1,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          pointerEvents: "none",
          overflow: "hidden",
          userSelect: "none",
          width: "100%",
        }}
      >
        <div
          id="footer-work-together-btn"
          role="button"
          tabIndex={0}
          onMouseEnter={() => !activated && setHovered(true)}
          onMouseLeave={() => !activated && setHovered(false)}
          onClick={() => {
            if (!activated) {
              activatedRef.current = true;
              setActivated(true);
              window.dispatchEvent(
                new CustomEvent("footer-contact-click", { detail: true }),
              );
            }
          }}
          style={{
            display: "inline-flex",
            flexDirection: "column",
            alignItems: "center",
            cursor: activated ? "default" : "pointer",
            pointerEvents: activated ? "none" : "auto",
          }}
        >
          {/* Line 1: LET'S WORK */}
          <div
            onClick={(e) => {
              if (activated) {
                e.stopPropagation();
                activatedRef.current = false;
                setActivated(false);
                window.dispatchEvent(
                  new CustomEvent("footer-contact-click", { detail: false }),
                );
              }
            }}
            className="footer-hero-line"
            style={{
              fontWeight: 900,
              letterSpacing: "-0.03em",
              textTransform: "uppercase",
              color: "#0a0a0c",
              transition: "transform 1.1s cubic-bezier(0.85, 0, 0.15, 1)",
              transform: activated ? "translateX(-120vw)" : "translateX(0)",
              whiteSpace: "nowrap",
              fontFamily: "Outfit, sans-serif",
              pointerEvents: activated ? "auto" : "none",
              cursor: "pointer",
            }}
          >
            Let&apos;s{" "}
            <span style={{ position: "relative", display: "inline-block" }}>
              Work
              <span
                style={{
                  position: "absolute",
                  left: 0,
                  bottom: "4px",
                  width: "100%",
                  height: "6px",
                  backgroundColor: "#0a0a0c",
                  transform: hovered && !activated ? "scaleX(1)" : "scaleX(0)",
                  transformOrigin: "left",
                  transition: "transform 0.4s cubic-bezier(0.25, 1, 0.5, 1)",
                }}
              />
            </span>
          </div>

          {/* Line 2: TOGETHER */}
          <div
            onClick={(e) => {
              if (activated) {
                e.stopPropagation();
                activatedRef.current = false;
                setActivated(false);
                window.dispatchEvent(
                  new CustomEvent("footer-contact-click", { detail: false }),
                );
              }
            }}
            className="footer-hero-line"
            style={{
              fontWeight: 900,
              letterSpacing: "-0.03em",
              textTransform: "uppercase",
              color: "#0a0a0c",
              transition: "transform 1.1s cubic-bezier(0.85, 0, 0.15, 1)",
              transform: activated ? "translateX(120vw)" : "translateX(0)",
              whiteSpace: "nowrap",
              marginTop: "0.2rem",
              fontFamily: "Outfit, sans-serif",
              pointerEvents: activated ? "auto" : "none",
              cursor: "pointer",
            }}
          >
            Together
          </div>

          {/* Click Indicator */}
          <div
            className="footer-click-indicator"
            style={{
              marginTop: "clamp(1.5rem, 3vw, 2.5rem)",
              opacity: activated ? 0 : hovered ? 1 : 0.5,
              transform: activated
                ? "translateY(30px) scale(0.9)"
                : hovered
                  ? "translateY(-5px) scale(1.05)"
                  : "translateY(0) scale(1)",
              transition: "all 0.5s cubic-bezier(0.25, 1, 0.5, 1)",
              fontSize: "clamp(0.65rem, 1vw, 0.75rem)",
              fontWeight: 700,
              letterSpacing: "0.2em",
              textTransform: "uppercase",
              color: "#0a0a0c",
              display: "flex",
              alignItems: "center",
              gap: "0.75rem",
              background: "rgba(10, 10, 12, 0.04)",
              border: "1px solid rgba(10, 10, 12, 0.1)",
              padding: "0.6rem 1.5rem",
              borderRadius: "100px",
              pointerEvents: "none",
            }}
          >
            <span
              style={{
                fontSize: "1.1em",
                transform: hovered ? "rotate(45deg)" : "rotate(0deg)",
                transition: "transform 0.5s cubic-bezier(0.25, 1, 0.5, 1)",
              }}
            >
              +
            </span>
            <span style={{ paddingTop: "0.1em" }}>CLICK TO CONNECT</span>
          </div>
        </div>
      </div>

      {/* ── Bottom bar ── */}
      <div
        style={{
          position: "relative",
          zIndex: 2,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          padding: "clamp(1rem, 2.5vh, 1.5rem) clamp(1.2rem, 5vw, 3rem)",
          borderTop: "none",
        }}
      >
        <span
          style={{
            fontSize: "clamp(0.5rem, 1.8vw, 0.6rem)",
            fontWeight: 600,
            letterSpacing: "0.35em",
            textTransform: "uppercase",
            color: "#888888",
            opacity: 0.8,
            textAlign: "center",
          }}
        >
          All rights reserved · ARV3X Creative Systems · 2026
        </span>
      </div>

      {/* Social Link Overlay (Only clickable when activated is true) */}
      {activated && linkPositions.length === 4 && (
        <>
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              height: "100%",
              pointerEvents: "none",
              zIndex: 60,
            }}
          >
            {/* LinkedIn */}
            <a
              href="https://linkedin.com"
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              onMouseEnter={() => setHoveredLabel("LinkedIn")}
              onMouseLeave={() => setHoveredLabel(null)}
              style={{
                position: "absolute",
                left: `${linkPositions[0].x}%`,
                top: `${linkPositions[0].y}%`,
                width: "12vh",
                height: "12vh",
                display: "block",
                transform: "translate(-50%, -50%)",
                pointerEvents: "auto",
                cursor: "pointer",
              }}
            />
            {/* Instagram */}
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              onMouseEnter={() => setHoveredLabel("Instagram")}
              onMouseLeave={() => setHoveredLabel(null)}
              style={{
                position: "absolute",
                left: `${linkPositions[1].x}%`,
                top: `${linkPositions[1].y}%`,
                width: "12vh",
                height: "12vh",
                display: "block",
                transform: "translate(-50%, -50%)",
                pointerEvents: "auto",
                cursor: "pointer",
              }}
            />
            {/* Email */}
            <a
              href="mailto:arv3x@gmail.com"
              onClick={(e) => e.stopPropagation()}
              onMouseEnter={() => setHoveredLabel("Email")}
              onMouseLeave={() => setHoveredLabel(null)}
              style={{
                position: "absolute",
                left: `${linkPositions[2].x}%`,
                top: `${linkPositions[2].y}%`,
                width: "12vh",
                height: "12vh",
                display: "block",
                transform: "translate(-50%, -50%)",
                pointerEvents: "auto",
                cursor: "pointer",
              }}
            />
            {/* Phone */}
            <a
              href="tel:+9050000000"
              onClick={(e) => e.stopPropagation()}
              onMouseEnter={() => setHoveredLabel("Phone")}
              onMouseLeave={() => setHoveredLabel(null)}
              style={{
                position: "absolute",
                left: `${linkPositions[3].x}%`,
                top: `${linkPositions[3].y}%`,
                width: "12vh",
                height: "12vh",
                display: "block",
                transform: "translate(-50%, -50%)",
                pointerEvents: "auto",
                cursor: "pointer",
              }}
            />
          </div>

          {/* Dynamic Hovered Label */}
          <div
            style={{
              position: "absolute",
              top: `calc(${linkPositions[0].y}% - 12.5vh)`,
              left: "50%",
              transform: `translate(-50%, ${hoveredLabel ? "0" : "-6px"})`,
              fontSize: "0.95rem",
              fontWeight: 700,
              letterSpacing: "0.3em",
              textTransform: "uppercase",
              fontFamily: "Outfit, monospace, sans-serif",
              color: "#0a0a0c",
              opacity: hoveredLabel ? 1 : 0,
              transition:
                "opacity 0.35s cubic-bezier(0.25, 1, 0.5, 1), transform 0.35s cubic-bezier(0.25, 1, 0.5, 1)",
              pointerEvents: "none",
              zIndex: 70,
              whiteSpace: "nowrap",
            }}
          >
            {hoveredLabel || ""}
          </div>
        </>
      )}
    </footer>
  );
};
