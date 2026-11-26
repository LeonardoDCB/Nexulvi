# SEO local e descoberta orgânica

Este guia descreve ações manuais para a presença atual da Nexulvi. Não significa que o site já foi verificado no Search Console, indexado ou aprovado para recursos especiais.

## Estado técnico atual

- Endereço oficial mantido: `https://leonardodcb.github.io/Nexulvi/`.
- O build produz HTML comercial estático, URLs canônicas absolutas, `hreflang` do catálogo localizado, JSON-LD e `dist/sitemap.xml`.
- O sitemap lista URLs absolutas preferidas, incluindo páginas comerciais e o case autorizado; a 404 tem `noindex` e fica fora do sitemap.
- O `robots.txt` servido em `/Nexulvi/robots.txt` não é o arquivo de controle da raiz `https://leonardodcb.github.io/robots.txt`. O sitemap pode ser enviado diretamente pelo Search Console.
- Localização pública informada: Birigui-SP, atendimento a Araçatuba/região e atendimento remoto nacional. Não publicar endereço de escritório ou raio de serviço não confirmado.

## Checklist manual

1. **Revise os fatos comerciais.** Confirme nome, contatos, serviços e áreas atendidas em `site.config.js`. Use conteúdo próprio e útil, sem criar depoimentos, clientes, números, certificações, preços ou resultados.
2. **Verifique a propriedade do site.** Acesse [Google Search Console](https://search.google.com/search-console/) com uma conta autorizada. Escolha uma propriedade compatível com o caminho `/Nexulvi/` e complete a verificação. Se optar pela verificação por meta tag, configure apenas o token fornecido em `searchConsoleVerification`; esse valor é público e não é senha.
3. **Envie o sitemap de produção:** `https://leonardodcb.github.io/Nexulvi/sitemap.xml`. Confira o relatório de Sitemaps e corrija erros reportados; envio é um sinal para descoberta, não garantia de rastreamento ou inclusão.
4. **Inspecione URLs importantes.** Verifique a home, `criacao-de-sites.html`, `contato.html`, o estudo de caso e cada artigo. Compare URL canônica, acesso, renderização mobile e conteúdo indexável. Solicite indexação apenas quando fizer sentido.
5. **Mantenha páginas locais úteis.** Explique serviços, público, área de atendimento e como entrar em contato. Birigui e Araçatuba devem aparecer somente onde forem relevantes ao conteúdo — não replique páginas quase idênticas trocando o nome da cidade.
6. **Atualize links próprios.** Quando autorizado, use o endereço adequado nos canais oficiais e em perfis que a Nexulvi realmente controla. Não compre links nem use redes privadas ou texto oculto.
7. **Considere um Perfil da Empresa no Google somente após avaliar elegibilidade.** Confirme as diretrizes vigentes e a operação real. Não invente loja, endereço ou atendimento presencial. Se for um negócio elegível de área de serviço, configure o endereço conforme as regras atuais, inclusive a opção de ocultá-lo quando aplicável. Operações exclusivamente online podem não ser elegíveis.
8. **Acompanhe sem prometer posição.** Observe consultas, impressões, cliques, páginas indexadas, canonicals escolhidos e erros 404 ao longo do tempo. Resultados dependem de rastreamento, conteúdo, concorrência e outros fatores; não há garantia de ranking.

## Dados estruturados

As páginas descrevem a organização, o site, a página, serviços ou artigos de acordo com o conteúdo visível. Não foi usado `LocalBusiness` porque não há endereço público completo confirmado; não há avaliações, preços ou promessa de resultado avançado. JSON-LD válido não garante rich results. Revise mudanças no [Schema Markup Validator](https://validator.schema.org/) e consulte a documentação do Google sobre os tipos elegíveis antes de publicar.

## Referências oficiais

- [Google Search Essentials](https://developers.google.com/search/docs/essentials)
- [Criar e enviar um sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)
- [Introdução a dados estruturados](https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data)
- [Diretrizes do Perfil da Empresa](https://support.google.com/business/answer/3038177?hl=pt-BR)
- [Google Search Console](https://search.google.com/search-console/)
