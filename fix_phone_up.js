const fs = require('fs');
let content = fs.readFileSync('src/components/Canvas3D.tsx', 'utf8');

content = content.replace(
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
          : lerp(idleY, 0, smoothedZoom) + mouseParallaxY + pushY;`,
  `// Vertical entrance from the bottom to match vertical scroll flow
        const targetX = isMobilePhoneView
          ? lerp(0, 0, smoothedZoom) + mouseParallaxX + pushX
          : lerp(-20, 0, smoothedZoom) + mouseParallaxX + pushX;

        const targetY = isMobilePhoneView
          ? lerp(lerp(120, -7, smoothedEntry), 0, smoothedZoom) +
            mouseParallaxY +
            pushY
          : lerp(lerp(120, idleY, smoothedEntry), 0, smoothedZoom) +
            mouseParallaxY +
            pushY;`
);

fs.writeFileSync('src/components/Canvas3D.tsx', content);
