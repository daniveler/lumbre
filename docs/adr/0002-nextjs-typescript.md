# 0002. Next.js (App Router) with strict TypeScript

- **Status:** Accepted
- **Date:** 2026-12-28

## Context

The owner is strongest in React, Node/Express and JavaScript. The project needs a server (auth, encryption, external
APIs, database access) and a React UI, deployed as a single unit (ADR 0001).

## Decision

- **Next.js 16 (App Router)** as the full-stack framework: React Server Components, Server Actions and Route
  Handlers; `proxy.ts` for request-level session handling. Cache Components and Partial Prefetching stay enabled.
- **TypeScript in strict mode** everywhere, plus `noUncheckedIndexedAccess`, `noImplicitOverride` and
  `noFallthroughCasesInSwitch`. External input (forms, Excel, API responses) is validated with **Zod**, which also
  provides the types.
- **pnpm** as package manager; Node.js ≥ 24.15.

## Alternatives considered

- **React SPA + separate API (Vite + NestJS/Fastify)** — clearer API boundary but more setup and two deployables.
- **JavaScript + JSDoc** — no new syntax, but weaker checks, awkward generics and an unusual choice for a portfolio.
- **Plain JavaScript** — fastest start, but the module contract and financial data would be unchecked.

## Consequences

- The module contract (ADR 0006) is enforced by the compiler.
- Types flow from Drizzle schemas to server actions to UI.
- Learning curve on TypeScript for the owner; concepts are explained as they appear in reviews.
- Next.js 16 differs from older documentation: the bundled docs in `node_modules/next/dist/docs/` are the reference.
