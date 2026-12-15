# AGENTS.md — VolleyIO Engineering Guidelines and Project Standards

This file defines the architectural patterns, code organization standards, and workflow guidelines that any AI agent must follow when working in this repository.

---

## 1. Repository Overview

VolleyIO is a TypeScript monorepo (`npm workspaces`) focused on a fast-paced 3D web multiplayer 4v4 volleyball game inspired by *Just Volleyball*:

- **`shared/`** — Pure TypeScript package shared between backend and frontend: court dimensions, stamina/gameplay constants, deterministic arcade volleyball physics, and WebSocket message/input contracts.
- **`backend/`** — Node.js + TypeScript + **Colyseus** (`@colyseus/core`, `@colyseus/schema`, `@colyseus/ws-transport`) + **Express** REST API + **TSyringe** (`tsyringe` + `reflect-metadata`) for dependency injection + **Zod** DTO validation + **Prisma** (SQLite for local development) + `bcrypt` & `jsonwebtoken`.
- **`frontend/`** — **Vite** + **React** + **TypeScript** + **React Router** (`src/Routes.tsx`) + **React Three Fiber** (`@react-three/fiber`, `@react-three/drei`) + **Zustand** + **Tailwind CSS** (`ESLint` + `Prettier`). This project does **not** use Next.js.

---

## 2. General Principles (Mandatory)

1. **Readability above all:** write simple, explicit, easy-to-read code. Avoid over-engineering, premature abstractions, and unnecessary complexity — excessive complexity increases review friction and causes merge conflicts.
2. **Single responsibility:** every module, layer, class, function, and component must have a clear, well-defined role. Never mix transport, domain logic, persistence, real-time simulation, and UI presentation in the same place.
3. **Surgical changes:** modify only what is necessary for the task scope. Avoid broad refactorings outside the requested objective.
4. **Validation before finishing:**
   - Shared: `npm run build --workspace=shared` (or `cd shared && npx tsc --noEmit`)
   - Backend: `cd backend && npx tsc --noEmit`, `npm run build`, and `npm test` (when tests exist)
   - Frontend: `cd frontend && npx tsc --noEmit`, `npm run lint`, and `npm run build`
5. **Git workflow:** organize small, clear commits by responsibility using Conventional Commits (`feat:`, `fix:`, `refactor:`, `chore:`). Prepare commits locally, but **do not run `git push`** without explicit user validation (unless requested).
6. **Server-authoritative gameplay & backend-side validation:** match state, ball physics, scoring, stamina validation, and user authentication/updates are authoritative on the backend. Never trust client-supplied user IDs, score mutations, or unvalidated payloads.

---

## 3. Shared Package (`shared/`)

`shared/` exists so client-side prediction and server-side simulation run the exact same math and rules without duplication:

```text
shared/
└── src/
    ├── constants/          # Court dimensions, net height, stamina costs, team sizes (4v4), physics tuning
    ├── physics/            # Pure deterministic ball trajectory, court/net collision, player movement & action helpers
    ├── types/              # Input snapshots, action enums, team enums, room codes, HUD/match contracts
    └── index.ts
```

- Everything in `shared/` must remain **100% pure TypeScript** with zero dependencies on Express, Colyseus, Prisma, React, or Three.js.

---

## 4. Backend — Modular Feature Architecture + Colyseus (`backend/`)

The REST/domain side of the backend is organized by **feature / bounded-context module** under `backend/src/<module>/` (`auth`, `user`), wired with **TSyringe** dependency injection, **Zod** request validation, and **Prisma**, while real-time multiplayer rooms live in `backend/src/colyseus/`.

```text
backend/
├── prisma/
│   └── schema.prisma                         # SQLite schema & migrations
└── src/
    ├── index.ts                              # Express + Colyseus Server bootstrap (shared HTTP server)
    ├── container.ts                          # Root DI container importing module containers
    ├── database/
    │   ├── client.ts                         # PrismaClient singleton
    │   └── container.ts                      # Registers PrismaClient in TSyringe
    ├── middlewares/
    │   ├── authMiddleware.ts                 # JWT verification attaching req.user
    │   └── validationMiddleware.ts           # Generic Zod schema validator middleware
    ├── types/
    │   └── express.d.ts                      # Express Request.user augmentation
    ├── auth/
    │   ├── container.ts                      # Registers AuthService
    │   ├── controllers/auth.controller.ts    # Thin HTTP handlers
    │   ├── dtos/login.dto.ts                 # Zod schemas & inferred DTO types
    │   ├── routers/auth.router.ts            # Express routes + middleware wiring
    │   └── services/auth.service.ts          # Login & JWT issuance logic
    ├── user/
    │   ├── container.ts                      # Registers UserService & UserRepository
    │   ├── controllers/user.controller.ts    # Register & profile update handlers
    │   ├── dtos/                             # user.dto.ts, userCreate.dto.ts, userUpdate.dto.ts
    │   ├── entities/user.entity.ts           # Domain entity with fromModel() and toDto()
    │   ├── repositories/user.repository.ts   # Prisma persistence adapter
    │   ├── routers/user.router.ts            # Express routes + auth & Zod validation
    │   └── services/user.service.ts          # Business rules, password hashing, profile update
    └── colyseus/
        ├── rooms/
        │   └── VolleyRoom.ts                 # Authoritative 4v4 match/waiting/training room
        ├── schemas/
        │   └── VolleyState.ts                # Lean @colyseus/schema state definitions
        ├── simulation/
        │   ├── MatchEngine.ts                # 60Hz physics tick, touches, stamina, scoring, rules
        │   └── BotAI.ts                      # 4v4 AI (serve, receive, set, spike, block, positioning)
        └── utils/
            └── roomCode.ts                   # Short unique room access code generator
```

### 4.1 Strict Dependency Direction (REST & Domain Modules)

```text
routers/ ──► middlewares/ (auth, zod validation) ──► controllers/
                                                          │
                                                          ▼
                                                      services/ ──► entities/
                                                          │
                                                          ▼
                                                    repositories/ ──► database/ (Prisma)
```

### 4.2 Responsibility of Each Layer

- **`routers/`**: declares Express endpoints, wires `authenticateToken` and `validateData(Dto)`, and resolves controllers via `container.resolve(...)`. No business logic.
- **`dtos/`**: defines Zod validation schemas and exported TypeScript types (`z.infer<typeof ...>`).
- **`controllers/`**: thin HTTP adapters decorated with `@injectable()`. Extracts authenticated user identity from `req.user?.sub` — **never** trust a user ID sent in body/query as proof of identity. Maps errors to clean HTTP status codes (`400`, `401`, `403`, `404`, `409`, `500`).
- **`services/`**: core business rules, uniqueness checks, `bcrypt` hashing, JWT signing, and orchestration. Depends on repositories/other services injected via `@inject(...)`.
- **`entities/`**: domain models encapsulating fields and safe mapping methods (`static fromModel(...)`, `toDto()`). Password hashes must **never** be exposed in `toDto()`.
- **`repositories/`**: encapsulates all Prisma calls and maps database rows into domain entities. **Never** leak raw Prisma models outside `repositories/`.
- **`container.ts`**: each module registers its own classes in TSyringe; root `src/container.ts` imports all module containers before routers are loaded.
- **`colyseus/`**:
  - Keep `VolleyRoom.ts` focused on Colyseus lifecycle (`onAuth`, `onCreate`, `onJoin`, `onLeave`, message handlers, access code lookup, host start-match control) and delegate 60Hz game rules to `simulation/MatchEngine.ts` and bot decisions to `simulation/BotAI.ts`.
  - Keep `@colyseus/schema` fields minimal and flat for low bandwidth and fast serialization.

### 4.3 Backend Security & Configuration Standards

- Never hardcode secrets (`JWT_SECRET`, etc.). Load from `.env` with a documented `.env.example`.
- Hash passwords with `bcrypt` (cost >= 10 for local dev responsiveness without sacrificing security).
- Always validate JWTs for protected REST routes and verify authenticated sessions on Colyseus joins when applicable.

---

## 5. Frontend — Folder Architecture (`frontend/`)

The frontend is a **Vite + React + TypeScript** SPA using **React Router** (not Next.js). Every concern lives in its own top-level folder under `frontend/src/` (aliased as `@/*` in `tsconfig.json` and `vite.config.ts`):

```text
frontend/
├── index.html
├── vite.config.ts
├── public/
│   └── audio/                           # Optional drop-in .mp3/.ogg files overriding procedural Web Audio
└── src/
    ├── main.tsx                         # React DOM root
    ├── App.tsx                          # Global providers + <AppRoutes />
    ├── Routes.tsx                       # React Router route definitions (thin bindings to pages/)
    ├── index.css                        # Tailwind CSS base & design tokens
    ├── pages/                           # Full-page modules (PascalCase fractal folders — NEVER screens/)
    │   ├── Login/
    │   ├── Register/
    │   ├── Lobby/                       # Minecraft-style live 4v4 bot match background + UI overlay + profile modal
    │   ├── WaitingRoom/                 # Private room lobby with host access code & 4v4 team slots
    │   └── Match/                       # Live 4v4 match & Training with Bots view + HUD + Pause menu
    ├── components/                      # Reusable UI primitives & cross-page components (PascalCase fractal folders)
    │   ├── Button/
    │   ├── TextInput/
    │   ├── Modal/
    │   ├── ErrorBanner/
    │   └── ProfileModal/
    ├── game/                            # Real-time 3D React Three Fiber & audio engine modules
    │   ├── scene/                       # Court, lighting, net, ball, ground landing indicator
    │   ├── entities/                    # Stylized low-poly 4v4 players (team colors + local player overhead arrow)
    │   ├── camera/                      # 3rd-person pointer-lock player camera & cinematic lobby bot-match camera
    │   ├── prediction/                  # Client-side prediction, reconciliation & remote interpolation
    │   ├── simulation/                  # Local lightweight 4v4 bot match runner for Lobby background
    │   └── audio/                       # AudioManager (Web Audio API procedural SFX/lobby music + file loader)
    ├── colyseus/                        # Colyseus client wrapper, room connection lifecycle & state adapters
    │   └── client.ts
    ├── contexts/                        # Global React Contexts (PascalCase folders)
    │   └── AuthContext/
    │       ├── index.tsx                # createContext + useAuthContext()
    │       ├── provider.tsx             # <AuthProvider> state & service orchestration
    │       └── types.ts
    ├── guards/                          # Client-side route guards (PascalCase folders)
    │   └── AuthGuard/
    │       ├── index.tsx                # Redirects unauthenticated users to /login
    │       └── types.ts
    ├── services/                        # HTTP client & typed REST API modules
    │   ├── client.ts                    # Base fetch/HTTP client, Bearer token injection, error parsing
    │   ├── auth.ts
    │   └── user.ts
    ├── storage/                         # Encapsulated browser storage helpers
    │   └── authToken.ts                 # Namespaced keys (e.g., volleyio@token), save/get/remove/decode
    └── utils/                           # Shared pure utilities (formatting, validation, math helpers)
```

### 5.1 Responsibility of Each Top-Level Folder

- **`Routes.tsx`**: thin route definitions binding URLs to `pages/` wrapped with `guards/` when authentication is required.
- **`pages/`**: full-page modules in `PascalCase` folders (`Login/`, `Register/`, `Lobby/`, `WaitingRoom/`, `Match/`), following the fractal structure in Section 6. Always use `src/pages/` (never `src/screens/`).
- **`components/`**: reusable UI primitives and components shared across two or more pages. Shared components must never import from `pages/`.
- **`game/`**: houses all React Three Fiber 3D scene components, imperative render-loop logic, camera rigs, prediction/interpolation stores, and `AudioManager`. Keeps 60fps imperative 3D code cleanly separated from React UI state.
- **`colyseus/`**: centralizes the Colyseus WebSocket client, room join/create/training helpers, and schema-to-client synchronization.
- **`contexts/`**: global React Contexts in `PascalCase` folders split into `index.tsx` (context + `use<Name>Context()`), `provider.tsx`, and `types.ts`.
- **`guards/`**: route/access guards in `PascalCase` folders (`index.tsx`, `types.ts`).
- **`services/`**: base HTTP client (`client.ts`) and typed REST modules (`auth.ts`, `user.ts`). Pages and components must never hardcode backend URLs or duplicate `fetch` logic inline.
- **`storage/`**: encapsulates all `localStorage`/`sessionStorage` access behind typed functions with namespaced keys (e.g., `volleyio@token`). Avoid raw `localStorage` calls inside `pages/` or `components/`.
- **`utils/`**: shared, framework-agnostic pure utility functions.

### 5.2 Frontend Dependency Flow

Keep imports unidirectional to avoid circular dependencies and tight coupling:

```text
App.tsx / Routes.tsx ──► guards/, contexts/ (providers), pages/
pages/               ──► components/, game/, colyseus/, contexts/, services/, utils/
game/                ──► colyseus/, utils/, shared/
guards/              ──► contexts/
contexts/            ──► services/, storage/
services/            ──► storage/, utils/
components/          ──► utils/ (and other shared components/ only)
```

---

## 6. Frontend — Component and Page Organization Pattern (`frontend/`)

Each page (`frontend/src/pages/`) or shared component (`frontend/src/components/`) must be organized in its **own `PascalCase` folder** (e.g., `Lobby/`, `Match/`, `ProfileModal/`, `Button/`), avoiding monolithic files that mix JSX, state, helper logic, constants, and subcomponents in the same `.tsx`. Prefer named exports (`export const Lobby = ...`).

### 6.1 File Structure at the Component Root

Create only the files actually needed for that scope:

- **`index.tsx`** — **Presentation and composition:** visual structure (JSX) and direct orchestration of subcomponents, consuming state and actions from `hooks/` (or keeping a few simple local states/small effects inline when a dedicated hook is not warranted).
- **`types.ts`** — **Types and contracts:** `Props` interfaces/types, hook return contracts, and scope-specific data structures.
- **`consts.ts`** — **Constants:** static values, fixed configurations, Tailwind variant maps, labels, and immutable mappings.
- **`helpers.ts`** — **Pure helper functions:** data transformations, validations, formatting, and calculations with no React lifecycle dependencies.
- **`hooks/`** — **Custom hooks (`useComponentName.ts` or `.tsx`):** encapsulates non-trivial state, effects, navigation, and service/Colyseus calls, exposing a clean typed interface to `index.tsx`. Do **not** create a hook just for 1–2 trivial `useState` calls.
- **`<component-name>.test.tsx` (or `tests/`)** — **Tests:** a single test file lives at the component root; multiple `.test.ts`/`.test.tsx` files are grouped inside `tests/`.
- **`components/`** — **Internal subcomponents:** child components used exclusively by the parent component.

### 6.2 Fractal Structure in `components/`

Every subcomponent inside `components/` follows the **exact same structure** as the parent component at any nesting depth:

```text
PageOrComponentName/
├── index.tsx                        # Main JSX and composition
├── types.ts                         # Props and state contracts
├── consts.ts                        # Static constants and configurations
├── helpers.ts                       # Pure supporting functions
├── tests/                           # Test folder (when multiple .test files exist)
│   └── component-name.test.tsx
├── hooks/
│   └── usePageOrComponentName.ts    # Non-trivial state, effects, and service actions
└── components/
    ├── SimpleSubcomponent/
    │   ├── index.tsx
    │   └── types.ts
    └── ComplexSubcomponent/
        ├── index.tsx
        ├── types.ts
        ├── consts.ts
        ├── helpers.ts
        └── hooks/
            └── useComplexSubcomponent.ts
```

### 6.3 Cohesion and Maintenance Rules (Frontend)

1. **Single responsibility per file:** `index.tsx` must not declare loose utility functions, long configuration constants, or multiple components in the same file.
2. **Avoid over-componentizing:** do not extract trivial UI snippets into separate folders just for the sake of splitting. Extract when reused or when encapsulating meaningful logic/visual complexity.
3. **Zero dead exports:** only export what is actually consumed internally or externally.
4. **Scope locality:** keep types, constants, helpers, hooks, and subcomponents as close as possible to where they are used; promote to a parent folder only when shared among siblings.
5. **Global vs. local scope:** shared UI lives in `src/components/`, global state in `src/contexts/`, guards in `src/guards/`, API clients in `src/services/`, browser storage in `src/storage/`, and pure shared helpers in `src/utils/`.

---

## 7. Real-Time 3D, Performance & Netcode Standards (Critical)

Because VolleyIO is a frantic 4v4 real-time action game, performance rules are non-negotiable:

1. **Never trigger React re-renders inside `useFrame`:** never call `useState` or Zustand `setState` every frame for positions, rotations, velocity, or ball coordinates. Store high-frequency simulation state in mutable stores/refs and mutate Three.js object transforms (`meshRef.current.position.set(...)`) directly inside `useFrame`.
2. **Zero per-frame allocations:** pre-allocate reusable `THREE.Vector3`, `THREE.Quaternion`, and `THREE.Euler` instances outside `useFrame` to avoid Garbage Collection frame drops.
3. **Reuse geometries and materials:** share geometries and team-colored materials across all 8 player rigs instead of recreating them per render.
4. **Decouple HUD updates:** update HUD components (score, touches, stamina bar, ping/FPS) only when discrete values change (or throttled cleanly) without re-rendering the `<Canvas>` tree.
5. **Deterministic 60Hz server + responsive client:** run the authoritative Colyseus simulation at 60Hz (`setSimulationInterval`), broadcast lean patches at 20–30Hz, apply client-side prediction + smooth reconciliation for the local player, and interpolate remote players and the ball.
6. **Self-contained audio with override support:** `AudioManager` must synthesize functional SFX and lobby background music via Web Audio API by default, while automatically loading optional `.mp3`/`.ogg` overrides from `frontend/public/audio/`.
