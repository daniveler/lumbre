# 0011. AI-assisted development process

- **Status:** Accepted
- **Date:** 2026-12-28

## Context

The project is built with an AI coding assistant, on a two-week first milestone, while the owner learns TypeScript
and wants a portfolio that shows professional practice. Financial data rules out unreviewed code.

## Decision

A hybrid process:

1. **Light specs** per feature in `docs/specs/` (what it must do, acceptance criteria, technical design, tasks).
2. **Vertical slices**: each feature goes end to end (DB → server → UI → test) in a small pull request, following
   explore → plan (approved by the owner) → implement → commit.
3. **Tests first for critical logic**: domain rules, statistics, recommendations, importers, crypto, auth guards.
   E2E tests cover the main user journeys.
4. **Review**: CI, an automated AI review (`/code-review`) and the owner's review before merging.
5. **Shared context**: `CLAUDE.md` (conventions), ADRs (decisions) and `docs/TASKS.md` (task log with history,
   updated in the same PR that completes a task).

Language: code, commits, ADRs and specs in English; README in English and Spanish; UI in Spanish and English.

## Alternatives considered

- **"Vibe coding"** — fast but unreviewed; unacceptable with financial data.
- **Full spec-driven development** (Spec Kit / Kiro style) — more documentation than a solo project needs.
- **Strict TDD for everything** — slow for UI work within the milestone.
- **Parallel multi-agent development** — coordination cost without a team.

## Consequences

- Every change is small, reviewed and traceable to a task ID.
- The owner reviews every PR, which doubles as TypeScript learning.
