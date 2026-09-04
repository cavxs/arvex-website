const fs = require('fs');
const content = fs.readFileSync('src/components/Sections.tsx', 'utf8');

const oldTimelineStart = content.indexOf('  useEffect(() => {\n    const section = containerRef.current;');
const oldTimelineEnd = content.indexOf('      {/* Dynamic bottom-right text that glitch-scrambles for the active website */}');

const newCode = `  useEffect(() => {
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
          end: \`+=\${worksScrollDuration}%\`,
          scrub: true,
          pin: true,
          onUpdate: (self) => {
            const windowCenter =
              typeof window !== "undefined" ? window.innerHeight / 2 : 400;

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
              const cardCenter = rect.top + rect.height / 2;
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

      // Start position: Offscreen to the bottom
      tl.set(horizontalRef.current, {
        y: () => (typeof window !== "undefined" ? window.innerHeight : 1000),
      });

      // 1. First card slides in from the bottom
      tl.to(
        horizontalRef.current,
        {
          y: 0,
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

      // 2. Continuous Vertical Scroll for the rest of the cards
      tl.to(
        horizontalRef.current,
        {
          y: () => {
            if (!horizontalRef.current) return 0;
            return -(horizontalRef.current.scrollHeight - window.innerHeight);
          },
          ease: "none",
          duration: scrollDuration,
        },
        firstCardEnd,
      );

      // 1.5 Transition to Dark Theme only when sliding out to Apps
      const slideOutStart = SITE_CONFIG.works.slideOutStart ?? 0.82;
      const slideOutDuration = SITE_CONFIG.works.slideOutDuration ?? 0.32;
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

      // Slide the dark panel in from the bottom smoothly
      const darkSlider = document.querySelector(".dark-slider");
      if (darkSlider) {
        tl.to(
          darkSlider,
          {
            y: "0vh",
            ease: "power2.inOut",
            duration: slideOutDuration,
          },
          slideOutStart,
        );
      }

      // Slide-out phase:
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

      // 1. Slide the website window (horizontalRef) completely off-screen with smooth speed
      tl.to(
        horizontalRef.current,
        {
          y: () => {
            if (!horizontalRef.current) return 0;
            return -(horizontalRef.current.scrollHeight + window.innerHeight);
          },
          ease: "power1.inOut",
          duration: slideOutDuration,
        },
        slideOutStart,
      );

      // 3. Slide the website watermark (bgWebsiteRef) to the top with smooth speed
      if (bgWebsiteRef.current) {
        const isMobilePhone =
          typeof window !== "undefined" && window.innerWidth < 768;
        tl.to(
          bgWebsiteRef.current,
          {
            y: isMobilePhone ? "-250vh" : "-100vh",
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
          flexDirection: "column",
          gap: "4vh",
          paddingTop: "2vh",
          paddingBottom: "2vh",
          width: "100%",
          height: "max-content",
          willChange: "transform",
          transform: "translateY(100vh)", // Set default off-screen
        }}
      >
        {SITE_CONFIG.works.items.map((item, idx) => (
          <div
            key={item.id}
            style={{
              width: "100%",
              height: "96vh",
              minHeight: "96vh",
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
                id={\`work-card-\${idx}\`}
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
                  willChange: "transform",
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

`;

const replaced = content.substring(0, oldTimelineStart) + newCode + content.substring(oldTimelineEnd);

fs.writeFileSync('src/components/Sections.tsx', replaced);
