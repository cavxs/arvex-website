"use client";
import { useRef, useEffect, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import dynamic from "next/dynamic";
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
      const total = words.length;
      const lastIdx = total - 1;
      const endY = -((total - 1) / total) * 100;
      const websiteEl = wordItemsRef.current[lastIdx];

      // Clear any previous transforms from hot-reload/stale states before calculating measurements
      const validEls = [buildDreamRef.current, websiteEl, reelListRef.current, rowRef.current].filter(Boolean);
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
        height: "100dvh",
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
  const containerRef = useRef<HTMLDivElement>(null);
  const horizontalRef = useRef<HTMLDivElement>(null);
  const cardsRef = useRef<(HTMLDivElement | null)[]>([]);
  const activeCardRef = useRef<number>(0);

  const categoryRef = useRef<HTMLDivElement>(null);
  const descriptionRef = useRef<HTMLDivElement>(null);
  const descContainerRef = useRef<HTMLDivElement>(null);
  const cancelCatScramble = useRef<(() => void) | null>(null);
  const cancelDescScramble = useRef<(() => void) | null>(null);

  useEffect(() => {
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
        return;
      }

      const category = `${item.number} / ${item.category}`;
      const description = item.description;

      if (categoryRef.current && categoryRef.current.innerText !== category) {
        if (cancelCatScramble.current) cancelCatScramble.current();
        cancelCatScramble.current = scrambleText(
          categoryRef.current,
          category,
          400,
        );
      }

      if (descriptionRef.current && descriptionRef.current.innerText !== description) {
        if (cancelDescScramble.current) cancelDescScramble.current();
        cancelDescScramble.current = scrambleText(
          descriptionRef.current,
          description,
          600,
        );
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
      clearProps: "opacity",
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
            const windowCenter =
              typeof window !== "undefined" ? window.innerWidth / 2 : 400;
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

      // 1. First card slides in from the right (0 to 0.25 of timeline)
      tl.to(
        horizontalRef.current,
        {
          x: 0,
          ease: "power2.out",
          duration: 0.25,
        },
        0,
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
            duration: 0.2,
          },
          0.05,
        );
      }

      // 2. Continuous Horizontal Scroll for the rest of the cards (0.25 to 1.0 of timeline)
      tl.to(
        horizontalRef.current,
        {
          x: () => {
            if (!horizontalRef.current) return 0;
            return -(horizontalRef.current.scrollWidth - window.innerWidth);
          },
          ease: "none",
          duration: 0.75,
        },
        0.25,
      );

      // 1.5 Transition to Dark Theme only when sliding out to Apps
      // This ensures the website section remains white/light, and only fades to dark when transitioning to Apps
      const slideOutStart = 1.0;
      const slideOutDuration = 0.35;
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

      // Delayed watermark entrance during the scroll transition
      const watermarkChars = document.querySelectorAll(".bg-apps-char-inner");
      gsap.set(watermarkChars, { yPercent: 100 });
      if (watermarkChars && watermarkChars.length > 0) {
        tl.fromTo(
          watermarkChars,
          { yPercent: 100 },
          { yPercent: 0, ease: "power2.out", duration: 0.4, stagger: 0.06 },
          slideOutStart + 0.45,
        );
      }

      // Slide the white background (#white-bg-window) to transparent immediately as Works begins
      // Since canvas-container is transparent, this reveals the white body background with fluid simulation on top
      const whiteBg = document.getElementById("white-bg-window");
      if (whiteBg) {
        tl.to(
          whiteBg,
          {
            opacity: 0,
            ease: "power2.inOut",
            duration: 0.25,
          },
          0,
        );

        // Instantly move it off-screen at the end of the fade so pointer events and Algorithms work normally
        tl.set(
          whiteBg,
          {
            x: "-100vw",
            opacity: 1,
          },
          0.25,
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
        const isMobilePhone = typeof window !== "undefined" && window.innerWidth < 768;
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
          color: "#ffffff",
          mixBlendMode: "difference",
          pointerEvents: "none",
          opacity: 0,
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
        >
          {`${SITE_CONFIG.works.items[0].number} / ${SITE_CONFIG.works.items[0].category}`}
        </div>
        <div
          ref={descriptionRef}
          style={{
            fontSize: "0.95rem",
            lineHeight: "1.6",
            color: "#ffffff",
            minHeight: "4.8rem",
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
              opacity: 0,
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
    subheader: "02 / AUDIO CONTROL",
    heading: "Aether Engine",
    paragraph:
      "Native iOS spatial controls and real-time audio interface. Connects seamlessly with external studio systems to map frequency nodes in full 3D spatial space.",
  },
  neural: {
    subheader: "02 / AI SYSTEM",
    heading: "Neural Core",
    paragraph:
      "Interactive AI graph visualization and model processing dashboard. Displays active tensor flows and nodes with real-time hardware status indicators.",
  },
  vortex: {
    subheader: "02 / SECURE PAY",
    heading: "Vortex Wallet",
    paragraph:
      "Secure 3D transactional wallet and decentralized asset tracker. Implements high-speed biometric confirmations and layered cryptographic validations.",
  },
  weather: {
    subheader: "02 / EASTER EGG APP",
    heading: "Custom App",
    paragraph:
      "Interactive mini-application built directly into Arvex OS. Explore hidden easter eggs and custom features across the mobile interface.",
  },
  camera: {
    subheader: "02 / EASTER EGG APP",
    heading: "Custom App",
    paragraph:
      "Interactive mini-application built directly into Arvex OS. Explore hidden easter eggs and custom features across the mobile interface.",
  },
  wallpaper: {
    subheader: "02 / EASTER EGG APP",
    heading: "Custom App",
    paragraph:
      "Interactive mini-application built directly into Arvex OS. Explore hidden easter eggs and custom features across the mobile interface.",
  },
  browser: {
    subheader: "02 / EASTER EGG APP",
    heading: "Custom App",
    paragraph:
      "Interactive mini-application built directly into Arvex OS. Explore hidden easter eggs and custom features across the mobile interface.",
  },
  music: {
    subheader: "02 / EASTER EGG APP",
    heading: "Custom App",
    paragraph:
      "Interactive mini-application built directly into Arvex OS. Explore hidden easter eggs and custom features across the mobile interface.",
  },
  phone: {
    subheader: "02 / EASTER EGG APP",
    heading: "Custom App",
    paragraph:
      "Interactive mini-application built directly into Arvex OS. Explore hidden easter eggs and custom features across the mobile interface.",
  },
  messages: {
    subheader: "02 / EASTER EGG APP",
    heading: "Custom App",
    paragraph:
      "Interactive mini-application built directly into Arvex OS. Explore hidden easter eggs and custom features across the mobile interface.",
  },
  notes: {
    subheader: "02 / EASTER EGG APP",
    heading: "Custom App",
    paragraph:
      "Interactive mini-application built directly into Arvex OS. Explore hidden easter eggs and custom features across the mobile interface.",
  },
  explore: {
    subheader: "04 / INTERACTIVE OS",
    heading: "Explore Arvex OS",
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
  const textRef = useRef<HTMLDivElement>(null);
  const cardsContainerRef = useRef<HTMLDivElement>(null);

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const [currentApp, setCurrentApp] = useState<string>("home");
  const [renderedApp, setRenderedApp] = useState<string>("home");
  const isPinnedRef = useRef(false);
  const entranceTriggeredRef = useRef(false);
  const [appsProgress, setAppsProgress] = useState(0);
  const progressRef = useRef(0);

  useEffect(() => {
    const handleAppsProgress = (e: Event) => {
      const p = (e as CustomEvent).detail;
      setAppsProgress(p);
    };
    window.addEventListener("apps-progress", handleAppsProgress);
    return () => {
      window.removeEventListener("apps-progress", handleAppsProgress);
    };
  }, []);

  const renderedAppRef = useRef(renderedApp);
  useEffect(() => {
    renderedAppRef.current = renderedApp;
  }, [renderedApp]);

  const mouseRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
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

      // Mouse fluid tilt influence is completely shut down (0) whenever zooming into or out of the phone (p >= 0.62)
      const isZooming = p >= 0.62;
      const activeInfluence =
        (isPinnedRef.current || entranceTriggeredRef.current) && !isZooming
          ? 1.0
          : 0;

      if (activeInfluence > 0.01) {
        const textRotY = mx * 8.0 * activeInfluence;
        const textRotX = -my * 5.0 * activeInfluence;
        const textTransX = mx * 12.0 * activeInfluence;
        const textTransY = -my * 8.0 * activeInfluence;

        const isMobilePhone = typeof window !== "undefined" && window.innerWidth < 768;

        if (textRef.current) {
          if (isMobilePhone) {
            textRef.current.style.transform = `translateX(-50%) translate3d(${textTransX.toFixed(1)}px, ${textTransY.toFixed(1)}px, 0px) rotateX(${textRotX.toFixed(2)}deg) rotateY(${textRotY.toFixed(2)}deg)`;
          } else {
            textRef.current.style.transform = `translateY(0%) translate3d(${textTransX.toFixed(1)}px, ${textTransY.toFixed(1)}px, 0px) rotateX(${textRotX.toFixed(2)}deg) rotateY(${textRotY.toFixed(2)}deg)`;
          }
        }

        if (bgAppsRef.current) {
          const bgRotY = mx * 12.0 * activeInfluence;
          const bgRotX = -my * 7.0 * activeInfluence;
          const bgTransX = mx * -18.0 * activeInfluence;
          const bgTransY = -my * -12.0 * activeInfluence;

          if (isMobilePhone) {
            bgAppsRef.current.style.transform = `translateX(-50%) translate3d(${bgTransX.toFixed(1)}px, ${bgTransY.toFixed(1)}px, 0px) rotateX(${bgRotX.toFixed(2)}deg) rotateY(${bgRotY.toFixed(2)}deg)`;
          } else {
            bgAppsRef.current.style.transform = `translate3d(${bgTransX.toFixed(1)}px, ${bgTransY.toFixed(1)}px, 0px) rotateX(${bgRotX.toFixed(2)}deg) rotateY(${bgRotY.toFixed(2)}deg)`;
          }
        }
      } else {
        const isMobilePhone = typeof window !== "undefined" && window.innerWidth < 768;
        if (textRef.current) {
          textRef.current.style.transform = isMobilePhone ? "translateX(-50%)" : "translateY(0%)";
        }
        if (bgAppsRef.current) {
          bgAppsRef.current.style.transform = isMobilePhone ? "translateX(-50%)" : "none";
        }
      }

      animId = requestAnimationFrame(animateTextMouse);
    };

    animId = requestAnimationFrame(animateTextMouse);
    return () => cancelAnimationFrame(animId);
  }, [bgAppsRef]);

  useEffect(() => {
    const handleDarkProgress = (e: Event) => {
      // If we are past the Apps text visibility range (progressRef.current >= 0.75), ignore
      // to prevent dark-progress signals from other sections from re-triggering the Apps copy text
      if (progressRef.current >= 0.75) return;

      // If the Apps section is currently pinned (actively visible), the onToggle/onEnterBack
      // callbacks already handle entrance animations. Ignore dark-progress events to prevent
      // rapid entrance/exit ping-pong when Algorithms and Works both dispatch conflicting values.
      if (isPinnedRef.current) return;

      const p = (e as CustomEvent).detail;
      const threshold = 0.98; // Trigger right before the dark transition completely finishes (phone is fully settled)

      if (p >= threshold && !entranceTriggeredRef.current) {
        entranceTriggeredRef.current = true;
        playEntrance(renderedAppRef.current);
      } else if (p < threshold && entranceTriggeredRef.current) {
        entranceTriggeredRef.current = false;
        fadeOutEntrance(renderedAppRef.current, resetAll);
      }
    };
    window.addEventListener("dark-progress", handleDarkProgress);
    return () =>
      window.removeEventListener("dark-progress", handleDarkProgress);
  }, []);

  const playEntrance = (appName: string) => {
    entranceTriggeredRef.current = true;
    const subHeaderChars = document.querySelectorAll(
      `.subheader-${appName} .char-inner`,
    );
    const headingChars = document.querySelectorAll(
      `.heading-${appName} .char-inner`,
    );
    const paragraphChars = document.querySelectorAll(
      `.paragraph-${appName} .char-glitch`,
    );
    const appCards = cardsContainerRef.current?.querySelectorAll(".app-card");
    const cardTitles = cardsContainerRef.current?.querySelectorAll(
      ".app-card-title .char-inner",
    );
    const cardDescs = cardsContainerRef.current?.querySelectorAll(
      ".app-card-desc .char-inner",
    );

    // Kill any active tweens on the elements before starting entrance animation
    gsap.killTweensOf([
      subHeaderChars,
      headingChars,
      paragraphChars,
      appCards,
      cardTitles,
      cardDescs,
    ]);
    if (textRef.current) gsap.killTweensOf(textRef.current);

    // Ensure the main container is visible
    if (textRef.current) gsap.set(textRef.current, { opacity: 1 });

    // Set initial hidden states to prevent flash
    gsap.set([subHeaderChars, headingChars], { yPercent: 100 });
    gsap.set(paragraphChars, { opacity: 0 });
    if (appCards) gsap.set(appCards, { opacity: 0 });
    if (cardTitles) gsap.set(cardTitles, { yPercent: 100 });
    if (cardDescs) gsap.set(cardDescs, { yPercent: 100 });

    const tl = gsap.timeline({ delay: 0.4 });

    // Animate text in
    if (subHeaderChars.length > 0) {
      tl.fromTo(
        subHeaderChars,
        { yPercent: 100 },
        { yPercent: 0, ease: "power2.out", duration: 0.25, stagger: 0.004 },
        0,
      );
    }
    if (headingChars.length > 0) {
      tl.fromTo(
        headingChars,
        { yPercent: 100 },
        { yPercent: 0, ease: "power2.out", duration: 0.3, stagger: 0.006 },
        0.02,
      );
    }
    if (paragraphChars.length > 0) {
      tl.fromTo(
        paragraphChars,
        { opacity: 0 },
        {
          opacity: 1,
          ease: "power1.inOut",
          duration: 0.25,
          stagger: { each: 0.001, from: "random" },
        },
        0.05,
      );
    }

    // Animate cards in
    if (appCards && appCards.length > 0) {
      tl.fromTo(
        appCards,
        { opacity: 0 },
        { opacity: 1, ease: "power2.out", duration: 0.3 },
        0.08,
      );
    }
    if (cardTitles && cardTitles.length > 0) {
      tl.fromTo(
        cardTitles,
        { yPercent: 100 },
        { yPercent: 0, ease: "power2.out", duration: 0.3, stagger: 0.003 },
        0.1,
      );
    }
    if (cardDescs && cardDescs.length > 0) {
      tl.fromTo(
        cardDescs,
        { yPercent: 100 },
        { yPercent: 0, ease: "power2.out", duration: 0.3, stagger: 0.002 },
        0.12,
      );
    }
  };

  const resetAll = () => {
    entranceTriggeredRef.current = false;
    const allSubHeaderChars = document.querySelectorAll(
      `[class^="subheader-"] .char-inner`,
    );
    const allHeadingChars = document.querySelectorAll(
      `[class^="heading-"] .char-inner`,
    );
    const allParagraphChars = document.querySelectorAll(
      `[class^="paragraph-"] .char-glitch`,
    );
    const appCards = cardsContainerRef.current?.querySelectorAll(".app-card");
    const cardTitles = cardsContainerRef.current?.querySelectorAll(
      ".app-card-title .char-inner",
    );
    const cardDescs = cardsContainerRef.current?.querySelectorAll(
      ".app-card-desc .char-inner",
    );

    gsap.killTweensOf([
      allSubHeaderChars,
      allHeadingChars,
      allParagraphChars,
      appCards,
      cardTitles,
      cardDescs,
    ]);
    if (textRef.current) gsap.killTweensOf(textRef.current);

    gsap.set([allSubHeaderChars, allHeadingChars], { yPercent: 100 });
    gsap.set(allParagraphChars, { opacity: 0 });
    if (appCards) gsap.set(appCards, { opacity: 0 });
    if (cardTitles) gsap.set(cardTitles, { yPercent: 100 });
    if (cardDescs) gsap.set(cardDescs, { yPercent: 100 });

    // Hide the main container
    if (textRef.current) gsap.set(textRef.current, { opacity: 0 });
  };

  const fadeOutEntrance = (appName: string, callback?: () => void) => {
    const subHeaderChars = document.querySelectorAll(
      `.subheader-${appName} .char-inner`,
    );
    const headingChars = document.querySelectorAll(
      `.heading-${appName} .char-inner`,
    );
    const paragraphChars = document.querySelectorAll(
      `.paragraph-${appName} .char-glitch`,
    );
    const appCards = cardsContainerRef.current?.querySelectorAll(".app-card");
    const cardTitles = cardsContainerRef.current?.querySelectorAll(
      ".app-card-title .char-inner",
    );
    const cardDescs = cardsContainerRef.current?.querySelectorAll(
      ".app-card-desc .char-inner",
    );

    // Kill any active tweens on the elements before starting exit animation
    gsap.killTweensOf([
      subHeaderChars,
      headingChars,
      paragraphChars,
      appCards,
      cardTitles,
      cardDescs,
    ]);
    if (textRef.current) gsap.killTweensOf(textRef.current);

    const tl = gsap.timeline({
      onComplete: callback,
    });

    // Fade out the main container smoothly along with children
    if (textRef.current) {
      tl.to(
        textRef.current,
        { opacity: 0, ease: "power2.inOut", duration: 0.25 },
        0,
      );
    }

    if (subHeaderChars.length > 0) {
      tl.to(
        subHeaderChars,
        { yPercent: 100, ease: "power2.in", duration: 0.15 },
        0,
      );
    }
    if (headingChars.length > 0) {
      tl.to(
        headingChars,
        { yPercent: 100, ease: "power2.in", duration: 0.18 },
        0.02,
      );
    }
    if (paragraphChars.length > 0) {
      tl.to(
        paragraphChars,
        {
          opacity: 0,
          ease: "power1.in",
          duration: 0.15,
          stagger: { each: 0.001, from: "random" },
        },
        0.02,
      );
    }
    if (appCards && appCards.length > 0) {
      tl.to(appCards, { opacity: 0, ease: "power2.in", duration: 0.2 }, 0);
    }
    if (cardTitles && cardTitles.length > 0) {
      tl.to(
        cardTitles,
        { yPercent: 100, ease: "power2.in", duration: 0.15, stagger: 0.002 },
        0.02,
      );
    }
    if (cardDescs && cardDescs.length > 0) {
      tl.to(
        cardDescs,
        { yPercent: 100, ease: "power2.in", duration: 0.15, stagger: 0.002 },
        0.02,
      );
    }
  };

  // 1. Listen for active app change event from Canvas3D
  useEffect(() => {
    const handleAppChange = (e: Event) => {
      const app = (e as CustomEvent).detail as string;
      // Ignore transition back to "home" state during the zoom phase (progress >= 0.75)
      // to prevent "Next-Gen Apps" text from displaying on the right panel
      if (progressRef.current < 0.75) {
        setCurrentApp(app);
      }
    };
    window.addEventListener("active-app-change", handleAppChange);
    return () =>
      window.removeEventListener("active-app-change", handleAppChange);
  }, []);

  // 2. Play transition exit animation when app changes
  useEffect(() => {
    if (currentApp === renderedApp) return;

    const oldSubHeaderChars = document.querySelectorAll(
      `.subheader-${renderedApp} .char-inner`,
    );
    const oldHeadingChars = document.querySelectorAll(
      `.heading-${renderedApp} .char-inner`,
    );
    const oldParagraphChars = document.querySelectorAll(
      `.paragraph-${renderedApp} .char-glitch`,
    );

    // Kill active tweens of these characters to prevent overlap clashes
    gsap.killTweensOf([oldSubHeaderChars, oldHeadingChars, oldParagraphChars]);

    const tl = gsap.timeline({
      onComplete: () => {
        setRenderedApp(currentApp);
      },
    });

    if (oldSubHeaderChars.length > 0) {
      tl.to(
        oldSubHeaderChars,
        { yPercent: 100, ease: "power2.in", duration: 0.12 },
        0,
      );
    }
    if (oldHeadingChars.length > 0) {
      tl.to(
        oldHeadingChars,
        { yPercent: 100, ease: "power2.in", duration: 0.15 },
        0.02,
      );
    }
    if (oldParagraphChars.length > 0) {
      tl.to(
        oldParagraphChars,
        {
          opacity: 0,
          ease: "power1.in",
          duration: 0.15,
          stagger: { each: 0.001, from: "random" },
        },
        0.02,
      );
    }
  }, [currentApp, renderedApp]);

  // 3. Play transition enter animation when rendered app changes
  useEffect(() => {
    const newSubHeaderChars = document.querySelectorAll(
      `.subheader-${renderedApp} .char-inner`,
    );
    const newHeadingChars = document.querySelectorAll(
      `.heading-${renderedApp} .char-inner`,
    );
    const newParagraphChars = document.querySelectorAll(
      `.paragraph-${renderedApp} .char-glitch`,
    );

    // Kill active tweens of these characters to prevent overlap clashes
    gsap.killTweensOf([newSubHeaderChars, newHeadingChars, newParagraphChars]);

    gsap.set([newSubHeaderChars, newHeadingChars], { yPercent: 100 });
    gsap.set(newParagraphChars, { opacity: 0 });

    const tl = gsap.timeline();

    if (newSubHeaderChars.length > 0) {
      tl.fromTo(
        newSubHeaderChars,
        { yPercent: 100 },
        { yPercent: 0, ease: "power2.out", duration: 0.25, stagger: 0.004 },
        0.0,
      );
    }

    if (newHeadingChars.length > 0) {
      tl.fromTo(
        newHeadingChars,
        { yPercent: 100 },
        { yPercent: 0, ease: "power2.out", duration: 0.3, stagger: 0.006 },
        0.02,
      );
    }

    if (newParagraphChars.length > 0) {
      tl.fromTo(
        newParagraphChars,
        { opacity: 0 },
        {
          opacity: 1,
          ease: "power1.inOut",
          duration: 0.25,
          stagger: {
            each: 0.001,
            from: "random",
          },
        },
        0.05,
      );
    }
  }, [renderedApp]);

  // 4. Setup ScrollTrigger and pinned timeline
  useEffect(() => {
    const section = containerRef.current;
    if (!section) return;

    const ctx = gsap.context(() => {
      // Set initial states for clean page mount (all apps' texts and cards)
      const allSubHeaderChars = document.querySelectorAll(
        `[class^="subheader-"] .char-inner`,
      );
      const allHeadingChars = document.querySelectorAll(
        `[class^="heading-"] .char-inner`,
      );
      const allParagraphChars = document.querySelectorAll(
        `[class^="paragraph-"] .char-glitch`,
      );
      const appCards = cardsContainerRef.current?.querySelectorAll(".app-card");
      const cardTitles = cardsContainerRef.current?.querySelectorAll(
        ".app-card-title .char-inner",
      );
      const cardDescs = cardsContainerRef.current?.querySelectorAll(
        ".app-card-desc .char-inner",
      );

      gsap.set([allSubHeaderChars, allHeadingChars], { yPercent: 100 });
      gsap.set(allParagraphChars, { opacity: 0 });
      if (appCards) gsap.set(appCards, { opacity: 0 });
      if (cardTitles) gsap.set(cardTitles, { yPercent: 100 });
      if (cardDescs) gsap.set(cardDescs, { yPercent: 100 });
      if (textRef.current) gsap.set(textRef.current, { opacity: 0 });

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: "+=1800%",
          scrub: true,
          pin: true,
          invalidateOnRefresh: true,
          anticipatePin: 1,
          onToggle: (self) => {
            isPinnedRef.current = self.isActive;
            window.dispatchEvent(
              new CustomEvent("apps-visibility", { detail: self.isActive })
            );
            if (textRef.current) {
              textRef.current.style.display = self.isActive ? "block" : "none";
            }
            if (self.isActive && !entranceTriggeredRef.current) {
              playEntrance(renderedAppRef.current);
            }
          },
          onLeave: () => {
            fadeOutEntrance(renderedAppRef.current, resetAll);
            if (bgAppsRef.current) {
              gsap.to(bgAppsRef.current, { 
                opacity: 0, 
                duration: 0.2,
                onComplete: () => {
                  if (bgAppsRef.current) bgAppsRef.current.style.display = "none";
                }
              });
            }
          },
          onEnterBack: () => {
            if (!entranceTriggeredRef.current) {
              playEntrance(renderedAppRef.current);
            }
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
              new CustomEvent("apps-progress", { detail: p })
            );

            // Update per-app vertical progress lines continuously on every scroll tick
            const appRanges = [
              { id: "aether", start: 0.10, end: 0.28 },
              { id: "neural", start: 0.28, end: 0.46 },
              { id: "vortex", start: 0.46, end: 0.62 },
            ];
            appRanges.forEach((app) => {
              const fillEl = document.getElementById(`progress-fill-${app.id}`);
              if (fillEl) {
                const rawP = (p - app.start) / (app.end - app.start);
                const fillP = Math.max(0, Math.min(1, rawP));
                fillEl.style.height = `${(fillP * 100).toFixed(1)}%`;
              }
            });
            
            const isMobilePhone = typeof window !== "undefined" && window.innerWidth < 768;
            const zoomStart = 0.62;
            if (p >= zoomStart) {
              // exitP goes 0 -> 1 smoothly between 0.62 and 0.85 (in parallel with phone zoom)
              const exitP = Math.min(1.0, (p - zoomStart) / 0.23);

              // 1. Watermark chars ('A', 'P', 'P', 'S') slide down yPercent 0 -> 100
              const watermarkChars = document.querySelectorAll(".bg-apps-char-inner");
              watermarkChars.forEach((el, idx) => {
                const charDelay = idx * 0.08;
                const charP = Math.max(0, Math.min(1, (exitP - charDelay) / (1 - charDelay)));
                (el as HTMLElement).style.transform = `translateY(${charP * 100}%)`;
              });

              // Maintain full container opacity (no container flat fade out!)
              if (bgAppsRef.current) bgAppsRef.current.style.opacity = "0.85";
              if (textRef.current) {
                textRef.current.style.opacity = "1";
                textRef.current.style.transform = isMobilePhone ? "translateX(-50%)" : "translateY(-50%)";
              }

              // 2. Subheader & heading chars slide down yPercent 0 -> 100
              const activeAppKey = renderedAppRef.current;
              const subHeaderChars = document.querySelectorAll(`.subheader-${activeAppKey} .char-inner`);
              subHeaderChars.forEach((el, idx) => {
                const charDelay = idx * 0.015;
                const charP = Math.max(0, Math.min(1, (exitP - charDelay) / (1 - charDelay)));
                (el as HTMLElement).style.transform = `translateY(${charP * 100}%)`;
              });

              const headingChars = document.querySelectorAll(`.heading-${activeAppKey} .char-inner`);
              headingChars.forEach((el, idx) => {
                const charDelay = 0.04 + idx * 0.015;
                const charP = Math.max(0, Math.min(1, (exitP - charDelay) / (1 - charDelay)));
                (el as HTMLElement).style.transform = `translateY(${charP * 100}%)`;
              });

              // 3. Paragraph glitch chars: opacity 1 -> 0 with staggered glitch timing
              const paragraphChars = document.querySelectorAll(`.paragraph-${activeAppKey} .char-glitch`);
              paragraphChars.forEach((el, idx) => {
                const staggerOffset = (((idx * 7) % 20) / 20) * 0.25;
                const charP = Math.max(0, Math.min(1, (exitP - staggerOffset) / (1 - staggerOffset)));
                (el as HTMLElement).style.opacity = (1 - charP).toString();
              });

              // 4. App card title & desc chars slide down yPercent 0 -> 100, cards fade
              const cardTitles = cardsContainerRef.current?.querySelectorAll(".app-card-title .char-inner");
              cardTitles?.forEach((el, idx) => {
                const charDelay = 0.08 + idx * 0.01;
                const charP = Math.max(0, Math.min(1, (exitP - charDelay) / (1 - charDelay)));
                (el as HTMLElement).style.transform = `translateY(${charP * 100}%)`;
              });

              const cardDescs = cardsContainerRef.current?.querySelectorAll(".app-card-desc .char-inner");
              cardDescs?.forEach((el, idx) => {
                const charDelay = 0.10 + idx * 0.008;
                const charP = Math.max(0, Math.min(1, (exitP - charDelay) / (1 - charDelay)));
                (el as HTMLElement).style.transform = `translateY(${charP * 100}%)`;
              });

              const appCards = cardsContainerRef.current?.querySelectorAll(".app-card");
              appCards?.forEach((el) => {
                const cardP = Math.max(0, Math.min(1, exitP / 0.8));
                (el as HTMLElement).style.opacity = (1 - cardP).toString();
              });
            } else {
              // Reset all transforms when scrolling back before zoom phase (< 0.62)
              const watermarkChars = document.querySelectorAll(".bg-apps-char-inner");
              watermarkChars.forEach((el) => {
                (el as HTMLElement).style.transform = "translateY(0%)";
              });
              if (bgAppsRef.current) bgAppsRef.current.style.opacity = "0.85";
              if (textRef.current) {
                textRef.current.style.opacity = "1";
                textRef.current.style.transform = isMobilePhone ? "translateX(-50%)" : "translateY(-50%)";
              }

              const activeAppKey = renderedAppRef.current;
              const subHeaderChars = document.querySelectorAll(`.subheader-${activeAppKey} .char-inner`);
              subHeaderChars.forEach((el) => {
                (el as HTMLElement).style.transform = "translateY(0%)";
              });
              const headingChars = document.querySelectorAll(`.heading-${activeAppKey} .char-inner`);
              headingChars.forEach((el) => {
                (el as HTMLElement).style.transform = "translateY(0%)";
              });
              const paragraphChars = document.querySelectorAll(`.paragraph-${activeAppKey} .char-glitch`);
              paragraphChars.forEach((el) => {
                (el as HTMLElement).style.opacity = "1";
              });
              const cardTitles = cardsContainerRef.current?.querySelectorAll(".app-card-title .char-inner");
              cardTitles?.forEach((el) => {
                (el as HTMLElement).style.transform = "translateY(0%)";
              });
              const cardDescs = cardsContainerRef.current?.querySelectorAll(".app-card-desc .char-inner");
              cardDescs?.forEach((el) => {
                (el as HTMLElement).style.transform = "translateY(0%)";
              });
              const appCards = cardsContainerRef.current?.querySelectorAll(".app-card");
              appCards?.forEach((el) => {
                (el as HTMLElement).style.opacity = "1";
              });
            }
          }
        },
      });

      // Broadcast apps-progress
      const appsProgressObj = { progress: 0 };
      tl.to(
        appsProgressObj,
        {
          progress: 1,
          ease: "none",
          duration: 1.0,
          onUpdate: () => {
            window.dispatchEvent(
              new CustomEvent("apps-progress", {
                detail: appsProgressObj.progress,
              }),
            );
          },
        },
        0,
      );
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
            ref={textRef}
            className="apps-text-container"
            style={{
              maxWidth: "460px",
              color: "#ffffff",
              position: "fixed",
              right: "18vw",
              top: "41vh",
              transform: "translateY(0%)",
              zIndex: 2,
              pointerEvents: "none",
              opacity: 0,
            }}
          >
            {(Object.keys(APP_CONTENT) as Array<keyof typeof APP_CONTENT>).map(
              (appKey) => {
                const content = APP_CONTENT[appKey];
                const isActive = renderedApp === appKey;

                return (
                  <div
                    key={appKey}
                    id={`content-${appKey}`}
                    style={{
                      position: appKey === "home" ? "relative" : "absolute",
                      top: appKey === "home" ? "auto" : 0,
                      left: appKey === "home" ? "auto" : 0,
                      width: "100%",
                      opacity: isActive ? 1 : 0,
                      pointerEvents: isActive ? "auto" : "none",
                      transition: "opacity 0.3s ease",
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
              },
            )}

            <div
              ref={cardsContainerRef}
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "1.25rem",
                pointerEvents: "auto",
                WebkitMaskImage:
                  "linear-gradient(to right, rgba(0,0,0,1) 0%, rgba(0,0,0,0.25) 100%)",
              }}
            >
              {[
                {
                  id: "aether",
                  name: "AETHER APP",
                  desc: "Native iOS spatial controls & real-time interface",
                  start: 0.1,
                  end: 0.28,
                },
                {
                  id: "neural",
                  name: "NEURAL MOBILE",
                  desc: "Interactive AI graph nodes & visualization",
                  start: 0.28,
                  end: 0.46,
                },
                {
                  id: "vortex",
                  name: "VORTEX PAY",
                  desc: "Secure 3D transactional wallet & dashboard",
                  start: 0.46,
                  end: 0.64,
                },
                {
                  id: "explore",
                  name: "INTERACTIVE MODE",
                  desc: "Explore Arvex OS freely before moving on",
                  start: 0.64,
                  end: 0.82,
                },
              ].map((app, idx) => {
                const isActive = renderedApp === app.id;
                const isAnyActive = renderedApp !== "home";
                const opacity = isAnyActive ? (isActive ? 1.0 : 0.4) : 1.0;

                // Compute per-app scroll progress (0.0 to 1.0)
                const rawAppP =
                  (appsProgress - app.start) / (app.end - app.start);
                const appP = Math.max(0, Math.min(1, rawAppP));
                const fillHeightPercentage = (appP * 100).toFixed(1);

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
                          height: `${fillHeightPercentage}%`,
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

              {renderedApp !== "home" &&
                !["aether", "neural", "vortex"].includes(renderedApp) && (
                  <div
                    className="app-card"
                    style={{
                      position: "relative",
                      paddingLeft: "1.25rem",
                      transition: "all 0.4s ease",
                      opacity: 1.0,
                      marginTop: "0.25rem",
                    }}
                  >
                    <div
                      style={{
                        position: "absolute",
                        left: 0,
                        top: 0,
                        bottom: 0,
                        width: "2px",
                        borderRadius: "1px",
                        background: "#38bdf8",
                        boxShadow: "0 0 10px #38bdf8",
                      }}
                    />
                    <span
                      className="app-card-title"
                      style={{
                        fontSize: "0.85rem",
                        fontWeight: 700,
                        color: "#38bdf8",
                        display: "block",
                        letterSpacing: "0.05em",
                      }}
                    >
                      CUSTOM APP
                    </span>
                    <span
                      className="app-card-desc"
                      style={{
                        fontSize: "0.75rem",
                        color: "rgba(255, 255, 255, 0.7)",
                        display: "block",
                        marginTop: "3px",
                      }}
                    >
                      Interactive easter egg application
                    </span>
                  </div>
                )}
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
          Based in the digital ether, Arvex is a collective of designers and
          engineers pushing the boundaries of web experiences.
        </p>
      </div>
    </section>
  );
};

export const Footer = () => {
  const [activated, setActivated] = useState(false);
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
    // ScrollTrigger refresh to ensure footer layout is calculated correctly after pinning
    ScrollTrigger.refresh();

    const darkSlider = document.querySelector(".dark-slider");

    const trigger = ScrollTrigger.create({
      trigger: footerRef.current,
      start: "top bottom",
      end: "top 20%",
      scrub: true,
      onEnter: () => {
        document.documentElement.classList.remove("dark-theme");
        window.dispatchEvent(new CustomEvent("dark-progress", { detail: 0.0 }));
        window.dispatchEvent(new CustomEvent("in-footer", { detail: true }));
        if (darkSlider) {
          gsap.set(darkSlider, { x: "-100vw" });
        }
      },
      onLeaveBack: () => {
        document.documentElement.classList.add("dark-theme");
        window.dispatchEvent(new CustomEvent("dark-progress", { detail: 1.0 }));
        window.dispatchEvent(
          new CustomEvent("footer-contact-click", { detail: false }),
        );
        window.dispatchEvent(new CustomEvent("in-footer", { detail: false }));
        if (darkSlider) {
          gsap.set(darkSlider, { x: "0vw" });
        }
      },
      onUpdate: (self) => {
        if (darkSlider) {
          gsap.set(darkSlider, { x: `${-self.progress * 100}vw` });
        }
        if (self.direction === -1) {
          const maxScroll =
            document.documentElement.scrollHeight - window.innerHeight;
          if (window.scrollY < maxScroll - 15) {
            setActivated(false);
            window.dispatchEvent(
              new CustomEvent("footer-contact-click", { detail: false }),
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
          © 2026 Arvex Business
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
          onMouseEnter={() => !activated && setHovered(true)}
          onMouseLeave={() => !activated && setHovered(false)}
          onClick={() => {
            if (!activated) {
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
          All rights reserved · Arvex Creative Systems · 2026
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
              href="mailto:arvex@gmail.com"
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
