# Plano geral: Nexulvi como hub de ferramentas e serviços digitais

## Síntese executiva

Evoluir a Nexulvi, sem descaracterizar a oferta comercial já existente, para um portal com quatro frentes: ferramentas gratuitas de uso imediato, serviços digitais sob orçamento, aplicativos próprios e uma futura área de ferramentas pagas com conta. A navegação e a marca devem apresentar esses quatro destinos de forma clara; ferramentas gratuitas funcionam como aquisição e recorrência, com caminhos contextuais para serviços e produtos.

Recomendação: lançar poucas ferramentas confiáveis, rápidas e privadas, validar uso real e só então ampliar. Um catálogo extenso de páginas sem funcionalidade não ajudará visitantes nem busca orgânica. Não há dados de Search Console ou pesquisa de volume anexados, então as prioridades abaixo são hipóteses de demanda, a medir depois.

## Diagnóstico do site atual

- O repositório é `Nexulvi`, um site HTML/CSS/JavaScript estático, gerado por Node para `dist/` e hospedado em GitHub Pages no subcaminho `/Nexulvi/`.
- A home e as páginas comerciais já atendem à aquisição de clientes: criação de sites, landing pages, sistemas, aplicativos, automações, segmentos locais, artigos e case de cliente autorizado.
- O catálogo já separa cinco apps próprios. `ArqVello` aparece com status Google Play; os outros mantêm status distintos. Preservar esse inventário e os caminhos localizados existentes.
- Há configuração central (`site.config.js`), gerador de páginas, sitemap, SEO local, validação e notas de migração de domínio. O ponto de extensão adequado é a arquitetura atual, não páginas isoladas desconectadas.
- Não existe backend, processamento de arquivos, conta de usuário, cobrança, analytics externo ou infraestrutura de upload. GitHub Pages não fornece API privada para autenticação, armazenamento, processamento em servidor ou emissão fiscal.
- A home atual foca em serviços comerciais e não oferece uma área de ferramentas/utilidades. Acrescentar uma navegação de ferramentas e uma página inicial de catálogo; manter serviços, apps e ferramentas como seções distinguíveis.

## Arquitetura da informação proposta

Menu principal: **Início · Ferramentas grátis · Para empresas · Aplicativos · Conteúdo · Contato**. No mobile, preservar acesso rápido às ferramentas mais usadas e ao orçamento sem competir visualmente.

1. **Início:** proposta Nexulvi, atalho para ferramentas populares, serviços locais/nacionais, portfólio e aplicativos.
2. **Ferramentas grátis:** página de índice com busca/filtros por categoria, páginas individuais com uma tarefa principal, instruções curtas, limites explícitos, perguntas frequentes e links relacionados.
3. **Para empresas:** manter serviços, case, setores e contato/orçamento como jornada própria para Birigui, Araçatuba e todo o Brasil.
4. **Aplicativos:** manter ArqVello e o restante do catálogo sem misturar app próprio com serviço para cliente.
5. **Conteúdo:** guias que resolvam dúvidas relacionadas às ferramentas e serviços, escritos com experiência real e atualizados.
6. **Área futura:** reservar conceitualmente `/conta/` e páginas de recursos premium, mas não criar login falso. Quando houver produto pago, mover para backend/serviço que ofereça autenticação, autorização, cobrança, proteção de arquivos e gestão de usuários.

## Catálogo de ferramentas sugerido

### Lista ampliada para expansão do catálogo

Esta lista é um backlog de ideias, não uma promessa de implementação. A ordem combina utilidade recorrente, possibilidade de processamento local, esforço de manutenção e adequação ao site estático. A prioridade de procura é uma hipótese editorial; validar com Search Console e uso observado antes de investir em itens complexos.

| Prioridade | Grupo | Ferramentas candidatas | Observações |
|---|---|---|---|
| P0 | Texto | Comparar textos; remover acentos; converter texto em slug; contador de palavras e caracteres; ordenar e remover linhas repetidas | Leves, locais e complementares às utilidades já publicadas. |
| P0 | Dados e desenvolvedor | Codificar/decodificar URL e Base64; validar e formatar YAML; timestamp Unix ↔ data; gerador UUID; escapar HTML | Alto encaixe com JSON/XML e podem funcionar sem servidor. Mostrar limites e não executar entrada do usuário. |
| P1 | Imagens | Redimensionar; comprimir JPG/PNG/WebP; converter formatos; criar favicon; imagem para PDF | Prévia local e limite de dimensões/tamanho. Verificar suporte real do navegador e qualidade antes de download. |
| P1 | PDF | TXT/Markdown para PDF; PDF pesquisável para texto; unir, separar, girar e reordenar páginas | Começar por casos simples. PDF escaneado precisa de OCR; conversão fiel de Office é outro escopo. |
| P1 | Uso diário | Gerador de QR Code; gerador de senha local; cálculo de porcentagem, regra de três e juros simples; conversor de unidades | Bons atalhos de recorrência. Não armazenar senha; avisar que QR deve ser testado antes de uso público. |
| P2 | Tabelas | CSV para XLSX; XLSX para CSV; limpar duplicados; ordenar e filtrar colunas | Definir codificação, delimitador, fórmulas e tamanho máximo; avaliar bibliotecas e peso. |
| P2 | Documentos | DOCX para TXT/HTML; extrair metadados; contar páginas/palavras | Limitar promessas de fidelidade. Suporte a formatos Office aumenta custo e dependências. |
| P3 | Fiscal | Visualizador de XML NF-e; resumo e exportação dos campos para CSV; renderizador de DANFE baseado em XML autorizado | Exige versões de schema/leiaute, casos reais e revisão especializada. Não anunciar como emissão de nota fiscal. NFS-e fica fora até definir município e padrão. |
| P3 | Ferramentas para empresas | Gerador de orçamento simples; calculadora de preço/hora; checklist de briefing de site | Pode conectar a ferramenta gratuita aos serviços Nexulvi; qualquer captura ou envio de dados precisa de aviso e consentimento adequados. |

#### Fila recomendada

1. Completar a categoria Texto com comparação de textos e geração de slug.
2. Adicionar um pequeno grupo de codificação e depuração: URL/Base64, UUID e timestamp.
3. Implementar redimensionamento/compressão de imagem e conversões simples, após medir tamanho de bibliotecas e memória no celular.
4. Fazer TXT/Markdown para PDF e PDF textual para TXT; só depois avaliar unir/dividir PDF.
5. Selecionar QR Code e calculadoras simples como ferramentas utilitárias de baixa manutenção.
6. Adiar OCR, Office e fiscal até haver demanda observada e capacidade para manter formatos e dependências.

#### Como o filtro deve crescer

- A busca combina título, descrição, categoria e sinônimos; ignora maiúsculas/minúsculas e acentos.
- Categorias iniciais: Texto e Dados. Quando houver itens reais, acrescentar Imagens, PDF, Planilhas, Utilidades e Fiscal conforme necessário.
- Cada ferramenta deve ter metadados no catálogo (`categoria`, `palavras-chave`, `estado` e rota). Só ferramentas disponíveis aparecem como cartões clicáveis; itens planejados ficam em uma seção separada, sem parecer funcionalidade pronta.
- Ordenar por relevância ou popularidade só depois de existir uma métrica confiável; por enquanto, manter ordem editorial estável.
- Para listas muito grandes, considerar filtros combináveis, tags populares, ordenação A–Z e URL com parâmetros compartilháveis. Não persistir o conteúdo pesquisado no servidor.
- Manter acessibilidade: rótulo visível no campo, estado selecionado anunciado, contagem em região de status, navegação por teclado e mensagem clara para zero resultados.

### Onda 1 — MVP, simples e útil em hospedagem estática

- **TXT/Markdown/HTML para PDF** (geração local a partir de texto ou conteúdo digitado; definir claramente se o HTML é arquivo enviado ou texto colado).
- **PDF para TXT** para PDFs com camada de texto; informar que PDFs escaneados são imagem e exigem OCR, que não entra no MVP.
- **Imagem:** PNG/JPG/WebP conversão, redimensionamento e compressão com prévia e controle de qualidade.
- **Utilidades de texto:** contador de palavras/caracteres, remover espaços/linhas duplicadas, converter caixa, ordenar linhas e comparar textos.
- **Dados estruturados:** formatador/validador JSON e formatador XML; CSV para JSON e JSON para CSV com regras claras para cabeçalhos e valores.

Essas tarefas são menores, podem ser executadas localmente e deixam o usuário baixar o resultado sem conta ou envio ao servidor. Implementar uma por vez e confirmar qualidade em dispositivos móveis e arquivos de tamanhos variados.

### Onda 2 — PDF e escritório, após medir a Onda 1

- Unir, dividir, girar e reorganizar páginas de PDF.
- Imagem para PDF e extração de imagens de PDF, quando tecnicamente segura.
- DOCX para PDF e formatos Office para PDF, após avaliar dependências, fidelidade e peso de download.
- OCR de PDF/imagem apenas quando houver estratégia de desempenho, idiomas, privacidade e custo operacional bem definida.

Conversão PDF → Word/Excel com boa fidelidade e OCR de documento escaneado são significativamente mais complexos do que uma conversão simples. Não prometer preservação de layout sem validar os casos suportados.

### Onda 3 — XML fiscal, produto separado e validado

- Primeiro oferecer **visualizador/organizador local de XML de NF-e**, com validação de formato e exportação de campos para CSV/planilha, se o escopo e os schemas suportados forem definidos.
- Depois avaliar **XML de NF-e autorizado → visualização/ impressão de DANFE**, com base no XML e nos leiautes oficiais aplicáveis, revisão de atualizações e tratamento de cancelamento/contingência/versões.
- Não chamar o DANFE de nota fiscal nem sugerir que gerar uma representação gráfica autoriza uma NF-e. Emissão, assinatura e autorização dependem do processo fiscal e dos sistemas competentes; isso não é uma conversão genérica XML→nota.
- Para NFS-e, cada município e padrão de integração pode diferir; especificar município/provedor antes de prometer suporte. Não incluir emissão fiscal na primeira fase.

## Monetização e jornada

- **Agora:** ferramentas grátis como porta de entrada; CTAs discretos e contextuais para criação de sites/sistemas, e páginas de ArqVello e outros apps. Não inserir anúncios intrusivos antes de ter tráfego consistente.
- **Depois de medir:** considerar anúncios em páginas gratuitas com tráfego, mantendo botões e fluxo de arquivos utilizáveis; medir receita, velocidade, layout shift e reclamações.
- **Serviços:** cada ferramenta deve apontar para um serviço relacionado quando fizer sentido (ex.: JSON/XML → automações e sistemas; PDF/arquivos → sistema de gestão ou site), além de orçamento local/regional.
- **Futuro pago:** login, plano gratuito/premium e cobrança só após selecionar ferramentas pagas, limites, preço, custos por processamento e suporte. A área premium requer autenticação real no servidor; esconder elementos por JavaScript ou senha embutida não protege recursos.

## Limites técnicos e confiança

- Começar com processamento no dispositivo (browser-side), sem upload, e comunicar isso de forma verdadeira. Usar Web Workers para tarefas pesadas quando necessário, limites de tamanho e mensagens de erro compreensíveis.
- Testar arquivos malformados, arquivos grandes, memória, acessibilidade, teclado, mobile e navegadores suportados. Nunca aceitar arquivos por extensão apenas; validar formato/conteúdo.
- Se mais tarde houver upload: implementar backend com limites, isolamento, varredura, tempo de retenção/deleção, logs mínimos, proteção contra abuso e política de privacidade antes de disponibilizar.
- Não adicionar analytics/ads sem finalidade, revisão de privacidade e política atualizada. Priorizar métricas agregadas e minimizadas.
- GitHub Pages pode servir o front-end estático, mas login pago e operações servidoras devem usar infraestrutura compatível, possivelmente em subdomínio/API separada. Não há necessidade de comprar domínio agora para planejar ou desenvolver o front estático.

## Fases recomendadas

1. **Fundação:** criar seção Ferramentas, catálogo e páginas base; atualizar menu, links internos, metadados e sitemap sem mexer no catálogo localizado.
2. **Primeira entrega:** texto→PDF, PDF pesquisável→TXT, imagem (converter/redimensionar/comprimir) e utilidades de texto. Cada item tem uma página útil real, não só anúncio.
3. **Validação de uso:** instrumentação só depois de decidir privacidade; usar Search Console para consultas/impressões e eventos agregados consentidos quando aplicável. Rever quais ferramentas recebem uso, onde há erro e quais geram contatos/visitas a apps.
4. **Expansão:** PDF avançado e JSON/CSV/XML conforme interesse observado e capacidade de manter conversores.
5. **Fiscal:** protótipo local de leitura de NF-e e renderização DANFE sob especificação; validação especializada antes de público.
6. **Premium:** especificar produto e custos; preparar backend, conta, autorização e pagamentos; migrar ou separar serviços quando necessários.

## Medidas de sucesso

- Uso concluído por ferramenta e falhas por classe, sem coletar conteúdo dos arquivos.
- Visitas orgânicas para páginas de ferramentas, consultas, impressões e CTR no Search Console.
- Retorno de usuários e caminhos para outras ferramentas, apps ou páginas comerciais.
- Cliques qualificados para orçamento e instalações/visitas do ArqVello, separados por origem quando permitido.
- Custo por conversão/usuário, desempenho móvel e incidência de reclamações/erros.

Não definir metas numéricas sem linha de base. Revisar após 4–8 semanas da primeira versão, condicionado à coleta disponível e ao volume real.

## Próxima etapa recomendada

Executar uma especificação de MVP com navegação, lista exata de ferramentas, comportamento/limites de cada conversor e critérios de aceite. Priorizar Onda 1 e manter a geração fiscal fora do lançamento inicial. Depois implementar no padrão estático existente, sem publicação ou compra de infraestrutura nesta etapa.

## Referências

- Google Search Central, conteúdo útil e ferramentas interativas como conteúdo principal: https://developers.google.com/search/docs/fundamentals/creating-helpful-content
- Google Search Central, SEO Starter Guide: https://developers.google.com/search/docs/fundamentals/seo-starter-guide
- MDN, File API (seleção/leitura de arquivos pelo usuário; também disponível em Web Workers): https://developer.mozilla.org/en-US/docs/Web/API/File_API
- Portal Nacional da NF-e, visão geral: https://www.nfe.fazenda.gov.br/POrtal/exibirArquivo.aspx?AspxAutoDetectCookieSupport=1&conteudo=LrBx7WT9PuA%3D#page=18
- Portal Nacional da NF-e, DANFE simplificado e vínculo com informações do XML: https://www.nfe.fazenda.gov.br/portaL/exibirArquivo.aspx?AspxAutoDetectCookieSupport=1&conteudo=2YdaBTIql+k%3D#page=5
