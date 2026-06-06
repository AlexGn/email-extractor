const fs = require('fs');
const path = require('path');

const buildDir = path.join(__dirname, '..', '.output/chrome-mv3');
const cssPath = path.join(buildDir, 'assets/popup-DGZy7QOP.css');
const htmlPath = path.join(buildDir, 'popup.html');

if (!fs.existsSync(cssPath)) {
  console.error('CSS file not found');
  process.exit(1);
}

const css = fs.readFileSync(cssPath, 'utf-8');

const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=380, initial-scale=1.0">
    <title>Email Extractor</title>
    <style>
${css}
    </style>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="chunks/popup-DX93wZK1.js"></script>
  </body>
</html>`;

fs.writeFileSync(htmlPath, html);
console.log('✅ popup.html with inline CSS created');
