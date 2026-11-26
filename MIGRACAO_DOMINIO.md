# Migração futura de domínio

O domínio oficial continua sendo `https://leonardodcb.github.io/Nexulvi/`. Este documento é um procedimento futuro; **nenhum domínio foi comprado, DNS alterado, domínio conectado ao Pages ou site publicado por esta tarefa**. Só iniciar a migração após autorização explícita e confirmação do domínio definitivo.

## Preparação

- Defina o domínio canônico (apex ou `www`) e confirme titularidade, acesso ao registrador e à conta GitHub.
- Verifique se o repositório foi adicionado à lista de domínios verificados da conta GitHub para reduzir risco de takeover.
- Faça inventário de URLs que recebem tráfego ou possuem links: home, serviços, case, artigos, apps, políticas e páginas localizadas.
- Prepare um mapa **URL antiga → URL nova equivalente**. Preserve paths sempre que possível. Não direcione todas as páginas antigas à home.
- Revise conteúdo, links locais, imagens, canonical, Open Graph, JSON-LD, `hreflang`, 404 e sitemap no endereço novo antes de qualquer troca.

## Simulação local, sem DNS

Na raiz do projeto, em PowerShell:

```powershell
$env:SITE_URL = 'https://nexulvi.test/'
$env:BUILD_OUTPUT = 'test-results/domain-fixture'
npm run build
npm test
Remove-Item Env:SITE_URL
Remove-Item Env:BUILD_OUTPUT
```

`nexulvi.test` é uma fixture reservada para teste; não a publique. A simulação deve gerar canonicals, metadados, JSON-LD, links de base e sitemap sob a URL de teste e manter a saída fora de `dist/`.

## Cutover — somente após autorização

1. Escolha e configure o domínio personalizado em **GitHub → Settings → Pages** conforme a documentação oficial atual. Com publicação via GitHub Actions, não presuma que um arquivo `CNAME` isolado faça a configuração.
2. Siga os registros DNS indicados pelo GitHub para o provedor e o tipo de domínio escolhidos. Não use valores copiados de um tutorial antigo, não use wildcard e não altere DNS antes de confirmar a configuração do Pages.
3. Atualize somente `siteUrl` em `site.config.js` para a URL HTTPS canônica final, com barra final. Para domínio próprio na raiz, o caminho normalmente deixa de conter `/Nexulvi/`.
4. Execute build, testes estáticos e browser. Inspecione o novo sitemap e o certificado quando o domínio estiver acessível.
5. Publique somente no fluxo e branch aprovados. Confirme DNS, certificado TLS, HTTPS, variante apex/`www`, links, imagens e ausência de conteúdo misto.
6. Configure redirecionamentos **página a página** quando a plataforma suportar. O projeto estático não implementa mapa arbitrário de redirecionamentos HTTP 301; canonical ou JavaScript não substituem um redirect HTTP.
7. Verifique propriedades antiga e nova no Search Console, envie o sitemap novo e inspecione URLs. A ferramenta “Mudança de endereço” pode ter restrições para propriedades com subcaminho; confirme a elegibilidade específica de `/Nexulvi/`.
8. Atualize links que você controla e monitore rastreamento, indexação, canonicals escolhidos, erros e desempenho após a mudança. Preserve redirecionamentos corretos pelo maior período viável e, idealmente, por pelo menos um ano.

Uma migração de URL pode causar flutuações de rastreamento e resultados. A documentação do Google recomenda preparar e testar o novo site, manter mapeamento de URLs e usar redirecionamentos permanentes quando disponíveis; não existe garantia de preservar posições.

## Referências oficiais

- [Google: mover um site com alterações de URL](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes)
- [GitHub Pages: gerenciar um domínio personalizado](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site)
- [GitHub Pages: configurar um domínio personalizado](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site)
- [Google Search Console](https://search.google.com/search-console/)
