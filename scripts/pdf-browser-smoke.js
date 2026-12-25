'use strict';
const { chromium } = require('playwright');
const { AxeBuilder } = require('@axe-core/playwright');
const assert = require('node:assert/strict');
const { jsPDF } = require('jspdf');
const { PDFDocument } = require('@cantoo/pdf-lib');
const fs = require('node:fs');

async function downloadBytes(page, selector) {
  const event = page.waitForEvent('download');
  await page.locator(selector).click();
  const download = await event;
  return fs.readFileSync(await download.path());
}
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
      if (((await page.locator('html').getAttribute('data-theme')) || 'light') !== theme) await page.locator('#theme-toggle').click();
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
      if (((await page.locator('html').getAttribute('data-theme')) || 'light') !== theme) await page.locator('#theme-toggle').click();
      const extractAudit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
      assert.equal(extractAudit.violations.length, 0, `axe PDF→texto ${width}/${theme}: ${JSON.stringify(extractAudit.violations.map((item) => ({ id: item.id, nodes: item.nodes.map((node) => node.target) })))}`);
      assert.deepEqual(failures, []);
      await context.close();
    }
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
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
    const imageFixtures = await page.evaluate(() => {
      const canvas = document.createElement('canvas'); canvas.width = 32; canvas.height = 24;
      const context = canvas.getContext('2d'); context.fillStyle = 'rgba(20, 90, 180, .5)'; context.fillRect(0, 0, 32, 24);
      return { png: canvas.toDataURL('image/png').split(',')[1], webp: canvas.toDataURL('image/webp').split(',')[1] };
    });
    const tinyPng = Buffer.from(imageFixtures.png, 'base64');
    const tinyWebp = Buffer.from(imageFixtures.webp, 'base64');
    await page.goto(new URL('imagens-para-pdf.html', base).href);
    const imageAudit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    assert.equal(imageAudit.violations.length, 0, `axe imagem para PDF: ${JSON.stringify(imageAudit.violations.map((item) => item.id))}`);
    await page.locator('#image-pdf-files').setInputFiles([
      { name: 'transparente.png', mimeType: 'image/png', buffer: tinyPng },
      { name: 'segunda.webp', mimeType: 'image/webp', buffer: tinyWebp }
    ]);
    await page.locator('#image-pdf-create').click();
    await page.waitForFunction(() => document.querySelector('#image-pdf-status').textContent.includes('2 páginas'));
    const imagePdf = await downloadBytes(page, '#image-pdf-download');
    assert.equal((await PDFDocument.load(imagePdf)).getPageCount(), 2, 'cada imagem deve virar uma página conferível');

    const reorderFixture = new jsPDF({ unit: 'pt', format: [100, 100] });
    reorderFixture.addPage([200, 200]); reorderFixture.addPage([300, 300]);
    const reorderBytes = Buffer.from(reorderFixture.output('arraybuffer'));
    const otherFixture = new jsPDF(); otherFixture.addPage();
    await page.goto(new URL('editar-pdf.html', base).href);
    const editAudit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    assert.equal(editAudit.violations.length, 0, `axe manipulação PDF: ${JSON.stringify(editAudit.violations.map((item) => item.id))}`);
    await page.locator('#pdf-edit-operation').selectOption('reorder');
    await page.locator('#pdf-edit-files').setInputFiles({ name: 'tres-paginas.pdf', mimeType: 'application/pdf', buffer: reorderBytes });
    await page.waitForFunction(() => document.querySelector('#pdf-edit-info').textContent.includes('3 páginas'));
    await page.locator('#pdf-edit-order').fill('3, 1, 2');
    await page.locator('#pdf-edit-run').click();
    await page.waitForFunction(() => document.querySelector('#pdf-edit-status').textContent.includes('3 páginas'));
    const reorderedBytes = await downloadBytes(page, '#pdf-edit-download');
    const reordered = await PDFDocument.load(reorderedBytes);
    assert.deepEqual(reordered.getPages().map((entry) => Math.round(entry.getWidth())), [300, 100, 200], 'a nova ordem precisa ser aplicada ao resultado');
    await page.locator('#pdf-edit-operation').selectOption('split');
    await page.locator('#pdf-edit-files').setInputFiles({ name: 'tres-paginas.pdf', mimeType: 'application/pdf', buffer: reorderBytes });
    await page.waitForFunction(() => document.querySelector('#pdf-edit-info').textContent.includes('3 páginas'));
    await page.locator('#pdf-edit-range').fill('2-3');
    await page.locator('#pdf-edit-run').click();
    await page.waitForFunction(() => document.querySelector('#pdf-edit-status').textContent.includes('2 páginas'));
    await page.locator('#pdf-edit-operation').selectOption('merge');
    await page.locator('#pdf-edit-files').setInputFiles([
      { name: 'a.pdf', mimeType: 'application/pdf', buffer: reorderBytes },
      { name: 'b.pdf', mimeType: 'application/pdf', buffer: Buffer.from(otherFixture.output('arraybuffer')) }
    ]);
    await page.waitForFunction(() => document.querySelector('#pdf-edit-info').textContent.includes('b.pdf'));
    await page.locator('#pdf-edit-run').click();
    await page.waitForFunction(() => !document.querySelector('#pdf-edit-run').disabled);
    assert.match(await page.locator('#pdf-edit-status').textContent(), /5 páginas/, 'a junção deve relatar a contagem final de páginas');
    await page.locator('#pdf-edit-operation').selectOption('rotate');
    await page.locator('#pdf-edit-files').setInputFiles({ name: 'tres-paginas.pdf', mimeType: 'application/pdf', buffer: reorderBytes });
    await page.waitForFunction(() => document.querySelector('#pdf-edit-info').textContent.includes('3 páginas'));
    await page.locator('#pdf-edit-range').fill('2');
    await page.locator('#pdf-edit-run').click();
    await page.waitForFunction(() => document.querySelector('#pdf-edit-status').textContent.includes('3 páginas'));
    const rotatedBytes = await downloadBytes(page, '#pdf-edit-download');
    const rotated = await PDFDocument.load(rotatedBytes);
    assert.equal(rotated.getPages()[1].getRotation().angle, 90, 'a rotação selecionada deve ser confirmável no PDF de saída');
    await page.locator('#pdf-edit-operation').selectOption('merge');
    await page.locator('#pdf-edit-files').setInputFiles([
      { name: 'ruim.pdf', mimeType: 'application/pdf', buffer: Buffer.from('arquivo inválido') },
      { name: 'b.pdf', mimeType: 'application/pdf', buffer: Buffer.from(otherFixture.output('arraybuffer')) }
    ]);
    await page.waitForFunction(() => document.querySelector('#pdf-edit-info').textContent.includes('ruim.pdf'));
    assert.equal(await page.locator('#pdf-edit-download').isVisible(), false, 'arquivo inválido não pode anunciar resultado falso');
    await context.close();
    console.log('PDF browser smoke: geração paginada, extração UTF-8, entrada inválida, PDF sem texto e axe em 4 viewports × 2 temas.');
  } finally { await browser.close(); }
})().catch((error) => { console.error(error); process.exitCode = 1; });
