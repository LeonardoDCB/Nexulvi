# Nexulvi Commercial Evolution Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Evoluir o site estático da Nexulvi como ferramenta comercial regional, com prova real, páginas úteis, SEO local e validação rigorosa.

**Architecture:** Manter o gerador HTML/CSS/JS, expandindo `scripts/commercial.js` e sua configuração. Todos os novos conteúdos saem pré-renderizados em `dist/`, integrados a sitemap, metadados, JSON-LD, navegação e testes; nenhum framework, backend ou serviço pago.

**Tech Stack:** HTML semântico, CSS, JavaScript/Node.js, esbuild, Playwright e axe-core já existentes.

**Spec:** `docs/superpowers/specs/2026-11-25-nexulvi-commercial-evolution-design.md`

## Global Constraints

- Preservar a hospedagem oficial `https://leonardodcb.github.io/Nexulvi/` e URLs existentes.
- Alterar fontes; nunca editar `dist/` como fonte.
- Manter catálogo, 15 traduções, 5 apps, políticas, nomes e status existentes.
- Não adicionar framework, dependência de execução, backend, analytics ou custo obrigatório.
- Usar somente informações reais/autorizadas; sem promessas, preço, endereço, métricas ou resultados inventados.
- Conteúdo comercial novo é pt-BR; não reescrever conteúdo-fonte traduzido.
- Sem DNS, merge, publicação ou integrações de conta externa.

## Review Focus

- Base de URL com subdiretório versus raiz: acrescentar teste gerando links, canonicals e sitemap válidos nos dois cenários.
- HTML sem JavaScript: cada artigo, case e página comercial deve ter H1 e corpo substancial no HTML servido.
- Conteúdo de tradução: garantir que o digest e páginas localizadas existentes continuam inalterados.
- Fatos de portfólio e região: testar aviso de autorização e ausência de métricas/resultados não comprovados.
- Acessibilidade/escala visual: testar menu, teclado, contraste axe, movimento reduzido e overflow nos tamanhos solicitados.

---

### Task 1: Configuração de URLs e conteúdo comercial

**Files:**
- Modify: `site.config.js`
- Test: `tests/static.test.js`
- Modify: `scripts/commercial.js`

**Interfaces:**
- `site.config.js` fornece páginas editoriais e segmentos como dados estáticos, além de contatos existentes.
- `scripts/commercial.js` exporta rotas geradas e usa helpers atuais de URL, escaped HTML, CTA e SEO.

- [x] **Step 1: Adicionar testes de contrato para caminhos editoriais e case**
  Verificar presença de case Amanda, três slugs de artigos, intenções e preservação do domínio/configuração atuais.
- [x] **Step 2: Executar `npm test` e confirmar falha pelos recursos ausentes**
- [x] **Step 3: Definir catálogo enxuto de artigos/segmentos em `site.config.js` e as mensagens de WhatsApp contextuais**
  Não adicionar fatos não confirmados nem alterar os cinco apps.
- [x] **Step 4: Implementar helper reutilizável de Article/WebPage, breadcrumbs e CTA contextual**
- [x] **Step 5: Rodar `npm run build` e `npm test`**

### Task 2: Home, segmentos e refinamento visual

**Files:**
- Modify: `index.html`
- Modify: `commercial.css`
- Modify: `scripts/commercial.js`
- Test: `tests/static.test.js`
- Test: `scripts/browser-test.js`

**Interfaces:**
- Home permanece template estático com marcadores já suportados pelo build.
- Segmentos são gerados no bloco de home a partir dos dados da configuração e conduzem ao serviço relevante/WhatsApp.

- [x] **Step 1: Escrever teste para sequência da home, hierarquia H1, CTA e conteúdo de segmentos**
- [x] **Step 2: Confirmar falha antes da implementação**
- [x] **Step 3: Atualizar hero para “Criação de sites profissionais em Birigui e região” e ordenar as seções sem duplicação**
- [x] **Step 4: Acrescentar apresentação editorial dos segmentos, necessidades e vocação calçadista sem alegações de clientes**
- [x] **Step 5: Refinar tokens/estados/layout com responsividade, foco, tema escuro e `prefers-reduced-motion`**
- [x] **Step 6: Rodar build e testes estáticos**

### Task 3: Estudo de caso Amanda e páginas de serviços

**Files:**
- Modify: `scripts/commercial.js`
- Modify: `site.config.js`
- Modify: `commercial.css`
- Test: `tests/static.test.js`
- Test: `scripts/browser-test.js`

**Interfaces:**
- `case-amanda-pet-sitter.html` usa dados autorizados de `config.portfolio`.
- Serviço mantém slug e conteúdo atual, acrescido de FAQ por serviço, problema, público, benefícios, possibilidades e links relacionados.

- [x] **Step 1: Cobrir metadados, schema, imagem autorizada, link externo e ausência de métrica no teste**
- [x] **Step 2: Confirmar falha para a rota individual**
- [x] **Step 3: Gerar a página de case com captura real, texto permitido e CTA para site profissional**
- [x] **Step 4: Melhorar blocos de serviços com FAQs específicas e detalhes concretos, sem criar prazos/preços**
- [x] **Step 5: Validar acessibilidade/overflow da página de case e páginas comerciais**

### Task 4: Artigos úteis e estrutura editorial

**Files:**
- Modify: `site.config.js`
- Modify: `scripts/commercial.js`
- Modify: `commercial.css`
- Test: `tests/static.test.js`
- Test: `scripts/browser-test.js`

**Interfaces:**
- Três páginas: `quanto-custa-criar-um-site.html`, `site-ou-instagram.html`, `dominio-e-hospedagem.html`.
- Cada artigo tem título, description, conteúdo original pré-renderizado, links internos, CTA, canonical e JSON-LD `Article`.

- [x] **Step 1: Adicionar testes que percorrem artigos e exigem H1, corpo, CTA, schema e links locais**
- [x] **Step 2: Confirmar falha com as rotas ainda inexistentes**
- [x] **Step 3: Escrever os três artigos com exemplos práticos e ressalvas, sem preço de mercado nem fontes inventadas**
- [x] **Step 4: Gerar template editorial focado em leitura, navegação e conversão**
- [x] **Step 5: Rodar build/testes e validar texto com JavaScript desabilitado**

### Task 5: SEO técnico, sitemap e documentação

**Files:**
- Modify: `scripts/build.js`
- Modify: `scripts/commercial.js`
- Modify: `tests/static.test.js`
- Create: `SEO_LOCAL.md`
- Create: `MIGRACAO_DOMINIO.md`
- Modify: `README.md`
- Modify: `AUDITORIA.md`
- Modify: `VALIDACAO.md`

**Interfaces:**
- Build reúne rotas geradas e URLs indexáveis no sitemap; canonicals, OG, schema e recursos continuam derivados de `site.config.js`.
- Documentos instruem operações manuais sem afirmar integração ou elegibilidade já realizada.

- [x] **Step 1: Cobrir sitemap, canônicos, tipos JSON-LD, noindex 404 e domínio base em testes**
- [x] **Step 2: Confirmar falha nas rotas/schema/sitemap novos**
- [x] **Step 3: Integrar case e artigos ao sitemap uma única vez e acrescentar tipos Schema coerentes**
- [x] **Step 4: Criar instruções de Search Console/SEO local e migração para raiz/domínio próprio**
- [x] **Step 5: Atualizar documentação com achados, limites e procedimentos**
- [x] **Step 6: Testar build e testes com `SITE_URL=https://nexulvi.test/` e `BUILD_OUTPUT=test-results/domain-fixture`**

### Task 6: Verificação integrada

**Files:**
- Modify: `scripts/browser-test.js` (se preciso)
- Modify: `VALIDACAO.md`

- [x] **Step 1: Executar `npm ci`, `npm run build`, `npm test`**
- [x] **Step 2: Iniciar preview conforme README e executar `npm run test:browser`**
- [x] **Step 3: Inspecionar capturas nas larguras 320, 375, 390, 768, 1024, 1440 e 1920 px, modos claro/escuro**
- [x] **Step 4: Executar Lighthouse apenas se versão do Node/browser suportar; registrar resultados e limitações**
- [x] **Step 5: Executar `git diff --check`, revisar diff e atualizar `VALIDACAO.md` apenas com evidência real**
- [x] **Step 6: Entregar branch para revisão; não fazer merge nem publicar**
