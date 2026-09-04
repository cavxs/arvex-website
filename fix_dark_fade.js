const fs = require('fs');
let content = fs.readFileSync('src/components/Canvas3D.tsx', 'utf8');

content = content.replace(
  /const fadeOutFactor = Math.max\(0.0, 1.0 - darkProgress \* 3.0\);\s*\/\/\s*Fades out completely by darkProgress = 0.33\n\s*const currentOpacity = worksAlpha \* verticalVisibility \* domOpacity \* fadeOutFactor;/,
  `// Removed fadeOutFactor so cards do not fade out at the end, they just slide off screen
    const currentOpacity = worksAlpha * verticalVisibility * domOpacity;`
);

fs.writeFileSync('src/components/Canvas3D.tsx', content);
