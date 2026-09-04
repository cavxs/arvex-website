const fs = require('fs');
let content = fs.readFileSync('src/components/Sections.tsx', 'utf8');

// The wrapper currently has:
// width: "100%",
// height: "96vh",
// minHeight: "96vh",

content = content.replace(
  /width: "100%",\s+height: "96vh",\s+minHeight: "96vh",/g,
  'width: "100%",\n              height: "90vh",\n              minHeight: "90vh",'
);

fs.writeFileSync('src/components/Sections.tsx', content);
