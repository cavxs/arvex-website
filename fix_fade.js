const fs = require('fs');
let content = fs.readFileSync('src/components/Canvas3D.tsx', 'utf8');

content = content.replace(
  /if \(bottomEdge < 0\) \{\s+verticalVisibility = Math.max\(0.0, 1.0 \+ bottomEdge \/ fadeBuffer\);\s+\} else if \(topEdge > windowHeight\) \{\s+verticalVisibility = Math.max\(\s+0.0,\s+1.0 - \(topEdge - windowHeight\) \/ fadeBuffer,\s+\);\s+\}/,
  '// Fading logic removed per user request to not fade out at the end\n    verticalVisibility = 1.0;'
);

fs.writeFileSync('src/components/Canvas3D.tsx', content);
