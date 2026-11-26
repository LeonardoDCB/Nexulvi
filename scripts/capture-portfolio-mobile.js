'use strict';

const { chromium } = require('playwright');
const path = require('node:path');
const fs = require('node:fs');

(async () => {
  const browser = await chromium.launch(process.env.BROWSER_CHANNEL ? { channel: process.env.BROWSER_CHANNEL } : {});
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'reduce'
    });
    await page.goto('https://amandapetsitter.com', { waitUntil: 'domcontentloaded', timeout: 45000 });
    await page.locator('h1').first().waitFor({ state: 'visible', timeout: 20000 });
    await page.evaluate(() => document.fonts.ready);
    const screenshot = await page.screenshot({
      type: 'jpeg',
      quality: 76,
      animations: 'disabled',
      timeout: 30000
    });
    const webp = await page.evaluate(async (source) => {
      const image = new Image();
      image.src = source;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = 390;
      canvas.height = 844;
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/webp', 0.8);
    }, `data:image/jpeg;base64,${screenshot.toString('base64')}`);
    fs.writeFileSync(path.resolve(__dirname, '../assets/amanda-petsitter-mobile-preview.webp'), Buffer.from(webp.split(',')[1], 'base64'));
    console.log('Captura móvel otimizada salva em assets/amanda-petsitter-mobile-preview.webp');
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
