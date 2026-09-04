const fs = require('fs');
let content = fs.readFileSync('src/components/Sections.tsx', 'utf8');

// 1. Add marginTop: "-40vh" to Works container
content = content.replace(
  /id="works"\n\s*ref=\{containerRef\}\n\s*style=\{\{\n\s*position: "relative",\n\s*height: "100dvh",\n\s*width: "100%",/g,
  \`id="works"
      ref={containerRef}
      style={{
        marginTop: "-40vh",
        position: "relative",
        height: "100dvh",
        width: "100%",\`
);

// 2. Adjust slideOutStart and scrollDuration to create a pause before the dark curtain
const timelineSearch = \`      const descFadeStart = 0.0;
      const descFadeDuration = isMobile ? 0.18 : 0.2;
      const slideOutStart = SITE_CONFIG.works.slideOutStart ?? 0.82;
      const slideOutDuration = SITE_CONFIG.works.slideOutDuration ?? 0.32;
      const scrollDuration = slideOutStart; // Scroll finishes exactly when slide-out starts\`;

const timelineReplace = \`      const descFadeStart = 0.0;
      const descFadeDuration = isMobile ? 0.18 : 0.2;
      const scrollDuration = 0.80; // Cards finish scrolling at 0.80 and sit for a moment
      const slideOutStart = 0.88; // Dark curtain starts later
      const slideOutDuration = 0.32;\`;

content = content.replace(timelineSearch, timelineReplace);

// 3. Make sure the description text fades out exactly when slideOutStart happens
// (It already uses slideOutStart, so it's fine)

fs.writeFileSync('src/components/Sections.tsx', content);
