const fs = require('fs');
let content = fs.readFileSync('src/components/Canvas3D.tsx', 'utf8');

// Replace the new vertical phone entrance logic with the old horizontal one
content = content.replace(
  /const targetX = isMobilePhoneView\s*\?\s*lerp\(0, 0, smoothedZoom\) \+ mouseParallaxX \+ pushX\s*:\s*lerp\(-20, 0, smoothedZoom\) \+ mouseParallaxX \+ pushX;\s*const targetY = isMobilePhoneView\s*\?\s*lerp\(lerp\(65, -7, smoothedEntry\), 0, smoothedZoom\) \+\s*mouseParallaxY \+\s*pushY\s*:\s*lerp\(lerp\(65, idleY, smoothedEntry\), 0, smoothedZoom\) \+\s*mouseParallaxY \+\s*pushY;/,
  `const targetX = isMobilePhoneView
          ? lerp(lerp(-70, 0, smoothedEntry), 0, smoothedZoom) +
            mouseParallaxX +
            pushX
          : lerp(lerp(-70, -20, smoothedEntry), 0, smoothedZoom) +
            mouseParallaxX +
            pushX;

        const targetY = isMobilePhoneView
          ? lerp(lerp(-2, -7, smoothedEntry), 0, smoothedZoom) +
            mouseParallaxY +
            pushY
          : lerp(idleY, 0, smoothedZoom) + mouseParallaxY + pushY;`
);

fs.writeFileSync('src/components/Canvas3D.tsx', content);
