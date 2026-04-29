# Architecture

`autopmf-core` is being built as a portable controller that runs against any repository exposing an `AutoPMF` contract.

## Principles

- The core owns orchestration, validation, and guardrails.
- Target projects declare behavior through config, not hardcoded integrations.
- Providers abstract feedback, metrics, and deploy mechanisms.

## Initial module layout

- `src/core/config`
  - schema and loading for project config
- `src/core/execution`
  - command runner for target project scripts
- `src/core/feedback`
  - feedback provider adapters plus feed normalization
- `src/cli.ts`
  - CLI entrypoint for `init`, `run`, `feedback`, and `cycle`
- `tests/core/config`
  - behavior-first tests for config loading
- `tests/core/execution`
  - behavior-first tests for command execution

## Planned growth

- `src/core/loop`
- `src/core/planning`
- `src/providers/feedback`
- `src/providers/deploy`
- `src/providers/metrics`
