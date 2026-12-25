'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const config = require('../site.config');
const { contactUrl, siteUrl } = require('../scripts/commercial');
const root = path.resolve(__dirname, '..');
const dist = path.resolve(process.env.BUILD_OUTPUT || path.join(root, 'dist'));
const read = (file) => fs.readFileSync(path.join(dist, file), 'utf8');
const allFiles = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => entry.isDirectory() ? allFiles(path.join(dir, entry.name)) : [path.join(dir, entry.name)]);

test('artefato estático completo, metadados e canonicals', () => {
  const titles = new Set();
  for (const name of ['index.html', 'servicos.html', 'sobre.html', 'contato.html', 'privacidade.html', 'case-amanda-pet-sitter.html', ...config.services.map((s) => `${s.slug}.html`)]) {
    const html = read(name);
    assert.match(html, /<html lang="pt-BR"/);
    assert.equal((html.match(/<h1\b/g) || []).length, 1, name);
    assert.match(html, /<meta name="description" content="[^"]{40,}"/);
    assert.match(html, /property="og:image" content="https?:\/\/[^"]+social-card.png"/);
    assert.match(html, /name="twitter:card" content="summary_large_image"/);
    assert.ok(html.includes(`rel="canonical" href="${new URL(name === 'index.html' ? '' : name, siteUrl).href}"`), name);
    assert.ok(!/<!--(?:HEAD|HEADER|SERVICES|APPS|FAQ|FOOTER)-->/g.test(html), name);
    const title = html.match(/<title>([^<]+)<\/title>/)[1];
    assert.ok(!titles.has(title), `Título repetido: ${title}`);
    titles.add(title);
    for (const schema of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      const data = JSON.parse(schema[1]);
      assert.equal(data['@context'], 'https://schema.org');
      assert.ok(!JSON.stringify(data).includes('aggregateRating'));
    }
  }
  assert.ok(fs.statSync(path.join(dist, 'assets/social-card.png')).size > 1000);
  assert.ok(fs.statSync(path.join(dist, 'assets/amanda-petsitter-preview.webp')).size > 10000);
});

test('cinco aplicativos preservados e conteúdo pré-renderizado em todos os idiomas', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'localized/manifest.json'), 'utf8'));
  for (const prefix of ['', ...manifest.locales.map((l) => `${l}/`)]) {
    for (const app of config.apps) {
      const html = read(`${prefix}${app.id}.html`);
      assert.match(html, /<h1\b/);
      assert.ok(!/data-copy="[^"]+">\s*<\//.test(html), `${prefix}${app.id}`);
      if (app.id === 'arqvello') {
        const storeLocale = prefix ? prefix.slice(0, -1).replace('-', '_') : 'pt_BR';
        assert.ok(html.includes(`href="https://play.google.com/store/apps/details?id=com.arqvello.app&amp;hl=${storeLocale}"`), `${prefix}${app.id}: link do Google Play ausente ou idioma incorreto`);
        assert.match(html, /operatingSystem":"Android"/, `${prefix}${app.id}: plataforma publicada incorreta`);
      } else {
        assert.ok(!/href="https:\/\/play.google.com/.test(html), 'Não inventar publicação.');
      }
    }
  }
  const home = read('index.html');
  for (const app of config.apps) {
    assert.ok(home.includes(`<h3>${app.name}</h3>`));
    assert.ok(home.includes(app.status.toUpperCase()));
    assert.ok(home.includes(`href="${app.id}.html"`));
  }
  assert.ok(read('aplicativos.html').includes(`rel="canonical" href="${siteUrl}aplicativos.html"`));
  assert.ok(read('en-US/index.html').includes(`hreflang="pt-BR" href="${siteUrl}aplicativos.html"`));
});

test('todos os links locais, recursos e âncoras existem', () => {
  const base = new URL(siteUrl);
  for (const file of allFiles(dist).filter((f) => f.endsWith('.html'))) {
    const html = fs.readFileSync(file, 'utf8');
    const relative = path.relative(dist, file).replace(/\\/g, '/');
    const source = new URL(relative, base);
    for (const match of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
      const reference = match[1].replace(/&amp;/g, '&');
      const resolved = new URL(reference, source);
      if (resolved.origin !== base.origin || !['http:', 'https:'].includes(resolved.protocol)) continue;
      assert.ok(resolved.pathname.startsWith(base.pathname), `${relative} sai da base: ${reference}`);
      let target = decodeURIComponent(resolved.pathname.slice(base.pathname.length));
      if (!target || target.endsWith('/')) target += 'index.html';
      const targetFile = path.join(dist, target);
      assert.ok(fs.existsSync(targetFile), `${relative} -> ${reference}`);
      if (resolved.hash && target.endsWith('.html')) {
        const id = decodeURIComponent(resolved.hash.slice(1));
        const targetHtml = fs.readFileSync(targetFile, 'utf8');
        assert.ok(targetHtml.includes(`id="${id}"`) || targetHtml.includes(`name="${id}"`), `Âncora ausente ${relative} -> ${reference}`);
      }
    }
  }
});

test('sitemap só lista páginas existentes e indexáveis', () => {
  const xml = read('sitemap.xml');
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  assert.equal(new Set(urls).size, urls.length);
  assert.ok(urls.includes(siteUrl));
  const commercialRoutes = [
    'case-amanda-pet-sitter.html',
    'conteudos.html',
    ...config.articles.map((article) => `${article.slug}.html`)
  ];
  for (const route of commercialRoutes) {
    const canonical = new URL(route, siteUrl).href;
    assert.equal(urls.filter((entry) => entry === canonical).length, 1, `${route} deve aparecer uma vez no sitemap.`);
    assert.equal(read(route).match(/<link rel="canonical" href="([^"]+)"/)?.[1], canonical);
  }
  for (const entry of urls) {
    assert.ok(entry.startsWith(siteUrl));
    const file = entry.slice(siteUrl.length) || 'index.html';
    const html = read(file.endsWith('/') ? `${file}index.html` : file);
    assert.ok(!html.includes('content="noindex"'));
  }
  assert.match(read('404.html'), /content="noindex"/);
});

test('ferramentas PDF são publicadas com limites, privacidade e dependências locais', () => {
  for (const route of ['texto-para-pdf.html', 'pdf-para-texto.html']) {
    const html = read(route);
    assert.match(html, /data-pdf-tool=/);
    assert.match(html, /src="pdf-(?:generate|extract)\.js"/);
    assert.match(read('sitemap.xml'), new RegExp(`${siteUrl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}${route}`));
  }
  assert.ok(fs.statSync(path.join(dist, 'pdf-generate.js')).size > 10000);
  assert.ok(fs.statSync(path.join(dist, 'pdf-extract.js')).size > 10000);
  assert.ok(fs.statSync(path.join(dist, 'pdf.worker.mjs')).size > 100000);
  assert.match(read('privacidade.html'), /PDF escaneado sem camada de texto não é convertido porque não há OCR/);
  assert.match(read('ferramentas.html'), /PDF pesquisável para texto/);
  for (const route of ['imagens-para-pdf.html', 'editar-pdf.html']) {
    const html = read(route);
    assert.match(html, /data-image-pdf-tool|data-pdf-edit-tool/);
    assert.match(read('sitemap.xml'), new RegExp(`${siteUrl.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')}${route}`));
    assert.match(read('ferramentas.html'), new RegExp(route));
  }
  assert.ok(fs.statSync(path.join(dist, 'pdf-create-from-images.js')).size > 10000);
  assert.ok(fs.statSync(path.join(dist, 'pdf-manipulate.js')).size > 100000);
  assert.match(read('privacidade.html'), /40 megapixels no total/);
  assert.match(read('editar-pdf.html'), /protegidos por senha ou corrompidos/);
});

test('ferramentas de negócio são catalogadas, locais e têm premissas explícitas', () => {
  for (const route of ['preco-por-hora.html', 'briefing-de-projeto.html', 'orcamento-inicial.html']) {
    const html = read(route);
    assert.match(html, /data-business-tool=/);
    assert.match(html, /business-tools\.js/);
    assert.match(read('sitemap.xml'), new RegExp(`${siteUrl.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')}${route}`));
    assert.match(read('ferramentas.html'), new RegExp(route));
  }
  assert.match(read('preco-por-hora.html'), /custos mensais.*remuneração desejada.*horas faturáveis/s);
  assert.match(read('preco-por-hora.html'), /não é orientação contábil ou fiscal/i);
  assert.match(read('briefing-de-projeto.html'), /nada é salvo ou enviado automaticamente/i);
  assert.match(read('briefing-de-projeto.html'), /Copiar resumo/);
  assert.match(read('orcamento-inicial.html'), /sem caráter vinculante/i);
  assert.match(read('privacidade.html'), /briefing permanece somente na memória da página/i);
});

test('leitor local de NF-e declara suporte, privacidade, limites e catálogo', () => {
  const html = read('nf-e-xml.html');
  assert.match(html, /data-nfe-reader/);
  assert.match(html, /modelo 55 no navegador/);
  assert.match(html, /010i v1\.02/);
  assert.match(html, /Não valida XSD/);
  assert.match(html, /docZip/);
  assert.match(html, /não emite NF-e/i);
  assert.match(html, /src="nfe-reader\.js"/);
  assert.match(read('ferramentas.html'), /Leitor local de XML de NF-e/);
  assert.match(read('privacidade.html'), /leitor local de NF-e aceita XML modelo 55/);
  assert.match(read('sitemap.xml'), /nf-e-xml\.html/);
  assert.match(fs.readFileSync(path.join(dist, 'nfe-reader.js'), 'utf8'), /DOCTYPE\|ENTITY/);
});

test('ferramentas de planilhas e DOCX usam dependências locais e declaram limites', () => {
  const build = fs.readFileSync(path.join(root, 'scripts/build.js'), 'utf8');
  const commercial = fs.readFileSync(path.join(root, 'scripts/commercial.js'), 'utf8');
  assert.match(build, /scripts\/spreadsheet\.js/);
  assert.match(build, /scripts\/docx-convert\.js/);
  assert.match(commercial, /data-spreadsheet-tool/);
  assert.match(commercial, /data-docx-tool/);
  assert.match(commercial, /100 colunas/);
  assert.match(commercial, /OCR/);
  assert.match(commercial, /planilhas\.html/);
  assert.match(commercial, /docx-para-texto\.html/);
  assert.equal(require('../node_modules/xlsx/package.json').version, '0.20.3');
  assert.equal(require('../node_modules/mammoth/package.json').version, '1.13.1');
});

test('estudo de caso usa schema Article com URL canônica e imagem autorizada', () => {
  const html = read('case-amanda-pet-sitter.html');
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  const graphs = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map((match) => JSON.parse(match[1])['@graph']).flat();
  const article = graphs.find((entry) => entry['@type'] === 'Article');
  assert.ok(article, 'O estudo de caso é conteúdo editorial e deve ser descrito como Article.');
  assert.equal(article.mainEntityOfPage, canonical);
  assert.equal(article.image, new URL('assets/amanda-petsitter-preview.webp', siteUrl).href);
  assert.equal(article.publisher['@id'], new URL('#organization', siteUrl).href);
});

test('contato real, mensagens contextuais e autorização de portfólio', () => {
  const home = read('index.html');
  const sites = read('criacao-de-sites.html');
  const selectedWa = new URL(contactUrl());
  assert.equal(selectedWa.hostname, 'wa.me');
  assert.equal(selectedWa.pathname, '/5518996999595');
  assert.match(home, /class="hero-proof-image"/);
  assert.match(home, /Amanda Pet Sitter/);
  assert.match(home, /assets\/amanda-petsitter-preview\.webp/);
  assert.match(home, /Projeto para cliente/);
  assert.match(home, /href="https:\/\/amandapetsitter\.com"/);
  assert.match(home, /Criação de sites profissionais em/);
  assert.match(home, /data-service="sites"/);
  assert.ok(!home.includes('studio-canvas'), 'A ilustração conceitual antiga não deve substituir o projeto real.');
  assert.match(sites, /Site de uma página/);
  assert.match(sites, /Site institucional/);
  assert.match(sites, /Custos recorrentes sem surpresa/);
  assert.ok(home.includes(config.email));
  if (!config.whatsapp) {
    assert.ok(!home.includes('https://wa.me/'));
    for (const service of config.services) {
      const link = new URL(contactUrl(service));
      assert.equal(link.protocol, 'mailto:');
      assert.ok(link.searchParams.get('body').includes(service.message));
    }
  }
  for (const project of config.portfolio.filter((p) => !p.authorized)) {
    assert.ok(!home.includes(project.name), 'Projeto não autorizado apareceu na home.');
    assert.ok(!home.includes(project.url));
  }
  assert.ok(!/<script[^>]+src="https?:/.test(home), 'Scripts externos não foram autorizados.');
});

test('configuração comercial descreve artigos/segmentos e páginas incluem WebPage estruturada', () => {
  assert.equal(config.siteUrl, 'https://leonardodcb.github.io/Nexulvi/');
  assert.ok(config.whatsapp, 'O canal comercial existente deve continuar centralizado.');
  assert.deepEqual(config.articles.map((article) => article.slug), [
    'quanto-custa-criar-um-site',
    'site-ou-instagram',
    'dominio-e-hospedagem'
  ]);
  assert.ok(config.articles.every((article) => article.title && article.description && article.serviceId));
  assert.ok(config.segments.some((segment) => /calçad/i.test(segment.name)));
  assert.ok(config.segments.some((segment) => /loja|comércio/i.test(segment.name)));

  for (const file of ['index.html', 'criacao-de-sites.html']) {
    const html = read(file);
    const graphs = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
      .map((match) => JSON.parse(match[1])['@graph']).flat();
    assert.ok(graphs.some((entry) => entry['@type'] === 'WebPage'), `${file} deve identificar a página atual.`);
  }
});

test('home comunica criação de sites localmente e apresenta segmentos sem alegações de atendimento', () => {
  const home = read('index.html');
  const heading = (home.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1] || '').replace(/<[^>]+>/g, '');
  assert.match(heading, /Criação de sites profissionais em Birigui e região/i);
  assert.match(home, /Solicitar orçamento/i);
  const portfolio = home.indexOf('id="portfolio"');
  const services = home.indexOf('id="servicos"');
  const needs = home.indexOf('id="necessidades"');
  const segments = home.indexOf('id="segmentos"');
  const about = home.indexOf('id="sobre"');
  assert.ok(portfolio >= 0 && portfolio < services && services < needs && needs < segments && segments < about,
    'A prova, serviços, benefícios, segmentos e diferenciais devem seguir uma ordem comercial clara.');
  assert.match(home, /Calçados e indústria calçadista/);
  assert.match(home, /Fabricantes, lojas e marcas podem organizar coleções/);
  assert.match(home, /href="criacao-de-sites\.html"/);
  assert.ok(!/já atendemos|clientes de calçados/i.test(home), 'Possibilidades de atendimento não podem parecer cases existentes.');
});

test('estudo de caso Amanda usa somente ativos autorizados e serviços têm FAQ específico', () => {
  const project = config.portfolio.find((entry) => entry.name === 'Amanda Pet Sitter');
  assert.ok(project?.authorized);
  assert.equal(project.mobileImage, 'assets/amanda-petsitter-mobile-preview.webp');
  const casePage = read('case-amanda-pet-sitter.html');
  assert.match(read('index.html'), /href="case-amanda-pet-sitter\.html"/);
  assert.match(casePage, /Amanda Pet Sitter/);
  assert.match(casePage, /Projeto para cliente, divulgado com autorização/);
  assert.match(casePage, /assets\/amanda-petsitter-preview\.webp/);
  assert.match(casePage, /assets\/amanda-petsitter-mobile-preview\.webp/);
  assert.match(casePage, /https:\/\/amandapetsitter\.com/);
  assert.doesNotMatch(casePage, /\b\d+(?:%| vendas| visitas)\b/i);

  for (const service of config.services) {
    assert.ok(service.problem);
    assert.ok(Array.isArray(service.faq) && service.faq.length >= 2, `${service.id} precisa de FAQ própria.`);
    assert.match(read(`${service.slug}.html`), /class="service-faq"/, service.id);
  }
});

test('artigos editoriais são completos, indexáveis, ligados a serviços e legíveis sem JavaScript', () => {
  for (const article of config.articles) {
    const html = read(`${article.slug}.html`);
    assert.match(html, new RegExp(`<title>${article.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</title>`));
    assert.match(html, /class="[^"]*\beditorial-article\b/);
    assert.ok((html.match(/<p>/g) || []).length >= 9, `${article.slug} precisa explicar a decisão em profundidade.`);
    assert.match(html, /class="editorial-toc"/);
    assert.match(html, /class="button button-primary"/);
    assert.ok(html.includes(`${config.services.find((service) => service.id === article.serviceId).slug}.html`));
    const graph = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
    assert.ok(graph.some((entry) => entry['@type'] === 'Article'));
  }
  const index = read('conteudos.html');
  for (const article of config.articles) assert.ok(index.includes(`${article.slug}.html`));
});

test('WhatsApp configurado gera mensagens específicas, sem gravar número em artefatos', () => {
  const original = config.whatsapp;
  // Fixture sintética de teste, nunca usada como contato do site.
  config.whatsapp = '5511000000000';
  try {
    for (const service of config.services) {
      const link = new URL(contactUrl(service));
      assert.equal(link.origin, 'https://wa.me');
      assert.equal(link.pathname, `/${config.whatsapp}`);
      assert.ok(link.searchParams.get('text').includes(service.message));
    }
  } finally { config.whatsapp = original; }
});
