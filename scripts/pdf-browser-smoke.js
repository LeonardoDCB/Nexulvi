'use strict';
const { chromium } = require('playwright');
const { AxeBuilder } = require('@axe-core/playwright');
const assert = require('node:assert/strict');
const { jsPDF } = require('jspdf');
const config = require('../site.config');
const base = process.env.TEST_URL || `http://127.0.0.1:4173${new URL(config.siteUrl).pathname}`;

(async () => {
  const browser = await chromium.launch(process.env.BROWSER_CHANNEL ? { channel: process.env.BROWSER_CHANNEL } : {});
  try {
    for (const width of [320, 390, 768, 1440]) for (const theme of ['light', 'dark']) {
      const context = await browser.newContext({ viewport: { width, height: 900 } });
      const page = await context.newPage();
      const failures = [];
      page.on('pageerror', (error) => failures.push(error.message));
      await page.goto(new URL('texto-para-pdf.html', base).href);
      if (theme === 'dark') await page.locator('#theme-toggle').click();
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `overflow ${width}/${theme}`);
      const textAudit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
      assert.equal(textAudit.violations.length, 0, `axe texto→PDF ${width}/${theme}: ${JSON.stringify(textAudit.violations.map((item) => ({ id: item.id, nodes: item.nodes.map((node) => node.target) })))}`);
      if (width === 320 && theme === 'light') {
        await page.locator('#pdf-text-input').fill(('Olá, ação, coração e informação. Segunda linha.\n').repeat(1800));
        await page.locator('#pdf-generate').click();
        assert.match(await page.locator('#pdf-status').textContent(), /PDF pronto: (?!1 página)/, 'deve paginar texto longo preservando UTF-8');
      }
      assert.deepEqual(failures, []);
      await page.goto(new URL('pdf-para-texto.html', base).href);
      if (theme === 'dark') await page.locator('#theme-toggle').click();
      const extractAudit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
      assert.equal(extractAudit.violations.length, 0, `axe PDF→texto ${width}/${theme}: ${JSON.stringify(extractAudit.violations.map((item) => ({ id: item.id, nodes: item.nodes.map((node) => node.target) })))}`);
      assert.deepEqual(failures, []);
      await context.close();
    }
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const fixture = new jsPDF(); fixture.text('Olá, ação, coração e informação', 18, 18);
    await page.goto(new URL('pdf-para-texto.html', base).href);
    await page.locator('#pdf-source').setInputFiles({ name: 'texto.pdf', mimeType: 'application/pdf', buffer: Buffer.from(fixture.output('arraybuffer')) });
    await page.locator('#pdf-extract').click();
    await page.waitForFunction(() => !document.querySelector('#pdf-extract').disabled);
    assert.match(await page.locator('#pdf-text-output').inputValue(), /Olá, ação, coração e informação/);
    await page.locator('#pdf-source').setInputFiles({ name: 'falso.pdf', mimeType: 'application/pdf', buffer: Buffer.from('not a PDF') });
    await page.locator('#pdf-extract').click();
    await page.waitForFunction(() => !document.querySelector('#pdf-extract').disabled);
    assert.match(await page.locator('#pdf-status').textContent(), /assinatura do arquivo não é válida/);
    const scanned = new jsPDF(); scanned.addPage();
    await page.locator('#pdf-source').setInputFiles({ name: 'digitalizado.pdf', mimeType: 'application/pdf', buffer: Buffer.from(scanned.output('arraybuffer')) });
    await page.locator('#pdf-extract').click();
    await page.waitForFunction(() => !document.querySelector('#pdf-extract').disabled);
    assert.match(await page.locator('#pdf-status').textContent(), /OCR não está disponível/);
    await page.close();
    console.log('PDF browser smoke: geração paginada, extração UTF-8, entrada inválida, PDF sem texto e axe em 4 viewports × 2 temas.');
  } finally { await browser.close(); }
})().catch((error) => { console.error(error); process.exitCode = 1; });
