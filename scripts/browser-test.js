'use strict';
const { chromium } = require('playwright');
const { AxeBuilder } = require('@axe-core/playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const config = require('../site.config');
const { jsPDF } = require('jspdf');
const XLSX = require('xlsx');
const JSZip = require('jszip');
const base = process.env.TEST_URL || `http://127.0.0.1:4173${new URL(config.siteUrl).pathname}`;
const artifacts = path.resolve(__dirname, '../test-results');

(async () => {
  fs.mkdirSync(artifacts, { recursive: true });
  const browser = await chromium.launch(process.env.BROWSER_CHANNEL ? { channel: process.env.BROWSER_CHANNEL } : {});
  const failures = [];
  const results = [];
  const editorialResults = [];
  try {
    for (const width of [320, 375, 390, 768, 1024, 1440, 1920]) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
      const page = await context.newPage();
      page.on('pageerror', (error) => failures.push(`${width}: ${error.message}`));
      page.on('console', (message) => { if (message.type() === 'error') failures.push(`${width}: ${message.text()}`); });
      page.on('response', (response) => { if (response.status() >= 400) failures.push(`${width}: HTTP ${response.status()} ${response.url()}`); });
      await page.goto(base);
      await page.evaluate(() => document.fonts.ready);
      await page.locator('.product-miauforia img').scrollIntoViewIfNeeded();
      await page.locator('.product-miauforia img').evaluate((image) => image.decode());
      await page.evaluate(() => scrollTo(0, 0));
      assert.equal(await page.locator('h1').count(), 1);
      assert.equal(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches), true);
      assert.deepEqual(await page.evaluate(() => {
        const reduced = getComputedStyle(document.querySelector('.service-card'));
        return {
          scrollBehavior: getComputedStyle(document.documentElement).scrollBehavior,
          transitionDuration: reduced.transitionDuration,
          animationName: reduced.animationName
        };
      }), { scrollBehavior: 'auto', transitionDuration: '0s', animationName: 'none' }, 'Movimento reduzido deve suprimir rolagem suave, transições e animações.');
      assert.equal(await page.locator('.product-card').count(), 5);
      assert.equal(await page.locator('.market-item').count(), 4, 'A home deve exibir os segmentos sem alegar clientes.');
      assert.equal(await page.locator('.footer-columns h2').first().evaluate((element) => getComputedStyle(element).fontSize), '16px', 'Hierarquia do rodapé deve manter rótulos legíveis sem competir com títulos de seção.');
      for (const theme of ['light', 'dark']) {
        if (await page.getAttribute('html', 'data-theme') !== theme) await page.locator('#theme-toggle').click();
        const metrics = await page.evaluate(() => ({ viewport: innerWidth, content: document.documentElement.scrollWidth }));
        assert.ok(metrics.content <= metrics.viewport, `Overflow em ${width}/${theme}: ${JSON.stringify(metrics)}`);
        const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice']).analyze();
        const violations = audit.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => ({ target: n.target, summary: n.failureSummary })) }));
        if (violations.length) failures.push({ width, theme, violations });
        results.push({ width, theme, violations: violations.length });
        await page.screenshot({ path: path.join(artifacts, `home-${width}-${theme}.png`), fullPage: true });
        await page.screenshot({ path: path.join(artifacts, `hero-${width}-${theme}.png`) });
      }
      await page.locator('#theme-toggle').click();
      const savedTheme = await page.getAttribute('html', 'data-theme');
      await page.reload();
      assert.equal(await page.getAttribute('html', 'data-theme'), savedTheme);
      if (width <= 1024) {
        await page.locator('#menu-toggle').click();
      assert.equal(await page.getAttribute('#menu-toggle', 'aria-expanded'), 'true');
        await page.keyboard.press('Escape');
        assert.equal(await page.getAttribute('#menu-toggle', 'aria-expanded'), 'false');
        assert.equal(await page.evaluate(() => document.activeElement.id), 'menu-toggle');
        await page.keyboard.press('Space');
        assert.equal(await page.getAttribute('#menu-toggle', 'aria-expanded'), 'true');
        await page.keyboard.press('Tab');
        assert.equal(await page.evaluate(() => document.activeElement.closest('#mobile-nav')?.id), 'mobile-nav');
        await Promise.all([page.waitForURL('**/ferramentas.html'), page.keyboard.press('Enter')]);
        assert.ok(page.url().endsWith('/ferramentas.html'));
      }
      await context.close();
    }
    const secondaryContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await secondaryContext.newPage();
    await page.goto(new URL('ferramentas.html', base).href);
    assert.equal(await page.locator('.tool-card:visible').count(), 25, 'O catálogo deve incluir as ferramentas de PDF, imagem, planilha e documento.');
    await page.locator('#tool-search').fill('VALIDAR');
    assert.equal(await page.locator('.tool-card:visible').count(), 3, 'A busca deve ignorar maiúsculas e localizar JSON, XML e YAML.');
    await page.locator('[data-tool-filter="Texto"]').click();
    assert.equal(await page.locator('.tool-card:visible').count(), 0, 'Categoria e busca devem ser combinadas.');
    assert.equal(await page.locator('[data-tool-empty]').isVisible(), true, 'A busca vazia deve mostrar uma mensagem.');
    await page.locator('#tool-search').fill('PALAVRAS');
    assert.equal(await page.locator('.tool-card:visible').count(), 1, 'A busca deve ignorar caixa e encontrar sinônimos.');
    await page.locator('[data-tool-filter="all"]').click();
    await page.locator('#tool-search').fill('');
    assert.equal(await page.locator('.tool-card:visible').count(), 25, 'Limpar os filtros deve restaurar o catálogo.');
    await page.locator('[data-tool-filter="Imagens"]').click();
    assert.equal(await page.locator('.tool-card:visible').count(), 4, 'O filtro Imagens deve mostrar as quatro ferramentas novas.');
    assert.equal((await page.locator('.tool-card:visible a').allTextContents()).some((item) => item.includes('favicon')), true);
    await page.locator('[data-tool-filter="all"]').click();
    await page.goto(new URL('csv-json.html', base).href);
    await page.locator('#csv-delimiter').selectOption(';');
    await page.locator('#tool-input').fill('nome;observação\n"Ana; Maria";"disse ""oi"""');
    await page.locator('[data-tool-run]').click();
    assert.match(await page.locator('#tool-output').inputValue(), /Ana; Maria/);
    assert.match(await page.locator('#tool-output').inputValue(), /disse \\"oi\\"/);
    await page.locator('#csv-direction').selectOption('json-csv');
    await page.locator('#tool-input').fill('[{"nome":"Ana; Maria","observação":"disse \\"oi\\""}]');
    await page.locator('[data-tool-run]').click();
    assert.match(await page.locator('#tool-output').inputValue(), /"Ana; Maria"/);
    assert.match(await page.locator('#tool-output').inputValue(), /"disse ""oi"""/);
    await page.goto(new URL('utilidades-de-texto.html?acao=accent', base).href);
    await page.locator('#tool-input').fill('Ação, pão e coração!');
    await page.locator('[data-tool-run]').click();
    assert.equal(await page.locator('#tool-output').inputValue(), 'Acao, pao e coracao!');
    await page.goto(new URL('utilidades-de-texto.html?acao=slug', base).href);
    await page.locator('#tool-input').fill('Criação de Sites & Sistemas');
    await page.locator('[data-tool-run]').click();
    assert.equal(await page.locator('#tool-output').inputValue(), 'criacao-de-sites-sistemas');
    await page.goto(new URL('utilidades-de-texto.html?acao=compare', base).href);
    await page.locator('#tool-input').fill('linha antiga\nigual');
    await page.locator('[data-tool-run]').click();
    assert.match(await page.locator('.tool-status').innerText(), /segundo texto/i);
    await page.locator('#tool-compare-input').fill('linha nova\nigual');
    await page.locator('[data-tool-run]').click();
    assert.equal(await page.locator('#tool-output').inputValue(), '+ linha nova\n- linha antiga\n  igual');

    await page.goto(new URL('utilidades-dev.html?acao=url', base).href);
    await page.locator('#tool-input').fill('ação & valor');
    await page.locator('[data-tool-run]').click();
    assert.equal(await page.locator('#tool-output').inputValue(), 'a%C3%A7%C3%A3o%20%26%20valor');
    await page.locator('#dev-direction').selectOption('decode');
    await page.locator('#tool-input').fill('a%C3%A7%C3%A3o%20%26%20valor');
    await page.locator('[data-tool-run]').click();
    assert.equal(await page.locator('#tool-output').inputValue(), 'ação & valor');
    await page.goto(new URL('utilidades-dev.html?acao=base64', base).href);
    await page.locator('#tool-input').fill('Nexulvi: ação');
    await page.locator('[data-tool-run]').click();
    const encoded = await page.locator('#tool-output').inputValue();
    await page.locator('#dev-direction').selectOption('decode');
    await page.locator('#tool-input').fill(encoded);
    await page.locator('[data-tool-run]').click();
    assert.equal(await page.locator('#tool-output').inputValue(), 'Nexulvi: ação');
    await page.goto(new URL('yaml-formatar.html', base).href);
    await page.locator('#tool-input').fill('nome: Nexulvi\nlista:\n  - um\n  - dois');
    await page.locator('[data-tool-run]').click();
    assert.match(await page.locator('#tool-output').inputValue(), /nome: Nexulvi/);
    await page.locator('#tool-input').fill('nome: [sem fechar');
    await page.locator('[data-tool-run]').click();
    assert.match(await page.locator('.tool-status').innerText(), /YAML|unexpected|flow/i);
    await page.goto(new URL('qr-code.html', base).href);
    await page.locator('#tool-input').fill('https://nexulvi.com.br/teste');
    await page.locator('[data-tool-run]').click();
    assert.equal(await page.locator('[data-qr-preview] canvas').count(), 1);
    assert.equal(await page.locator('[data-tool-download]').isEnabled(), true);
    await page.goto(new URL('gerar-senha.html', base).href);
    await page.locator('[data-tool-run]').click();
    const password = await page.locator('#tool-output').inputValue();
    assert.equal(password.length, 20);
    assert.match(password, /[a-z]/); assert.match(password, /[A-Z]/); assert.match(password, /[2-9]/); assert.match(password, /[!@#$%&*+\-=?_]/);
    await page.locator('#password-lower').uncheck(); await page.locator('#password-upper').uncheck(); await page.locator('#password-digits').uncheck(); await page.locator('#password-symbols').uncheck();
    await page.locator('[data-tool-run]').click();
    assert.match(await page.locator('.tool-status').innerText(), /selecione ao menos um conjunto/i);
    await page.goto(new URL('calculadoras.html', base).href);
    await page.locator('#calc-percent').fill('15'); await page.locator('#calc-base').fill('200'); await page.locator('[data-tool-run]').click();
    assert.equal(await page.locator('#tool-output').inputValue(), 'Resultado: 30');
    await page.locator('#calc-mode').selectOption('rule3');
    await page.locator('#calc-a').fill('0'); await page.locator('#calc-b').fill('5'); await page.locator('#calc-c').fill('10'); await page.locator('[data-tool-run]').click();
    assert.match(await page.locator('.tool-status').innerText(), /A não pode ser zero/i);
    await page.locator('#calc-mode').selectOption('interest');
    await page.locator('#calc-capital').fill('1000'); await page.locator('#calc-rate').fill('2'); await page.locator('#calc-time').fill('6'); await page.locator('[data-tool-run]').click();
    assert.match(await page.locator('#tool-output').inputValue(), /Juros: 120\nMontante: 1120/);
    await page.goto(new URL('conversor-unidades.html', base).href);
    await page.locator('#unit-value').fill('100'); await page.locator('#unit-from').selectOption('cm'); await page.locator('#unit-to').selectOption('m'); await page.locator('[data-tool-run]').click();
    assert.equal(await page.locator('#tool-output').inputValue(), '100 cm = 1.00 m');
    await page.locator('#unit-kind').selectOption('temperature'); await page.locator('#unit-value').fill('32'); await page.locator('#unit-from').selectOption('°F'); await page.locator('#unit-to').selectOption('°C'); await page.locator('[data-tool-run]').click();
    assert.equal(await page.locator('#tool-output').inputValue(), '32 °F = 0.00 °C');
    await page.goto(new URL('planilhas.html', base).href);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([['Nome','Valor'],['Bia','2'],['Ana','1'],['Ana','1']]), 'Dados');
    const workbookBytes = XLSX.write(workbook, { bookType: 'xlsx', type: 'buffer' });
    await page.locator('#sheet-file').setInputFiles({ name: 'dados.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: workbookBytes });
    await page.locator('#sheet-clean').check();
    await page.locator('#sheet-sort').selectOption('0');
    await page.locator('#sheet-format').selectOption('csv');
    await page.locator('#sheet-run').click();
    await page.waitForFunction(() => document.querySelector('.tool-status').textContent.length > 0);
    assert.match(await page.locator('#sheet-output').inputValue(), /Nome;Valor/, await page.locator('.tool-status').innerText());
    assert.equal((await page.locator('#sheet-output').inputValue()).match(/Ana/g).length, 1);
    await page.locator('#sheet-file').setInputFiles({ name: 'dados.xlsm', mimeType: 'application/vnd.ms-excel.sheet.macroEnabled.12', buffer: workbookBytes });
    await page.locator('#sheet-run').click();
    assert.match(await page.locator('.tool-status').innerText(), /Formato não aceito/);

    const docxZip = new JSZip();
    docxZip.file('[Content_Types].xml', '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
    docxZip.file('_rels/.rels', '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
    docxZip.file('word/document.xml', '<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Nexulvi documento local</w:t></w:r></w:p></w:body></w:document>');
    const docxBytes = await docxZip.generateAsync({ type: 'nodebuffer' });
    await page.goto(new URL('docx-para-texto.html', base).href);
    await page.locator('#docx-file').setInputFiles({ name: 'amostra.docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', buffer: docxBytes });
    await page.locator('#docx-run').click();
    await page.waitForFunction(() => document.querySelector('#docx-output').value.includes('Nexulvi documento local'));
    assert.match(await page.locator('.tool-status').innerText(), /3 palavras/);
    await page.locator('#docx-format').selectOption('html');
    await page.locator('#docx-run').click();
    await page.waitForFunction(() => document.querySelector('#docx-output').value.includes('<p>'));
    await page.locator('#docx-file').setInputFiles({ name: 'invalido.docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', buffer: Buffer.from('não é um docx') });
    await page.locator('#docx-run').click();
    await page.waitForFunction(() => document.querySelector('.tool-status').textContent.length > 0);
    assert.match(await page.locator('.tool-status').innerText(), /não foi possível|zip|docx/i);

    const transparentPng = Buffer.from(await page.evaluate(() => {
      const canvas = document.createElement('canvas'); canvas.width = 4; canvas.height = 2;
      const ctx = canvas.getContext('2d'); ctx.fillStyle = 'rgba(255, 0, 0, 0.5)'; ctx.fillRect(0, 0, 2, 2);
      return canvas.toDataURL('image/png').split(',')[1];
    }), 'base64');
    await page.goto(new URL('imagens.html?acao=redimensionar', base).href);
    await page.locator('#image-file').setInputFiles({ name: 'transparente.png', mimeType: 'image/png', buffer: transparentPng });
    await page.locator('#image-width').fill('2'); await page.locator('#image-height').fill('2');
    await page.locator('[data-tool-run]').click();
    await page.waitForFunction(() => document.querySelector('#tool-output').value.includes('2 ') && document.querySelector('#tool-output').value.includes(' 1 px'));
    assert.match(await page.locator('#tool-output').inputValue(), /Metadados de origem removidos/);
    await page.locator('#image-action').selectOption('converter');
    await page.locator('#image-format').selectOption('image/jpeg'); await page.locator('#image-quality').fill('10');
    await page.locator('[data-tool-run]').click();
    await page.waitForFunction(() => document.querySelector('#tool-output').value.includes('JPG'));
    await page.locator('#image-quality').fill('9'); await page.locator('[data-tool-run]').click();
    await page.waitForFunction(() => document.querySelector('.tool-status').textContent.length > 0);
    assert.match(await page.locator('.tool-status').innerText(), /qualidade.*10 e 100/i);
    await page.locator('#image-quality').fill('100'); await page.locator('#image-action').selectOption('favicon');
    await page.locator('[data-tool-run]').click();
    await page.waitForFunction(() => document.querySelector('#tool-output').value.includes('Favicon ICO pronto'));
    const faviconDownload = page.waitForEvent('download'); await page.locator('[data-tool-download]').click();
    const favicon = await faviconDownload;
    assert.equal(favicon.suggestedFilename(), 'nexulvi-imagem.ico');
    const icoBytes = fs.readFileSync(await favicon.path());
    assert.equal(icoBytes.readUInt16LE(0), 0); assert.equal(icoBytes.readUInt16LE(2), 1);
    assert.equal(icoBytes.readUInt8(6), 32); assert.equal(icoBytes.readUInt8(7), 32);
    await page.locator('#image-file').setInputFiles({ name: 'invalido.txt', mimeType: 'text/plain', buffer: Buffer.from('nao e imagem') });
    await page.locator('[data-tool-run]').click();
    assert.match(await page.locator('.tool-status').innerText(), /Formato/i);
    await page.goto(new URL('utilidades-dev.html?acao=uuid', base).href);
    await page.locator('[data-tool-run]').click();
    const firstUuid = await page.locator('#tool-output').inputValue();
    assert.match(firstUuid, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    await page.locator('[data-tool-run]').click();
    assert.notEqual(await page.locator('#tool-output').inputValue(), firstUuid);
    await page.goto(new URL('utilidades-dev.html?acao=timestamp', base).href);
    await page.locator('#tool-input').fill('0');
    await page.locator('[data-tool-run]').click();
    assert.match(await page.locator('#tool-output').inputValue(), /1970-01-01T00:00:00\.000Z/);
    await page.locator('#dev-direction').selectOption('milliseconds');
    await page.locator('#tool-input').fill('1');
    await page.locator('[data-tool-run]').click();
    assert.match(await page.locator('#tool-output').inputValue(), /1970-01-01T00:00:00\.001Z/);
    await page.locator('#dev-direction').selectOption('auto');
    await page.locator('#tool-input').fill('2026-12-24T12:00:00Z');
    await page.locator('[data-tool-run]').click();
    assert.match(await page.locator('#tool-output').inputValue(), /Unix \(segundos\): 1798113600/);
    await page.goto(new URL('utilidades-dev.html?acao=html', base).href);
    await page.locator("#tool-input").fill("<script>&\"'");
    await page.locator('[data-tool-run]').click();
    assert.equal(await page.locator('#tool-output').inputValue(), '&lt;script&gt;&amp;&quot;&#39;');

    await page.goto(new URL('texto-para-pdf.html', base).href);
    await page.locator('#pdf-text-input').fill('Olá, ação, coração e informação.\nSegunda linha com UTF-8.');
    await page.locator('#pdf-generate').click();
    assert.match(await page.locator('#pdf-status').textContent(), /PDF pronto: 1 página/);
    const fixturePdf = new jsPDF();
    fixturePdf.text('Olá, ação, coração e informação', 18, 18);
    const generatedPdf = Buffer.from(fixturePdf.output('arraybuffer'));
    await page.goto(new URL('pdf-para-texto.html', base).href);
    await page.locator('#pdf-source').setInputFiles({ name: 'texto.pdf', mimeType: 'application/pdf', buffer: generatedPdf });
    await page.locator('#pdf-extract').click();
    await page.waitForFunction(() => document.querySelector('#pdf-status').textContent.includes('Texto extraído'));
    assert.match(await page.locator('#pdf-text-output').inputValue(), /Olá, ação, coração e informação/);
    await page.locator('#pdf-source').setInputFiles({ name: 'falso.pdf', mimeType: 'application/pdf', buffer: Buffer.from('nao e pdf') });
    await page.locator('#pdf-extract').click();
    await page.waitForFunction(() => !document.querySelector('#pdf-extract').disabled);
    assert.match(await page.locator('#pdf-status').textContent(), /assinatura do arquivo não é válida/);

    const pages = ['ferramentas.html', 'imagens.html', 'texto-para-pdf.html', 'pdf-para-texto.html', 'servicos.html', 'sobre.html', 'contato.html', 'privacidade.html', 'aplicativos.html', 'case-amanda-pet-sitter.html', 'conteudos.html', ...config.articles.map((article) => `${article.slug}.html`), ...config.services.map((s) => `${s.slug}.html`), ...config.apps.map((a) => `${a.id}.html`), 'en-US/index.html', 'en-US/alongae.html', 'utilidades-de-texto.html', 'utilidades-dev.html', 'json-formatar.html', 'xml-formatar.html', 'csv-json.html'];
    const editorialPages = ['conteudos.html', ...config.articles.map((article) => `${article.slug}.html`)];
    for (const file of pages) {
      const errors = [];
      const listener = (error) => errors.push(error.message);
      page.on('pageerror', listener);
      const response = await page.goto(new URL(file, base).href);
      assert.equal(response.status(), 200, file);
      assert.equal(await page.locator('h1').count(), 1, file);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Overflow: ${file}`);
      if (editorialPages.includes(file)) {
        assert.equal(await page.locator('.mobile-quote').evaluate((element) => getComputedStyle(element).display), 'none', `CTA fixa não pode cobrir o conteúdo editorial: ${file}`);
        for (const theme of ['light', 'dark']) {
          if (await page.getAttribute('html', 'data-theme') !== theme) await page.locator('#theme-toggle').click();
          const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice']).analyze();
          const violations = audit.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => ({ target: n.target, summary: n.failureSummary })) }));
          if (violations.length) failures.push({ file, theme, violations });
          editorialResults.push({ file, theme, violations: violations.length });
        }
      }
      assert.deepEqual(errors, [], file);
      if (['contato.html', 'criacao-de-sites.html', 'servicos.html', 'privacidade.html', 'case-amanda-pet-sitter.html'].includes(file)) {
        const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
        if (audit.violations.length) failures.push({ file, violations: audit.violations });
        await page.screenshot({ path: path.join(artifacts, file.replace('.html', '-390.png')), fullPage: true });
      }
      if (file === 'case-amanda-pet-sitter.html') {
        assert.equal(await page.locator('.case-shot img').count(), 2);
        for (const image of await page.locator('.case-shot img').all()) await image.evaluate((element) => element.decode());
      }
      if (['aplicativos.html', 'planilhas.html', 'docx-para-texto.html'].includes(file) || config.apps.some((app) => file === `${app.id}.html`)) {
        const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
        if (audit.violations.length) failures.push({ file, violations: audit.violations });
      }
      page.off('pageerror', listener);
    }
    await page.goto(base);
    const portfolioImage = page.locator('.hero-proof-image img');
    assert.equal(await portfolioImage.count(), 1);
    await portfolioImage.scrollIntoViewIfNeeded();
    await portfolioImage.evaluate((image) => image.decode());
    assert.ok(await portfolioImage.evaluate((image) => image.naturalWidth >= 900 && image.naturalHeight >= 560), 'A captura real do portfólio não carregou.');
    await page.screenshot({ path: path.join(artifacts, 'portfolio-amanda-390.png'), fullPage: true });
    await page.locator('.proof-actions a[data-project="Amanda Pet Sitter"]').click();
    assert.ok(page.url().startsWith('https://amandapetsitter.com/'));
    await page.goto(base);
    await page.locator('summary').first().click();
    assert.ok(await page.locator('details').first().getAttribute('open') !== null);
    await page.locator('#language-select').selectOption('en-US');
    await page.waitForURL('**/en-US/index.html');
    assert.equal(await page.getAttribute('html', 'lang'), 'en-US');
    await page.locator('#language-select').selectOption('pt-BR');
    await page.waitForURL('**/aplicativos.html');
    await page.goto(new URL('sitemap.xml', base).href);
    assert.equal(await page.locator('parsererror').count(), 0, 'XML do sitemap inválido.');
    await page.goto(new URL('nao-existe/rota', base).href);
    assert.ok((await page.locator('a', { hasText: 'Voltar para a Nexulvi' }).getAttribute('href')).endsWith(new URL(base).pathname));
    await page.locator('a', { hasText: 'Voltar para a Nexulvi' }).click();
    assert.equal(new URL(page.url()).pathname, new URL(base).pathname);
    const noJs = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
    const staticPage = await noJs.newPage();
    for (const file of ['', 'criacao-de-sites.html', 'case-amanda-pet-sitter.html', 'conteudos.html', ...config.articles.map((article) => `${article.slug}.html`), 'alongae.html', 'en-US/alongae.html']) {
      await staticPage.goto(new URL(file, base).href);
      assert.equal(await staticPage.locator('h1').count(), 1);
      if (file.includes('alongae')) assert.ok((await staticPage.locator('[data-copy="lead"]').textContent()).length > 30);
      assert.ok((await staticPage.locator('main').textContent()).length > 500);
    }
    await noJs.close();
    await page.goto(base);
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.className), 'skip-link');
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'main-content');
    fs.writeFileSync(path.join(artifacts, 'browser-report.json'), JSON.stringify({ results, editorialResults, failures }, null, 2));
    assert.deepEqual(failures, [], 'Falhas de acessibilidade, execução ou recursos. Veja test-results/browser-report.json.');
    console.log(`Browser: ${results.length} combinações home largura/tema, ${pages.length} páginas, axe editorial em ${editorialResults.length} combinações página/tema, menu por teclado, movimento reduzido e conteúdo sem JS verificados.`);
  } finally {
    fs.writeFileSync(path.join(artifacts, 'browser-report.json'), JSON.stringify({ results, editorialResults, failures }, null, 2));
    await browser.close();
  }
})().catch((error) => { console.error(error); process.exitCode = 1; });
