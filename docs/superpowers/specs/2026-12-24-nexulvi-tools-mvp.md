# Nexulvi — especificação do MVP de ferramentas gratuitas

## Objetivo

Adicionar ao site atual uma área de ferramentas úteis em pt-BR, sem quebrar o catálogo de aplicativos existente, a área comercial, as URLs localizadas ou a hospedagem atual no GitHub Pages. As operações deste MVP acontecem no dispositivo do visitante; os arquivos não são enviados a um servidor Nexulvi.

## Navegação e páginas

- Acrescentar **Ferramentas grátis** à navegação principal e ao rodapé, com destino `ferramentas.html`.
- Criar índice de ferramentas por necessidade: **PDF e documentos**, **Imagens**, **Texto** e **Dados**.
- Criar páginas: `texto-para-pdf.html`, `pdf-para-texto.html`, `imagem.html`, `utilidades-de-texto.html`, `json-formatar.html`, `xml-formatar.html` e `csv-json.html`.
- Cada página deve ter um H1 descritivo, controle da ferramenta acima da dobra, instruções, formatos aceitos, limites e falhas conhecidas, privacidade, FAQ útil, links para ferramentas relacionadas e CTA discreto para serviço Nexulvi relevante.
- Home: incluir uma faixa curta de ferramentas em destaque, sem deslocar o foco de serviços comerciais, case autorizado e produtos próprios.
- O menu móvel deve expor ferramentas com a mesma acessibilidade de teclado e foco dos demais itens.
- O sitemap inclui só as páginas efetivamente funcionais. Não criar páginas vazias para formatos que ainda não são suportados.

## Comportamento de cada ferramenta

### Texto para PDF

- Entrada por área de texto e por arquivo `.txt`/`.md`; UTF-8; limite de tamanho configurável com mensagem explícita.
- Opções: nome de arquivo, tamanho da página A4, tamanho de fonte e margens simples.
- Gerar PDF no navegador, permitir prévia/baixar e manter o conteúdo só em memória. Não enviar HTML arbitrário para renderização; neste MVP, o modo HTML aceita somente texto HTML estático fornecido pelo usuário e o resultado deve ser escapado/renderizado sem executar scripts.
- Tratar quebras de linha, acentos em português, paginação e texto longo. Inserir numeração de páginas somente se a biblioteca escolhida permitir layout previsível.
- Biblioteca candidata: jsPDF instalada e fixada como dependência de desenvolvimento/build, distribuída localmente no artefato e carregada apenas nesta página. Confirmar licença e fonte incorporada adequada antes de integrar. Não usar CDN.

### PDF para texto

- Receber PDF local, validar assinatura/formato e mostrar nome/tamanho. Extrair apenas texto que já exista na camada de texto do PDF.
- Ordenar texto por página, permitir copiar e baixar `.txt`; separar páginas com marcador claro e oferecer seleção de página/faixa somente se suportada com confiabilidade.
- Detectar PDF sem texto extraível e explicar que arquivos digitalizados precisam de OCR. Não simular OCR nem retornar arquivo vazio como sucesso.
- Biblioteca candidata: PDF.js (`pdfjs-dist`), com worker local e versão fixada. Carregar sob demanda, nunca por CDN; não renderizar conteúdo remoto nem usar a biblioteca como autorização para confiar no arquivo.
- Limites iniciais propostos para protótipo: até 20 MB e 100 páginas; ajustar ou reduzir após medir memória e tempo em celular. Se o arquivo ultrapassar os limites, recusar antes de iniciar e explicar.

### Conversor de imagens

- Receber JPG/JPEG, PNG ou WebP; escolher formato de saída entre os formatos realmente suportados pelo navegador, largura/altura e qualidade para formatos com perdas.
- Mostrar prévia e dimensões, preservar proporção quando selecionado, oferecer download com extensão/MIME coerentes e limpar URLs temporárias ao trocar arquivo ou sair da página.
- Usar `createImageBitmap`/Canvas com fallback compatível. Alertar que transparência pode se perder ao converter para JPEG. Não prometer redução de tamanho quando o resultado ficar maior.
- Limite inicial de entrada configurável; lidar com imagem corrompida, formato não decodificável, memória insuficiente e cancelamento.

### Utilidades de texto

- Contar caracteres, palavras e linhas; remover espaços nas extremidades e linhas vazias; remover duplicadas; ordenar linhas; transformar maiúsculas/minúsculas; comparar dois textos.
- Não persistir o conteúdo em `localStorage`, enviar ao servidor ou disparar métricas contendo texto. A saída acompanha a entrada enquanto a página está aberta.
- Comparação inicial pode destacar linhas adicionadas/removidas; não precisa implementar diff semântico complexo.

### Formatadores e dados

- **JSON:** validar, formatar com indentação escolhida e minificar; mostrar erro com linha/coluna quando disponível.
- **XML:** validar bem-formado e formatar/minificar via DOM XML. Bloquear DTD/entidades externas e exibir erros de parsing. Não declarar validação contra schema XSD no MVP.
- **CSV ↔ JSON:** detectar ou permitir escolher separador vírgula/ponto e vírgula; preservar campos entre aspas, vírgulas e quebras de linha; escolher se a primeira linha contém cabeçalhos; gerar download local. Para JSON→CSV, lidar explicitamente com objetos rasos e rejeitar estruturas aninhadas até haver uma política clara.

## Implementação no repositório

- Manter a arquitetura HTML/CSS/JS e gerador existente. As páginas comerciais e de ferramentas são geradas pelo mesmo padrão de `scripts/commercial.js` e `head()`.
- Acrescentar um módulo runtime dedicado, por exemplo `tools.js`, só nas páginas da área de ferramentas. Não acoplar o comportamento ao `commercial.js` que já gerencia navegação comercial, tema e eventos.
- Acrescentar libs PDF ao pipeline de build somente como bundles locais específicos por ferramenta, após conferir o lockfile e a licença upstream. Não baixar dependências no navegador.
- Adicionar rotas e assets à lista explícita de `publicFiles`/geração do `scripts/build.js`; validar referências relativas sob `/Nexulvi/` e sob domínio na raiz.
- Usar os estilos e componentes existentes; criar `tools.css` ou seção nomeada no CSS comercial, com foco visível, erros associados aos campos, `role=status` para resultados e layout móvel.
- Atualizar `README.md` com comandos de build e suporte a ferramentas. Atualizar a política do site antes da primeira publicação para descrever leitura local de arquivos, limites, bibliotecas e ausência de upload.
- Não alterar arquivos de `localized/`, não mudar os cinco apps, status, links de Play Store ou conteúdo original traduzido. O novo hub fica em pt-BR até que existam traduções revisadas.
- Não publicar, comprar domínio, configurar DNS, inserir anúncios, criar conta/login, instalar analytics ou implementar pagamentos nesta entrega.

## Confiança, privacidade e acessibilidade

- Usar `<input type=file>`/arrastar-soltar, verificar assinatura/tipo observado além da extensão e não interpolar nomes ou conteúdo do arquivo como HTML.
- Não fazer upload, telemetria de conteúdo ou histórico. Apresentar aviso verificável: “Seu arquivo é processado neste dispositivo e não é enviado pela Nexulvi”.
- Encerrar processamento/worker e liberar `ObjectURL`, canvas e buffers quando terminar, falhar, cancelar ou trocar arquivo.
- Suportar teclado, leitor de tela, contraste dos estados, zoom e movimento reduzido; não comunicar sucesso/erro só pela cor.
- Não exibir anúncios sobre controles ou antes do resultado. CTAs comerciais devem ser secundários ao objetivo da ferramenta.

## Critérios para considerar o MVP pronto

- Cada rota lista formatos e limites verdadeiros, funciona sem rede externa e tem conteúdo útil sem JavaScript para entendimento da página.
- Texto→PDF trata acentos e paginação. PDF→TXT extrai textos de PDFs pesquisáveis e identifica arquivo escaneado como caso não suportado.
- Imagem converte os formatos declarados, mantém proporção quando pedido e explica perda de transparência em JPEG.
- JSON/XML/CSV dão erro útil em entradas malformadas; nenhum fluxo avalia script contido em entrada.
- Arquivos e textos nunca deixam o dispositivo. Falhas deixam a interface utilizável e não retêm dados anteriores.
- Navegação, links do site, canonical, sitemap, tema, menu móvel e 404 seguem funcionando com `SITE_URL` em subpasta e raiz.
- Experiência móvel não baixa o parser de PDF nas demais páginas; processamentos pesados não travam controles por tempo indefinido.
- Conteúdo, acessibilidade e comportamento devem ser verificados em desktop e celular antes de publicar. Nenhuma publicação pertence a esta etapa.

## Fora do MVP

- OCR, PDF para DOCX/XLSX, assinatura ou envio de NF-e, emissão de NFS-e, integrações com SEFAZ, DANFE fiscal pronto para uso operacional, conversões com upload, processamento em lote e login/pagamento.
- Ferramenta fiscal futura deve começar como leitor de XML NF-e e exportação de dados, com schemas/leiautes e aviso claro de que um DANFE é documento auxiliar, não a nota fiscal.

## Nota de dependências

PDF.js é a opção candidata para leitura/extração de texto em PDF e jsPDF para geração local. Ambos têm documentação e código upstream públicos; confirmar versões e condições atuais no início da implementação. Carregar localmente e apenas quando a ferramenta correspondente abrir reduz dependência de terceiros no visitante. Referências: [pdfjs-dist](https://www.npmjs.com/package/pdfjs-dist), [PDF.js](https://github.com/mozilla/pdf.js) e [jsPDF](https://github.com/parallax/jsPDF).
