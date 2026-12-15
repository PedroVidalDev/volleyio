# VolleyIO — Jogo de Vôlei 3D Multiplayer Web (4x4)

Jogo web 3D multiplayer de vôlei em tempo real inspirado na sensação frenética, manual e responsiva de **Just Volleyball** (Steam), construído com **Colyseus** no backend e **React + React Three Fiber** no frontend.

---

## Destaques

- **Gameplay 4x4 Frenética e Manual:**
  - Controle total da direção de cada toque pela mira do mouse em terceira pessoa.
  - Ações completas: **Receber (Manchete)**, **Peixinho (Dive)**, **Pulo (normal/carregado)**, **Pulo Bloqueio**, **Pulo Corte**, **Corrida (Sprint)** e **Saque**.
  - **Barra de Estamina:** gerencie energia em rallies intensos (corrida, peixinho, pulo alto, corte e bloqueio consomem estamina; zerar causa breve exaustão).
  - **Leitura Espacial em 3D:** indicador dinâmico do ponto de queda da bola no chão + sombra projetada + seta flutuante sobre a cabeça do jogador local.
- **Lobby estilo Minecraft:**
  - Cena 3D ativa ao fundo exibindo uma **partida 4x4 em tempo real entre bots** enquanto você navega pelos menus.
- **Modo de Treino com Bots (Teste Local Imediato):**
  - Entre com 1 clique em uma partida **4x4** (você + 3 bots aliados vs 4 bots adversários) para treinar e testar mecânicas localmente sem precisar de outros jogadores online.
- **Salas Privadas com Código de Acesso:**
  - Crie uma sala, copie o código curto exibido para o host e convide amigos antes da partida começar. Vagas vazias no 4x4 são preenchidas automaticamente por bots.
- **Contas e Perfil Simples:**
  - Cadastro e login com **nome, e-mail e senha** (persistidos em SQLite local), editáveis diretamente ao clicar no perfil no lobby.
- **Áudio Integrado (Web Audio API):**
  - Efeitos sonoros para todas as ações da gameplay e música de fundo para o lobby com controles de volume, funcionando nativamente e pronto para substituição por arquivos `.mp3`/`.ogg` em `frontend/public/audio/`.

---

## Stack Tecnológica

### Monorepo
- **TypeScript** + **npm workspaces** (`shared/`, `backend/`, `frontend/`)

### Backend (`backend/`)
- **Node.js** + **TypeScript**
- **Colyseus** (`@colyseus/core`, `@colyseus/schema`, `@colyseus/ws-transport`)
- **Express** + **TSyringe** (injeção de dependência) + **Zod** (validação de DTOs)
- **Prisma** + **SQLite** (persistência local simples)
- **bcrypt** + **jsonwebtoken** (autenticação e perfil)

### Frontend (`frontend/`)
- **React** + **TypeScript** + **Vite**
- **React Router** (`src/Routes.tsx`)
- **React Three Fiber** (`@react-three/fiber`) + **@react-three/drei** + **Three.js**
- **Zustand** (estado de UI desacoplado do loop 3D)
- **Tailwind CSS** + **ESLint** + **Prettier**

---

## Estrutura do Projeto

O projeto segue os padrões de engenharia descritos em [`AGENTS.md`](./AGENTS.md), combinando arquitetura modular com DI no backend, estrutura fractal por `pages/` no frontend e núcleo físico compartilhado em `shared/`:

```text
volleyio/
├── AGENTS.md                         # Diretrizes de arquitetura e padrões de código
├── PROMPT.md                         # Especificação completa e plano de implementação
├── package.json                      # Workspaces e script unificado de dev local
├── shared/
│   └── src/
│       ├── constants/                # Dimensões da quadra, custos de estamina e parâmetros 4x4
│       ├── physics/                  # Física determinística da bola, rede e movimentação
│       └── types/                    # Contratos de input, ações, equipes e mensagens
├── backend/
│   ├── prisma/                       # Schema SQLite e migrações
│   └── src/
│       ├── auth/                     # controllers/, dtos/, routers/, services/, container.ts
│       ├── user/                     # controllers/, dtos/, entities/, repositories/, routers/, services/, container.ts
│       ├── colyseus/                 # rooms/VolleyRoom.ts, schemas/, simulation/ (MatchEngine + BotAI)
│       ├── database/                 # PrismaClient + container DI
│       ├── middlewares/              # authMiddleware (JWT) e validationMiddleware (Zod)
│       ├── container.ts              # Registro raiz do TSyringe
│       └── index.ts                  # Bootstrap Express + Colyseus
└── frontend/
    ├── public/audio/                 # Arquivos opcionais .mp3/.ogg para sobrescrever áudio procedural
    └── src/
        ├── colyseus/                 # Cliente Colyseus e conexão com salas
        ├── components/               # Componentes UI reutilizáveis (pastas fractais em PascalCase)
        ├── contexts/AuthContext/     # Sessão do usuário autenticado
        ├── game/                     # Cena 3D (quadra, bonecos 4x4, câmera, predição, bots do lobby e AudioManager)
        ├── guards/AuthGuard/         # Proteção de rotas autenticadas
        ├── pages/                    # Páginas (Login/, Register/, Lobby/, WaitingRoom/, Match/)
        ├── services/                 # Cliente HTTP e serviços tipados (auth, user)
        ├── storage/                  # Persistência encapsulada do token no browser
        ├── utils/                    # Utilitários puros compartilhados
        ├── App.tsx
        ├── Routes.tsx
        └── main.tsx
```

---

## Como Executar Localmente

> **Status atual:** está implementado o modo **Treino com Bots** (você + 3 bots vs 4 bots, servidor autoritativo em Colyseus).
> Contas/Prisma, salas privadas, lobby com partida de fundo e áudio ainda serão feitos nas próximas etapas.

### Pré-requisitos
- Node.js 22+ e npm

### 1. Instalar dependências
```bash
npm install
```

### 2. Configurar variáveis de ambiente
```bash
cp backend/.env.example backend/.env      # PORT=2567, CLIENT_ORIGIN=http://localhost:5173
```
Opcional: `frontend/.env` com `VITE_SERVER_URL` (padrão `http://localhost:2567`).

### 3. Rodar backend + frontend em desenvolvimento
```bash
npm run dev
```
Abra **http://localhost:5173**, digite seu nome e clique em **Treino com Bots**. Clique em **Jogar** para capturar o mouse; **ESC** pausa.

Dica: use **Shift** para correr (Ctrl também funciona, mas Ctrl+W fecha a aba do navegador).

---

## Scripts Disponíveis

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia backend (Colyseus + API) e frontend (Vite) simultaneamente em modo local |
| `npm run build` | Compila `shared`, `backend` e `frontend` |
| `npm run lint --workspace=frontend` | Executa o ESLint no frontend |
| `npm run typecheck` | Valida tipagem TypeScript de todos os workspaces |
| `npm test` | Testes (física compartilhada, motor de partida/bots e predição da bola no cliente) com Vitest |
