# 0005. Application-level encryption of sensitive fields

- **Status:** Accepted
- **Date:** 2026-12-28

## Context

Lumbre will store personal finance data (bank movements, positions) and personal writing (reading notes, reviews,
quotes). The hosting provider encrypts disks at rest, but anyone with database access could still read the data.

## Decision

Sensitive fields and files are encrypted **in our server before they reach the database or storage**:

- `Cipher` port in `src/core/crypto` with an `AesGcmCipher` implementation (AES-256-GCM, random IV per value,
  authentication tag).
- Ciphertext format carries a key version prefix (e.g. `v1:`) so keys can be rotated.
- The key comes from `APP_ENCRYPTION_KEY` (base64, 32 bytes) in the environment; different keys per environment.
- Reading module: notes, reviews and quotes. Finance modules: amounts, descriptions, positions and the original
  bank Excel files.

## Alternatives considered

- **Provider disk encryption only** — does not protect against database-level access.
- **Postgres-side encryption (pgsodium / Vault)** — keys and plaintext handling inside the database; ties us to
  provider-specific extensions.

## Consequences

- Encrypted columns cannot be filtered, sorted or aggregated in SQL; those computations happen in the server. This is
  acceptable for the data volume of a personal app.
- Losing the key means losing the data: keys are stored in the hosting secrets and in the owner's password manager.
- Exports (ADR 0006) decrypt data for the requesting user only.
- CI's E2E job uses a fixed, test-only key (in `ci.yml`); demo and production each have their own key in the
  hosting secrets (first used by the Reading notes and quotes, T-045).
