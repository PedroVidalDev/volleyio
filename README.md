# VolleyIO — Jogo de Vôlei 3D Multiplayer Web (2x2, 3x3 e 4x4)

Jogo web 3D multiplayer de vôlei em tempo real inspirado na sensação frenética, manual e responsiva de **Just Volleyball** (Steam), construído com **Colyseus** no backend e **React + React Three Fiber** no frontend.

---

## Destaques

- **Gameplay Frenética e Manual em 2x2, 3x3 ou 4x4:**
  - Controle total da direção de cada toque pela mira do mouse em terceira pessoa.
  - Ações completas: **Receber (Manchete)**, **Levantamento (E)**, **Peixinho (Dive)**, **Pulo**, **Pulo Bloqueio**, **Pulo Corte**, **Corrida (Sprint)** e **Saque**, numa quadra de 11 × 22 m.
  - **Força por tempo segurado:** segure e solte **Espaço** (pulo) e o **clique esquerdo no ar** (corte). Quanto mais tempo segura, mais alto o pulo e mais forte o corte, e mais estamina gasta. Um anel ao lado do seu jogador enche com a carga.
  - **Levantamento (E):** um toque manda a bola alta, numa parábola que cai onde você mira. Segurando E, ela sai mais baixa e mais rápida e cruza o ponto mirado na altura do corte: é o levantamento rápido, direto na mão do atacante (e mais difícil de acertar o tempo).
  - **Saque no tempo certo:** o primeiro clique lança a bola, o segundo saca. Batendo com a bola no meio da zona de alcance (na cintura no saque por baixo, acima da cabeça no viagem) ela vai onde você mira. Bola alta na mão (cedo) sai longa; baixa (tarde) cai curta, e o viagem vai na rede; de lado, ela desvia. Quanto mais forte o viagem, maior o desvio. Saque que não passa a rede, ou que alguém do próprio time toca antes de passar, é erro de saque. Os bots erram do mesmo jeito, pelo tempo.
  - **A força pesa do outro lado também:** corte com 75% de carga ou mais passa pelo bloqueio (desviado, mais lento), e quem recebe uma bola forte com menos de 60% de estamina manda o passe torto e longo.
  - **Saque adversário se recebe:** a bola que vem direto do saque não pode ser cortada nem bloqueada, só recebida (manchete, peixinho ou levantamento).
  - **Rally que acelera aos poucos:** cada toque deixa a bola 1% mais rápida (até 1,15×, mesma trajetória em menos tempo), sem ficar impossível quando o rally se estica; o ponto seguinte recomeça no ritmo normal.
  - **Barra de Estamina:** gerencie energia em rallies intensos (corrida, peixinho, pulo, corte, levantamento e bloqueio consomem estamina, mais quanto mais forte; zerar causa breve exaustão, e exausto você só carrega um pouco). A estamina é um orçamento: 2 s de corrida, um pulo cheio e um corte cheio gastam uns 85 de 100, e ela volta devagar (de vazia a cheia, uns 8 s parado ou o dobro andando). Não dá para correr, pular e bater forte em todas as bolas.
  - **Nomes em quadra:** o nome de cada jogador aparece logo abaixo dos pés dele, menos o seu.
  - **Leitura Espacial em 3D:** indicador dinâmico do ponto de queda da bola no chão + sombra projetada + seta flutuante sobre a cabeça do jogador local.
  - **Tutorial na quadra:** você entra numa quadra só sua e aprende jogando, em 9 passos: andar, correr, pular, saque, recepção, peixinho, levantamento, bloqueio e corte. A cada passo, um cartão no topo diz o que fazer (com as teclas). Quando o movimento sai certo, o servidor confirma, o passo ganha um check na lista à direita e a próxima situação começa. Na primeira entrada no lobby (conta ou convidado) um convite sugere o tutorial; depois ele fica no botão **Tutorial: como jogar**.
- **Lobby estilo Minecraft:**
  - Cena 3D ativa ao fundo exibindo uma **partida 4x4 em tempo real entre bots** enquanto você navega pelos menus.
  - A mesma partida ao vivo aparece atrás da sala privada e na **tela de login/cadastro**: prévia do jogo à esquerda, com um texto de apresentação embaixo, e o formulário à direita (antes de entrar, só dá para assistir).
- **Estádio a céu aberto:**
  - Arquibancada curva e lisa nas cores dos times: azul atrás do time azul, laranja atrás do laranja e amarelo na linha da rede.
  - Torcida instanciada que pula e faz "ola", placas de LED rolando, torres de refletores, sol suave e colinas ao longe.
- **Partida rápida (matchmaking):**
  - Busque uma partida no formato escolhido com quem estiver online; sua party joga sempre no mesmo time.
  - Começa na hora quando os dois times enchem.
  - Ninguém fica preso numa busca vazia: se nenhum outro jogador online pode mais entrar (todos estão jogando ou buscando outro formato ou outra fila), a partida começa com bots em 5 s.
  - Com gente livre no lobby, a busca espera por ela: bots completam as vagas após 20 s se houver gente dos dois lados, ou após 1 minuto sozinho.
- **Jogar como convidado:**
  - "Entrar como convidado" no login: só um nome, sem cadastro (vale por um dia). Qualquer nome vale; a etiqueta "Convidado" mostra quem não tem conta.
  - Convidados jogam partida rápida, treino com bots e sala privada, e chamam quem quiser pelo código da party ou da sala. Não têm elo, PDL nem lista de amigos.
  - **Partida amistosa:** uma party com convidado (ou um convidado sozinho) só enfrenta grupos que também têm convidado, e ninguém ganha nem perde PDL, nem quem tem conta. O lobby avisa antes da busca, a busca diz "amistosa", e a partida mostra "Amistosa · sem PDL" no HUD, no menu e no fim.
- **Ranqueada com PDL:**
  - Elos **Ferro 1-3 → Prata 1-3 → Ouro 1-3**, cada divisão com uma barra de 100 PDL. Só a partida rápida sem convidados vale PDL.
  - Uma partida vale **20 PDL**, mais ou menos até 10 pelo desempenho (cortes, aces, bloqueios, recepções, defesas, assistências e erros, por ponto jogado): quem vence jogando bem ganha até 30, e quem perde jogando bem perde só 10. Sair no meio da partida custa 30.
  - No fim da partida a barra corre com o PDL ganho ou perdido. Subir de divisão abre uma cena de promoção com raios dourados; cair, uma cena sombria em que o emblema racha e cai no escuro.
  - O elo aparece no topo do lobby e na lista de amigos.
- **Amigos e party:**
  - Cada conta tem um **código de amigo de 6 dígitos**: adicione pelo código, aceite pedidos e veja quem está online.
  - Convide amigos online para a sua **party** (até 4). O líder busca partida rápida ou cria uma sala privada, e a party entra junto.
  - Toda party tem um **código** de 6 caracteres: quem tiver o código entra, com ou sem conta. "Criar party" abre uma party só sua para passar o código. Quem o líder remove não volta pelo código.
- **Modo de Treino com Bots (Teste Local Imediato):**
  - Escolha o formato (**2x2**, **3x3** ou **4x4**) e entre com 1 clique: você + bots aliados contra um time de bots, para treinar sem precisar de outros jogadores online.
  - Os bots têm funções definidas em volta de você: no 3x3 e no 4x4 quem está atrás da linha de ataque tem prioridade na recepção (inclusive você), mas a bola que passa mais perto de você na altura da recepção é sempre sua, mesmo na rede; a linha da frente ataca, e no bloqueio sobe quem está de frente para o atacante naquela rotação (no 2x2, quem joga daquele lado); se o atacante estiver na sua frente, o bloqueio é seu e nenhum bot atravessa. No 2x2 recebe quem estiver mais perto, e quem recebe ataca. O levantador divide as bolas entre você (quando você está na rede) e os bots da rede, os bots do fundo nunca atacam, a cobertura fica atrás e ninguém invade o seu espaço: se você chegar primeiro numa bola de um bot, ele cede, e o bot que cobre a sua recepção fica a pelo menos 1,7 m, dá a volta por você em vez de cruzar na sua frente e só salva a bola que já passou de você.
- **Salas Privadas com Código de Acesso:**
  - Crie uma sala no formato escolhido, copie o código curto e convide amigos. Tudo acontece no próprio card do lobby: o host pode trocar o formato na sala; vagas vazias são preenchidas automaticamente por bots.
- **Contas e Perfil Simples:**
  - Cadastro e login com **nome, e-mail e senha** (persistidos em SQLite local), editáveis diretamente ao clicar no perfil no lobby.
  - Trocar e-mail ou senha exige a senha atual. Trocar a senha encerra as outras sessões abertas.
  - **Recuperação de conta por e-mail:** "Esqueci minha senha" envia um link de uso único, válido por 30 minutos.
- **Comemoração de ponto:** quem pontua pula e comemora sob uma chuva de confete na cor do time; o outro time fica desanimado. O placar e a faixa do ponto têm animações próprias para ponto a favor e contra.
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
├── scripts/deploy.sh                 # Deploy do frontend (`npm run deploy`)
├── .env.example                      # Todas as variáveis a definir antes do deploy
├── docker-compose.yml                # API + Mailpit (SMTP local) para rodar tudo numa máquina
├── docker-compose.prod.yml           # Só a API, para a VM de produção
├── shared/
│   └── src/
│       ├── constants/                # Dimensões da quadra, estamina e formações 2x2/3x3/4x4
│       ├── physics/                  # Física determinística da bola, rede e movimentação
│       └── types/                    # Contratos de input, ações, equipes e mensagens
├── backend/
│   ├── Dockerfile                    # Imagem da API (build a partir da raiz do repositório)
│   ├── prisma/                       # Schema SQLite e migrações
│   ├── .env.example                  # PORT, CLIENT_ORIGIN, DATABASE_URL, JWT_SECRET, SMTP_*
│   └── src/
│       ├── auth/                     # Login, convidados, sessões (JWT + versão de sessão) e recuperação de senha
│       ├── user/                     # controllers/, dtos/, entities/, repositories/, routers/, services/, container.ts
│       ├── friend/                   # Amigos por código de 6 dígitos (pedidos, aceite, remoção, eventos)
│       ├── mail/                     # Envio de e-mail por SMTP (nodemailer)
│       ├── colyseus/                 # rooms/ (VolleyRoom, SocialRoom), social/ (PartyManager, Matchmaker, PlayerActivity), simulation/
│       ├── database/                 # PrismaClient + container DI
│       ├── middlewares/              # authMiddleware (JWT) e validationMiddleware (Zod)
│       ├── container.ts              # Registro raiz do TSyringe
│       └── index.ts                  # Bootstrap Express + Colyseus
└── frontend/
    ├── public/audio/                 # Arquivos opcionais .mp3/.ogg para sobrescrever áudio procedural
    └── src/
        ├── colyseus/                 # Cliente Colyseus, salas de partida e conexão social (presença, party, fila)
        ├── components/               # Componentes UI reutilizáveis (pastas fractais em PascalCase)
        ├── contexts/                 # AuthContext (sessão), AudioSettingsContext (volumes) e TutorialContext (convite do tutorial)
        ├── game/                     # Cena 3D (quadra, bonecos, câmera, predição, bots do lobby e AudioManager)
        ├── guards/AuthGuard/         # Proteção de rotas autenticadas
        ├── pages/                    # AuthShell/ (moldura do login), Login/, Register/, Guest/, ForgotPassword/, ResetPassword/, Lobby/ (modos, treino e sala privada no mesmo card), Match/
        ├── services/                 # Cliente HTTP e serviços tipados (auth, user, friends)
        ├── storage/                  # Persistência encapsulada no browser (token, volumes, tutorial visto)
        ├── utils/                    # Utilitários puros compartilhados
        ├── App.tsx
        ├── Routes.tsx
        └── main.tsx
```

---

## Como Executar Localmente

> **Status atual:** jogo completo conforme o plano e mais:
>
> - contas com recuperação por e-mail;
> - **Treino com Bots**;
> - **salas privadas** com código;
> - **amigos, party e partida rápida**;
> - estádio 3D com torcida;
> - lobby com **partida de bots ao vivo** ao fundo;
> - **áudio** procedural.
>
> O progresso detalhado e os próximos passos estão em [`PROGRESS.md`](./PROGRESS.md).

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

**E-mail (recuperação de conta):** sem `SMTP_HOST`, o servidor de desenvolvimento **imprime o e-mail com o link no console** em vez de enviar. Para enviar de verdade, preencha no `backend/.env`:

- `SMTP_HOST` e `SMTP_PORT` (587 com `SMTP_SECURE=false`, ou 465 com `SMTP_SECURE=true`);
- `SMTP_USER` e `SMTP_PASS`;
- `MAIL_FROM`, o remetente.

Qualquer provedor SMTP serve (Gmail com senha de app, Brevo, Mailgun, SES…). O link aponta para `CLIENT_ORIGIN`.

**Deploy:** o [`.env.example`](./.env.example) da raiz lista todas as variáveis de produção (backend em tempo de execução, `VITE_SERVER_URL` no build do frontend), com o que cada uma faz.

### 3. Criar o banco SQLite

```bash
npm run db:setup --workspace=backend      # aplica as migrações em backend/prisma/dev.db
```

### 4. Rodar backend + frontend em desenvolvimento

```bash
npm run dev
```

Abra **http://localhost:5173** e crie sua conta (ou clique em **Entrar como convidado** e escolha só um nome). No lobby:

- **Formato:** escolha **2x2**, **3x3** ou **4x4** no topo do card; vale para a partida rápida, o treino e a sala que você criar.
- **Partida rápida:** entra na fila do formato escolhido; o card mostra se ela é ranqueada ou amistosa, o tempo de espera, quantos estão na fila e o botão **Cancelar**.
- **Amigos** (painel à direita): copie seu código, adicione o de um amigo e aceite pedidos. Com o amigo online, clique em **Convidar** para chamá-lo para a party; ele aceita pelo aviso no topo da tela.
- **Party por código** (painel à direita, também para convidados): **Criar party** mostra o código no card da party; quem digitar o código em **Código da party** entra. Com um convidado na party, a partida rápida vira amistosa. Na sala privada, que nunca vale PDL, a party inteira segue o líder, convidados também.
- **Treino com Bots:** o card do lobby mostra o formato e os controles (com **Voltar**); **Jogar** já abre a partida com o mouse capturado. Você + bots aliados contra um time de bots; **ESC** pausa e **F5** esconde ou mostra a mira (a previsão de onde a bola cai continua).
- **Criar sala privada:** o card do lobby vira a sala (`/room/:código`), com o código para **Copiar** e **Voltar** para sair dela. Seus amigos entram digitando o código no lobby, escolhem o time, o host ajusta o formato e clica em **Iniciar partida** (vagas livres viram bots).
- **Tutorial: como jogar** (abaixo do código da sala): abre o tutorial na quadra (`/tutorial`). Siga o cartão do topo; cada passo feito ganha um check na lista à direita. Errou? O cartão diz o que mudar e a bola vem de novo. Travou num passo? **ESC** → **Pular este passo**. No fim, **Treinar com bots** ou **Voltar ao lobby**. Na primeira entrada no lobby um convite sugere o tutorial, e o navegador lembra da resposta (`volleyio@tutorialSeen`); para ver o convite de novo, apague essa chave do localStorage.
- O botão de **som** ajusta volumes (geral, música, efeitos) ou silencia o jogo; os mesmos controles ficam no menu de pausa.

Para testar com mais de um jogador na mesma máquina, use outra janela anônima (ou outro navegador) com outra conta.

Dica: use **Shift** para correr (Ctrl também funciona, mas Ctrl+W fecha a aba do navegador).

### API REST

| Método   | Rota                           | Descrição                                                                                        |
| -------- | ------------------------------ | ------------------------------------------------------------------------------------------------ |
| `POST`   | `/users`                       | Cadastro (`name`, `email`, `password`) → `{ token, user }`                                       |
| `POST`   | `/auth/login`                  | Login (`email`, `password`) → `{ token, user }`                                                  |
| `POST`   | `/auth/guest`                  | Entra como convidado (`name`) → `{ token, guest }`                                               |
| `GET`    | `/users/me`                    | Perfil do usuário autenticado (Bearer token)                                                     |
| `PATCH`  | `/users/me`                    | Edita nome/e-mail/senha (e-mail e senha exigem `currentPassword`) → novo `{ token, user }`       |
| `POST`   | `/auth/password/forgot`        | Envia o link de recuperação (`email`); sempre responde 202 com a mesma mensagem                  |
| `POST`   | `/auth/password/reset`         | Define a nova senha (`token`, `password`) e encerra todas as sessões                             |
| `GET`    | `/friends`                     | Amigos e pedidos recebidos/enviados                                                              |
| `POST`   | `/friends/requests`            | Pedido por código de amigo (`code`, 6 dígitos); se o outro já tinha pedido, viram amigos na hora |
| `POST`   | `/friends/requests/:id/accept` | Aceita um pedido recebido                                                                        |
| `DELETE` | `/friends/requests/:id`        | Recusa um pedido recebido ou cancela um enviado                                                  |
| `DELETE` | `/friends/:friendId`           | Desfaz a amizade                                                                                 |

As salas Colyseus exigem o mesmo token JWT (verificado em `onAuth`), de conta ou de convidado; o nome do jogador vem do token. As rotas REST de conta (`/users/me`, `/friends`) recusam o token de convidado.
A sala `social` (uma conexão por jogador durante toda a sessão) cuida da presença dos amigos, da party (convites e código), dos convites e da fila da partida rápida (ranqueada e amistosa).

### Docker (API)

A API não depende de Postgres, Redis nem outro serviço de banco ou cache. As contas ficam num arquivo **SQLite** no volume `volleyio-data`, e o Colyseus roda num único processo. O único serviço externo é um **SMTP** para o e-mail de recuperação de senha.

- `docker-compose.yml`: tudo numa máquina, a API e o **Mailpit** (SMTP local que captura os e-mails; caixa de entrada em http://localhost:8025).
- `docker-compose.prod.yml`: **só a API**, para a VM. O e-mail sai pelo provedor SMTP configurado no `.env`.

```bash
cp .env.example .env    # preencha JWT_SECRET, CLIENT_ORIGIN e (em produção) SMTP_*
docker compose up -d --build                              # local: API + Mailpit
docker compose -f docker-compose.prod.yml up -d --build   # VM: só a API
```

- **Na subida:** a imagem aplica as migrações (`prisma migrate deploy`) e inicia o servidor na porta 2567 (REST + WebSocket). A porta do host é `PORT`, e o `/health` serve de healthcheck.
- **HTTPS:** coloque um proxy reverso (Caddy, Nginx) na frente, com upgrade de WebSocket. Gere o frontend com `VITE_SERVER_URL` apontando para esse endereço.
- **Frontend:** é estático (`npm run build --workspace=frontend` gera `frontend/dist`) e pode ficar em qualquer hospedagem estática. Na VM, `npm run deploy` faz tudo em sequência e para no primeiro erro: `npm ci`, build do `shared`, build do frontend com a URL da API de produção (`https://volleyioapi.pedrovidaldev.com.br`) e `rsync` para `/var/www/volleyio`.
- **Backup:** faça backup do volume `volleyio-data`.

### Sons personalizados

Coloque arquivos `.ogg`/`.mp3` em `frontend/public/audio/` com os nomes listados em [`frontend/public/audio/README.md`](./frontend/public/audio/README.md) para substituir qualquer efeito ou a música do lobby.

---

## Scripts Disponíveis

| Comando                                  | Descrição                                                                                     |
| ---------------------------------------- | --------------------------------------------------------------------------------------------- |
| `npm run dev`                            | Inicia backend (Colyseus + API) e frontend (Vite) simultaneamente em modo local               |
| `npm run build`                          | Compila `shared`, `backend` e `frontend`                                                      |
| `npm run deploy`                         | Gera o frontend de produção e publica em `/var/www/volleyio` (pede `sudo`)                    |
| `npm run lint --workspace=frontend`      | Executa o ESLint no frontend                                                                  |
| `npm run typecheck`                      | Valida tipagem TypeScript de todos os workspaces                                              |
| `npm test`                               | Testes (física compartilhada, motor de partida/bots e predição da bola no cliente) com Vitest |
| `npm run db:setup --workspace=backend`   | Aplica as migrações do Prisma e gera o client                                                 |
| `npm run db:migrate --workspace=backend` | Cria uma nova migração a partir do `schema.prisma` (desenvolvimento)                          |
