const fs = require('fs');
let content = fs.readFileSync('src/components/Sections.tsx', 'utf8');

content = content.replace(
  /id="hero"\n\s*style=\{\{\n\s*height: "100dvh",\n\s*display: "flex",\n\s*alignItems: "flex-end",\n\s*justifyContent: "center",\n\s*paddingBottom: isMobileDevice \? "8vh" : "12vh",\n\s*overflow: isMobileDevice \? "visible" : "hidden",\n\s*position: "relative",\n\s*\}\}/g,
  \`id="hero"
      style={{
        height: "100dvh",
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
        paddingBottom: isMobileDevice ? "8vh" : "12vh",
        overflow: isMobileDevice ? "visible" : "hidden",
        position: "relative",
        zIndex: 10,
      }}\`
);

content = content.replace(
  /id="works"\n\s*ref=\{containerRef\}\n\s*style=\{\{\n\s*marginTop: "-40vh",\n\s*position: "relative",\n\s*height: "100dvh",\n\s*width: "100%",\n\s*overflow: "hidden",\n\s*backgroundColor: "transparent",\n\s*\}\}/g,
  \`id="works"
      ref={containerRef}
      style={{
        marginTop: "-80vh",
        position: "relative",
        height: "100dvh",
        width: "100%",
        overflow: "hidden",
        backgroundColor: "transparent",
        zIndex: 5,
      }}\`
);

fs.writeFileSync('src/components/Sections.tsx', content);
