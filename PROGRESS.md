# VolleyIO — Relatório de Progresso

Documento de passagem entre iterações de desenvolvimento. Plano original: `PROMPT.md`; padrões: `AGENTS.md`.
Todas as fases do plano estão implementadas e commitadas localmente na `main` (nada foi enviado com push).

## Concluído

### 1. Monorepo e `shared/`
- Workspaces `shared/`, `backend/` e `frontend/`; `npm run dev` sobe tudo.
- Física determinística compartilhada (bola, jogador, toques, trajetória) e protocolo de rede.
- Modos de sala: `RoomMode.Training | Private | Showcase`.
- Mensagens `room:switchTeam` e `room:start`; alfabeto e tamanho do código de sala.

### 2. Backend
- **Contas** (`auth/`, `user/`): Express + TSyringe + Zod + Prisma/SQLite + bcrypt (custo 10) + JWT.
  - Endpoints: `POST /users`, `POST /auth/login`, `GET/PATCH /users/me`.
  - O id do usuário vem só do token (`req.user.sub`).
  - Trocar e-mail ou senha exige a senha atual; toda edição devolve um token novo.
  - `UserEntity.toDto()` nunca expõe o hash.
- **`VolleyRoom`** (Colyseus): `static onAuth` valida o JWT em toda entrada, e o nome do jogador vem do token.
  - **Treino:** 1 humano + 3 bots contra 4 bots, pausável.
  - **Privada:**
    - O código de 6 caracteres é o próprio `roomId` (`joinById`).
    - Fase de espera com times balanceados e troca de time; só o host inicia.
    - Bots completam as vagas e a sala trava ao iniciar.
    - Quem sai no meio da partida vira bot; o host pede revanche ao fim.
  - **Vitrine:** partida só de bots compartilhada (`filterBy(['mode'])` + `joinOrCreate`), reinicia sozinha. Treino e Privada são `setPrivate(true)`.
- `MatchEngine` a 60 Hz, `BotAI` 4x4 e telegraph de corte.

### 3. Frontend
- **Contas:**
  - `services/` (cliente HTTP com Bearer, auth, user) e `storage/authToken.ts` (`volleyio@token`).
  - `AuthContext`, `AuthGuard` e páginas `Login/` e `Register/`.
  - `ProfileModal`, aberto pelo card de perfil no lobby.
- **Salas:**
  - `colyseus/client.ts` cobre criar treino ou privada, entrar por código, vitrine e mensagens de erro amigáveis.
  - `colyseus/roomSession.ts` mantém a sala privada entre a sala de espera e a partida; ela é deixada pelo lobby ou pelo botão "Sair".
  - Página `WaitingRoom/` (`/room/:code`): código grande, Copiar Código, slots 4x4, trocar time, Iniciar (host).
  - `Match` (`/training` e `/room/:code/play`) com variações de menu por modo.
- **Lobby:** partida de bots ao vivo ao fundo (`MatchRuntime` em modo espectador + `CinematicCamera` orbitando). O menu é uma coluna compacta, e a cena 3D é carregada sob demanda.
- **Áudio** (`game/audio/`): `AudioManager` com SFX procedurais e música do lobby.
  - SFX: manchete, corte, bloqueio, defesa, peixinho, pulo, saque, rede, chão, apitos, jingles de ponto, vitória/derrota e estamina.
  - Override por arquivo em `public/audio/<nome>.ogg|.mp3`.
  - Volumes Geral, Música e Efeitos, mais mudo, em `AudioSettingsContext` (persistido), editáveis no lobby (🔊) e no menu de pausa.
- O roster de jogadores agora pertence a cada `MatchRuntime` (store zustand vanilla), não mais ao HUD global.

### Validação feita nesta iteração
- **Testes e builds:**
  - shared: build + 8 testes
  - backend: tsc + build + 3 testes
  - frontend: typecheck + lint + 4 testes + build
- **REST via curl:** cadastro, duplicado (409), validação (400), login errado (401), perfil, edição sem senha atual (403).
- **Salas via SDK em Node:** sem token é recusado (401); entrada dupla é recusada; troca de time funciona; só o host inicia; a sala trava ao iniciar; um bot assume quem sai; a vitrine é compartilhada; não é possível entrar numa sala de treino.
- **Navegador (Chrome headless com GPU):** cadastro, login, perfil e novo login; dois navegadores na mesma sala privada até a partida; o fundo do lobby; o treino; o áudio (osciladores criados no lobby e na partida).

## Não concluído / próximos passos sugeridos

1. **Testes automatizados** das novas camadas:
   - `UserService` e `AuthService` com repositório falso.
   - Fluxo de `VolleyRoom` Privada com `@colyseus/testing`.
   - Hooks e páginas de auth.
   - Hoje só há os roteiros manuais descritos acima.
2. **Reconexão:** recarregar a página no meio de uma partida privada não volta para a sala, porque ela fica travada e o assento já virou bot. Usar `allowReconnection` do Colyseus e guardar o token de reconexão.
3. **Jogador entrando numa partida em andamento:** hoje a sala trava ao iniciar. Uma opção é substituir um bot do time com menos humanos.
4. **Som de rede** é uma heurística no cliente (a bola desacelera ou inverte na rede). Para precisão, o servidor pode transmitir um evento `NetHit`; `MatchEngine` já detecta via `BallEvent.NetHit`.
5. **Música da partida** e ambiente de torcida (hoje só há música no lobby e na sala de espera).
6. **Segurança:**
   - Rate limit em `/auth/login` e `/users`.
   - Política de senha mais forte para produção.
   - Revogação de token, já que o JWT vale 7 dias.
7. **Avisos conhecidos e inofensivos:**
   - `THREE.Clock` deprecated vem do R3F 9.8 com three 0.187.
   - Em dev, o StrictMode cria e descarta uma sala de treino.

## Como validar

- Shared: `npm run build --workspace=shared` e `npx vitest run`.
- Backend: `npx tsc --noEmit`, `npm run build` e `npm test`.
- Frontend: `npm run typecheck`, `npm run lint`, `npm test` e `npm run build`.
- Banco em clone novo: `cp backend/.env.example backend/.env` e `npm run db:setup --workspace=backend`.
- Medir no navegador: Chrome headless com GPU real (`--headless=new --use-angle=d3d11 --enable-gpu`) via `playwright-core`.
