'use strict';

const fs = require('node:fs');
const path = require('node:path');
const config = require('../site.config');
const siteUrl = new URL(process.env.SITE_URL || config.siteUrl);
if (!['https:', 'http:'].includes(siteUrl.protocol) || !siteUrl.pathname.endsWith('/')) throw new Error('siteUrl deve ser uma URL HTTP(S) com barra final.');
if (config.whatsapp && !/^[1-9]\d{9,14}$/.test(config.whatsapp)) throw new Error('WhatsApp inválido: use país, DDD e número, somente dígitos.');
const url = (file = '') => new URL(file, siteUrl).href;
const escape = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const contactUrl = (service) => {
  const message = service
    ? `Olá! Conheci a Nexulvi pelo site e gostaria de solicitar um orçamento para ${service.message}.`
    : 'Olá! Conheci a Nexulvi pelo site e gostaria de conversar sobre meu projeto.';
  return config.whatsapp
    ? `https://wa.me/${config.whatsapp}?text=${encodeURIComponent(message)}`
    : `mailto:${config.email}?subject=${encodeURIComponent(service ? `Orçamento — ${service.name}` : 'Vamos conversar sobre meu projeto')}&body=${encodeURIComponent(message)}`;
};
const cta = (label = 'Solicitar um orçamento', service, className = 'button button-primary', placement = 'content') =>
  `<a class="${className}" href="${escape(contactUrl(service))}" data-track="quote_click" data-service="${service?.id || 'geral'}" data-placement="${placement}" data-channel="${config.whatsapp ? 'whatsapp' : 'email'}">${escape(label)}<span aria-hidden="true">↗</span></a>`;
const brand = `<a class="brand" href="./" aria-label="Nexulvi — início"><span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i></span><span>NEXULVI</span></a>`;
const nav = `<a href="ferramentas.html">Ferramentas grátis</a><a href="servicos.html">Serviços</a><a href="./#portfolio">Projetos</a><a href="conteudos.html">Conteúdos</a><a href="./#products">Nossos apps</a><a href="sobre.html">O estúdio</a><a href="contato.html">Contato</a>`;
const header = `<a class="skip-link" href="#main-content">Pular para o conteúdo</a><header class="site-header sales-header" id="top">${brand}<nav class="desktop-nav" aria-label="Navegação principal">${nav}</nav><div class="header-tools">${cta('Vamos conversar', null, 'button button-primary header-cta', 'header')}<button class="theme-toggle" id="theme-toggle" type="button" aria-label="Ativar modo escuro" aria-pressed="false"><span aria-hidden="true">◐</span></button><button class="menu-button" id="menu-toggle" type="button" aria-label="Abrir menu" aria-expanded="false" aria-controls="mobile-nav"><span></span><span></span></button></div><nav class="mobile-nav" id="mobile-nav" aria-label="Navegação móvel" hidden inert>${nav}</nav></header>`;
function footer() {
  return `<footer class="site-footer page-shell sales-footer">
    <div class="footer-columns">
      <div>${brand}<p>Desenvolvimento digital com intenção.<br>Sites, sistemas e aplicativos para empresas.</p><p>${escape(config.city)} — ${escape(config.region)}, ${escape(config.country)}.<br>Atendimento local e remoto em todo o Brasil.</p></div>
      <div><h2>O que fazemos</h2>${config.services.map((s) => `<a href="${s.slug}.html">${escape(s.name)}</a>`).join('')}</div>
      <div><h2>Explore</h2><a href="ferramentas.html">Ferramentas grátis</a><a href="./#portfolio">Portfólio e projetos</a><a href="conteudos.html">Conteúdos para empresas</a><a href="aplicativos.html">Aplicativos próprios</a><a href="sobre.html">Sobre a Nexulvi</a><a href="contato.html">Contato</a><a href="privacidade.html">Privacidade do site</a></div>
      <div><h2>Vamos conversar</h2><a class="email-link" href="mailto:${escape(config.email)}">${escape(config.email)}</a>
        ${config.whatsapp ? `<a href="${escape(contactUrl())}">WhatsApp ↗</a>` : '<p>Orçamentos por e-mail.<br>Conte sua ideia para começar.</p>'}
        ${config.social.map((link) => `<a href="${escape(link)}" rel="noopener noreferrer">Rede oficial ↗</a>`).join('')}
        <div class="footer-apps">${config.apps.map((a) => `<a href="${a.id}.html">${escape(a.name)}</a>`).join('')}</div>
      </div>
    </div>
    <div class="footer-bottom"><span>© ${new Date().getFullYear()} ${escape(config.name)}. Todos os direitos reservados.</span><a href="#top">Voltar ao topo ↑</a></div>
    <nav aria-label="Orçamento rápido"><a class="mobile-quote" href="${escape(contactUrl())}" data-track="quote_click" data-channel="${config.whatsapp ? 'whatsapp' : 'email'}" data-placement="mobile">Conversar sobre meu projeto <span aria-hidden="true">↗</span></a></nav>
  </footer><script src="commercial.js" defer></script>`;
}
function head(title, description, file = '', extraSchema = []) {
  const graph = [
    { '@type': 'Organization', '@id': url('#organization'), name: config.name, url: url(), email: config.email,
      description: 'Estúdio de desenvolvimento de sites, sistemas e aplicativos em Birigui-SP, com atendimento a Araçatuba e todo o Brasil.',
      location: { '@type': 'Place', name: 'Birigui — São Paulo, Brasil' },
      areaServed: config.areas, ...(config.whatsapp ? { telephone: `+${config.whatsapp}` } : {}),
      ...(config.social.length ? { sameAs: config.social } : {}) },
    { '@type': 'WebSite', '@id': url('#website'), name: config.name, url: url(), inLanguage: 'pt-BR', publisher: { '@id': url('#organization') } },
    { '@type': 'WebPage', '@id': url(`${file}#webpage`), name: title, description, url: url(file),
      inLanguage: 'pt-BR', isPartOf: { '@id': url('#website') }, publisher: { '@id': url('#organization') } },
    ...extraSchema
  ];
  if (file) graph.push({ '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Início', item: url() },
    { '@type': 'ListItem', position: 2, name: title.split(' | ')[0], item: url(file) }
  ] });
  return `<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; base-uri 'self'; object-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; manifest-src 'self'; worker-src 'self'; form-action 'self'; upgrade-insecure-requests">
<meta name="referrer" content="strict-origin-when-cross-origin"><meta name="theme-color" content="#f7f8f4">
<title>${escape(title)}</title><meta name="description" content="${escape(description)}">
<link rel="canonical" href="${url(file)}"><meta property="og:url" content="${url(file)}"><meta property="og:title" content="${escape(title)}"><meta property="og:description" content="${escape(description)}"><meta property="og:type" content="website"><meta property="og:locale" content="pt_BR"><meta property="og:site_name" content="Nexulvi"><meta property="og:image" content="${url('assets/social-card.png')}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Nexulvi — Sites, sistemas e aplicativos. Birigui-SP / Brasil."><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escape(title)}"><meta name="twitter:description" content="${escape(description)}"><meta name="twitter:image" content="${url('assets/social-card.png')}">
<link rel="icon" href="favicon.svg" type="image/svg+xml"><link rel="manifest" href="site.webmanifest"><link rel="preload" href="assets/fonts/space-grotesk-latin.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="assets/fonts/fonts.css"><link rel="stylesheet" href="styles.css"><link rel="stylesheet" href="commercial.css">
${config.searchConsoleVerification ? `<meta name="google-site-verification" content="${escape(config.searchConsoleVerification)}">` : ''}
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>`;
}
const paths = {
  window: '<rect x="3" y="4" width="22" height="19" rx="2"/><path d="M3 10h22M7 7h1m3 0h1M8 15h6m-6 4h11"/>',
  target: '<circle cx="14" cy="14" r="10"/><circle cx="14" cy="14" r="5"/><path d="m14 14 10-10m-5 0h5v5"/>',
  grid: '<rect x="4" y="4" width="8" height="8" rx="1"/><rect x="16" y="4" width="8" height="8" rx="1"/><rect x="4" y="16" width="8" height="8" rx="1"/><rect x="16" y="16" width="8" height="8" rx="1"/>',
  phone: '<rect x="7" y="2" width="14" height="24" rx="3"/><path d="M11 6h6m-4 16h2"/>',
  flow: '<rect x="2" y="10" width="7" height="8" rx="1"/><rect x="19" y="3" width="7" height="8" rx="1"/><rect x="19" y="19" width="7" height="7" rx="1"/><path d="M9 14h5V7h5m-5 7v9h5"/>'
};
function services() {
  return `<div class="services-grid">${config.services.map((s, i) => `<article class="service-card${i === 0 ? ' service-featured' : ''}"><div class="service-card-top"><svg width="32" height="32" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[s.icon]}</svg><span>0${i + 1}</span></div><h3><a href="${s.slug}.html" data-track="service_click" data-service="${s.id}">${escape(s.name)}</a></h3><p>${escape(s.short)}</p><div class="service-actions"><a href="${s.slug}.html" class="text-link">Conhecer solução <span aria-hidden="true">↗</span></a>${cta('Pedir orçamento', s, 'service-contact', 'service-card')}</div></article>`).join('')}<div class="service-card service-question"><span class="asterisk" aria-hidden="true">✳</span><h3>Ainda não sabe<br>qual caminho seguir?</h3><p>Não precisa saber o nome da solução. Comece contando sua necessidade.</p><a class="text-link" href="contato.html">Vamos descobrir juntos <span aria-hidden="true">↗</span></a></div></div>`;
}
function segments() {
  return `<section class="market-section" id="segmentos" aria-labelledby="market-title"><div class="page-shell section-space">
    <div class="section-heading"><div><p class="eyebrow">03 / NEGÓCIOS DA REGIÃO</p><h2 id="market-title">Tecnologia que entende<br><em>o contexto do negócio.</em></h2></div><p class="section-lead">Cada segmento tem sua rotina. Estes são exemplos de necessidades que podemos avaliar — não uma lista de clientes atendidos.</p></div>
    <div class="market-list">${config.segments.map((segment, index) => {
      const service = config.services.find((entry) => entry.id === segment.serviceId);
      if (!service) throw new Error(`Serviço relacionado ao segmento ausente: ${segment.id}`);
      return `<article class="market-item"><span class="market-index">0${index + 1}</span><div class="market-copy"><h3>${escape(segment.name)}</h3><p>${escape(segment.need)}</p><ul>${segment.possibilities.map((item) => `<li>${escape(item)}</li>`).join('')}</ul></div><div class="market-action"><a href="${service.slug}.html" data-track="service_click" data-service="${service.id}">Ver possibilidade <span aria-hidden="true">↗</span></a>${cta('Conversar', service, 'market-contact', 'segment')}</div></article>`;
    }).join('')}</div>
    <p class="market-note">A primeira conversa serve para entender seu cenário e avaliar se uma solução digital é adequada.</p>
  </div></section>`;
}
function heroProof() {
  const project = config.portfolio.find((item) => item.authorized && item.image);
  if (!project) return `<div class="hero-proof-placeholder" aria-hidden="true">Sites feitos para necessidades reais.</div>`;
  return `<a class="hero-proof-image" href="#portfolio" aria-label="Ver o projeto ${escape(project.name)} no portfólio"><img src="${escape(project.image)}" width="1440" height="900" fetchpriority="high" alt="${escape(project.imageAlt)}"><span class="hero-proof-badge"><span class="status-dot" aria-hidden="true"></span> ${escape(project.type.toUpperCase())} · PROJETO REAL</span></a><div class="hero-proof-caption"><span>UM SITE PARA UM SERVIÇO LOCAL</span><span>${escape(project.name.toUpperCase())} ↗</span></div>`;
}
function portfolio() {
  return config.portfolio.filter((project) => project.authorized).map((project, index) =>
      `<section class="proof-section" id="${index === 0 ? 'portfolio' : `projeto-${index + 1}`}" aria-labelledby="proof-title-${index + 1}"><div class="page-shell proof-grid"><div><p class="eyebrow">${escape(project.client || 'PROJETO AUTORIZADO')} · ${escape(project.type.toUpperCase())}</p><h2 id="proof-title-${index + 1}">${escape(project.caseTitle || 'Um projeto real, pensado para')} <em>${escape(project.caseEmphasis || 'dar o próximo passo.')}</em></h2></div><div class="proof-copy"><p>${escape(project.caseIntro || project.description)}</p>${project.caseHighlights?.length ? `<ul>${project.caseHighlights.map((item) => `<li>${escape(item)}</li>`).join('')}</ul>` : ''}<p class="proof-disclosure">${escape(project.caseDisclosure || 'Projeto divulgado com autorização. Não representa métricas ou resultados não verificados.')}</p><div class="proof-actions"><a class="text-link" href="case-amanda-pet-sitter.html">Ver estudo de caso ↗</a><a class="text-link" href="${escape(project.url)}" data-track="project_click" data-project="${escape(project.name)}" rel="noopener noreferrer">Visitar ${escape(project.name)} ↗</a><a class="text-link" href="#servicos">Quero conversar sobre um site <span aria-hidden="true">↓</span></a></div></div></div></section>`
  ).join('');
}
const faq = [
  ['Quanto custa desenvolver um site?', 'O valor depende do número de páginas, dos conteúdos, das funcionalidades e das integrações. Depois de entender sua necessidade, apresentamos uma proposta com escopo e condições. Não há um preço único que sirva para todos os projetos.'],
  ['A Nexulvi atende empresas de Araçatuba?', 'Sim. Nossa base é Birigui-SP e atendemos Araçatuba e a região noroeste paulista. A forma de atendimento e eventuais encontros são combinados conforme a necessidade e a disponibilidade.'],
  ['Vocês atendem clientes de outras cidades?', 'Sim. O atendimento remoto permite conversar, planejar e acompanhar projetos de qualquer cidade do Brasil. Alinhamos os canais de comunicação no início do trabalho.'],
  ['Posso solicitar um sistema personalizado?', 'Sim. Primeiro mapeamos o processo que você quer melhorar, as pessoas que usarão o sistema e as funcionalidades necessárias. A viabilidade e o escopo são avaliados antes do orçamento.'],
  ['Vocês desenvolvem aplicativos Android?', 'Sim. Desenvolvemos aplicativos Android e avaliamos outras plataformas conforme a viabilidade do projeto. Publicação, contas nas lojas e serviços externos têm condições específicas.'],
  ['Como funciona o orçamento?', 'Conte o que sua empresa faz, o problema que quer resolver e o que espera do projeto. Se já tiver referências, pode compartilhá-las. Conversamos para esclarecer os detalhes e definir uma proposta, sem coletar dados desnecessários.'],
  ['Quem é responsável pelo domínio e hospedagem?', 'Essas responsabilidades são definidas na proposta. Preferimos que o cliente mantenha a titularidade do domínio e das contas de infraestrutura. Registro, renovação, hospedagem e serviços de terceiros podem ter custos recorrentes, informados previamente.'],
  ['O site poderá ser atualizado futuramente?', 'Sim. A forma de atualização depende da solução contratada. Podemos planejar edição de conteúdo ou futuras evoluções. Manutenção, suporte e novas funcionalidades têm escopo e condições próprios.']
];
function finalCta() {
  return `<section class="contact page-shell" id="contact" aria-labelledby="contact-title"><div class="contact-panel"><div><p class="eyebrow">VAMOS CONSTRUIR O PRÓXIMO PASSO?</p><h2 id="contact-title">Sua próxima ideia<br>merece <em>sair do papel.</em></h2><p>Seja um site para sua empresa, um sistema para organizar processos ou um aplicativo personalizado, a Nexulvi pode ajudar você a planejar e desenvolver sua solução.</p></div><div>${cta('Conversar sobre meu projeto', null, 'button button-light', 'final')}<p class="channel-note">${config.whatsapp ? 'Conversa pelo WhatsApp. Sem formulário.' : 'Contato por e-mail. Sem formulário.'}</p></div></div></section>`;
}
function siteFormats() {
  return `<section class="site-formats" aria-labelledby="site-formats-title"><p class="eyebrow">DOIS FORMATOS PARA COMEÇAR</p><h2 id="site-formats-title">O tamanho certo para o seu momento.</h2><p class="formats-intro">Os formatos ajudam a iniciar a conversa. O escopo final é definido com você, sem pacote fechado que não considere as necessidades do negócio.</p><div class="formats-grid"><article><span class="format-index">01 / PRESENÇA ESSENCIAL</span><h3>Site de uma página</h3><p>Para apresentar um serviço ou negócio com uma narrativa direta e um próximo passo claro.</p><ul><li>Apresentação do negócio e da oferta</li><li>Seções definidas conforme o conteúdo necessário</li><li>Chamada para contato contextualizada</li></ul></article><article><span class="format-index">02 / EMPRESA COMPLETA</span><h3>Site institucional</h3><p>Para organizar diferentes áreas, serviços e informações em páginas próprias.</p><ul><li>Páginas organizadas por assunto</li><li>Serviços, empresa, contato e conteúdo relevante</li><li>Navegação planejada para celular e computador</li></ul></article></div><div class="proposal-clarity"><div><h3>O que deixa a proposta clara</h3><p>Quantidade de páginas, conteúdo, recursos e integrações incluídos — e o que fica fora do escopo.</p></div><div><h3>Custos recorrentes sem surpresa</h3><p>Domínio, hospedagem, ferramentas de terceiros e manutenção são discriminados quando aplicáveis.</p></div><div><h3>O que você pode preparar</h3><p>Uma descrição do negócio, serviços prioritários, região atendida, fotos e referências ajudam a planejar. Se algo ainda não existe, conversamos sobre isso.</p></div></div><p class="format-note">O orçamento é elaborado após entender o projeto. Não há preço único, prazo ou resultado de busca garantido.</p></section>`;
}
function appCards(root) {
  const catalog = fs.readFileSync(path.join(root, 'aplicativos.html'), 'utf8');
  const cards = catalog.match(/<article class="product-card[\s\S]*?<\/article>/g);
  if (!cards || cards.length !== config.apps.length) throw new Error('Inventário dos aplicativos divergente.');
  for (const app of config.apps) {
    if (!cards.some((card) => card.includes(`href="${app.id}.html"`) && card.includes(`<h3>${app.name}</h3>`) && card.includes(app.status.toUpperCase()))) throw new Error(`Aplicativo ou status perdido: ${app.name}`);
  }
  return `<div class="product-grid">${cards.join('\n').replace(/ data-i18n="[^"]+"/g, '').replace(/class="product-link" href="([^"]+)"/g, 'class="product-link" data-track="project_click" href="$1"')}</div>`;
}
function page(title, description, file, heading, intro, content, schema = []) {
  return `<!doctype html><html lang="pt-BR" data-theme="light"><head>${head(title, description, file, schema)}</head><body class="commercial">${header}<main id="main-content" tabindex="-1"><section class="page-shell inner-hero"><nav class="breadcrumbs" aria-label="Caminho de navegação"><a href="./">Início</a><span aria-hidden="true">/</span><span aria-current="page">${escape(title.split(' | ')[0])}</span></nav><p class="eyebrow">NEXULVI / BIRIGUI — SP / BRASIL</p><h1>${heading}</h1><p class="inner-lead">${intro}</p></section>${content}${finalCta()}</main>${footer()}</body></html>`;
}
function servicePageContent(service) {
  const related = config.services.filter((other) => other.id !== service.id);
  return `<section class="page-shell detail-content"><div class="detail-summary"><div><p class="eyebrow">O DESAFIO</p><h2>Quando esta solução faz sentido</h2><p>${escape(service.problem)}</p><h2>Para quem é indicada</h2><p>${escape(service.audience)}</p></div><aside><p class="eyebrow">SEU PRÓXIMO PASSO</p><h2>Conte o que você precisa.</h2>${cta(undefined, service)}<p class="channel-note">Contato por ${config.whatsapp ? 'WhatsApp' : 'e-mail'}.</p></aside></div>${service.id === 'sites' ? siteFormats() : ''}<h2>O que podemos construir juntos</h2><div class="values-grid">${service.deliverables.map(([heading, body], index) => `<article><span class="value-index">0${index + 1}</span><h3>${escape(heading)}</h3><p>${escape(body)}</p></article>`).join('')}</div><div class="planning-note"><h2>Possibilidades e planejamento</h2><p>${escape(service.planning)}</p><p>Base em ${escape(config.city)}-${escape(config.region)}. Atendimento a ${escape(config.areas.join(', '))}.</p><a class="text-link" href="./#processo">Conheça as etapas de contratação ↗</a></div><section class="service-faq" aria-labelledby="service-faq-title"><h2 id="service-faq-title">Perguntas sobre ${escape(service.name.toLowerCase())}</h2>${service.faq.map(([question, answer]) => `<details><summary>${escape(question)}</summary><p>${escape(answer)}</p></details>`).join('')}</section><h2>Outras soluções para sua empresa</h2><nav class="related-services" aria-label="Serviços relacionados">${related.map((other) => `<a href="${other.slug}.html">${escape(other.name)} ↗</a>`).join('')}</nav></section>`;
}
function casePage(project) {
  const siteService = config.services.find((service) => service.id === 'sites');
  if (!project.authorized || !project.image || !project.mobileImage || !siteService) throw new Error('O estudo de caso exige autorização e imagens reais de desktop e mobile.');
  const title = `Site para Amanda Pet Sitter — estudo de caso | Nexulvi`;
  const description = 'Conheça o site desenvolvido para Amanda Pet Sitter: apresentação dos serviços, áreas atendidas e contato, com experiência adaptável a desktop e celular.';
  const articleSchema = {
    '@type': 'Article',
    headline: title.replace(/ \| Nexulvi$/, ''),
    description,
    image: url(project.image),
    mainEntityOfPage: url('case-amanda-pet-sitter.html'),
    inLanguage: 'pt-BR',
    publisher: { '@id': url('#organization') }
  };
  return page(title, description, 'case-amanda-pet-sitter.html',
    'Um site claro para apresentar o cuidado da <em>Amanda Pet Sitter.</em>', project.caseIntro,
    `<section class="page-shell case-study detail-content"><p class="eyebrow">PROJETO PARA CLIENTE · DIVULGADO COM AUTORIZAÇÃO</p><div class="case-shots"><figure class="case-shot case-shot-desktop"><img src="${escape(project.image)}" width="1000" height="625" alt="${escape(project.imageAlt)}" fetchpriority="high"><figcaption>Visualização real do site em desktop.</figcaption></figure><figure class="case-shot case-shot-mobile"><img src="${escape(project.mobileImage)}" width="390" height="844" alt="Captura real da versão móvel do site Amanda Pet Sitter." loading="lazy" decoding="async"><figcaption>Captura real em tela de celular.</figcaption></figure></div><div class="case-copy"><div><h2>Contexto e necessidade</h2><p>O site precisava explicar os serviços de pet sitter, a área de atendimento e como solicitar informações sem depender de uma conversa para descobrir o básico.</p><h2>Solução desenvolvida</h2><p>${escape(project.caseIntro)}</p><ul>${project.caseHighlights.map((item) => `<li>${escape(item)}</li>`).join('')}</ul><h2>Experiência responsiva</h2><p>O conteúdo e os caminhos de contato podem ser consultados em computador e celular. As capturas acima mostram o site publicado em cada formato.</p></div><aside><p class="eyebrow">PROJETO REAL</p><h2>${escape(project.name)}</h2><p>${escape(project.description)}</p><p class="proof-disclosure">${escape(project.caseDisclosure)}</p><a class="text-link" href="${escape(project.url)}" data-track="project_click" data-project="${escape(project.name)}" rel="noopener noreferrer">Visitar o site publicado ↗</a><div class="case-cta">${cta('Quero conversar sobre um site', siteService, 'button button-primary', 'case-study')}</div></div></section>`, [articleSchema]);
}
const articleContent = {
  'quanto-custa-criar-um-site': {
    intro: 'A pergunta é importante, mas não existe um valor único que sirva para todo projeto. O orçamento depende do que o site precisa explicar, das páginas, dos recursos e de quem fornece os materiais.',
    sections: [
      ['Comece pelo objetivo e pelo escopo', [
        'Um site para apresentar uma empresa e abrir um canal de contato tem necessidades diferentes de um catálogo com muitas categorias ou de uma área com acesso restrito. Antes de falar em orçamento, descreva o que o visitante precisa encontrar e fazer.',
        'Defina quem é o público, quais serviços ou produtos merecem destaque, em quais cidades a empresa atende e qual ação deve ser fácil: ligar, pedir informações, solicitar uma proposta ou consultar um catálogo.'
      ]],
      ['Páginas, conteúdo e recursos mudam o trabalho', [
        'A quantidade e a complexidade das páginas influenciam planejamento, design, desenvolvimento e revisão. Textos, fotografias, ilustrações, formulários, busca, idiomas e integrações também podem alterar o escopo.',
        'Por exemplo, uma empresa que precisa apresentar três serviços pode começar com uma estrutura simples. Uma loja que deseja organizar coleções e muitas informações de produto pode precisar de um catálogo mais elaborado. São cenários diferentes, não pacotes com preço presumido.'
      ]],
      ['Separe desenvolvimento de custos recorrentes', [
        'Domínio, hospedagem, e-mail profissional, ferramentas externas e manutenção podem gerar cobranças próprias. A proposta deve esclarecer quem contrata e administra cada conta, o que está incluído e quais itens são recorrentes.',
        'Esses valores variam conforme o fornecedor e a configuração escolhida. Compare as condições vigentes quando for contratar; não trate custos de terceiros como se fossem parte automática do desenvolvimento.'
      ]],
      ['O que ajuda a receber uma proposta clara', [
        'Compartilhe uma descrição do negócio, o público, os serviços prioritários, os canais de contato, referências visuais e os materiais que já possui. Se ainda não souber exatamente a solução, explique o problema que quer resolver.',
        'Peça que a proposta identifique entregáveis, conteúdo necessário, funcionalidades, revisões, responsabilidades, custos de terceiros e o que fica fora do escopo. Prazo e condições só podem ser definidos depois de entender o projeto.'
      ]],
      ['O próximo passo', [
        'Não é necessário preparar um documento técnico. Uma conversa objetiva ajuda a esclarecer prioridades e decidir se faz sentido começar por um site de uma página, um site institucional ou outra alternativa.',
        'Conheça como a Nexulvi organiza a <a href="criacao-de-sites.html">criação de sites profissionais</a> e quais informações ajudam a planejar o trabalho.'
      ]]
    ]
  },
  'site-ou-instagram': {
    intro: 'Site e Instagram cumprem papéis diferentes. Para muitos pequenos negócios, a pergunta mais útil não é qual canal abandonar, mas que informação cada um deve oferecer a quem está conhecendo a empresa.',
    sections: [
      ['O que a rede social faz bem', [
        'Uma rede social facilita publicar novidades, mostrar bastidores e conversar com pessoas que já acompanham o perfil. É um canal de atualização frequente e pode ajudar a manter a marca presente na rotina do público.',
        'O formato e as regras pertencem à plataforma. Alcance, recursos e organização podem mudar, então o perfil não substitui todos os meios de apresentar informações estáveis do negócio.'
      ]],
      ['O que um site próprio organiza', [
        'Um site permite estruturar páginas com serviços, áreas atendidas, perguntas frequentes, informações institucionais e caminhos de contato. O visitante pode encontrar esse conteúdo mesmo sem percorrer publicações em ordem cronológica.',
        'O site também pode reunir links importantes e direcionar a pessoa para o canal adequado. Ter um domínio próprio significa manter um endereço da marca; a hospedagem e a manutenção ainda precisam ser planejadas.'
      ]],
      ['Como os dois canais podem trabalhar juntos', [
        'Uma loja de calçados, por exemplo, pode usar redes sociais para mostrar novidades e levar o público a um catálogo organizado no site. Um prestador de serviços pode publicar dicas e direcionar para uma página que explica atendimento, escopo e como solicitar orçamento.',
        'Esses exemplos descrevem possibilidades, não projetos já realizados pela Nexulvi. O formato ideal depende do conteúdo disponível, da rotina de atualização e de como os clientes procuram informações.'
      ]],
      ['Quando começar por cada canal', [
        'Se o principal desafio é publicar atualizações frequentes, mantenha o perfil social ativo. Se as pessoas precisam entender serviços, comparar opções ou localizar informações essenciais, um site pode dar mais estrutura a essa apresentação.',
        'Não é necessário construir uma plataforma complexa para ter uma presença útil. Uma página bem organizada e compatível com celular pode ser um primeiro passo, desde que represente o negócio com clareza.'
      ]],
      ['Escolha com base na necessidade', [
        'Liste as dúvidas que os clientes fazem, as informações que se perdem e o caminho que alguém percorre até falar com a empresa. Isso ajuda a escolher o que deve estar no site e o que continua funcionando nas redes.',
        'Veja as opções de <a href="criacao-de-sites.html">site profissional para empresas</a> e converse sobre como manter uma presença própria complementar aos seus canais atuais.'
      ]]
    ]
  },
  'dominio-e-hospedagem': {
    intro: 'Domínio e hospedagem são partes diferentes da publicação de um site. Entender a função de cada uma ajuda a manter o controle das contas e a prever responsabilidades ao colocar um projeto no ar.',
    sections: [
      ['Domínio é o endereço', [
        'O domínio é o nome usado para chegar ao site, como o endereço que uma pessoa digita ou abre em um link. O registro normalmente é renovado periodicamente por meio de um provedor, conforme as regras e condições vigentes.',
        'Escolha um endereço que represente o negócio, seja fácil de comunicar e possa permanecer sob titularidade da empresa. A disponibilidade de um nome precisa ser consultada no momento do registro.'
      ]],
      ['Hospedagem disponibiliza os arquivos', [
        'A hospedagem é o serviço ou a infraestrutura que entrega os arquivos do site aos visitantes. Há diferentes opções para sites estáticos e aplicações com servidor; os recursos, limites, suporte e custos não são iguais.',
        'O projeto atual da Nexulvi usa páginas estáticas no GitHub Pages. Isso descreve a hospedagem deste site, não determina onde todo cliente deve hospedar seu projeto. A escolha deve considerar requisitos, orçamento, suporte e uso comercial permitido.'
      ]],
      ['Como domínio e hospedagem se conectam', [
        'Configurações de DNS indicam para qual serviço o endereço deve apontar. Depois, é necessário configurar HTTPS e verificar se a versão escolhida do domínio — com ou sem www — funciona de forma consistente.',
        'Essa configuração acontece no provedor do domínio e na hospedagem. Um apontamento incorreto pode deixar o endereço indisponível ou exibir avisos de segurança; siga as instruções atuais dos fornecedores envolvidos.'
      ]],
      ['Quem deve controlar as contas', [
        'Sempre que possível, a empresa deve manter acesso e titularidade do domínio e das contas que paga. O desenvolvedor pode receber permissões necessárias para configurar o projeto sem se tornar proprietário dos ativos do cliente.',
        'Combine quem renova o domínio, administra DNS, publica atualizações, mantém cópias de segurança e responde quando um serviço externo muda as condições. Registre custos recorrentes e responsabilidades no escopo.'
      ]],
      ['Uma lista rápida antes de publicar', [
        'Confirme quem é titular do domínio, quais serviços serão contratados, quais cobranças podem ocorrer, como será configurado o HTTPS e quem terá acesso administrativo. Verifique também se o fornecedor permite o uso pretendido.',
        'Se estiver planejando um site, veja a página de <a href="criacao-de-sites.html">criação de sites</a> e leve essas perguntas para a conversa de orçamento.'
      ]]
    ]
  }
};
function articlePage(article) {
  const data = articleContent[article.slug];
  const service = config.services.find((entry) => entry.id === article.serviceId);
  if (!data || !service) throw new Error(`Conteúdo ou serviço editorial ausente: ${article.slug}`);
  const sections = data.sections.map(([heading, paragraphs], index) =>
    `<section id="parte-${index + 1}"><h2>${escape(heading)}</h2>${paragraphs.map((paragraph) => `<p>${paragraph}</p>`).join('')}</section>`).join('');
  const toc = data.sections.map(([heading], index) => `<li><a href="#parte-${index + 1}">${escape(heading)}</a></li>`).join('');
  const schema = { '@type': 'Article', headline: article.title.replace(/ \| Nexulvi$/, ''), description: article.description,
    mainEntityOfPage: url(`${article.slug}.html`), inLanguage: 'pt-BR', publisher: { '@id': url('#organization') } };
  return page(article.title, article.description, `${article.slug}.html`, escape(article.title.replace(/ \| Nexulvi$/, '')), escape(data.intro),
    `<article class="page-shell editorial-article"><nav class="editorial-toc" aria-label="Neste artigo"><h2>Neste artigo</h2><ol>${toc}</ol></nav><div class="editorial-body">${sections}<aside class="editorial-cta"><p class="eyebrow">VAMOS PLANEJAR O PRÓXIMO PASSO</p><h2>Quer conversar sobre o seu projeto?</h2><p>Conte seu objetivo e tire dúvidas com a Nexulvi. O escopo e as condições são definidos depois de entender a necessidade.</p>${cta('Conversar sobre meu projeto', service, 'button button-primary', `article-${article.slug}`)}</aside><p class="editorial-related"><a href="${service.slug}.html">Conheça o serviço de ${escape(service.name.toLowerCase())} ↗</a> · <a href="conteudos.html">Ver outros conteúdos ↗</a></p></div></article>`,
    [schema]);
}
function articlesIndex() {
  return page('Conteúdos para empresas e negócios locais | Nexulvi', 'Guias práticos para planejar sites, presença digital e publicação de projetos. Conteúdos da Nexulvi, estúdio em Birigui-SP.', 'conteudos.html', 'Ideias claras para<br><em>decisões digitais.</em>', 'Guias práticos para empresários e profissionais que estão planejando uma presença digital ou uma solução de software.',
    `<section class="page-shell editorial-index" aria-labelledby="editorial-index-title"><p class="eyebrow">GUIAS PARA PLANEJAR</p><h2 id="editorial-index-title">Comece pela pergunta certa.</h2><div class="editorial-index-list">${config.articles.map((article, index) => `<article><span class="market-index">0${index + 1}</span><div><p class="eyebrow">${escape(article.searchIntent)}</p><h3><a href="${article.slug}.html">${escape(article.title.replace(/ \| Nexulvi$/, ''))} ↗</a></h3><p>${escape(article.description)}</p></div></article>`).join('')}</div><a class="text-link" href="contato.html">Converse sobre seu projeto ↗</a></section>`);
}
const freeTools = [
  { file: 'texto-para-pdf.html', title: 'Texto ou Markdown para PDF', category: 'PDF e documentos', description: 'Gere um PDF paginado a partir de texto, TXT ou Markdown local.', keywords: 'pdf md txt documento converter imprimir' },
  { file: 'pdf-para-texto.html', title: 'PDF pesquisável para texto', category: 'PDF e documentos', description: 'Extraia o texto existente em PDFs pesquisáveis. Não inclui OCR.', keywords: 'pdf extrair texto txt digitalizado escaneado OCR' },
  { file: 'utilidades-de-texto.html', title: 'Utilidades de texto', category: 'Texto', description: 'Conte, limpe, compare e transforme textos sem enviar o conteúdo.', keywords: 'contador palavras caracteres linhas maiúsculas minúsculas comparar diff' },
  { file: 'utilidades-de-texto.html?acao=accent', title: 'Remover acentos', category: 'Texto', description: 'Converta letras acentuadas para caracteres simples, preservando a pontuação.', keywords: 'normalizar acentuação ascii texto busca' },
  { file: 'utilidades-de-texto.html?acao=slug', title: 'Gerar slug', category: 'Texto', description: 'Transforme um título em um identificador amigável para URLs.', keywords: 'url permalink seo título texto' },
  { file: 'utilidades-de-texto.html?acao=compare', title: 'Comparar textos', category: 'Texto', description: 'Compare duas versões linha a linha e veja adições e remoções.', keywords: 'diferenças diff revisão comparar' },
  { file: 'json-formatar.html', title: 'Formatar JSON', category: 'Dados', description: 'Valide, organize ou compacte JSON com mensagens de erro claras.', keywords: 'formatador minificar validar programador' },
  { file: 'xml-formatar.html', title: 'Formatar XML', category: 'Dados', description: 'Confira se um XML está bem formado e organize sua estrutura.', keywords: 'formatador validar documento fiscal nf-e' },
  { file: 'csv-json.html', title: 'CSV para JSON', category: 'Dados', description: 'Converta tabelas CSV e objetos JSON diretamente no navegador.', keywords: 'planilha excel tabela converter csv json' },
  { file: 'utilidades-dev.html?acao=url', title: 'Codificar URL', category: 'Desenvolvedor', description: 'Codifique ou decodifique componentes de URL com suporte a UTF-8.', keywords: 'url encode decode uri programador' },
  { file: 'utilidades-dev.html?acao=base64', title: 'Codificar Base64', category: 'Desenvolvedor', description: 'Codifique ou decodifique texto UTF-8 em Base64 no navegador.', keywords: 'base64 encode decode texto' },
  { file: 'utilidades-dev.html?acao=uuid', title: 'Gerar UUID', category: 'Desenvolvedor', description: 'Gere identificadores UUID v4 com o gerador criptográfico do navegador.', keywords: 'uuid v4 id identificador aleatório' },
  { file: 'utilidades-dev.html?acao=timestamp', title: 'Converter timestamp', category: 'Desenvolvedor', description: 'Converta datas ISO para timestamp Unix e timestamp para data UTC.', keywords: 'unix epoch data hora milissegundos segundos' },
  { file: 'utilidades-dev.html?acao=html', title: 'Escapar HTML', category: 'Desenvolvedor', description: 'Converta caracteres especiais em entidades HTML sem executar a entrada.', keywords: 'escape entidade html xss programador' },
  { file: 'yaml-formatar.html', title: 'Formatar e validar YAML', category: 'Dados', description: 'Valide e organize YAML localmente, com mensagens de erro claras.', keywords: 'yaml yml config validar formatar' },
  { file: 'qr-code.html', title: 'Gerar QR Code', category: 'Utilidades', description: 'Crie e baixe QR Codes PNG para texto ou endereço web sem upload.', keywords: 'qr code link url imagem' },
  { file: 'gerar-senha.html', title: 'Gerar senha aleatória', category: 'Utilidades', description: 'Gere senha no dispositivo com aleatoriedade criptográfica e opções explícitas.', keywords: 'senha password segura aleatória caracteres' },
  { file: 'calculadoras.html', title: 'Calculadoras rápidas', category: 'Utilidades', description: 'Calcule porcentagem, regra de três e juros simples com validação numérica.', keywords: 'porcentagem regra de três juros simples' },
  { file: 'conversor-unidades.html', title: 'Conversor de unidades', category: 'Utilidades', description: 'Converta comprimento, massa, volume e temperatura com precisão ajustável.', keywords: 'unidades metro kg litro celsius fahrenheit' },
  { file: 'imagens.html?acao=redimensionar', title: 'Redimensionar imagem', category: 'Imagens', description: 'Ajuste largura e altura preservando a proporcao no navegador.', keywords: 'resize tamanho pixels foto' },
  { file: 'imagens.html?acao=comprimir', title: 'Comprimir imagem', category: 'Imagens', description: 'Reduza o peso ao reexportar em PNG, JPG ou WebP com qualidade ajustavel.', keywords: 'otimizar jpeg webp png tamanho' },
  { file: 'imagens.html?acao=converter', title: 'Converter PNG, JPG e WebP', category: 'Imagens', description: 'Converta formatos localmente e escolha o fundo ao usar JPG.', keywords: 'formato jpeg jpg png webp transparencia' },
  { file: 'imagens.html?acao=favicon', title: 'Criar favicon', category: 'Imagens', description: 'Gere um favicon ICO de 32 x 32 pixels a partir de uma imagem.', keywords: 'icone site ico navegador' }
];
const plannedToolGroups = [
  { category: 'Dados e desenvolvedor', tools: [] },
  { category: 'Imagens', tools: ['Converter imagem para PDF'] },
  { category: 'PDF e documentos', tools: ['Unir, separar, girar e reordenar páginas', 'DOCX para TXT/HTML'] },
  { category: 'Utilidades', tools: [] },
  { category: 'Planilhas', tools: ['CSV para XLSX e XLSX para CSV', 'Limpar duplicados', 'Ordenar e filtrar colunas'] },
  { category: 'Fiscal', tools: ['Visualizar XML de NF-e', 'Exportar campos da NF-e para CSV', 'Avaliar geração de DANFE a partir de XML autorizado'] },
  { category: 'Para empresas', tools: ['Calcular preço por hora', 'Montar checklist de briefing de site', 'Criar orçamento inicial'] }
];
function toolsIndex() {
  return page('Ferramentas grátis online | Nexulvi', 'Ferramentas gratuitas de PDF, texto, dados e imagem que funcionam no navegador. Seus arquivos permanecem no dispositivo.', 'ferramentas.html', 'Resolva tarefas digitais<br><em>em poucos passos.</em>', 'Utilidades gratuitas para PDF, texto, dados e imagens. O processamento acontece neste dispositivo; a Nexulvi não recebe seus arquivos.',
    `<section class="page-shell tools-content" aria-labelledby="tools-list-title"><p class="eyebrow">GRÁTIS · SEM CADASTRO · PROCESSAMENTO LOCAL</p><h2 id="tools-list-title">Ferramentas disponíveis</h2><div class="tool-filters" data-tool-filters><label class="tool-search-label" for="tool-search">Buscar uma ferramenta</label><input id="tool-search" type="search" autocomplete="off" placeholder="Ex.: PDF, planilha, palavras…" aria-controls="tools-grid"><div class="tool-filter-groups" role="group" aria-label="Filtrar por categoria"><button class="tool-filter is-active" type="button" data-tool-filter="all" aria-pressed="true">Todas</button>${[...new Set(freeTools.map((tool) => tool.category))].map((category) => `<button class="tool-filter" type="button" data-tool-filter="${escape(category)}" aria-pressed="false">${escape(category)}</button>`).join('')}</div><p class="tool-results" data-tool-results role="status" aria-live="polite"></p></div><div class="tools-grid" id="tools-grid">${freeTools.map((tool, index) => `<article class="tool-card" data-tool-category="${escape(tool.category)}" data-tool-search="${escape(`${tool.title} ${tool.description} ${tool.keywords}`)}"><span class="tool-category">${escape(tool.category)} · 0${index + 1}</span><h3><a href="${tool.file}">${escape(tool.title)} ↗</a></h3><p>${escape(tool.description)}</p></article>`).join('')}<p class="tool-empty" data-tool-empty hidden>Nenhuma ferramenta encontrada. Tente outro termo ou selecione “Todas”.</p></div><noscript><p>Sem JavaScript, todas as ferramentas continuam disponíveis na lista.</p></noscript><aside class="tools-roadmap"><p class="eyebrow">IDEIAS FUTURAS · AINDA NÃO DISPONÍVEIS</p><h2>O que podemos acrescentar</h2><p>Esta é a lista de possibilidades para expansão. A prioridade será revista conforme o uso e a complexidade de manter cada formato. Itens abaixo ainda não são ferramentas utilizáveis.</p><div class="planned-tool-groups">${plannedToolGroups.filter((group) => group.tools.length).map((group) => `<section><h3>${escape(group.category)}</h3><ul>${group.tools.map((tool) => `<li>${escape(tool)}</li>`).join('')}</ul></section>`).join('')}</div><p><strong>Sequência sugerida:</strong> texto e dados; imagens; PDF simples; utilidades e planilhas; por último, OCR, Office e ferramentas fiscais. Um visualizador de XML não emite NF-e, e eventual DANFE depende de XML autorizado e validação técnica.</p></aside><p class="tools-business-link">Precisa de uma solução para sua empresa? <a href="servicos.html">Conheça os serviços digitais da Nexulvi ↗</a></p></section>`);
}
function toolWorkspace(kind, label, description, inputLabel = 'Entrada') {
const imageControls = `<label for="image-action">Operacao<select id="image-action"><option value="redimensionar">Redimensionar</option><option value="comprimir">Comprimir / exportar</option><option value="converter">Converter formato</option><option value="favicon">Criar favicon ICO</option></select></label><label for="image-width">Largura maxima (px)<input id="image-width" type="number" min="1" max="8192" value="1200"></label><label for="image-height">Altura maxima (px)<input id="image-height" type="number" min="1" max="8192" value="1200"></label><label for="image-format">Formato de saida<select id="image-format"><option value="image/webp">WebP</option><option value="image/jpeg">JPG</option><option value="image/png">PNG</option></select></label><label for="image-quality">Qualidade (JPG/WebP)<input id="image-quality" type="number" min="10" max="100" value="82"></label><label for="image-background">Fundo para JPG<input id="image-background" type="color" value="#ffffff"></label><label class="check-option"><input id="image-keep-ratio" type="checkbox" checked> Manter proporcao</label><p class="image-limits">Ate 20 MB, 8.192 px por lado e 40 megapixels. Metadados EXIF nao sao preservados.</p>`;
  const specialControls = kind === 'image' ? imageControls : kind === 'yaml' ? `<label for="yaml-indent">Indentação<select id="yaml-indent"><option value="2">2 espaços</option><option value="4">4 espaços</option></select></label>`
    : kind === 'qr' ? `<label for="qr-size">Tamanho PNG<select id="qr-size"><option value="256">256 px</option><option value="384" selected>384 px</option><option value="512">512 px</option></select></label>`
      : kind === 'password' ? `<label for="password-length">Tamanho<input id="password-length" type="number" min="8" max="128" value="20"></label><label class="check-option"><input id="password-lower" type="checkbox" checked> Minúsculas</label><label class="check-option"><input id="password-upper" type="checkbox" checked> Maiúsculas</label><label class="check-option"><input id="password-digits" type="checkbox" checked> Números</label><label class="check-option"><input id="password-symbols" type="checkbox" checked> Símbolos</label>`
        : kind === 'calculator' ? `<label for="calc-mode">Cálculo<select id="calc-mode"><option value="percentage">Porcentagem de um valor</option><option value="rule3">Regra de três</option><option value="interest">Juros simples</option></select></label><div data-calc-fields></div>`
          : kind === 'units' ? `<label for="unit-kind">Grandeza<select id="unit-kind"><option value="length">Comprimento</option><option value="mass">Massa</option><option value="volume">Volume</option><option value="temperature">Temperatura</option></select></label><label for="unit-value">Valor<input id="unit-value" type="number" step="any"></label><label for="unit-from">De<select id="unit-from"></select></label><label for="unit-to">Para<select id="unit-to"></select></label><label for="unit-decimals">Casas decimais<input id="unit-decimals" type="number" min="0" max="8" value="2"></label>` : '';
  return `<section class="page-shell tool-workspace" data-tool="${kind}" aria-labelledby="tool-interface-title"><div class="tool-workspace-heading"><div><p class="eyebrow">FERRAMENTA GRATUITA · PROCESSAMENTO LOCAL</p><h2 id="tool-interface-title">${label}</h2><p>${description}</p></div><span class="local-badge">Seu conteúdo fica neste dispositivo</span></div>${kind === 'image' ? `<label for="image-file">Imagem de origem (PNG, JPG ou WebP)</label><input id="image-file" type="file" accept="image/png,image/jpeg,image/webp"><p>Arquivo processado neste navegador, sem upload.</p>` : `<label for="tool-input">${inputLabel}</label><textarea id="tool-input" rows="12" spellcheck="false" autocomplete="off" ${kind === 'password' ? 'readonly' : ''}></textarea>`}<label id="tool-compare-label" for="tool-compare-input" hidden>Segundo texto para comparar</label><textarea id="tool-compare-input" rows="8" spellcheck="false" autocomplete="off" hidden></textarea><div class="tool-options">${specialControls}${kind === 'text' ? `<label for="text-action">Ação<select id="text-action"><option value="stats">Contar palavras e caracteres</option><option value="trim">Remover espaços no início/fim</option><option value="remove-empty">Remover linhas vazias</option><option value="unique">Remover linhas duplicadas</option><option value="sort">Ordenar linhas</option><option value="upper">Converter para maiúsculas</option><option value="lower">Converter para minúsculas</option><option value="accent">Remover acentos</option><option value="slug">Gerar slug para URL</option><option value="compare">Comparar dois textos</option></select></label>` : ''}${kind === 'dev' ? `<label for="dev-action">Ferramenta<select id="dev-action"><option value="url">Codificar componente de URL</option><option value="base64">Codificar texto em Base64</option><option value="uuid">Gerar UUID v4</option><option value="timestamp">Converter timestamp Unix e data</option><option value="html">Escapar HTML</option></select></label><label for="dev-direction" id="dev-direction-label">Operação<select id="dev-direction"><option value="encode">Codificar</option><option value="decode">Decodificar</option></select></label>` : ''}${kind === 'csv-json' ? `<label for="csv-direction">Conversão<select id="csv-direction"><option value="csv-json">CSV para JSON</option><option value="json-csv">JSON para CSV</option></select></label><label for="csv-delimiter">Separador do CSV<select id="csv-delimiter"><option value="auto">Detectar automaticamente</option><option value=",">Vírgula (,)</option><option value=";">Ponto e vírgula (;)</option><option value="\\t">Tabulação</option></select></label><label class="check-option"><input id="csv-headers" type="checkbox" checked> A primeira linha contém cabeçalhos</label>` : ''}${kind === 'json' ? `<label for="json-indent">Indentação<select id="json-indent"><option value="2">2 espaços</option><option value="4">4 espaços</option><option value="compact">Minificar</option></select></label>` : ''}</div><div class="tool-actions"><button class="button button-primary" type="button" data-tool-run>Processar</button><button class="button button-secondary" type="button" data-tool-copy disabled>Copiar resultado</button><button class="button button-secondary" type="button" data-tool-download disabled>Baixar resultado</button></div><p class="tool-status" role="status" aria-live="polite"></p><div data-qr-preview hidden aria-label="Prévia do QR Code"></div><label for="tool-output">Resultado</label><textarea id="tool-output" rows="12" readonly spellcheck="false"></textarea></section><script src="tools.js" defer></script>`;
}
function toolsPages() {
  return [
    ['texto-para-pdf.html', 'Texto para PDF grátis, com TXT e Markdown | Nexulvi', 'Gere um PDF paginado a partir de texto, arquivo TXT ou Markdown. Processamento local, UTF-8 e limite de 1 MB.', 'Converta texto em PDF.', 'Cole texto ou escolha um arquivo TXT/Markdown. O PDF é gerado neste dispositivo.', `<section class="page-shell tool-workspace" data-pdf-tool="text" aria-labelledby="tool-interface-title"><div class="tool-workspace-heading"><div><p class="eyebrow">FERRAMENTA GRATUITA · PROCESSAMENTO LOCAL</p><h2 id="tool-interface-title">Texto, TXT ou Markdown para PDF</h2><p>Até 1 MB de texto e 100 páginas por arquivo. Quebras de linha e acentos em português são mantidos; o Markdown vira texto simples, sem renderizar HTML.</p></div><span class="local-badge">Seu conteúdo fica neste dispositivo</span></div><label for="pdf-text-file">Abrir arquivo .txt ou .md</label><input id="pdf-text-file" type="file" accept=".txt,.md,text/plain,text/markdown"><label for="pdf-text-input">Ou cole/digite o conteúdo (UTF-8)</label><textarea id="pdf-text-input" rows="12" maxlength="1048576" autocomplete="off"></textarea><div class="tool-options"><label for="pdf-name">Nome do arquivo<input id="pdf-name" type="text" value="documento.pdf" maxlength="80"></label><label for="pdf-font-size">Tamanho da fonte<select id="pdf-font-size"><option value="10">10 pt</option><option value="11">11 pt</option><option value="12" selected>12 pt</option><option value="14">14 pt</option><option value="16">16 pt</option></select></label></div><div class="tool-actions"><button class="button button-primary" type="button" id="pdf-generate">Gerar PDF</button><a class="button button-secondary" id="pdf-download" download hidden>Baixar PDF</a></div><p class="tool-status" id="pdf-status" role="status" aria-live="polite"></p><iframe id="pdf-preview" title="Prévia do PDF gerado" hidden></iframe><p class="tool-limits">O conteúdo é processado na memória desta página; não é enviado nem salvo pelo site. Até 100 páginas.</p><p><a href="pdf-para-texto.html">Extrair texto de um PDF pesquisável ↗</a></p></section><script src="pdf-generate.js" defer></script>`],
    ['pdf-para-texto.html', 'PDF pesquisável para TXT grátis | Nexulvi', 'Extraia texto de PDFs com camada de texto. Arquivos escaneados sem OCR e PDFs protegidos não são suportados.', 'Extraia texto de PDF.', 'Selecione um PDF local pesquisável para copiar ou baixar o texto por página.', `<section class="page-shell tool-workspace" data-pdf-tool="extract" aria-labelledby="tool-interface-title"><div class="tool-workspace-heading"><div><p class="eyebrow">FERRAMENTA GRATUITA · PROCESSAMENTO LOCAL</p><h2 id="tool-interface-title">PDF pesquisável para TXT</h2><p>Extrai somente texto que já existe no PDF. Arquivos digitalizados sem camada de texto exigem OCR, que esta ferramenta não oferece.</p></div><span class="local-badge">Seu conteúdo fica neste dispositivo</span></div><label for="pdf-source">Escolha um arquivo PDF (até 20 MB e 100 páginas)</label><input id="pdf-source" type="file" accept="application/pdf,.pdf"><p id="pdf-file-info">O arquivo só é lido depois de você escolher processar.</p><div class="tool-actions"><button class="button button-primary" type="button" id="pdf-extract">Extrair texto</button><button class="button button-secondary" type="button" id="pdf-copy" disabled>Copiar texto</button><a class="button button-secondary" id="pdf-text-download" download="texto-extraido.txt" hidden>Baixar TXT</a></div><p class="tool-status" id="pdf-status" role="status" aria-live="polite"></p><label for="pdf-text-output">Texto extraído, separado por página</label><textarea id="pdf-text-output" rows="16" readonly></textarea><p class="tool-limits">PDFs criptografados, corrompidos ou sem texto extraível apresentam erro. OCR não está disponível. O arquivo permanece neste dispositivo.</p><p><a href="texto-para-pdf.html">Criar um PDF a partir de texto ↗</a></p></section><script src="pdf-extract.js" defer></script>`],
    ['utilidades-de-texto.html', 'Utilidades de texto grátis | Nexulvi', 'Conte palavras e caracteres, organize linhas e transforme textos localmente no navegador.', 'Texto sem tarefas repetitivas.', 'Conte, limpe e organize texto sem enviar o conteúdo para um servidor.', toolWorkspace('text', 'Trabalhe seu texto', 'Cole o conteúdo e escolha uma operação. Para comparar, cole a versão atual no segundo campo que aparece. O resultado é criado localmente e não fica salvo depois que você fecha a página.')],
    ['json-formatar.html', 'Formatar e validar JSON grátis | Nexulvi', 'Formate ou minifique JSON e encontre erros de sintaxe localmente no navegador.', 'JSON mais fácil de ler.', 'Valide, formate ou compacte estruturas JSON sem enviar seu conteúdo.', toolWorkspace('json', 'Formatador JSON', 'Cole um JSON válido para organizar ou compactar. O navegador informa erros de sintaxe sem executar o conteúdo.')],
    ['xml-formatar.html', 'Formatar XML grátis | Nexulvi', 'Verifique se um XML está bem formado e organize sua estrutura no navegador.', 'Organize seu XML.', 'Formate XML bem formado sem upload. Esta ferramenta não valida regras fiscais nem schemas XSD.', toolWorkspace('xml', 'Formatador XML', 'Cole um XML para conferir sua estrutura. DTD e declarações de entidades são recusadas; não é validação fiscal nem XSD.')],
    ['csv-json.html', 'Conversor CSV para JSON grátis | Nexulvi', 'Converta CSV e JSON localmente com suporte a campos entre aspas e separadores comuns.', 'Tabela ou JSON?', 'Converta CSV e objetos JSON simples diretamente no navegador, sem upload.', toolWorkspace('csv-json', 'CSV ↔ JSON', 'Conversão local com suporte a separadores e campos entre aspas. JSON aninhado não é aceito ao exportar para CSV.', 'CSV ou JSON')],
    ['utilidades-dev.html', 'Utilidades para desenvolvedores grátis | Nexulvi', 'Codifique URL e Base64, gere UUID, converta timestamp e escape HTML localmente.', 'Ferramentas para desenvolvimento.', 'Utilidades de texto para desenvolvimento, processadas somente no navegador.', toolWorkspace('dev', 'Utilidades para desenvolvedores', 'Escolha uma operação. Base64 aceita texto UTF-8 e UUID v4 usa a API criptográfica do navegador.')],
    ['yaml-formatar.html', 'Formatar e validar YAML grátis | Nexulvi', 'Valide e formate YAML localmente no navegador.', 'YAML claro e validado.', 'Confira a sintaxe e organize YAML no seu dispositivo.', toolWorkspace('yaml', 'Formatador YAML', 'Suporta YAML 1.2, inclusive listas, objetos e escalares. O conteúdo fica somente nesta página.')],
    ['qr-code.html', 'Gerar QR Code grátis | Nexulvi', 'Crie QR Codes em PNG no navegador sem enviar o conteúdo.', 'Seu texto em QR Code.', 'Gere uma imagem PNG local para texto ou URL. Até 2.000 caracteres.', toolWorkspace('qr', 'Gerador de QR Code', 'Digite um texto ou uma URL. A imagem PNG é gerada neste dispositivo.', 'Texto ou URL')],
    ['gerar-senha.html', 'Gerar senha aleatória local | Nexulvi', 'Gere senha aleatória com fonte criptográfica do navegador.', 'Senha aleatória, local.', 'Escolha tamanho e grupos de caracteres; a senha não é armazenada.', toolWorkspace('password', 'Gerador de senha', 'Use 8 a 128 caracteres. Selecione ao menos um grupo; a geração usa crypto.getRandomValues.')],
    ['calculadoras.html', 'Calculadoras de porcentagem e juros | Nexulvi', 'Calcule porcentagem, regra de três e juros simples no navegador.', 'Contas do dia a dia.', 'Informe valores finitos e revise o resultado calculado localmente.', toolWorkspace('calculator', 'Calculadoras rápidas', 'Juros simples: montante = capital × (1 + taxa × tempo), com taxa em percentual por período.')],
    ['conversor-unidades.html', 'Conversor de unidades grátis | Nexulvi', 'Converta comprimento, massa, volume e temperatura no navegador.', 'Unidades em conversão.', 'Escolha grandeza e unidades. Resultados arredondados conforme a precisão selecionada.', toolWorkspace('units', 'Conversor de unidades', 'Conversões locais de comprimento, massa, volume e temperatura.')],
    ['imagens.html', 'Ferramentas de imagem grátis | Nexulvi', 'Redimensione, comprima, converta e crie favicon no navegador.', 'Imagens prontas no navegador.', 'Redimensione, comprima, converta PNG, JPG e WebP e crie favicon sem upload. Metadados não são preservados.', toolWorkspace('image', 'Ferramentas de imagem', 'Escolha uma operação. As imagens são processadas localmente; transparência convertida para JPG recebe o fundo escolhido.')],
  ].map(([file, title, description, heading, intro, workspace]) => [file, page(title, description, file, escape(heading), escape(intro), workspace)]);
}
function generate(output, root) {
  const write = (file, html) => fs.writeFileSync(path.join(output, file), html);
  const blocks = {
    HEAD: head('Criação de Sites em Birigui e Araçatuba | Nexulvi', 'Sites profissionais para empresas e prestadores de serviços. Base em Birigui-SP, atendimento em Araçatuba e em todo o Brasil. Converse com a Nexulvi.'),
    HEADER: header, HERO_CTA: cta(config.whatsapp ? 'Solicitar orçamento' : 'Solicitar orçamento', config.services.find((service) => service.id === 'sites'), 'button button-primary', 'hero'),
    HERO_PROOF: heroProof(), SERVICES: services(), PORTFOLIO: portfolio(), SEGMENTS: segments(), APPS: `${appCards(root)}<p class="tools-home-link"><a class="text-link" href="ferramentas.html">Conheça também as ferramentas gratuitas da Nexulvi ↗</a></p>`,
    FAQ: faq.map(([q, a]) => `<details><summary>${escape(q)}</summary><p>${escape(a)}</p></details>`).join(''),
    FINAL_CTA: finalCta(), FOOTER: footer()
  };
  let home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  for (const [name, value] of Object.entries(blocks)) {
    if (!home.includes(`<!--${name}-->`)) throw new Error(`Bloco ausente na home: ${name}`);
    home = home.replace(`<!--${name}-->`, () => value);
  }
  // Renderiza as opções já existentes sem reconstruir o seletor no navegador.
  const catalog = fs.readFileSync(path.join(root, 'aplicativos.html'), 'utf8');
  const languageSelect = catalog.match(/<select id="language-select"[\s\S]*?<\/select>/)?.[0];
  if (!languageSelect) throw new Error('Seletor de idiomas original ausente.');
  home = home.replace(/<select id="language-select"[\s\S]*?<\/select>/, () => languageSelect.replace('id="language-select"', 'id="language-select" data-catalog-language'));
  write('index.html', home);
  const generated = ['index.html'];
  for (const s of config.services) {
    const file = `${s.slug}.html`;
    write(file, page(s.title, s.description, file, escape(s.headline), escape(s.intro), servicePageContent(s),
      [{ '@type': 'Service', name: s.name, serviceType: s.name, description: s.short, url: url(file), provider: { '@id': url('#organization') }, areaServed: config.areas }]));
    generated.push(file);
  }
  write('case-amanda-pet-sitter.html', casePage(config.portfolio.find((project) => project.name === 'Amanda Pet Sitter')));
  generated.push('case-amanda-pet-sitter.html');
  write('conteudos.html', articlesIndex());
  generated.push('conteudos.html');
  for (const article of config.articles) {
    write(`${article.slug}.html`, articlePage(article));
    generated.push(`${article.slug}.html`);
  }
  const extra = {
    'servicos.html': page('Serviços de desenvolvimento digital | Nexulvi', 'Sites, landing pages, sistemas, aplicativos e automações. Conheça as soluções da Nexulvi de Birigui-SP, com atendimento local e nacional.', 'servicos.html', 'Seu desafio.<br><em>A solução certa.</em>', 'Do site institucional ao sistema personalizado, a tecnologia precisa fazer sentido para a sua empresa.', `<section class="page-shell detail-content">${services()}</section>`),
    'sobre.html': page('Sobre a Nexulvi — Estúdio em Birigui-SP | Nexulvi', 'Conheça a Nexulvi, estúdio de desenvolvimento de sites, sistemas e aplicativos de Birigui-SP. Projetos próprios, comunicação próxima e soluções sob medida.', 'sobre.html', 'De Birigui.<br><em>Para novas possibilidades.</em>', 'A Nexulvi une desenvolvimento, design e atenção às pessoas para transformar necessidades reais em soluções digitais.', `<section class="page-shell prose-content"><h2>Um estúdio em construção, com trabalho para mostrar.</h2><p>Estamos iniciando nossa atuação comercial com experiência prática em desenvolvimento e projetos próprios. Criamos sites, landing pages, sistemas web, aplicativos e integrações, com escopo planejado para cada necessidade.</p><h2>Clareza é parte da entrega.</h2><p>Uma boa parceria começa por entender o problema. Priorizamos comunicação próxima, condições explícitas e participação do cliente nas validações. A tecnologia é um meio para construir algo útil, não um fim em si mesma.</p><h2>Produtos que também nascem aqui.</h2><p>Alongaê, ArqVello, Coflira, Miauforia e Sentinela são iniciativas próprias, em diferentes estágios de desenvolvimento. Não são apresentados como trabalhos contratados nem como aplicativos já lançados.</p><a class="text-link" href="aplicativos.html">Conhecer os aplicativos ↗</a><h2>Atendimento local e nacional.</h2><p>Nossa base é Birigui-SP. Atendemos Araçatuba, a região noroeste paulista e clientes de todo o Brasil remotamente. A forma de acompanhamento é combinada conforme cada projeto.</p></section>`),
    'contato.html': page('Contato e orçamento de sites e sistemas | Nexulvi', 'Converse com a Nexulvi sobre seu site, sistema ou aplicativo. Base em Birigui-SP, atendimento a Araçatuba e todo o Brasil. Solicite uma proposta.', 'contato.html', 'Toda boa solução<br>começa com um <em>olá.</em>', 'Conte sua ideia, o que precisa melhorar e para quem é o projeto. Não precisa ter tudo definido para começar a conversa.', `<section class="page-shell detail-content"><div class="contact-options"><article><p class="eyebrow">CONTATO DIRETO</p><h2>Vamos falar do seu projeto.</h2>${cta()}<p>Ou envie um e-mail para:</p><a class="email-link" href="mailto:${escape(config.email)}">${escape(config.email)}</a><p>${config.whatsapp ? 'O botão abre uma conversa com mensagem pronta no WhatsApp.' : 'Enquanto o WhatsApp não está disponível, atendemos por este e-mail. O botão abre seu aplicativo de e-mail; você também pode copiar o endereço.'}</p><button type="button" class="copy-email" data-copy-email="${escape(config.email)}">Copiar e-mail</button><p class="copy-status" role="status"></p></article><article><p class="eyebrow">PARA FACILITAR A CONVERSA</p><h2>O que vale compartilhar</h2><ul><li>O que sua empresa faz e onde atende.</li><li>O problema ou oportunidade que motivou o projeto.</li><li>Se precisa de site, sistema, aplicativo ou ainda quer avaliar.</li><li>Referências e necessidades que já conhece.</li></ul><p>Não envie senhas, documentos pessoais ou informações sensíveis no primeiro contato.</p><p>Base: Birigui — São Paulo. Atendimento: Birigui, Araçatuba, região e todo o Brasil. Não divulgamos endereço de escritório aberto ao público.</p></article></div></section>`),
    'privacidade.html': page('Privacidade do site | Nexulvi', 'Entenda o tratamento de dados no site institucional da Nexulvi: hospedagem estática, preferências locais, contatos externos e ausência de rastreamento publicitário.', 'privacidade.html', 'Privacidade com<br><em>transparência.</em>', 'Esta página trata do site institucional da Nexulvi. As políticas dos aplicativos são específicas e continuam disponíveis em suas páginas.',
      `<section class="page-shell prose-content"><h2>Navegação e hospedagem</h2><p>Este site é estático e hospedado no GitHub Pages. Não possui cadastro, formulário de captação, cookies publicitários ou scripts de analytics instalados pela Nexulvi. O provedor de hospedagem pode processar dados técnicos de acesso, como endereço IP, para operação e segurança. Consulte a <a href="https://docs.github.com/pt/site-policy/privacy-policies/github-general-privacy-statement" rel="noopener noreferrer">declaração de privacidade do GitHub</a>.</p><h2>Preferências no dispositivo</h2><p>O tema visual e a escolha de idioma podem ser armazenados no localStorage do seu navegador. São preferências locais, sem envio pela Nexulvi a um servidor de analytics. Você pode apagá-las pelas configurações do navegador.</p><h2>Ferramentas gratuitas</h2><p>As ferramentas em <a href="ferramentas.html">Ferramentas grátis</a> processam texto, dados e imagens localmente no navegador. A Nexulvi não recebe por upload o conteúdo digitado nem as imagens escolhidas para as ferramentas. A senha gerada não é armazenada pelo site. Fechar ou atualizar a página descarta o resultado da sessão.</p><h2>Contato por e-mail e WhatsApp</h2><p>Ao escolher um contato externo, você passa a utilizar seu provedor de e-mail ou o WhatsApp, quando disponível, sujeitos às respectivas políticas. As informações que você enviar serão usadas para responder à solicitação e avaliar o projeto, ou para cumprir obrigações decorrentes de eventual contratação. Compartilhe somente o necessário. Não há formulário ou banco de contatos neste site.</p><h2>Mensuração futura</h2><p>Os links têm identificadores técnicos para permitir uma futura integração de métricas. Atualmente, eventos ficam apenas na página durante a navegação: não são armazenados nem enviados. Qualquer futura ferramenta deverá ser avaliada quanto à finalidade, base legal, dados tratados e eventual necessidade de consentimento, com atualização desta política antes da ativação.</p><h2>Solicitações sobre seus dados</h2><p>Você pode pedir esclarecimentos, acesso, correção ou exclusão de informações enviadas no contato, respeitadas as obrigações legais aplicáveis. Fale com a Nexulvi em <a class="email-link" href="mailto:${escape(config.email)}">${escape(config.email)}</a>. Os dados de conversas não são mantidos além do necessário às finalidades informadas e às obrigações aplicáveis.</p><h2>Políticas dos aplicativos</h2><ul><li><a href="privacidade-alongae.html">Alongaê</a></li><li><a href="privacidade-miauforia.html">Miauforia</a></li><li><a href="privacidade-sentinela.html">Sentinela</a></li></ul></section>`)
  };
  for (const [file, html] of Object.entries(extra)) { write(file, html); generated.push(file); }
  write('ferramentas.html', toolsIndex());
  generated.push('ferramentas.html');
  for (const [file, html] of toolsPages()) { write(file, html); generated.push(file); }
  const privacyFile = path.join(output, 'privacidade.html');
  let privacyHtml = fs.readFileSync(privacyFile, 'utf8');
  privacyHtml = privacyHtml.replace('</section><section class="contact page-shell"', '<h2>Ferramentas grátis</h2><p>As ferramentas de texto, dados e imagem funcionam no navegador e não enviam o texto digitado para a Nexulvi. O conteúdo permanece apenas durante a página aberta e não é gravado pela ferramenta. Ao escolher copiar ou baixar, o resultado é enviado à área de transferência ou salvo no dispositivo por ação sua. A hospedagem pode processar dados técnicos de acesso conforme descrito acima.</p></section><section class="contact page-shell"');
  privacyHtml = privacyHtml.replace('</p></section><section class="contact page-shell"', '</p><p>As conversões de PDF usam jsPDF e PDF.js, empacotados no site e executados no dispositivo: texto para PDF aceita até 1 MB e limita a saída a 100 páginas; PDF para TXT aceita até 20 MB e 100 páginas. PDF escaneado sem camada de texto não é convertido porque não há OCR. PDFs protegidos ou corrompidos são recusados. O conteúdo e os arquivos não são enviados nem persistidos pela ferramenta.</p></section><section class="contact page-shell"');
  fs.writeFileSync(privacyFile, privacyHtml);
  return generated;
}
module.exports = { generate, siteUrl: siteUrl.href, contactUrl, escape };
