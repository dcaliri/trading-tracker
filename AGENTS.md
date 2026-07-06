# AGENTS.md

Guidelines for AI agents and contributors working in this repository.

## API documentation must stay in sync

This project keeps its OpenAPI spec at `backend/public/openapi.json`, which is served at `/docs` (Swagger UI).

- Any change that **adds, changes, or removes a backend API endpoint** MUST also update `backend/public/openapi.json` so the spec matches the implementation.
- This applies to **every spec-driven change** (OpenSpec): the proposal should include a task to update the OpenAPI spec, and the implementation must perform that update before the change is archived.
- The OpenAPI spec is the single source of truth for what the API exposes. Do not leave endpoints undocumented.

## OpenSpec workflow

- Specs live in `openspec/specs/` and changes in `openspec/changes/`. Archive completed changes into `openspec/changes/archive/`.
- Before archiving a change, sync its delta specs into the main specs so `openspec/specs/` reflects shipped behavior.
