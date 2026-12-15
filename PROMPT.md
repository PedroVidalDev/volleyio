# Prompt para Claude Code — VolleyIO

> **Instrução obrigatória antes de escrever qualquer código:** leia completamente o arquivo `AGENTS.md` e o `README.md` na raiz deste repositório. Todo o código criado deve seguir rigorosamente os padrões arquiteturais, convenções de pastas (`backend/` modular com TSyringe + Zod + Prisma + Colyseus, `frontend/` Vite + React + TypeScript com `src/pages/` em estrutura fractal — **sem Next.js** — e `shared/` puro) e regras de performance 3D definidos em `AGENTS.md`.

Quero que você projete e implemente um jogo web 3D multiplayer de vôlei em tempo real chamado **VolleyIO**, fortemente inspirado na sensação frenética, manual e responsiva do jogo **Just Volleyball** (Steam).

O foco inicial é **execução e teste 100% local** (não é necessário configurar deploy/Docker agora). Execute o desenvolvimento em fases incrementais testáveis, garantindo que o projeto compile (`tsc --noEmit` / `build` / `lint`) e rode localmente ao final de cada fase.

---

## 1. Stack e Arquitetura (Monorepo Local)

Organize o projeto em um monorepo TypeScript (`npm workspaces`) seguindo `AGENTS.md`:
- **`shared/`**: tipos, constantes de quadra/estamina/4x4, física determinística da bola/jogadores e contratos de mensagens compartilhados entre cliente e servidor (TypeScript puro, sem frameworks).
- **`backend/`**: **Node.js + TypeScript + Colyseus** (`@colyseus/core`, `@colyseus/schema`, `@colyseus/ws-transport`) + **Express** + **TSyringe** (`tsyringe` + `reflect-metadata`) + **Zod** + **Prisma** com **SQLite** local + `bcrypt` e `jsonwebtoken`.
  - Módulos REST organizados por domínio (`auth/`, `user/`) com `controllers/`, `dtos/`, `entities/`, `repositories/`, `routers/`, `services/` e `container.ts`.
  - Salas em tempo real organizadas em `colyseus/` (`rooms/VolleyRoom.ts`, `schemas/VolleyState.ts`, `simulation/MatchEngine.ts`, `simulation/BotAI.ts`).
- **`frontend/`**: **Vite + React + TypeScript + React Router (`src/Routes.tsx`) + React Three Fiber (`@react-three/fiber`) + `@react-three/drei` + Zustand + Tailwind CSS**.
  - **Não usar Next.js.**
  - Páginas em `frontend/src/pages/` (nunca `screens/`), componentes compartilhados em `frontend/src/components/`, engine 3D e áudio em `frontend/src/game/`, seguindo o padrão fractal (`PascalCase` com `index.tsx`, `types.ts`, `consts.ts`, `helpers.ts`, `hooks/`, `components/`).
- Inclua na raiz um comando simples (`npm run dev` com `concurrently`) para subir `backend` + `frontend` juntos no ambiente local.

---

## 2. Gameplay, Formato 4x4, Estamina e Mecânicas (*Just Volleyball*)

O jogo deve ser **frenético, preciso e manual**: onde o jogador mira é para onde a bola vai.

### Formato das Partidas
- **Equipes 4x4** (4 jogadores no Time Azul vs 4 jogadores no Time Laranja/Vermelho).
- Em salas privadas, se houver menos de 8 humanos ao iniciar a partida, as vagas restantes de cada equipe são preenchidas automaticamente por **bots** para manter sempre o 4x4.

### Controles e Ações Obrigatórias
- **Movimentação (`WASD`)**: deslocamento ágil na quadra com aceleração e frenagem responsivas.
- **Corrida / Sprint (`Shift` ou `Ctrl`)**: aumenta a velocidade de deslocamento consumindo estamina continuamente.
- **Mira (Mouse / Crosshair)**: direção do toque baseada na câmera/mira do jogador.
- **Receber / Manchete (`Botão Esquerdo do Mouse` no chão)**: levanta e direciona a bola para cima/frente conforme a mira, absorvendo velocidade de cortes.
- **Peixinho / Dive (`Botão Direito do Mouse` no chão)**: impulso rápido na direção do movimento/mira para salvar bolas distantes, com alto custo de estamina, breve recuperação (recovery frames) e cooldown curto.
- **Pulo (`Espaço`)**: pulo responsivo (tap rápido para pulo padrão; segurar brevemente carrega um pulo mais alto com maior custo de estamina).
- **Pulo Corte / Spike (`Botão Esquerdo do Mouse` no ar)**: golpe forte e agressivo direcionado para baixo/quadra adversária.
- **Pulo Bloqueio / Block (`Botão Direito do Mouse` no ar)**: ativa postura/hitbox elevada de bloqueio próximo à rede para rebater ataques inimigos de volta ao lado adversário.
- **Saque**: ao iniciar cada ponto, o sacador lança e bate na bola (`LMB`) para iniciar o rally.

### Sistema de Barra de Estamina
- Cada jogador possui uma **barra de estamina** (0 a 100) sincronizada e exibida de forma limpa no HUD.
- **Consumo**: correr (sprint), peixinho, pulo/pulo carregado, corte e bloqueio consomem estamina em proporções equilibradas.
- **Regeneração**: regenera automaticamente após um curto delay sem ações intensas (mais rápido parado/andando).
- **Exaustão**: se a estamina chegar a 0, o jogador fica brevemente exausto (sem conseguir correr, dar peixinho ou pular alto até recuperar um mínimo de energia), recompensando bom posicionamento em rallies frenéticos.

### Regras de Vôlei e Leitura Espacial
- Máximo de **3 toques por equipe** (bloqueio não conta como toque) e sem dois toques consecutivos pelo mesmo jogador.
- Detecção de bola dentro/fora das linhas, toque na rede, pontuação por rally e fim de set/partida (ex: 15 pontos para partidas ágeis).
- **Indicador de queda da bola no chão** (círculo/alvo dinâmico projetado no ponto exato onde a bola vai cair + sombra da bola), essencial para leitura espacial rápida em 3D.

---

## 3. Câmera, Personagens e Cenário Único

- **Sem customização de bonecos**: personagens estilizados/low-poly leves e expressivos (cabeça, tronco, braços com poses/animações visuais claras para manchete, peixinho, bloqueio e corte).
- **Diferenciação por equipe**: cada time tem uma cor distinta e de alto contraste (**Time Azul** vs **Time Laranja/Vermelho**).
- **Identificação do jogador local**:
  - Uma **seta flutuante animada acima da cabeça** do próprio jogador indicando claramente quem ele é.
  - **Câmera em terceira pessoa** focada no jogador local (atrás e ligeiramente acima), com acompanhamento suave, controle de mira via Pointer Lock (`ESC` para liberar cursor/menu) e excelente visibilidade da rede e da bola.
- **Mapa único**: crie uma única quadra de vôlei 3D estilizada, limpa e bem iluminada (piso com linhas oficiais, postes, rede translúcida/malha, entorno simples), priorizando contraste da bola e FPS alto.

---

## 4. Lobby estilo Minecraft, Modo de Treino e Salas por Código

- **Lobby com partida 4x4 de bots ao fundo**:
  - Ao abrir o jogo (telas de login/cadastro/lobby), a cena 3D já roda em tela cheia uma **partida 4x4 em tempo real entre bots** na quadra, com câmera cinematográfica orbitando/acompanhando a ação ao fundo.
  - A UI do lobby fica sobreposta com visual limpo e translúcido.
- **Modo de Treino com Bots (Acesso imediato no Lobby)**:
  - Botão dedicado **"Treino com Bots"** no lobby para testar a gameplay localmente sozinho com 1 clique.
  - Inicia imediatamente uma partida **4x4** (você + 3 bots aliados vs 4 bots adversários), com IA funcional para saque, recepção, levantamento, ataque/corte, bloqueio e cobertura de quadra.
  - No menu de pausa (`ESC`), permita resetar a bola/ponto ou reiniciar a partida rapidamente.
- **Salas Privadas com Código de Acesso**:
  - **Criar Sala**: gera um código curto e legível (ex: 6 caracteres alfanuméricos) visível em destaque para o host com botão **Copiar Código**.
  - **Entrar com Código**: amigos digitam/colam o código para entrar antes da partida começar.
  - **Sala de Espera (`WaitingRoom`)**: lista de jogadores conectados nos slots 4x4, opção de trocar de equipe (Time A / Time B), indicação dos slots preenchidos por bots e botão **Iniciar Partida** exclusivo do host.

---

## 5. Conta de Usuário e Perfil Simples

- Cadastro e login simples com **Nome (nickname)**, **E-mail** e **Senha**.
- Persistência local em **SQLite via Prisma** no backend (validação com Zod + hash com `bcrypt` + JWT).
- **Edição de Perfil no Lobby**: clicar no card/botão do próprio perfil no lobby abre um modal permitindo alterar **nome, e-mail e senha**, atualizando a sessão e o token imediatamente.

---

## 6. Performance, Baixa Latência e Netcode (Prioridade Máxima)

Como o jogo é 4x4 e frenético, siga estritamente a Seção 7 de `AGENTS.md`:
- **Servidor Autoritativo no Colyseus**:
  - Loop de simulação física determinística em **60Hz** (`setSimulationInterval`), sincronizando estado via `@colyseus/schema` em alta frequência (20–30Hz) com payloads enxutos.
  - Física customizada leve em `shared/`, evitando overhead pesado no servidor.
- **Responsividade no Cliente**:
  - **Client-side prediction + reconciliação suave** para movimento, estamina e ações do jogador local.
  - **Interpolação suave** para os outros 7 jogadores (humanos ou bots) e para a bola.
- **Zero gargalos no React Three Fiber**:
  - **Nunca** atualize posições/rotações via `useState` do React no loop de jogo.
  - Use `useFrame` manipulando diretamente `ref`s do Three.js e leitura de estado mutável.
  - Reutilize geometrias, materiais e vetores (`THREE.Vector3` pré-alocados fora do `useFrame`) para evitar Garbage Collection e travamentos.
  - HUD (placar, toques, barra de estamina, ping/FPS) desacoplado sem causar re-render da cena 3D.

---

## 7. Áudio (SFX de Gameplay + Música de Lobby)

Implemente um `AudioManager` em `frontend/src/game/audio/` com controles de volume (Master, Música, SFX) e mute:
- **Efeitos sonoros (SFX)** para todas as ações:
  - Recepção/manchete, corte (impacto forte), bloqueio, peixinho (mergulho/deslize), pulo, saque, bola na rede, bola no chão, apito do árbitro, ponto marcado e aviso sutil de estamina esgotada.
- **Música de fundo para o lobby**: trilha leve/animada em loop que pausa ou reduz volume ao entrar em partida.
- **Pronto para rodar sem assets externos**: sintetize todos os SFX e a trilha do lobby via **Web Audio API** como padrão funcional imediato, carregando automaticamente arquivos `.mp3`/`.ogg` de `frontend/public/audio/` caso sejam adicionados depois.

---

## 8. Plano de Execução em Fases

Execute nesta ordem, validando build, tipos, lint e execução local ao final de cada fase:
1. **Setup do Monorepo + `shared/`**: workspaces (`shared/`, `backend/`, `frontend/`), scripts na raiz (`npm run dev`), constantes da quadra/estamina/4x4 e física compartilhada.
2. **Backend (`backend/`)**: Express + TSyringe + Zod + Prisma/SQLite (`auth/` e `user/` com cadastro, login e edição de perfil) + Colyseus (`VolleyRoom`, `VolleyState`, `MatchEngine` 60Hz, `BotAI` 4x4, criação/entrada por código e modo treino).
3. **Core 3D e Gameplay (`frontend/src/game/` e `pages/Match/`)**: quadra única, 8 personagens (cores por equipe), seta acima do jogador local, câmera em terceira pessoa com Pointer Lock, indicador de queda da bola, HUD com barra de estamina e todas as ações (receber, peixinho, pulo, pulo bloqueio, pulo corte, sprint, saque) com client-side prediction.
4. **Lobby estilo Minecraft + Treino + Salas Privadas + Perfil (`frontend/src/pages/`)**: partida 4x4 de bots rodando ao fundo nas telas de menu, `Login/`, `Register/`, `Lobby/` (com modal de edição de perfil e botão **Treino com Bots**), `WaitingRoom/` (código de acesso do host + troca de time + iniciar partida).
5. **Áudio + Otimização Final**: `AudioManager` via Web Audio API (SFX + música do lobby), auditoria de performance/GC no `useFrame` e atualização final do `README.md` com os comandos exatos para rodar localmente.

Comece lendo `AGENTS.md` e `README.md`, estruturando o monorepo e avançando fase por fase.
