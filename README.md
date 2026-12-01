# Forja Treino

PWA mobile-first de treino e nutrição: fichas com Tri-set, cronômetro de sessão e descanso, biblioteca de exercícios com vídeo, plano nutricional por objetivo, histórico/gráficos e alerta de periodização de 6 meses.

Stack: React 18 + Vite 5, Tailwind CSS 3, Lucide, Recharts. Dados 100% no `localStorage` (prefixo `forja:`).

## Rodar

```bash
npm install
npm run dev          # http://localhost:5173 (use --host para abrir no celular na mesma rede)
npm run build        # PWA em dist/ (publique em qualquer hosting estático: Vercel, Netlify, GitHub Pages)
npm run build:single # um único HTML em dist-single/ (prévia/compartilhamento)
```

## Arquitetura de dados

| Chave | Formato |
|---|---|
| `profile` | `{ name, sex, weight, height, age, activity, goal, onboarded }` |
| `exercises` | `[{ id, name, group, instructions, videoUrl, custom }]` |
| `workouts` | `[{ id, name, focus, createdAt, renewedFrom?, blocks: Block[] }]` |
| Block | `{ id, type: 'single' \| 'triset', rest, sets?, items: [{ exerciseId, sets, reps, load }] }` |
| `sessions` | `[{ id, workoutId, workoutName, startedAt, endedAt, durationSec, volume, entries: [{ exerciseId, name, sets: [{ reps, load, done }] }] }]` |
| `activeSession` | sessão em andamento (sobrevive a recarregar) com `steps[]`, `idx` e `rest: { endsAt, total }` |
| `snoozes` | `{ [workoutId]: ISO }` adiamento do alerta de 6 meses |

- **Tri-set**: a sessão "achata" a ficha em passos. Num Tri-set, cada rodada gera 3 passos seguidos com descanso 0 e o descanso do bloco só no 3º.
- **Descanso**: guardado como timestamp de término (`endsAt`), então o timer continua certo mesmo com a tela bloqueada ou a página recarregada.
- **Volume** = Σ reps × kg das séries concluídas.
- **Periodização**: `hoje − createdAt ≥ 180 dias` ⇒ alerta. "Aplicar trocas" troca exercícios por outros do mesmo grupo e reinicia `createdAt`.
- **Nutrição**: Mifflin-St Jeor × fator de atividade, ajuste por objetivo, proteína/gordura em g/kg e carboidrato no restante.

## Estrutura

```
src/
  App.jsx       abas + editor de ficha + sessão ativa
  components/   ui.jsx (Button, Card, Header, List/Row, Sheet, Stepper, Segmented, Confirm...), pickers, perfil, backup
  screens/      Home, Workouts, WorkoutEditor, WorkoutSession, Library, Nutrition, Progress, Onboarding
  lib/          store (estado + ações), storage (localStorage/perfis), session, nutrition, periodization, nav, utils
  assets/       capa do cadastro (bg/) e demonstrações em 2 quadros (demo/)
```

## Design

Estilo Linear / Notas: fundo quase preto, um acento (lime `#c6ff3d`), fonte Inter, títulos em caixa normal.
Sem slogans, textos de ajuda ou legendas secundárias: se uma tela precisa explicar, o layout está errado.
Telas usam só os componentes de `components/ui.jsx`; azul (`volt`) e âmbar aparecem só em gráficos e alertas.

Links de demonstração apontam para páginas do Gymkee (somente link, sem copiar o conteúdo).
