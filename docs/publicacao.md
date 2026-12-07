# Publicação no GitHub Pages

## Estado verificado

Em 07/12/2026, a API pública do repositório indicou `has_pages: false`, e o endereço
esperado retornou HTTP 404. Nenhum deploy desta entrega foi publicado ou verificado
remotamente. As validações funcionais ocorreram no build local de produção.

- Repositório: https://github.com/projeto-de-algoritmos-2026/G15_Programacao_Dinamica_PA-26.2
- Branch padrão remota: `main`, confirmada por `git ls-remote --symref origin HEAD`.
- Base do Vite: `/G15_Programacao_Dinamica_PA-26.2/`.
- Saída estática: `dist/`, sem backend.
- URL esperada, ainda indisponível na consulta:
  https://projeto-de-algoritmos-2026.github.io/G15_Programacao_Dinamica_PA-26.2/

O remoto já tinha commits além do HEAD local consultado. Não foi executado pull,
rebase, merge, commit ou push para não interferir nas alterações locais existentes.
Antes de enviar, o grupo deve revisar e sincronizar as diferenças com `origin/main`
pelo fluxo adotado pela equipe, preservando as alterações das etapas anteriores.

## Workflow preparado

`.github/workflows/deploy.yml` executa checkout, Node da `.nvmrc`, `npm ci`,
`npm test`, `npm run lint` e `npm run build`. A configuração Node verificada é
26.7.0. A instalação respeita `package-lock.json`, sem atualizar dependências.

Push em `main` ou execução manual em `main` prepara o artefato com
`actions/upload-pages-artifact@v4` e publica com `actions/deploy-pages@v4`, após
`actions/configure-pages@v5`. Pull requests em `main` executam apenas a validação,
sem job de publicação. Não é necessário criar uma branch gh-pages.

O job de build tem somente leitura de conteúdo. O job de deploy recebe apenas
as permissões adicionais `pages: write` e `id-token: write`, usando o environment
`github-pages`. O checkout não persiste credenciais. Não há token pessoal ou segredo
novo. A action de configuração não recebe `enablement: true`: a habilitação do
serviço continua sendo uma ação administrativa explícita do responsável.

## Ações do responsável pelo repositório

1. Preencher nomes/matrículas no README e revisar os TODOs de vídeo/material.
2. Revisar o diff completo, incluindo as alterações locais ainda não commitadas
   das etapas anteriores; sincronizar com o remoto sem descartar esse trabalho.
3. Criar o commit e enviar as alterações para `main` pelo fluxo da equipe.
4. Em **Settings → Actions → General**, permitir Actions, caso estejam desativadas
   e a política da organização permita esse uso.
5. Em **Settings → Pages → Build and deployment → Source**, selecionar
   **GitHub Actions**. Não selecionar `/docs` como pasta de publicação: a saída
   correta é o artefato `dist/` do workflow.
6. Em **Actions**, executar **Validar e publicar no GitHub Pages** em `main`, caso
   o envio ainda não tenha iniciado uma execução. Autorizar o environment
   `github-pages` se existir uma regra de aprovação configurada pela organização.
7. Aguardar build e deploy aprovados. Abrir o endereço emitido pelo job de deploy
   e verificar a aplicação, em vez de presumir que a URL esperada já funciona.
8. Confirmar editores, análise, importação, laboratórios, favicon e ausência de
   respostas 404 no painel Network. Somente então atualizar o estado de publicação
   no README e inserir o link como demonstração disponível.

Nenhuma dessas configurações remotas foi alterada automaticamente nesta etapa.

## Preview local no mesmo prefixo

```sh
npm ci
npm test
npm run build
npm run lint
npm run preview
```

Abra a URL Local emitida pelo Vite, por exemplo
`http://localhost:4173/G15_Programacao_Dinamica_PA-26.2/` se a porta 4173 estiver
livre. A porta pode variar. A raiz `/` não é a URL usada para validar esta entrega.
`vite preview` serve apenas para verificar o build; não é um servidor de produção.

O Vite aplica a base a JS, CSS, imports dinâmicos e URLs de workers criadas com
`new URL(..., import.meta.url)`. O favicon usa `%BASE_URL%` no HTML. Monaco é
empacotado localmente e `loader.config({ monaco })` evita dependência de CDN.
As imagens do README pertencem à documentação no GitHub e usam caminhos relativos;
não precisam ser copiadas para o build da aplicação, que não as referencia.

## Referências oficiais

- [GitHub Pages — workflows personalizados](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).
- [Escolha da origem de publicação](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).
- [Vite — deploy estático em GitHub Pages](https://vite.dev/guide/static-deploy.html#github-pages).
- [Setup Node](https://github.com/actions/setup-node) e [Checkout](https://github.com/actions/checkout).
