# Granaê — Sua grana. Seu jogo. Sua evolução.

Reconstrução web do núcleo do **Granaê**, baseada no [Documento Mestre v1.0](./granae_documento_mestre_v1.0.md) (também disponível em [PDF](./granae_documento_mestre_v1.0.pdf)). A filosofia do produto é melhorar a vida financeira primeiro; a evolução no jogo deve ser consequência de hábitos saudáveis, não um incentivo para gastar.

> **Escopo honesto:** este repositório era composto apenas pelo documento e pelo PDF. O código Base44 original não estava disponível. Esta implementação é uma nova base independente, não uma migração da aplicação Base44 nem uma alegação de que as fases aprovadas no documento já foram reproduzidas integralmente aqui.

## Executar

Requer Node.js 22+ e um projeto Supabase com as migrações de `../supabase/migrations` aplicadas (veja [SUPABASE_SETUP.md](./SUPABASE_SETUP.md)). Copie `.env.example` para `.env.local` e informe `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`.

```bash
npm install
npm run dev
```

O Vite serve o aplicativo em `http://localhost:5173`. O navegador fala direto com o Supabase (Auth + Data API); não há servidor próprio. Cadastre-se na tela inicial para começar.

```bash
npm test       # testes de regras e renderização
npm run build  # checagem TypeScript e build do frontend
```

## Funcionalidades implementadas

- **Conta e isolamento:** cadastro e login pelo Supabase Auth (senha de no mínimo 8 caracteres, recuperação por e-mail). A sessão fica em `sessionStorage` na aba e é renovada pelo refresh token. Cada tabela tem Row Level Security: o usuário só lê e grava os próprios registros.
- **Contas financeiras:** saldo inicial, tipo, nome, descrição e marcação explícita de participação na Reserva. Saldo calculado por saldo inicial + receitas − gastos + ajustes. Contas com movimentações não podem ser excluídas para preservar o histórico.
- **Movimentações:** receitas, gastos e ajustes; vínculo à conta, categoria, data, valor e observação. Busca, filtros, navegação mensal e exportação CSV (inclusive lançamentos arquivados). Arquivamento preserva o registro, mas o retira dos saldos atuais.
- **Reserva e Patrimônio:** Reserva calculada apenas a partir de saldos positivos das contas marcadas; Patrimônio registrado como saldos de contas + bens − passivos. São métricas separadas. Bens e Reserva não são usados como capacidade para Sonhos.
- **Metas e Sonhos:** cadastro, aportes de progresso independentes de movimentações, marcos oficiais (10/25/50/75/100%) armazenados uma vez, arquivamento sem apagar o histórico. Criar objetivo não dá recompensa.
- **Analisador de Sonhos:** implementa `difficulty_formula_v1` com mediana dos saldos mensais positivos × 0,70, valor restante, dificuldade por índice de esforço com prazo ou tempo estimado sem prazo. Não presume capacidade onde não há histórico suficiente e mantém avaliações anteriores. Por prudência, esta implementação exige seis meses **completos e com movimentações registradas** antes de calcular capacidade; essa política de suficiência e confiança deve ser validada pelo produto, pois o documento não fixa um limiar exato.
- **Jornada:** XP, nível e Graninha lidos de `player_progress` no servidor; streak calculado por datas distintas com ações financeiras registradas. Eventos são persistidos com chave idempotente e aguardam configuração de recompensas. O ledger de recompensas bloqueia `UPDATE` e `DELETE`.

## Limites desta reconstrução

A economia aprovada em 15/10/2026 agora é processada no Supabase, com ledger imutável, idempotência, curva dos níveis 1–100 e classes pela reserva elegível. Consulte [Gamificação: regras, arquitetura, testes e pendências](./GAMIFICATION_RELEASE.md). A extensão de [missões, Metas, Sonhos e economia diária](./MISSIONS_RELEASE.md) usa as definições e a confirmação manual aprovadas em 16/10/2026.

Ainda não há integração bancária, sincronização com Base44, painel administrativo, Tio Gansinhas animado, trilha completa de auditoria nem proteção de produção contra abuso (rate limiting, antifraude). Não use esta versão como serviço financeiro de produção sem essas etapas e revisão de segurança. Os dados ficam no Supabase e seguem a política de backup do projeto; o CSV exporta movimentações, não é um backup completo.

**Importante:** aportes em objetivos registram progresso, não transferem dinheiro nem alteram o saldo das contas. Registre a movimentação da conta separadamente se ela ocorreu. Reserva não deve ser gasta automaticamente para Sonhos.

## Temas e design system

Dois temas oficiais, definidos uma única vez em `src/styles/tokens.css`:

- **Escuro (padrão):** fundo `#120e24`, superfície `#1c1735`, roxo `#8f73ff`, moeda `#ffc94a`.
- **Claro:** fundo `#f2f2fb`, superfície `#ffffff`, roxo `#5b3be0`.

Telas de dinheiro usam superfície lisa com uma borda. A moldura de RPG (`.window`) aparece só onde o personagem está: saldo do Início, Jornada e Personagem. Os tokens `--rpg-*` são os que os temas e molduras da Lojinha trocam. A fonte pixel fica na marca e em títulos do jogo; todo o resto usa Nunito.

Texto, superfícies, estados e foco têm tokens próprios; o layout mantém foco visível e respeita `prefers-reduced-motion`.

**Seletor** (Ajustes → *Aparência*):

| Modo | Comportamento |
| --- | --- |
| Escuro | Sempre o tema escuro. **Padrão quando não há preferência salva.** |
| Claro | Sempre o tema claro. |
| Automático | Acompanha `prefers-color-scheme` do dispositivo e reage à mudança em tempo real. |

- A troca é imediata, sem recarregar a página; a opção ativa fica marcada com ícone de conferência e `aria-checked`.
- A preferência é gravada em `localStorage` e, com sessão ativa, sincronizada com a conta (tabela `user_preferences`, coluna `theme` nula até a primeira escolha) — assim vale entre dispositivos.
- Um script inline em `index.html` aplica o tema salvo antes da primeira pintura, evitando mostrar o tema errado no carregamento.

Componentes reutilizáveis em `src/ui.tsx`: cabeçalho de página, botões, cartões, ajuda sob demanda (`Help`), badges, anel e barra de progresso, modais, estados de carregamento/erro/vazio, confirmações, toasts, gráfico de rosca em SVG próprio e seletor de tema. Ícones são `lucide-react`; emojis aparecem apenas onde são dados do usuário (símbolo de objetivo).

## Arquitetura

- `src/theme.ts`: modos de tema, resolução, persistência e aplicação no documento.
- `src/styles/tokens.css`: tokens de design (cores, raios, espaçamento, sombras) por tema.
- `src/styles/app.css`: estrutura, componentes e páginas, sempre sobre tokens. `src/styles/effects.css`: celebração de recompensas.
- `src/ui.tsx`: componentes visuais reutilizáveis e gráficos SVG.
- `src/pages/`: uma página por arquivo (início, extrato, contas, cartões, planejamento, metas, patrimônio, jornada, personagem, ajustes).
- `src/forms.tsx`: formulários, com os mesmos campos e regras aceitos pelo servidor.
- `src/App.tsx`: shell, navegação, topbar, modais e sincronização do tema com a conta.
- `src/data.ts`: cliente do Supabase (Auth + Data API), traduz as operações da interface em consultas e RPCs e calcula saldos, reserva e patrimônio.
- `../supabase/migrations/`: tabelas, RLS e funções transacionais (lançamentos, cartões, recompensas, missões, importação CSV).
- `scripts/test-*-db.mjs`: testes das migrações em um Postgres embutido (PGlite).
- `src/*.test.tsx`: testes de regras e de renderização das páginas e do sistema de temas.

Valores monetários persistidos como **inteiros de centavos**. Entradas e aportes usam `Idempotency-Key` nas requisições de criação para que um retry não duplique a operação. Listas são lidas em páginas de 1.000 linhas (limite padrão da Data API), para que saldos nunca sejam calculados sobre um histórico truncado.
