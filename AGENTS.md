# Guia para agentes

- App React 18 + Vite + Tailwind, dados só no `localStorage` (veja a tabela em `README.md`). Não há backend nem testes automatizados.
- Estado e ações ficam em `src/lib/store.jsx` (`useStore()`). Não mude o formato dos dados salvos sem migração em `firstRun()`; o campo `color` das fichas é legado e é preservado.
- Interface: monte telas só com `src/components/ui.jsx`. Sem slogans, textos de ajuda ou legendas secundárias; um único acento (lime).
- Textos do app em português do Brasil.
- `npm run build` precisa passar. Push na `main` publica no GitHub Pages; trabalhe em branch e abra PR.
