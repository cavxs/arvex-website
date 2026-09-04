const fs = require('fs');
let content = fs.readFileSync('src/components/Sections.tsx', 'utf8');

// 1. Remove initial transform: translateY(100vh) in CSS of verticalRef
content = content.replace(
  /transform: "translateY\\(100vh\\)", \/\/ Set default off-screen/g,
  'transform: "translateY(0)", // Start visible'
);

// 2. Adjust timeline in Works section
const timelineSearch = `      const cardEntranceStart = 0.0;
      const cardEntranceDuration = 0.25;
      const firstCardEnd = cardEntranceStart + cardEntranceDuration;
      const descFadeStart = isMobile ? 0.02 : 0.05;
      const descFadeDuration = isMobile ? 0.18 : 0.2;
      const scrollDuration = 1.0 - firstCardEnd;`;

const timelineReplace = `      const descFadeStart = 0.0;
      const descFadeDuration = isMobile ? 0.18 : 0.2;
      const slideOutStart = SITE_CONFIG.works.slideOutStart ?? 0.82;
      const slideOutDuration = SITE_CONFIG.works.slideOutDuration ?? 0.32;
      const scrollDuration = slideOutStart; // Scroll finishes exactly when slide-out starts`;

content = content.replace(timelineSearch, timelineReplace);

const initialAnimationSearch = `      // Start position: Offscreen to the bottom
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
      );`;

content = content.replace(initialAnimationSearch, '');

const continuousScrollSearch = `      // 2. Continuous Vertical Scroll for the rest of the cards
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
      const slideOutDuration = SITE_CONFIG.works.slideOutDuration ?? 0.32;`;

const continuousScrollReplace = `      // 1. Continuous Vertical Scroll for the rest of the cards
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
        0.0,
      );

      // 1.5 Transition to Dark Theme only when sliding out to Apps`;

content = content.replace(continuousScrollSearch, continuousScrollReplace);

const slideOutSearch = `      // 1. Slide the website window (horizontalRef) completely off-screen with smooth speed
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
      );`;

const slideOutReplace = `      // 2. Slide the website window completely off-screen with smooth speed (matching dark slider speed)
      tl.to(
        horizontalRef.current,
        {
          y: () => {
            if (!horizontalRef.current) return 0;
            return -(horizontalRef.current.scrollHeight); // Move up by exactly 1 window.innerHeight
          },
          ease: "power1.inOut",
          duration: slideOutDuration,
        },
        slideOutStart,
      );`;

content = content.replace(slideOutSearch, slideOutReplace);

fs.writeFileSync('src/components/Sections.tsx', content);
