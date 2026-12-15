# VolleyIO — Jogo de Vôlei 3D Multiplayer Web (2x2, 3x3 e 4x4)

Jogo web 3D multiplayer de vôlei em tempo real inspirado na sensação frenética, manual e responsiva de **Just Volleyball** (Steam), construído com **Colyseus** no backend e **React + React Three Fiber** no frontend.

---

## Destaques

- **Gameplay Frenética e Manual em 2x2, 3x3 ou 4x4:**
  - Controle total da direção de cada toque pela mira do mouse em terceira pessoa.
  - Ações completas: **Receber (Manchete)**, **Peixinho (Dive)**, **Pulo (normal/carregado)**, **Pulo Bloqueio**, **Pulo Corte**, **Corrida (Sprint)** e **Saque**.
  - **Barra de Estamina:** gerencie energia em rallies intensos (corrida, peixinho, pulo alto, corte e bloqueio consomem estamina; zerar causa breve exaustão).
  - **Leitura Espacial em 3D:** indicador dinâmico do ponto de queda da bola no chão + sombra projetada + seta flutuante sobre a cabeça do jogador local.
- **Lobby estilo Minecraft:**
  - Cena 3D ativa ao fundo exibindo uma **partida 4x4 em tempo real entre bots** enquanto você navega pelos menus.
- **Modo de Treino com Bots (Teste Local Imediato):**
  - Escolha o formato (**2x2**, **3x3** ou **4x4**) e entre com 1 clique: você + bots aliados contra um time de bots, para treinar sem precisar de outros jogadores online.
  - Os bots têm funções definidas em volta de você: o levantador levanta para você atacar, a cobertura fica atrás e ninguém invade o seu espaço.
- **Salas Privadas com Código de Acesso:**
  - Crie uma sala no formato escolhido, copie o código curto e convide amigos. O host pode trocar o formato na sala de espera; vagas vazias são preenchidas automaticamente por bots.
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
│       ├── constants/                # Dimensões da quadra, estamina e formações 2x2/3x3/4x4
│       ├── physics/                  # Física determinística da bola, rede e movimentação
│       └── types/                    # Contratos de input, ações, equipes e mensagens
├── backend/
│   ├── prisma/                       # Schema SQLite e migrações
│   ├── .env.example                  # PORT, CLIENT_ORIGIN, DATABASE_URL, JWT_SECRET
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
        ├── contexts/                 # AuthContext (sessão) e AudioSettingsContext (volumes)
        ├── game/                     # Cena 3D (quadra, bonecos, câmera, predição, bots do lobby e AudioManager)
        ├── guards/AuthGuard/         # Proteção de rotas autenticadas
        ├── pages/                    # Páginas (Login/, Register/, Lobby/, WaitingRoom/, Match/)
        ├── services/                 # Cliente HTTP e serviços tipados (auth, user)
        ├── storage/                  # Persistência encapsulada no browser (token, volumes)
        ├── utils/                    # Utilitários puros compartilhados
        ├── App.tsx
        ├── Routes.tsx
        └── main.tsx
```

---

## Como Executar Localmente

> **Status atual:** jogo completo conforme o plano: contas (cadastro, login e perfil), **Treino com Bots**, **salas privadas** com código e sala de espera, lobby com **partida de bots ao vivo** ao fundo e **áudio** procedural. O progresso detalhado e os próximos passos estão em [`PROGRESS.md`](./PROGRESS.md).

### Pré-requisitos
- Node.js 22+ e npm

### 1. Instalar dependências
```bash
npm install
```

### 2. Configurar variáveis de ambiente
```bash
cp backend/.env.example backend/.env
```
Troque `JWT_SECRET` por um valor aleatório longo (o próprio `.env.example` mostra um comando para gerar).
Opcional: `frontend/.env` com `VITE_SERVER_URL` (padrão `http://localhost:2567`).

### 3. Criar o banco SQLite
```bash
npm run db:setup --workspace=backend      # aplica as migrações em backend/prisma/dev.db
```

### 4. Rodar backend + frontend em desenvolvimento
```bash
npm run dev
```
Abra **http://localhost:5173** e crie sua conta. No lobby:
- **Formato:** escolha **2x2**, **3x3** ou **4x4** no topo do card; vale para o treino e para a sala que você criar.
- **Treino com Bots:** você + bots aliados contra um time de bots. Clique em **Jogar** para capturar o mouse; **ESC** pausa.
- **Criar sala privada:** abre a sala de espera com o código para **Copiar**. Seus amigos entram digitando o código no lobby, escolhem o time, o host ajusta o formato e clica em **Iniciar partida** (vagas livres viram bots).
- O botão de **som** ajusta volumes (geral, música, efeitos) ou silencia o jogo; os mesmos controles ficam no menu de pausa.

Para testar com mais de um jogador na mesma máquina, use outra janela anônima (ou outro navegador) com outra conta.

Dica: use **Shift** para correr (Ctrl também funciona, mas Ctrl+W fecha a aba do navegador).

### API REST
| Método | Rota | Descrição |
| --- | --- | --- |
| `POST` | `/users` | Cadastro (`name`, `email`, `password`) → `{ token, user }` |
| `POST` | `/auth/login` | Login (`email`, `password`) → `{ token, user }` |
| `GET` | `/users/me` | Perfil do usuário autenticado (Bearer token) |
| `PATCH` | `/users/me` | Edita nome/e-mail/senha (e-mail e senha exigem `currentPassword`) → novo `{ token, user }` |

As salas Colyseus exigem o mesmo token JWT (verificado em `onAuth`); o nome do jogador vem do token.

### Sons personalizados
Coloque arquivos `.ogg`/`.mp3` em `frontend/public/audio/` com os nomes listados em [`frontend/public/audio/README.md`](./frontend/public/audio/README.md) para substituir qualquer efeito ou a música do lobby.

---

## Scripts Disponíveis

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia backend (Colyseus + API) e frontend (Vite) simultaneamente em modo local |
| `npm run build` | Compila `shared`, `backend` e `frontend` |
| `npm run lint --workspace=frontend` | Executa o ESLint no frontend |
| `npm run typecheck` | Valida tipagem TypeScript de todos os workspaces |
| `npm test` | Testes (física compartilhada, motor de partida/bots e predição da bola no cliente) com Vitest |
| `npm run db:setup --workspace=backend` | Aplica as migrações do Prisma e gera o client |
| `npm run db:migrate --workspace=backend` | Cria uma nova migração a partir do `schema.prisma` (desenvolvimento) |
