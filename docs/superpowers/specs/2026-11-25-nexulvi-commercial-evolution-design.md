# Nexulvi — evolução comercial e SEO local

## Intenção

Transformar o site estático da Nexulvi em uma vitrine comercial confiável para conquistar projetos de sites profissionais em Birigui, Araçatuba e região, sem apresentar uma operação iniciante como uma empresa maior do que é. O case autorizado Amanda Pet Sitter deve ser a prova comercial principal; aplicativos próprios continuam claramente separados de projetos de clientes.

## Objetivos

- Tornar a proposta, região, benefícios e próximo passo claros na home.
- Valorizar o projeto real e oferecer estudo de caso individual sem métricas não comprovadas.
- Explicar serviços e necessidades de segmentos regionais, incluindo a indústria calçadista, sem alegar experiência inexistente.
- Criar uma base editorial útil com três artigos aprofundados, ligações internas e CTAs contextuais.
- Melhorar SEO técnico/local, compartilhamento, dados estruturados, performance e acessibilidade.
- Preparar migração futura de domínio e operação de SEO local sem publicar configurações em contas externas.

## Fora de escopo

- Reescrever o site em framework, incluir backend ou dependências de execução.
- Comprar domínio, mudar DNS, verificar Search Console, instalar analytics, publicar ou fazer merge.
- Inventar clientes, resultados, endereço, preços, prazo, registro empresarial, métricas, avaliações ou funcionalidades.
- Criar páginas locais em massa, conteúdo raso ou tradução automática do conteúdo comercial.

## Abordagens consideradas

1. **Manter e ampliar o gerador estático existente (escolhida):** acrescentar páginas, conteúdo e componentes no padrão do `scripts/commercial.js`, ajustar `index.html`, `commercial.css`, `site.config.js` e os testes. Preserva URLs, localização, build, hospedagem gratuita e conteúdo sem JavaScript.
2. **Migrar para framework/CMS:** facilitaria edição editorial futura, mas acrescenta dependências, pipeline e hospedagem sem necessidade para os três artigos iniciais.
3. **Publicar páginas HTML avulsas sem integração com o gerador:** simples no início, porém causa duplicação de metadados/CTAs/estilos e aumenta o risco de URLs, schema e sitemap divergirem.

## Arquitetura e decisões

- O HTML/CSS/JavaScript atuais permanecem como fonte da verdade; `dist/` só é produzido pelo build.
- O `site.config.js` continua centralizando URL e contatos. Manter `https://leonardodcb.github.io/Nexulvi/` como produção; usar fixture isolada para testar raiz de domínio.
- Preservar páginas localizadas, políticas e cinco aplicativos com nomes e status atuais. Conteúdo comercial permanece pt-BR.
- Gerar páginas de case, artigos e segmentos em HTML estático, com title, description, canonical, OG/Twitter, breadcrumbs, links internos e JSON-LD coerentes.
- Manter WhatsApp como principal CTA usando o contato já configurado e mensagens específicas; os eventos atuais seguem locais, sem analytics ou envio de dados.
- Imagens existentes e autorizadas têm prioridade. Não adquirir ou adicionar imagens externas sem licença confirmada.
- Evitar `LocalBusiness` sem endereço elegível; usar `Organization`, `WebSite`, `WebPage`, `Service`, `AboutPage`, `ContactPage`, `BreadcrumbList` e `Article` somente quando coerentes com a página.
- Não alterar os textos de origem das páginas traduzidas para não invalidar o digest de localização.

## Direção visual

Refinar a linguagem existente (verde Nexulvi, azul profundo, Space Grotesk/Inter/DM Mono locais), priorizando hierarquia tipográfica, respiro, layout editorial e a captura real da Amanda. Acrescentar interações discretas, estados de foco robustos, respeito a movimento reduzido e layouts de segmentos/artigos distintos dos cards repetidos. Validar desktop e mobile nos temas claro e escuro.

## Conteúdo

- Home: hero orientado a sites profissionais em Birigui, projeto real, serviços, valor/diferenciais, segmentos, processo, produtos próprios, atendimento, FAQ e CTA final em sequência curta.
- Case Amanda: contexto e implementação conforme informações já autorizadas no `site.config.js`, captura publicada real, link externo, recursos responsivos e CTA; sem resultados.
- Serviços: preservar slugs existentes e ampliar conteúdo específico para público, problema, benefícios, implementação, processo, FAQ relacionado, links e mensagem de orçamento.
- Artigos iniciais: custo de site (sem preços fictícios), site versus Instagram e domínio/hospedagem; explicar decisões e custos como dependentes de escopo/provedor.
- Migração e SEO local: documentar GitHub Pages/subdiretório, domínio, Search Console, sitemap, rastreamento e elegibilidade real de Perfil da Empresa no Google.

## Critérios de validação

- `npm ci`, `npm run build`, `npm test`, preview e `npm run test:browser`.
- HTML inicial contém conteúdo principal sem JS; sitemap só inclui páginas existentes/canônicas/indexáveis; canonicals, schema, hreflang e links locais são verificados.
- Navegador em 320, 375, 390, 768, 1024, 1440 e 1920 px quando viável; temas claro/escuro, teclado, axe e capturas desktop/mobile.
- Lighthouse somente com browser/Node compatíveis; registrar resultado real e distinguir dados de laboratório de Core Web Vitals de campo.
- Testar `SITE_URL` na base atual e em uma raiz fictícia em diretório de saída separado.
- Nenhuma publicação, merge, DNS, coleta analítica ou alteração de conta externa.
