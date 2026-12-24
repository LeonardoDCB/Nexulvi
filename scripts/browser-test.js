'use strict';
const { chromium } = require('playwright');
const { AxeBuilder } = require('@axe-core/playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const config = require('../site.config');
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
    assert.equal(await page.locator('.tool-card:visible').count(), 12, 'O catálogo deve iniciar com as ferramentas disponíveis.');
    assert.ok((await page.locator('.planned-tool-groups').innerText()).includes('Formatar e validar YAML'), 'A lista de ideias futuras deve estar visível no catálogo.');
    await page.locator('#tool-search').fill('VALIDAR');
    assert.equal(await page.locator('.tool-card:visible').count(), 2, 'A busca deve ignorar maiúsculas e localizar JSON/XML.');
    await page.locator('[data-tool-filter="Texto"]').click();
    assert.equal(await page.locator('.tool-card:visible').count(), 0, 'Categoria e busca devem ser combinadas.');
    assert.equal(await page.locator('[data-tool-empty]').isVisible(), true, 'A busca vazia deve mostrar uma mensagem.');
    await page.locator('#tool-search').fill('PALAVRAS');
    assert.equal(await page.locator('.tool-card:visible').count(), 1, 'A busca deve ignorar caixa e encontrar sinônimos.');
    await page.locator('[data-tool-filter="all"]').click();
    await page.locator('#tool-search').fill('');
    assert.equal(await page.locator('.tool-card:visible').count(), 12, 'Limpar os filtros deve restaurar o catálogo.');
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

    const pages = ['ferramentas.html', 'servicos.html', 'sobre.html', 'contato.html', 'privacidade.html', 'aplicativos.html', 'case-amanda-pet-sitter.html', 'conteudos.html', ...config.articles.map((article) => `${article.slug}.html`), ...config.services.map((s) => `${s.slug}.html`), ...config.apps.map((a) => `${a.id}.html`), 'en-US/index.html', 'en-US/alongae.html', 'utilidades-de-texto.html', 'utilidades-dev.html', 'json-formatar.html', 'xml-formatar.html', 'csv-json.html'];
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
      if (file === 'aplicativos.html' || config.apps.some((app) => file === `${app.id}.html`)) {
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
