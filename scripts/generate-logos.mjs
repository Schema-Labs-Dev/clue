import puppeteer from 'puppeteer';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(__dirname, '..', 'public');

async function generateLogo(browser) {
  const page = await browser.newPage();
  await page.setViewport({ width: 200, height: 40, deviceScaleFactor: 2 });
  await page.setContent(`
    <html>
      <head>
        <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@700&display=swap" rel="stylesheet">
        <style>
          * { margin: 0; padding: 0; }
          body {
            width: 200px;
            height: 40px;
            display: flex;
            align-items: center;
            justify-content: center;
            background: transparent;
          }
          .logo {
            font-family: 'DM Sans', sans-serif;
            font-weight: 700;
            font-size: 24px;
            color: #ffffff;
            letter-spacing: 0.2em;
            text-transform: uppercase;
          }
        </style>
      </head>
      <body>
        <div class="logo">CLUE</div>
      </body>
    </html>
  `);
  // Wait for font to load
  await page.evaluateHandle('document.fonts.ready');
  await new Promise(r => setTimeout(r, 500));

  const outputPath = path.join(publicDir, 'clue-logo.png');
  await page.screenshot({ path: outputPath, omitBackground: true });
  console.log(`Generated: ${outputPath}`);
  await page.close();
}

async function generateFavicon(browser) {
  const page = await browser.newPage();
  await page.setViewport({ width: 32, height: 32, deviceScaleFactor: 4 });
  await page.setContent(`
    <html>
      <head>
        <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@700&display=swap" rel="stylesheet">
        <style>
          * { margin: 0; padding: 0; }
          body {
            width: 32px;
            height: 32px;
            display: flex;
            align-items: center;
            justify-content: center;
            background: transparent;
          }
          .icon {
            width: 32px;
            height: 32px;
            background: #223454;
            border-radius: 6px;
            display: flex;
            align-items: center;
            justify-content: center;
          }
          .letter {
            font-family: 'DM Sans', sans-serif;
            font-weight: 700;
            font-size: 22px;
            color: #ffffff;
            line-height: 1;
          }
        </style>
      </head>
      <body>
        <div class="icon">
          <span class="letter">C</span>
        </div>
      </body>
    </html>
  `);
  await page.evaluateHandle('document.fonts.ready');
  await new Promise(r => setTimeout(r, 500));

  const outputPath = path.join(publicDir, 'favicon.ico');
  await page.screenshot({
    path: outputPath,
    omitBackground: true,
    clip: { x: 0, y: 0, width: 32, height: 32 },
  });
  console.log(`Generated: ${outputPath}`);
  await page.close();
}

async function generateAppleTouchIcon(browser) {
  const page = await browser.newPage();
  await page.setViewport({ width: 180, height: 180, deviceScaleFactor: 1 });
  await page.setContent(`
    <html>
      <head>
        <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@700&display=swap" rel="stylesheet">
        <style>
          * { margin: 0; padding: 0; }
          body {
            width: 180px;
            height: 180px;
            display: flex;
            align-items: center;
            justify-content: center;
            background: transparent;
          }
          .icon {
            width: 180px;
            height: 180px;
            background: #223454;
            border-radius: 32px;
            display: flex;
            align-items: center;
            justify-content: center;
          }
          .letter {
            font-family: 'DM Sans', sans-serif;
            font-weight: 700;
            font-size: 120px;
            color: #ffffff;
            line-height: 1;
          }
        </style>
      </head>
      <body>
        <div class="icon">
          <span class="letter">C</span>
        </div>
      </body>
    </html>
  `);
  await page.evaluateHandle('document.fonts.ready');
  await new Promise(r => setTimeout(r, 500));

  const outputPath = path.join(publicDir, 'apple-touch-icon.png');
  await page.screenshot({
    path: outputPath,
    omitBackground: true,
    clip: { x: 0, y: 0, width: 180, height: 180 },
  });
  console.log(`Generated: ${outputPath}`);
  await page.close();
}

async function main() {
  const browser = await puppeteer.launch({ headless: true });
  try {
    await generateLogo(browser);
    await generateFavicon(browser);
    await generateAppleTouchIcon(browser);
    console.log('All assets generated successfully!');
  } finally {
    await browser.close();
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
