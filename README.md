# autopmf-core

Agnostic AutoPMF core for running feedback-driven product iteration in any repository through a project-level config contract.

## Stack

- TypeScript with strict mode
- Vitest for TDD
- ESLint + Prettier for code quality
- Husky + lint-staged for pre-commit checks
- GitHub Actions for CI

## Current scope

The first implemented slice is configuration loading:

- reads `autopmf.config.json` from a target project root
- reads `autopmf.config.yaml` from a target project root
- validates the config with Zod
- returns clear errors for missing or invalid files

The second implemented slice is command execution:

- runs configured project commands in the target project root
- returns structured `exitCode`, `stdout`, and `stderr`
- fails fast when a requested command is not declared in the project contract

The CLI now supports:

- `autopmf init` to generate a starter `autopmf.config.json`
- `autopmf run <test|build|deploy>` to execute commands declared in project config
- `autopmf feedback pull` to fetch raw feedback from the configured HTTP provider
- `autopmf feedback mark-processed <timestamp...>` to mark feedback items as processed
- `autopmf cycle [--mark-processed]` to pull, normalize, summarize, and optionally mark processed feedback

## Scripts

```bash
npm test
npm run lint
npm run build
npm run format
```

## CLI

```bash
autopmf init
autopmf run test
autopmf run build
autopmf run deploy
autopmf feedback pull
autopmf feedback mark-processed 2026-01-01T00:00:00.000Z
autopmf cycle --mark-processed
```

## Next steps

- add deploy adapters
- add feedback parsing and normalization
- add planner integration for turning summaries into change proposals
