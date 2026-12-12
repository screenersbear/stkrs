// Redraws ui/icon-180.png and ui/icon-512.png (the phone's home-screen icons) from ui/icon.svg, in Playwright's
// Chromium. Run after changing the svg: node tools/icon-png.mjs
import { chromium } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const svg = await readFile(new URL('../ui/icon.svg', import.meta.url), 'utf8');
const browser = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
try {
  for (const side of [180, 512]) {
    const page = await browser.newPage({ viewport: { width: side, height: side } });
    await page.setContent(`<style>html,body{margin:0;background:#FAFAF7}svg{display:block;width:${side}px;height:${side}px}</style>${svg}`);
    await page.screenshot({ path: new URL(`../ui/icon-${side}.png`, import.meta.url).pathname, omitBackground: false });
    await page.close();
  }
} finally {
  await browser.close();
}
