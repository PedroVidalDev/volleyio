# VolleyIO — Relatório de Progresso

Documento de passagem entre iterações de desenvolvimento. Plano original: `PROMPT.md`; padrões: `AGENTS.md`.
Todas as fases do plano estão implementadas e commitadas localmente na `main` (nada foi enviado com push).

## Concluído

### 1. Monorepo e `shared/`

- Workspaces `shared/`, `backend/` e `frontend/`; `npm run dev` sobe tudo.
- Física determinística compartilhada (bola, jogador, toques, trajetória) e protocolo de rede.
- Modos de sala: `RoomMode.Training | Private | Showcase | Public | Tutorial` (Public = partida rápida).
- Contratos da sala social em `types/social.ts`: mensagens, `PartyView`, `QueueView` e `MAX_PARTY_SIZE`.
- Mensagens `room:switchTeam` e `room:start`; alfabeto e tamanho do código de sala.

### 2. Backend

- **Contas** (`auth/`, `user/`): Express + TSyringe + Zod + Prisma/SQLite + bcrypt (custo 10) + JWT.
  - Endpoints: `POST /users`, `POST /auth/login`, `GET/PATCH /users/me`.
  - O id do usuário vem só do token (`req.user.sub`).
  - Trocar e-mail ou senha exige a senha atual; toda edição devolve um token novo.
  - `UserEntity.toDto()` nunca expõe o hash.
- **`VolleyRoom`** (Colyseus): `static onAuth` valida o JWT em toda entrada, e o nome do jogador vem do token.
  - **Formatos 2x2, 3x3 e 4x4:** `JoinOptions.teamSize` na criação; o host troca o formato na sala (`room:setTeamSize`) se todos os times couberem. A vitrine é sempre 4x4.
  - **Treino:** 1 humano + bots contra um time de bots, pausável.
  - **Privada:**
    - O código de 6 caracteres é o próprio `roomId` (`joinById`).
    - Fase de espera com times balanceados e troca de time; só o host inicia.
    - Bots completam as vagas e a sala trava ao iniciar.
    - Quem sai no meio da partida vira bot; o host pede revanche ao fim.
  - **Vitrine:** partida só de bots compartilhada (`filterBy(['mode'])` + `joinOrCreate`), reinicia sozinha. Treino e Privada são `setPrivate(true)`.
- `MatchEngine` a 60 Hz e telegraph de corte. Formação, linha de frente, sacador e rodízio vêm de `TEAM_LAYOUTS[teamSize]` (`shared/constants/match.ts`).
- `BotAI` com funções definidas em volta de um humano: o levantador divide as levantadas entre ele (~metade, só quando ele está perto da rede; no fundo ele recebe) e os bots da rede; se ele não alcança mais a bola nem correndo, um bot da rede ataca; bots do fundo nunca atacam; se o humano chega embaixo de uma bola levantada para um bot, o bot cede e cobre. A cobertura fica ~3 m atrás e só salva bola longe dele, e bots mantêm 2,2 m de distância. Em 2x2/3x3 os bots bloqueiam menos e erram mais bola forte, para os rallies não ficarem infinitos.

### 2.1 Recuperação de conta, amigos, party e partida rápida

- **Recuperação por e-mail** (`auth/` + `mail/`):
  - `POST /auth/password/forgot` responde sempre 202, com a mesma mensagem, antes de qualquer trabalho.
  - O token (32 bytes) guarda só o SHA-256, vale 30 min, é de uso único e tem 1 envio por minuto por conta.
  - `POST /auth/password/reset` define a nova senha.
  - O e-mail sai por `nodemailer` via `SMTP_*`; sem `SMTP_HOST`, em dev ele é impresso no console.
- **Versão de sessão:** `User.sessionVersion` vai no JWT (`ver`). Trocar a senha (perfil ou recuperação) incrementa a versão e derruba as outras sessões, no REST e no `onAuth` das salas.
- **Amigos** (`friend/`):
  - Cada usuário tem um `friendCode` único de 6 dígitos; a migração gerou códigos para as contas existentes.
  - Pedidos por código; um pedido recíproco vira amizade na hora.
  - Aceitar, recusar ou cancelar e remover.
  - `FriendEvents` avisa a sala social.
- **`SocialRoom`** (sala `social`, uma conexão por jogador):
  - Presença dos amigos online. Uma aba nova assume a sessão da antiga (código 4001).
  - Party de até 4, com convites que expiram em 60 s, expulsão e troca de líder.
  - O líder leva a party para a sala privada que criar.
  - Fila da partida rápida.
  - As regras puras ficam em `colyseus/social/PartyManager.ts` e `Matchmaker.ts`, com testes.
- **Partida rápida:**
  - O `Matchmaker` junta grupos (solo ou party) por formato, mais antigos primeiro; uma party fica sempre no mesmo time.
  - Inicia cheia na hora. Com humanos dos dois lados, inicia com bots após 20 s; sozinho, após 60 s.
  - A sala `public` aceita só os jogadores esperados, no time definido. Ela começa quando todos entram (ou após 12 s, com bots) e não tem revanche.
  - O estado da sala agora é preenchido na criação. Antes o `tick` indefinido virava NaN no relógio do cliente e quebrava os sons.

### 2.2 Ranqueada (PDL)

- **Regras em `shared/`** (`constants/rank.ts`, `types/rank.ts`, `rank/rank.ts`, com testes):
  - elos Ferro, Prata e Ouro, divisões 1 a 3 e 100 PDL por divisão;
  - o jogador guarda um total de 0 a 900 pontos: `rankFromPoints` dá elo, divisão e PDL; Ouro 3 enche até 100 e para, e Ferro 1 não cai abaixo de 0;
  - `RankResult`, validado no cliente por `isRankResult`, chega pela mensagem `rank:result`.
- **Estatísticas por jogador** (`colyseus/simulation/MatchStats.ts`, com testes):
  - o motor agora avisa se um toque foi saque e quem errou nas faltas sem rally (dois toques, quatro toques, saque errado);
  - no fim de cada ponto os toques do rally são creditados: ace, corte que pontuou (e a assistência de quem levantou), ponto de bloqueio, toque de bloqueio, recepção, defesa e erro.
- **Módulo `rank/`** (repositório Prisma, serviço e entidade, com testes):
  - coluna `User.rankPoints` (migração `rank_points`);
  - `MatchPerformance`: nota por ponto jogado comparada à média do formato, de -1 a 1. Média e desvio foram medidos em partidas completas só de bots (o 4x4 divide mais a bola, então rende menos por ponto);
  - PDL: 20 ± round(10 × nota), aplicado numa transação dentro dos limites da escada.
- **`VolleyRoom`** (só `public`): grava uma vez, no fim da partida, o resultado de cada humano que jogou até o fim e manda `rank:result` para ele. Quem sai no meio perde 30 (o bot que assume não ganha nada).
- `rankPoints` vai em `GET /users/me` e na lista de amigos.

### 2.3 Convidados, party por código e fila amistosa

- **Sessão de convidado** (`auth/`):
  - `POST /auth/guest` com `{ name }` (mesmas regras do nickname) devolve `{ token, guest }`. Nada é gravado: o JWT (1 dia) leva um id `guest-<uuid>`, o nome e `guest: true`.
  - Qualquer nome vale, até o de uma conta ou o de outro convidado: a etiqueta "Convidado" mostra quem não tem conta.
  - `AuthService.verifyPlayer` aceita conta ou convidado e devolve `PlayerIdentity { id, name, guest }` (`auth/types.ts`), usado no `onAuth` das salas. `verifySession` continua só para contas, então `/users/me` e `/friends` recusam convidados (401).
- **Salas:**
  - Convidados jogam todos os modos: treino, partida rápida e sala privada (criam e entram pelo código, e seguem o líder da party para dentro dela). Sala privada nunca vale PDL, então nada muda nela.
  - `VolleyState.ranked`: a sala `public` recebe do matchmaker se é ranqueada (`expectPlayers(seats, ranked)`). Só uma partida ranqueada registra PDL e a penalidade de abandono; numa amistosa ninguém ganha nem perde.
- **Party por código** (`PartyManager`):
  - Toda party tem um código (mesmo formato das salas). `create` abre uma party de um só, que fica aberta enquanto o líder espera (`keepWhenAlone`); parties criadas por convite continuam se desfazendo quando sobra uma pessoa sem convites pendentes.
  - `joinByCode` tira o jogador da party antiga e responde um convite pendente para a mesma party. Quem o líder remove não volta pelo código.
  - Mensagens `party:create` e `party:join`; `PartyView` tem `code`, e cada membro tem `guest`.
- **Fila amistosa** (`Matchmaker`): cada formato tem uma fila ranqueada e uma amistosa, que nunca se misturam. Um grupo com convidado (sozinho ou na party) vai para a amistosa. Entrar numa party pelo código para a busca das duas parties (a nova pode ter virado amistosa), e os membros recebem um aviso quando um convidado deixa a party amistosa.
- **Bots quando ninguém mais pode entrar** (todas as filas):
  - `PlayerActivity` (`colyseus/social/`, singleton registrado em `colyseus/container.ts`) sabe quem está dentro de uma sala de partida (treino, privada ou rápida). A `VolleyRoom` avisa ao sentar o jogador e ao sair. Como o Colyseus chama `onLeave` mesmo quando `onJoin` falha, a sala só libera quem ela de fato sentou.
  - A cada segundo a `SocialRoom` conta os jogadores livres de cada fila: online, sem buscar e fora de partida, pela composição da party.
  - Sem ninguém livre para a fila, a busca começa com bots após `NOBODY_LEFT_AFTER_MS` (5 s). Os grupos que sobraram por não caber também viram partidas com bots. Com alguém livre, valem os tempos de antes (20 s com gente dos dois lados, 60 s sozinho).

### 2.4 Tutorial na quadra

- **Contrato em `shared/`:** `RoomMode.Tutorial`, `TutorialStep` (andar, correr, pular, saque, recepção, peixinho, levantamento, bloqueio, corte), `TutorialMiss` (por que a última tentativa não valeu), a mensagem `tutorial:skip` e `TUTORIAL_SET_ZONE_DEPTH`. O estado da sala ganhou `tutorialStep`, `tutorialStepDone` e `tutorialMiss`.
- **`MatchEngine` em modo exercício (`drills`):** quem roda o exercício controla a jogada com `holdPlay` (bola parada no chão), `startServe` (um jogador saca do seu lugar, sem mexer nos outros) e `launchBall` (bola em voo, como se um time já tivesse tocado N vezes; recalcula a trajetória prevista para os bots). Ponto encerra a jogada, mas não soma placar, não roda o time e nenhum rally começa sozinho. Fora do modo exercício nada muda.
- **`TutorialDirector`** (`colyseus/simulation/`, com testes): um humano (time azul) sozinho na quadra e um atacante laranja no banco. Cada passo monta a sua situação e confere o movimento pelo próprio motor, no servidor:
  - andar 4 m, correr 1 s em velocidade de corrida, pular alto (pulo carregado de 1,1 m ou mais; um pulo fraco avisa para segurar mais);
  - saque que vira ponto; recepção de um saque que cai perto de você (manchete ou peixinho valem);
  - peixinho numa bola baixa que cai 4 m ao lado (manchete não vale);
  - levantamento (tecla E) de um passe vindo do fundo, mirado na faixa junto à rede do seu lado;
  - bloqueio: o atacante sai do banco, recebe um levantamento e corta de verdade (`BotAI`); vale o toque de bloqueio;
  - corte de um levantamento na rede, como terceiro toque.
    Acertou: o passo fica feito e o próximo começa 1,8 s depois. Errou: `tutorialMiss` diz o motivo (bola caiu, toque errado, levantamento longe da rede, saque que não valeu) e a bola vem de novo. Erro do próprio atacante só repete. `skip()` dá o passo como feito.
- **`VolleyRoom`:** modo `tutorial` com um cliente só, privado e pausável como o treino; formato 2x2 (as duas vagas são de rede, então o atacante ataca). Repassa toques e pontos ao diretor e sincroniza o progresso a cada tick.

### 3. Frontend

- **Tutorial na quadra:**
  - Rota `/tutorial` (página `Match` no modo `tutorial`, sala criada por `createTutorialRoom` e deixada ao sair, como no treino).
  - HUD do tutorial (`Hud/components/TutorialGuide`), no lugar do placar e dos avisos da partida: cartão no topo com o passo, o objetivo, as teclas (`Kbd`) e a dica do último erro; ao acertar vira "Boa! … concluído". À direita, a lista dos 9 passos, que ganha um check a cada passo feito.
  - Faixa amarela na quadra (`game/scene/TutorialSetZone`) durante o levantamento, mostrando onde mirar.
  - Menu de pausa com **Pular este passo**. Ao terminar, `TutorialDoneOverlay` leva ao **Treino com bots** ou ao lobby.
  - Lobby: **Tutorial: como jogar** abre a rota direto, com o mouse já capturado. Na primeira visita, `TutorialInvite` sugere o tutorial (**Começar tutorial** / **Agora não**). Dentro de uma sala privada o convite só aponta para o menu, porque começar sairia da sala. `TutorialContext` expõe `inviteOpen` e `dismissInvite`, que grava `volleyio@tutorialSeen` (`storage/tutorial.ts`).
  - O tutorial em modal (`TutorialModal`, com lições em abas) e o `size` do `Modal` saíram: o tutorial agora é jogado.
- **Convidados:**
  - Página `Guest/` (`/guest`, dentro do `AuthShell`): nome, o que o convidado pode jogar e o que só conta tem. O login ganhou o botão "Entrar como convidado".
  - `AuthContext` tem `guest` ao lado de `user` (um dos dois é nulo) e `loginAsGuest`. O token de convidado fica no mesmo `volleyio@token`. Ao abrir o jogo, `decodeGuest` (`storage/authToken.ts`) lê o token sem chamar o servidor, já que as salas verificam o token. O nome é decodificado como UTF-8, para acentos funcionarem, e um token vencido cai no fluxo normal de sessão inválida.
  - Lobby do convidado: chip "Convidado · sem conta" no lugar do perfil, sem elo. O card mostra a sala privada como para uma conta e, abaixo, "Lista de amigos e elo com PDL são para quem tem conta" com **Criar conta**, que encerra a sessão de convidado e abre o cadastro. O painel da direita (`GuestPanel`) traz a party.
  - `PartyPanel` (contas e convidados): fora de party, campo "Código da party" e **Criar party**. Na party, o card mostra o código com Copiar, a etiqueta "Convidado" e, se houver convidado, "Party com convidado: a partida rápida é amistosa e ninguém ganha nem perde PDL".
  - Partida rápida: o card diz "Ranqueada · … · vale PDL" ou "Amistosa · … · sem PDL", e a busca diz "Buscando 4x4 amistosa…". Uma conta em party com convidado vê um aviso âmbar antes de buscar.
  - Partida: `matchStakes(mode, ranked)` (`'ranked' | 'friendly' | 'none'`) alimenta a etiqueta no canto do HUD ("Ranqueada · vale PDL" / "Amistosa · sem PDL"), a nota no menu (ranqueada: sair custa 30) e o fim da partida (amistosa: "ninguém ganhou nem perdeu PDL"). `ranked` é nulo no HUD até o estado chegar, para não piscar o rótulo errado.
- **Contas:**
  - `services/` (cliente HTTP com Bearer, auth, user) e `storage/authToken.ts` (`volleyio@token`).
  - `AuthContext`, `AuthGuard` e páginas `Login/` e `Register/`.
  - `AuthShell/`: rota de layout das páginas de conta (login, cadastro, esqueci a senha, nova senha). Em telas `lg+`, a partida de bots ao vivo fica à esquerda com o texto de apresentação embaixo, e o formulário à direita; a prévia continua montada ao trocar de página e nem é carregada em telas estreitas.
  - A vitrine aceita espectadores deslogados (só ela: o `onJoin` recusa quem não tem sessão em qualquer outro modo) e tem no máximo 4 salas abertas, para ninguém criar partidas de bots sem limite.
  - `ProfileModal`, aberto pelo card de perfil no lobby.
- **Salas:**
  - `colyseus/client.ts` cobre criar treino ou privada, entrar por código, vitrine e mensagens de erro amigáveis.
  - `colyseus/roomSession.ts` mantém a sala privada entre o card da sala e a partida; ela é deixada quando o lobby sai de `/room/:code` (Voltar ou o voltar do navegador) ou pelo botão "Sair".
  - Sala privada como etapa do card do lobby (`Lobby/components/RoomPanel`, rota `/room/:code` renderizando o mesmo `Lobby`, que fica montado): Voltar, código grande, Copiar, formato (só o host muda), slots do formato, trocar time, Iniciar (host).
  - Treino também é etapa do card (`TrainingPanel`: formato, controles, Jogar). O clique em Jogar segue para `/training` com `AUTO_START_STATE`, e a partida captura o mouse na hora; se o navegador recusar, o menu "Pronto?" aparece como antes.
  - `Match` (`/training` e `/room/:code/play`) com variações de menu por modo.
- **Lobby:** partida de bots ao vivo ao fundo (`game/showcase/ShowcaseView`: `MatchRuntime` em modo espectador + `CinematicCamera` orbitando). O menu é uma coluna compacta com seletor de formato, e a cena 3D é carregada sob demanda. A mesma vista fica no login; treino e sala privada substituem o card de modos (com Voltar), sem trocar de tela.
  - **Partida rápida**, com status da busca ao vivo e o botão Cancelar.
  - Painel **Amigos** (desktop, `lg+`): código com Copiar, adicionar por código, pedidos recebidos e enviados, online/offline, Convidar e remover em dois cliques.
  - Card da **party**, com coroa no líder, remover membro e sair.
  - Avisos de convite e mensagens do servidor no topo da tela.
- **Social:** `colyseus/social.ts` mantém a conexão por toda a sessão (reconecta sozinho; fecha no logout) e grava no store zustand `colyseus/socialStore.ts`. O lobby segue o destino recebido (partida encontrada ou sala do líder) se ele tiver menos de 10 s.
- **Páginas novas:** `ForgotPassword/` e `ResetPassword/`, mais o link "Esqueci minha senha" no login. `Match` ganhou o modo `public` (`/quick/:code`).
- **Estádio** (`game/scene/stadium/`), no lugar das árvores e arquibancadas low-poly:
  - Arquibancada em anel com cantos arredondados (`ExtrudeGeometry` com bevel e normais suavizadas, um único mesh com cores por vértice), azul/laranja por lado e amarela na rede.
  - Torcida instanciada (~1.300 torcedores) animada no shader: pulo e "ola", sem atualizar matrizes por frame.
  - Placas de LED rolando, torres de refletores, sol no céu, nuvens lisas e colinas ao fundo.
- **Bonecos** (`game/entities/rigAssets.ts`): detalhes pintados por cor de vértice nas peças que já existiam, sem peças novas:
  - camisa com painéis laterais, gola e número nas costas e no peito; manga com punho; short com listra lateral; munhequeira; joelheira, meia listrada e sola na cor do time;
  - nariz, sobrancelhas e 6 estilos de cabelo (cachos e faixa novos).
  - Geometrias por time, pele, cabelo e número, criadas sob demanda e compartilhadas. Camisa, short, canela, braços e cabelo usam um único material toon com brilho de contorno (rim light); o emblema separado saiu do torso. Resultado no treino 4x4: 360 → 352 draw calls, mesmo tempo de quadro.
  - As bordas das pinturas seguem as arestas da malha (sem serrilhado).
- **Comemoração de ponto** (`runtime.celebration`, mutável, sem re-render):
  - o time que pontuou pula com os braços para cima e rosto feliz; o outro fica desanimado (curvado ou com as mãos nos joelhos, balançando a cabeça) e com rosto triste. As expressões trocam a geometria do rosto, sem draw call extra;
  - chuva de confete na cor do time sobre a quadra dele (`game/effects/Confetti.tsx`: um `InstancedMesh`, invisível entre pontos);
  - no HUD, o placar que mudou "pula" e a faixa do ponto entra comemorando (ponto seu) ou caindo e balançando (ponto do adversário);
  - começa no quadro em que a bola toca o chão na tela: o tempo da comemoração segue a linha do tempo da bola (não o relógio), e o apito e o jingle do ponto esperam o mesmo instante. O vencedor segue comemorando no fim da partida.
- **Relógio do servidor no cliente** (`ServerClock`): quando a página trava (cena montando ao abrir o treino), a primeira mensagem chega atrasada e o resto da fila chega de uma vez. Antes o relógio levava ~25 s para alcançar o servidor, com o mundo (bola e bots) desenhado mais de 1 s atrasado; agora uma diferença acima de 250 ms é corrigida na hora (teste em `ServerClock.test.ts`).
- **UI:** cartões brancos sólidos (`.card-panel`, a quadra atrás não tinge mais o cartão), fundo de arena noturna (`.arena-background`) nas telas sem 3D, campos preenchidos com `mist` (visíveis sobre cartões brancos), botão principal e card "Partida rápida" em azul profundo com texto branco (texto sobre amarelo cansava a leitura; o amarelo ficou só em detalhes), botões desabilitados em cinza neutro com texto legível, HUD escuro translúcido (`.hud-panel`), Inter no texto e Fredoka nos títulos, ícones `lucide-react`, animações curtas de entrada (respeitam `prefers-reduced-motion`). Componentes novos: `Logo`, `SegmentedControl`; `Button` ganhou `size`.
- **Áudio** (`game/audio/`): `AudioManager` com SFX procedurais e música do lobby.
  - SFX: manchete, corte, bloqueio, defesa, peixinho, pulo, saque, rede, chão, apitos, jingles de ponto, vitória/derrota e estamina.
  - Override por arquivo em `public/audio/<nome>.ogg|.mp3`.
  - Volumes Geral, Música e Efeitos, mais mudo, em `AudioSettingsContext` (persistido), editáveis no lobby (botão de som) e no menu de pausa.
  - O navegador só libera som depois do primeiro clique ou tecla na página. O destravamento tenta em qualquer interação (clique, toque, tecla) até o áudio tocar de fato, e o lobby mostra "Clique em qualquer lugar para ligar o som" enquanto isso.
- O roster de jogadores agora pertence a cada `MatchRuntime` (store zustand vanilla), não mais ao HUD global.
- **Ranqueada:**
  - `components/RankBadge` (escudo SVG: Ferro rebitado, Prata com asas, Ouro com asas e coroa; a divisão em algarismo romano) e `components/RankBar`;
  - lobby: chip do elo no topo (`Lobby/components/RankChip`), recarregado ao voltar de uma partida (`refreshUser` no `AuthContext`), e o elo de cada amigo na lista. O card da partida rápida avisa que ela vale PDL;
  - fim da partida rápida (`MatchOverOverlay/components/RankResultPanel`): PDL ganho ou perdido com a explicação ("Vitória +20 · Boa atuação +4"), barra e contador correndo (o contador escreve direto no DOM a cada quadro, sem re-render) e as estatísticas do jogador;
  - mudança de divisão (`RankChangeStage`, em portal no `body`): promoção com raios dourados girando, o emblema antigo estourando, o novo pousando com brilho e faíscas; rebaixamento com a tela escurecendo, cinzas caindo, o emblema tremendo, perdendo a cor, rachando e caindo, e o novo surgindo apagado sob "REBAIXADO". Fecha sozinha ou com um clique;
  - sons `rankUp` (fanfarra) e `rankDown` (sino fúnebre tocando três vezes, cada vez mais grave), sincronizados com as cenas. O ruído procedural agora repete o buffer em sons longos.

### Gameplay: quadra maior, força por carga e rally mais rápido

- **Quadra 10 × 20 m** (cerca de 11% maior; depois 11 × 22 m, ver "Quadra 11 × 22 m"): rede, zona livre, formações 2x2/3x3/4x4, ponto de saque, alvos dos bots e posições do tutorial acompanham. A arquibancada e a órbita da câmera do lobby abriram para a câmera em terceira pessoa continuar livre.
- **Segura e solta** (`shared/physics/player.ts`): Espaço, E e o clique esquerdo no ar carregam enquanto seguros e agem ao soltar. `PlayerSim` ganhou `charge`, `chargeTime` e `power`; o pulo vai de 0,75 m a 2,2 m (carga cheia em 0,45 s), o corte de 12 a 26 m/s (0,4 s; saque viagem de 12 a 21 m/s) e o levantamento (0,7 s), que com a carga sai mais baixo e rápido (ver "Levantamento: toque alto, carga rápida"). A força cresce em linha reta com a carga: cada nível é proporcionalmente mais forte, sem salto só nos 100%. O custo de estamina cresce com a força, e exausto a carga para em 25%. O impulso de "segurar para subir mais" saiu.
- **Levantamento de verdade:** toque `HitKind.Set` (tecla E, `Buttons.SetHeld`), com zona acima da cabeça e pose própria; a manchete continua no clique esquerdo. Novos botões: `PrimaryHeld` e `SetHeld`; `JumpPressed` saiu. O input do navegador segura cada toque rápido por ao menos um tick, então um toque curto ainda carrega e dispara.
- **Força pesa na defesa** (`shared/physics/hits.ts`): a bola guarda a força do último corte ou saque viagem (`force`). Corte com 75% ou mais passa pela borda das mãos do bloqueio, mais lento e desviado. Manchete, peixinho ou levantamento de bola forte com menos de 60% de estamina sai torto e longo, para o lado do braço em que a bola bateu; descansado, o passe sai limpo.
- **Saque viagem forte passa a rede** (`deepenServeOverNet`): batido de 11 m atrás da rede, um saque reto e forte mirado curto batia na fita (cerca de 60% dos alvos com carga cheia). Agora ele cai mais fundo na linha da mira, o mais perto dela que passa a rede, como a manchete já fazia. O corte não mudou: pulo baixo ainda manda a bola na rede. `driveHeightAtNet` foi para o `shared`, e os bots usam a mesma conta.
- **Bloqueio de verdade** (`hitZoneOverlap`, `applyHit`):
  - o servidor confere a bola 60 vezes por segundo, e um corte anda até 0,65 m entre duas conferências. Como a profundidade entrava na conta, o primeiro instante da bola dentro das mãos quase sempre parecia raspão, e o bloqueio que devolve a bola quase nunca saía (cerca de 4% dos bloqueios perfeitos). Corte com 75% ou mais passava até pelo bloqueio perfeito;
  - agora a profundidade só decide se o bloqueador alcança a bola. A bola no meio das mãos (bem posicionado, na altura certa e na hora certa) vai direto para o chão do atacante, mesmo contra corte de 100%. Na borda das mãos ela sobe para dentro da quadra de quem bloqueou, ou passa se o corte tiver 75% ou mais;
  - abaixo das mãos, braços e corpo também tocam: quem pula alto demais faz a bola subir em vez de deixá-la atravessar o corpo;
  - a bola que sobe vai mais fundo, de 5 a 7 m da rede (antes, de 3,5 a 4,8 m), e mais longe quanto mais forte o corte (`SOFT_BLOCK_SPEED_KEPT`);
  - partidas só de bots (4 rodadas de 10 min por formato): bloqueios que devolvem a bola de 6 para 65, bolas que sobem de 332 para 327, mesmo tamanho de rally (9,8 toques por ponto).
- **Rally frenético:** `pace` multiplica o tempo da bola; cada toque depois do saque soma 3% (até 1,5×; depois 1%, até 1,15×, ver "Rally jogável, nomes em quadra e saque só recebido") e cada jogada recomeça em 1. `pace` e `force` vão no estado da bola, e o cliente prevê os mesmos caminhos e toques.
- **Bots:** carregam o pulo e soltam na hora da decolagem, seguram o corte no ar o bastante para a força escolhida (mais fraca quando cansados), levantam o segundo toque com E e sobem para o bloqueio com pulo carregado. O bloqueio dos bots decola sempre na mesma velocidade (cerca de 1,65 m), porque o tempo dele foi ajustado para essa altura: com o pulo de 2,2 m, os bots bloqueavam 25% menos.
- **Bots, segunda rodada:**
  - **força do corte:** o bot só carrega o corte no ar, mas decolava 0,3 s antes do contato, e o corte cheio pede até 0,43 s. Os cortes saíam com 30% a 50% em vez dos 45% a 95% sorteados, e nenhum passava pelo bloqueio. Agora o atacante decola para bater no alto do pulo (`spikeJumpLead`), ou na descida quando a bola não sobe tanto, e esquece a bola do corte anterior ao começar a carregar (soltava o clique na hora quando a bola já estava ao alcance). Em 4 rodadas de 10 min por formato, cortes de 40% a 90%, e 63 passaram pelo bloqueio;
  - **levantamento alto:** os bots levantavam sempre a 5,4 m, rápido demais para reagir quando o rally acelera. Agora levantam alto (um toque de E, cerca de 7 m, depois 8 m), inclusive para o humano. Levantamento rápido (E segurado a 80%) só para um bot atacante a até 2 m do levantador, e em 30% dessas vezes: cerca de 3% dos levantamentos;
  - **bola do próprio bloqueio:** é recebida como uma defesa, pela linha de trás, e quem bloqueou nunca vai atrás dela (antes, quem estivesse mais perto ia, quase sempre o bloqueador);
  - com cortes fortes de verdade, os rallies entre bots ficaram mais curtos: de 8 a 12 para 7 a 10 toques por ponto.
- **Anel de força** (`game/effects/ChargeRing.tsx`): só no seu jogador, de frente para a câmera, enche de amarelo a vermelho, pulsa quando cheio e some ao soltar. Lê a carga prevista localmente, sem custo de rede.
- **Correções:**
  - quando os inputs de um cliente atrasam, o servidor simulava o jogador parado, o que soltava os botões e disparava a carga sozinho; agora o servidor mantém os botões de carga do último input;
  - um jogador recém-sentado podia chegar ao cliente sem posição (o patch saía antes da primeira sincronização do motor). A velocidade de animação virava NaN para sempre e o boneco sumia (visto no tutorial). `createPlayerState` agora já preenche posição, direção, ação e estamina.
- Controles (lobby e pausa) e textos do tutorial explicam a carga; o passo de pular pede pulo carregado e o de levantamento exige a tecla E.
- **Validação:** shared 27 testes (novos: pulo pela carga, custo e limite de exausto, corte que carrega no ar, levantamento com E, corte mais forte, levantamento mais alto, ritmo do rally, passe torto de quem está cansado, saque viagem forte mirado curto passa a rede; bloqueio perfeito devolve até corte de 100%, borda das mãos vencida por corte forte e subindo a bola de corte fraco, bloqueio alto demais sobe a bola pelo corpo, corte mais forte sobe mais fundo); backend typecheck + build + 66 testes (novos: lacuna de inputs não dispara carga; pulo fraco no tutorial; levantamento só com E; um bot no lugar do jogador levanta com E; estado de jogador novo já com posição; bots cortam forte e levantam alto, com aleatoriedade fixa; o bot que bloqueou deixa a bola para o colega mesmo sendo o mais perto); frontend typecheck + lint + 20 testes + build. Partidas só de bots (10 min por formato): de 13 a 31 toques por ponto para 8 a 12, rally mais longo de 52 a 96 toques para 23 a 40; com o topo da força mais alto, mais pontos terminam em corte que cai dentro (de 72 para 84 nos três formatos). Saque viagem com carga cheia mirado de 3 a 9,5 m: de 60% na rede para 0%. No navegador: andar, correr e pulo carregado (segurar e soltar Espaço) marcam no tutorial; o anel aparece ao lado do jogador e enche ao segurar Espaço e E; no passo do levantamento o boneco aparece e a dica certa surge quando a bola cai. Sem erros no console.

### Levantamento: toque alto, carga rápida

- A carga do E inverteu: um toque é o levantamento comum, uma parábola alta (pico de 7 m, depois 8 m, `SET_APEX_HIGH`) que cai no ponto mirado. Quanto mais tempo segura, mais baixo o pico (até 3,4 m, `SET_APEX_FAST`) e mais alto a bola cruza o ponto mirado (até 3 m, `SET_FAST_PASS_HEIGHT`, a altura do corte). Carga cheia: a bola sai quase reta, chega à mira em menos da metade do tempo e passa direto pelas mãos do atacante; se ninguém corta, ela segue e cai bem depois.
- `applyLob` ganhou a altura de chegada (`arrivalY`, o chão nos outros toques) e `setApex(power)` foi para o `shared`. Exausto, a carga para em 25%: cansado, só sai levantamento alto.
- Bots: levantamento alto é um toque (`HIGH_SET_POWER = 0`), e o rápido para o atacante ao lado do levantador segura E a 80% (`QUICK_SET_POWER`).
- Controles e tutorial explicam o toque e a carga.
- Validação: shared 28 testes (novos: toque é parábola alta que cai na mira; carga cheia voa baixo e cruza a mira a 3 m em menos de 45% do tempo); backend 66; frontend typecheck + lint + 20 testes.

### Quadra 11 × 22 m

- Mais 10% (de 10 × 20 m): linha de ataque a 3,6 m, rede com 12 m, zona livre de 22 × 34 m e formações, ponto de saque (1,2 m atrás da linha de fundo), alvos e posições de ataque dos bots e banco do tutorial acompanham. O saque alcança até 25 m (era 22), para chegar à linha de fundo. A arquibancada, a órbita da câmera do lobby e a área de sombra abriram 1 m.
- Validação: shared 28, backend 66 e frontend 20 testes; typecheck e lint. Partidas só de bots (5 rodadas de 10 min por formato), antes → depois, já com o levantamento novo: toques por ponto 7,8/8,4/7,6 → 7,5/8,1/7,4 (2x2/3x3/4x4), cortes que viram ponto 133/147/157 → 135/140/156, bolas fora 67/47/52 → 72/49/37. No navegador: lobby, treino 2x2 e 4x4 com a câmera girando até o fundo, sem bater na arquibancada; sem erros no console.

### Levantamento mais alto, câmera mais afastada e recepção com o humano

- **Levantamento alto:** o toque de E sobe até 8 m (era 7 m, `SET_APEX_HIGH`), para dar mais tempo ao atacante. A carga continua igual: quanto mais segura, mais baixa e rápida.
- **Câmera:** a câmera em terceira pessoa fica a 6,5 m do jogador (era 5,4 m, `CAMERA_DISTANCE` em `game/camera/cameraRig.ts`), para enxergar melhor as bolas altas. A mira continua sendo o centro da tela.
- **Recepção com o humano** (`BotAI`):
  - no 3x3 e no 4x4, quem está na rede não tinha prioridade na recepção, então uma bola sacada mais perto de você do que do bot de trás ia para o bot, que cruzava na sua frente. Agora a recepção é sua sempre que a bola vem mais perto de você do que do bot e você alcança andando; atrás da linha, você continua ganhando também os empates de até 1 m;
  - se você chega primeiro numa bola que já era de um bot (a menos de 1,6 m e mais perto que ele), ele cede e passa a cobrir, como já acontecia com a bola levantada para o ataque (`yieldToHuman`);
  - o bot que cobre a sua recepção ficava 1,6 m atrás do contato, ou seja, colado em você (cerca de 1,15 m), e cruzava o seu caminho para chegar lá. Agora ele fica a pelo menos 1,7 m de você e, se você está no caminho, dá a volta (`giveRoom`).
- Validação: shared 28, backend 66 e frontend 20 testes; typecheck, lint e build. Simulação de saque com um humano roteirizado que vai em toda bola mais perto dele (200 saques por formato, errando 30–40% de propósito):
  - bola mais perto do humano que ia para um bot: no 4x4, 100 de 101 antes, nenhuma agora; no 3x3, 44 de 59 antes, nenhuma agora;
  - bot a menos de 1,2 m do humano durante a recepção: 2x2 de 77% para 4%, 4x4 de 99% para 1%;
  - bola que o humano erra e o bot de cobertura salva: cerca de 95% antes, cerca de 90% agora (a 2 m de distância caía para 76% a 82%, por isso 1,7 m).
- Partidas só de bots (5 rodadas de 10 min) com o levantamento de 8 m: 2x2 e 3x3 iguais (7,7 e 8,4 toques por ponto), 4x4 de 7,4 para cerca de 7,0 (média de 4 rodadas); cortes que viram ponto no mesmo nível.

### Recepção pelo caminho da bola e bloqueio de quem está na frente

- **Recepção** (`BotAI`): a recepção era de quem estava mais perto do ponto em que a bola desce a 1,15 m, onde um bot faria a manchete. Um jogador de verdade recebe onde a bola passa na altura do peito, às vezes 1 a 2 m antes desse ponto, e aí a bola ia para o bot, ou passava para ele no meio da jogada, porque você "estava longe" do ponto.
  - Agora vale onde a bola passa na altura de recepção (0,3 a 2,3 m, o alcance da manchete) do seu lado: a bola é sua se vem direto em você (passa a menos de 0,8 m) ou passa mais perto de você do que do bot, e você chega andando (`ownsReception`, `pathDistance`, `canReachPath`). Atrás da linha você ainda ganha os empates de até 1 m.
  - A mesma regra vale durante a jogada: se o bot foi escolhido no saque e você chega mais perto do caminho da bola, ele cede na hora. O bot só assume a bola que era sua quando ela não passa mais em nenhum ponto que você alcance.
  - Fora da recepção, o bot só cede a bola levantada para o ataque (no último commit cedia qualquer bola, o que poderia tirar o levantamento do bot por você só passar perto).
  - O bot de cobertura só salva a bola que já passou de você (se afastando, 0,5 m além) e caiu abaixo de 0,85 m; antes podia tocar numa bola baixa que você ainda ia jogar.
- **Bloqueio:** sobe quem está de frente para o atacante naquela rotação (o lugar da formação mais perto do ataque), com 90% de chance em todos os formatos. No 2x2 a chance era 20%, porque um bloqueador deixava meia quadra vazia. Se quem está de frente é você, nenhum bot bloqueia: antes o outro bot da rede atravessava para bloquear na sua frente.
- Validação: shared 28, backend 69 (novos: o bot que cobre sua recepção fica a mais de 1,6 m; no 2x2 o bot de frente para o atacante bloqueia; nenhum bot atravessa para bloquear na frente do humano; os dois últimos falham no código anterior, e o primeiro no de antes do último commit) e frontend 20 testes; typecheck, lint e build.
  - Simulação de saque com um humano que recebe onde a bola passa no peito, com até 0,6 m de imprecisão (cerca de 200 saques por formato, 2x2/3x3/4x4): a bola que vinha nele ia para um bot na decisão em 1/24/5 de 180/118/98 casos, agora em 2/0/5 de 178/109/101 (bolas no meio, entre ele e o bot de trás; o bot cede quando ele chega). O bot tomando a bola dele no meio da jogada caiu de 14/8/7 para 0/0/0, e ele dá o primeiro toque em 176/109/99.
  - Humano que erra 40% de propósito: o bot de cobertura salva 88% a 94% das bolas (exigindo que a bola passe 1 m além do humano, caía para 13% a 43%).
  - Bloqueio, com o bot de frente para o atacante: subiu em 17% a 36% dos ataques no 2x2 e cerca de 85% no 3x3/4x4, agora cerca de 90% em todos; na frente do humano, de 9 em 9 ataques com bot atravessando para 0.
  - Partidas só de bots (5 rodadas de 10 min, duas medições): 2x2 com 7,7 a 8,0 toques por ponto (era 7,7), cortes que viram ponto 117 a 129 (eram 135) e bolas fora 51 a 52 (eram 73); 3x3 (8,1) e 4x4 (7,0) no mesmo nível.

### Rally jogável, nomes em quadra e saque só recebido

- **Ritmo do rally** (`shared/src/constants/physics.ts`): cada toque soma 1% até 1,15× (era 3% até 1,5×).
  - No teto antigo, um corte a 60% caía em 267 ms e um passe em 1,27 s; no novo, 350 ms e 1,67 s (no ritmo normal, 400 ms e 1,92 s).
  - Partidas só de bots (uma rodada de 40 min por formato): rallies que passavam de 1,3× eram 16% a 21%, agora nenhum. Toques por ponto de 6,8 para 7,4 no 2x2, de 6,9 para 9,0 no 3x3 e de 6,3 para 7,5 no 4x4.
- **Saque adversário só se recebe** (`MatchEngine.canTouch`): o bloqueio do saque já era recusado, mas o corte passava. Agora nenhum dos dois encosta na bola: ela segue, e o time ainda pode receber. Não é falta. `ballFromServe` vai no estado, e o cliente não prevê esse corte. Os bots já só recebiam o saque (265 saques simulados, nenhum corte ou bloqueio).
- **Nomes abaixo dos pés** (`game/entities/NameTags.tsx`, `NameTag.tsx`, `nameTagPlacement.ts`): todos menos o jogador local, só na partida (não na prévia do lobby).
  - Cada nome é uma textura própria num plano virado para a câmera. Ele fica de pé no chão, um pouco mais perto da câmera e na mesma linha de visão dos pés, para não afundar na quadra. O tamanho na tela quase não muda com a distância.
  - No pulo, o nome fica no chão. Nome longo é condensado para caber.
- **Menu de pausa em tela baixa:** em 1366 × 768 ele passava da janela, sem rolagem, e o botão de sair ficava fora da tela. Agora o cartão rola por dentro.
- **Lista de controles curta** (`components/ControlsList`): os textos tinham crescido tanto que o cartão "Treino com Bots" do lobby chegava a 911 px e escondia o botão Jogar até em 1920 × 945.
  - Agora são 12 atalhos em duas colunas. As explicações (força, levantamento, saque, defesa, ritmo) viraram dicas que só aparecem no menu de pausa (`withTips`).
  - Cartão do treino: de 911 para 527 px. Menu da partida: de 909 para 625 px, um pouco mais largo.
  - Em janelas com até 760 px de altura, o logo do lobby encolhe e o slogan some, para o cartão caber. A sala privada (699 px) ainda rola nessas janelas.
- Validação: shared 32 testes (o de ritmo agora limita 10 toques a 1,1×), backend 74 (novos: corte e bloqueio na bola direto do saque; o do corte falha no código antigo), frontend 24 (novos: posição do nome em três inclinações de câmera e jogador atrás dela); typecheck, lint e builds. No navegador, treino 4x4 e 2x2 e sala privada com duas pessoas (cada uma vê o nome da outra, não o próprio), lobby sem nomes e console sem erros.

### Estamina que pesa

- Antes a estamina quase não contava: 0,7 s depois de uma ação ela já voltava a 20–30 por segundo, e um ataque completo (corrida, pulo e corte no máximo) era recuperado em uns 2,5 s. Em partidas só de bots, a média ficava em 94–99 e nunca descia de 37.
- Agora (`shared/src/constants/stamina.ts`):
  - a recuperação espera 1,2 s e vem a 12/s parado e 6/s andando (eram 0,7 s, 30 e 20);
  - corrida 24/s (era 17), pulo 8–20 (4–12), corte 6–16 (3–11), levantamento 2–8 (1–6), bloqueio 10 (6), peixinho 28 (22).
- Na prática: 2 s de corrida, pulo cheio e corte cheio gastam 84. Recuperar tudo leva uns 8 s parado ou 16 s andando.
- Bots (30 min simulados por formato): a média de estamina fica em 74 no 2x2, 90 no 3x3 e 94 no 4x4. No 2x2 o cansaço aparece em rallies longos: 6,5% do tempo abaixo de 30 e 1,5% exausto. O jogo continua saudável: toques por ponto passaram de 7,2 para 7,7 no 2x2 e de 6,4 para 6,8 no 4x4; cortes decisivos de 65/95 para 71/86. Os bots sacam viagem um pouco menos (de 50% para 40%), porque só fazem isso com estamina acima de 45.
- Validação: shared 32 testes (novo, que falha com os valores antigos: corrida + pulo + corte cheios deixam menos de 25, e de 10 a 100 leva mais de 6 s parado), backend 72, frontend 20; typecheck, lint e builds.

### Saque no tempo certo (dá para errar)

- Antes, qualquer saque mirado dentro da quadra entrava: o por baixo caía exatamente na mira e o viagem era empurrado para passar a rede. Agora **o momento da batida decide** (`serveTiming` e `missServe` em `shared/src/physics/hits.ts`). Conta onde a bola está na zona de alcance no contato, em fração do alcance: no meio (até 30%, `SERVE_SWEET_SPOT`) ela vai na mira. Acima, sai longa; abaixo, curta; de lado, desvia. O erro cresce até a borda da zona: por baixo até 7 m longo, 9 m curto e 3 m de lado; viagem até 6, 6 e 3 m, vezes 0,7 a 1,3 conforme a força. É determinístico: o cliente prevê o mesmo saque que o servidor.
- Na prática: clicar cedo demais no por baixo faz o contato acontecer assim que a bola entra na zona, alta, e ela sai longa. Clicar tarde demais deixa a bola cair. No viagem, bola baixa na mão vai na rede.
- Simulação de um jogador que sempre clica com erro de tempo aleatório (mira 2 m dentro do fundo). Com 60 ms de imprecisão, o por baixo erra 8% e o viagem 18%; com 80 ms, 18% e 26%. A faixa que entra tem uns 217 ms no por baixo e 183 ms no viagem.
- **Bots:** o erro sorteado de 8% (mirar fora) saiu. Cada saque sorteia onde vai bater na zona (dispersão 0,45 no por baixo, 0,3 no viagem). Nunca é tão tarde que deixe a bola cair. O bot bate quando a bola chega nesse ponto, descendo ou subindo em relação à mão, ou na hora em que ela ia sair da zona. No viagem, o bot agora carrega o pulo inteiro logo após o lançamento e sobe através da bola, com o corte carregado desde a decolagem. Antes ele pulava cedo e fraco, e o centro da zona nunca chegava na bola. Em 60 min simulados: 4x4 erra 6% dos por baixo e 12% dos viagens, 2x2 erra 10% e 18%, e nenhuma bola lançada cai sem batida.
- Textos: aviso do saque, passo do tutorial (com dica no erro) e lista de controles explicam o tempo.
- Validação: shared 31 testes (novos: por baixo no centro cai na mira; alto sai longo, baixo cai curto, de lado desvia; viagem baixo não passa a rede), backend 72 (novo: bots erram alguns saques e nunca deixam a bola cair), frontend 20; typecheck, lint e builds.

### Saque que não passa a rede

- Um saque que ficava do lado de quem sacou podia ser recebido pelo próprio time e jogado para o outro lado. Agora o saque precisa passar a rede sozinho (`MatchEngine.serveOnOwnSide`): se cair do lado de quem sacou (inclusive depois de bater na rede e voltar) ou fora, no fundo dele, é **erro de saque** e o ponto vai para o adversário. Se alguém do time que sacou tocar nela antes, o ponto acaba na hora, também como erro de saque, e o erro conta para quem tocou.
- Os bots do time que sacou não tentam mais jogar essa bola.
- Validação: backend 71 testes (novos, que falham no código anterior: saque curto é erro de saque e nenhum bot do time joga; tocar no próprio saque é erro de quem tocou); typecheck e build.

### Esconder a mira (F5)

- **F5** esconde ou mostra a mira: o círculo no centro da tela (`Hud/components/Crosshair`) e o anel no chão para onde ela aponta (`AimReticle`). A previsão de onde a bola cai e o aviso do corte adversário continuam na tela.
- O interruptor fica no `hudStore` (`aimHidden`, `toggleAim`) e vale de uma partida para a outra; recarregar a página mostra a mira de novo. Durante a partida o F5 não recarrega a página (`useAimHotkey` chama `preventDefault`), que tiraria o jogador da partida.
- A lista de controles (lobby e pausa) mostra o F5, e a nota de força explica o bloqueio novo: corte forte passa pela ponta das mãos, bloqueio bem colocado e na hora certa devolve até o mais forte.
- Validação: frontend typecheck + lint + 20 testes + build. No navegador, numa partida de treino: F5 esconde a mira, a página não recarrega e o mouse continua capturado; F5 de novo mostra a mira; sem erros no console.

### Mensagens de erro para o jogador

- Nenhuma mensagem para quem desenvolve chega à tela: as que falavam de backend e `npm run dev` saíram.
- Servidor fora do ar ou sem internet (`services/client.ts`, `OFFLINE_MESSAGE`, usado também pelas salas): "Não foi possível conectar ao jogo. Confira sua internet e tente de novo em instantes."
- REST: recusas (4xx) mostram a mensagem do servidor, que já é escrita para o jogador. Falhas (5xx) nunca mostram o que veio com elas, que pode ser um crash ou a página de um proxy: "Algo deu errado do nosso lado. Tente de novo em instantes." O backend responde o mesmo texto no 500.
- Salas (`describeRoomError`): só as recusas das nossas salas (status 4xx, em português) aparecem como vieram. Os erros do Colyseus (códigos 520+ e 4000+, em inglês) viram "Sala não encontrada. Confira o código.", "A partida dessa sala já começou ou ela está cheia." ou "Não foi possível entrar na partida. Tente de novo em instantes.". Antes, uma mensagem desconhecida aparecia crua.
- Validação (`validateData`): campo ausente ou de tipo errado responde "Preencha este campo." no lugar do texto padrão do Zod em inglês. Mensagens de sala ajustadas: "Esse modo de jogo não está disponível agora." e "Muitas partidas abertas agora. Tente de novo em instantes.". A partida que cai mostra "A conexão com a partida caiu. Volte ao lobby e entre de novo."
- Validação: backend 61 testes (novos: `validateData`); frontend 20 (novos: `request` sem servidor, recusa e falha 5xx; `describeRoomError` com rede fora, recusa nossa e erros do Colyseus). No navegador (7 verificações), com o servidor cortado: login, convidado e partida mostram a mensagem amigável, sem termos técnicos; com o servidor de volta, código de sala inexistente diz "Sala não encontrada".

### Validação da iteração do tutorial na quadra

- shared: build. backend: typecheck + build + 58 testes (novos, `TutorialDirector`: andar/correr/pular marcam e avançam; um bot no lugar do jogador faz ace no saque e recebe a bola seguinte; bola não jogada vira `Dropped`, não soma placar e é lançada de novo; peixinho exige mergulho; levantamento só vale perto da rede, do seu lado; o atacante sai do banco e corta de verdade; volta ao banco e o tutorial termina; nenhum rally começa sozinho). frontend: typecheck + lint + 14 testes + build.
- **Sala real pelo SDK** (15 verificações): modo `tutorial`, um humano e um bot no banco, sem placar; andar marca o passo e passa para "Correr"; a pausa congela a sala; no saque você está com a bola atrás da linha de fundo; na recepção a bola vem do outro lado, cai, `tutorialMiss` explica e o placar continua 0 a 0; no bloqueio o atacante está na rede do lado laranja; no fim o passo é 9 e o atacante volta ao banco.
- **Navegador** (Chrome headless, 14 verificações): convite na primeira visita de um convidado; **Começar tutorial** abre `/tutorial` e grava a chave; cartão "Ande pela quadra" e a lista dos 9 passos à direita, sem placar; o mouse é capturado; andando com D, o cartão vira "Boa! Andar concluído", o passo ganha check e "Correr" começa; **Pular este passo** pelo menu chega ao levantamento (com a faixa amarela); depois do último passo, a tela de conclusão leva ao treino; sem convite na visita seguinte; o botão do lobby abre o tutorial direto. Sem erros no console.

### Validação da iteração de convidados

- **Testes e builds:**
  - shared: build + 14 testes
  - backend: tsc + build + 49 testes (novos: `AuthService` com convidados; `PartyManager` com código; `Matchmaker` com filas separadas e a regra de ninguém livre)
  - frontend: typecheck + lint + 12 testes (`decodeGuest` com acentos e token vencido; textos da partida rápida) + build
- **REST via curl:** convidado 200 (também com o nome de uma conta); nome inválido 400; token de convidado em `/users/me` e `/friends` dá 401.
- **Salas via SDK em Node** (23 verificações contra o servidor real):
  - party de convidado pelo código, com uma conta e outro convidado entrando;
  - busca solo de conta é ranqueada e espera enquanto outra conta está livre no lobby; quando essa conta busca, as duas se encontram na hora, em times opostos, com `state.ranked = true`;
  - a party com convidado busca na fila amistosa e espera enquanto um convidado está livre. Quando ele entra no treino, a party é chamada em menos de 1 s, num 4x4 amistoso (`state.ranked = false`) com 5 bots e todos no mesmo time;
  - nenhuma sala mistura as duas filas;
  - uma conta que sai da amistosa mantém 500 PDL; uma que sai da ranqueada vai de 500 para 470;
  - sala privada com convidado (6 verificações, depois de liberar): convidado cria a sala e uma conta e outro convidado entram pelo código; a sala não é ranqueada; a conta segue o líder convidado e o convidado segue o líder conta para dentro da sala.
- **Navegador** (Chrome headless, um navegador por jogador): login → convidado → lobby do convidado → criar party. Uma conta entra pelo código e vê o aviso âmbar. O convidado busca, vê "Buscando 4x4 amistosa…" e cai na partida com "Amistosa · sem PDL" no HUD e no menu. Depois, um convidado cria uma sala privada pelo lobby e chega à sala de espera. Sem erros no console.

### Validação da iteração de amigos, party e partida rápida

- **Testes e builds:**
  - shared: build + 8 testes
  - backend: tsc + build + 22 testes (`FriendService`, `PasswordResetService`, `PartyManager`, `Matchmaker`)
  - frontend: typecheck + lint + 4 testes + build
- **REST via curl:** pedidos de amizade (201/409/400/404/204); recuperação (202 igual para e-mail existente ou não, link no console, reset 200, link reutilizado 400, token antigo 401 depois do reset).
- **Navegador:** fluxo completo de "Esqueci minha senha". Com três contas:
  - pedido por código e aceite;
  - convite para party e aceite pelo aviso;
  - busca 2x2 da party + 1 solo, todos na mesma partida rápida.
  - Sem erros no console.
- **Estádio:** capturas no lobby e no treino, cerca de 180 fps no Chrome headless com GPU.

### Validação feita na iteração anterior

- **Testes e builds:**
  - shared: build + 8 testes
  - backend: tsc + build + 5 testes (inclui rallies só de bots em 2x2 e 3x3)
  - frontend: typecheck + lint + 4 testes + build
- **REST via curl:** cadastro, duplicado (409), validação (400), login errado (401), perfil, edição sem senha atual (403).
- **Salas via SDK em Node:** sem token é recusado (401); entrada dupla é recusada; troca de time funciona; só o host inicia; a sala trava ao iniciar; um bot assume quem sai; a vitrine é compartilhada; não é possível entrar numa sala de treino.
  - Contraste (script no navegador que mede cada texto contra o fundo efetivo, em login, cadastro, lobby, busca, perfil, som, som mudo, treino, sala e erro de conexão): nenhum texto abaixo de 4,5:1 (3:1 para texto grande) fora dos textos sobre a cena 3D. Os botões do topo do lobby voltaram a receber clique (a coluna de amigos ficava por cima deles).
  - Deslogado: assiste à vitrine (também com token vencido); é recusado ao criar treino, ao entrar na sala social e ao entrar numa sala privada pelo código fingindo ser vitrine; a 4ª vitrine aberta é recusada (503) e o limite volta quando elas fecham.
- **Navegador (Chrome headless com GPU):** cadastro, login, perfil e novo login; dois navegadores na mesma sala privada até a partida; o fundo do lobby; o treino; o áudio (osciladores criados no lobby e na partida).
  - Formatos: treino 2x2; sala criada em 3x3, trocada para 2x2 pelo host (o convidado vê a troca e não consegue mudar) e partida 2x2 com 2 por lado.
- **Bots em volta do humano** (simulação headless de 10 min com um humano parado na rede): levantadas para o humano 9/55 → 49/56; cortes de bot no 3º toque 29 → 3; bot mais próximo do humano durante o ataque dele: 1,52 m.
- **Ataque dos bots aliados** (simulação headless de 10 min, 4x4, humano parado): cortes de bots da rede 3 → 20 em 57 levantadas; cortes de bots do fundo 4 → 0. Com um humano que corre para toda levantada (3 rodadas de 10 min em 4x4 e em 3x3): cortes de bot a menos de 1,6 m dele 27 → 0.
- **Humano no fundo** (simulação headless de 15 min, humano parado): levantamentos que caíram sem ataque com ele no fundo: 4/9 → 0/12 em 4x4 e 5/11 → 0/4 em 3x3.
- **Funções por linha** (`BotAI`, simulação de 15 min):
  - **Recepção:** no 3x3/4x4, bola atrás da linha de ataque é da linha de trás (bots da frente pagam +2,5 m de "distância"). Um humano atrás da linha (ou qualquer um no 2x2) recebe toda bola que alcança andando, a menos que um bot esteja claramente mais perto. Bolas que iam no humano e um bot pegou, no 2x2: 35/39 → 0/51. Bola funda recebida pela frente no 4x4: 30% → 4%.
  - **Bloqueio:** a frente sobe contra o ataque depois do levantamento (não mais na recepção) em 90% (4x4) e 85% (3x3) das vezes, contra 55%/40% antes. Com erro de leitura de 1,8 m ao longo da rede, só ~40% dos ataques tocam no bloqueio, e o ritmo de pontos no 4x4 continua o de antes.
  - **2x2:** quem recebe ou defende é quem ataca; o outro levanta.

## Não concluído / próximos passos sugeridos

1. **Testes automatizados** das novas camadas:
   - `UserService` e `AuthService` com repositório falso.
   - Fluxo de `VolleyRoom` Privada com `@colyseus/testing`.
   - Hooks e páginas de auth.
   - Hoje só há os roteiros manuais descritos acima.
2. **Reconexão:** recarregar a página no meio de uma partida privada não volta para a sala, porque ela fica travada e o assento já virou bot. Usar `allowReconnection` do Colyseus e guardar o token de reconexão.
   - O mesmo vale para a party: recarregar a página sai da party. Um período de tolerância na `SocialRoom` resolveria.
   - Party, fila e `PlayerActivity` vivem em memória de um processo só. Com mais de um servidor, precisam de Redis (presence/driver do Colyseus).
   - O painel de amigos e o da party (também o do convidado) só aparecem em telas `lg+`; em telas menores falta um botão para abri-los.
3. **Jogador entrando numa partida em andamento:** hoje a sala trava ao iniciar. Uma opção é substituir um bot do time com menos humanos.
4. **Ranqueada:**
   - Recalibrar `BASELINE` e `SPREAD` de `MatchPerformance` com partidas reais (hoje vêm de partidas de bots).
   - Sem reconexão (item 2), cair a internet no meio da partida conta como abandono (−30).
   - Ideias: temporadas com reset parcial, ranking global e elo visível na sala e no placar.
5. **Som de rede** é uma heurística no cliente (a bola desacelera ou inverte na rede). Para precisão, o servidor pode transmitir um evento `NetHit`; `MatchEngine` já detecta via `BallEvent.NetHit`.
6. **Música da partida** e ambiente de torcida (hoje só há música no lobby, inclusive com a sala privada aberta).
7. **Convidados:**
   - Nome de convidado pode repetir o de uma conta. A etiqueta "Convidado" aparece na party e no chip do lobby, mas ainda não na sala de espera da sala privada nem em quadra (precisaria de um campo `guest` no estado da sala).
   - Ideia: transformar a sessão de convidado em conta, mantendo a party.
8. **Segurança:**
   - Rate limit em `/auth/login`, `/users` e `/auth/guest`.
   - Política de senha mais forte para produção.
   - Revogação de token: trocar a senha já derruba as sessões (`sessionVersion`), mas não há "sair de todos os dispositivos" sem trocar a senha.
   - Rate limit também em `/auth/password/forgot` por IP (hoje é 1 e-mail por minuto por conta).
9. **Avisos conhecidos e inofensivos:**
   - `THREE.Clock` deprecated vem do R3F 9.8 com three 0.187.
   - Em dev, o StrictMode cria e descarta uma sala de treino.

## Como validar

- Shared: `npm run build --workspace=shared` e `npx vitest run`.
- Backend: `npx tsc --noEmit`, `npm run build` e `npm test`.
- Frontend: `npm run typecheck`, `npm run lint`, `npm test` e `npm run build`.
- Banco em clone novo: `cp backend/.env.example backend/.env` e `npm run db:setup --workspace=backend`.
- Medir no navegador: Chrome headless com GPU real (`--headless=new --use-angle=d3d11 --enable-gpu`) via `playwright-core`.
