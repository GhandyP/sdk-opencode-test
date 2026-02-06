# Biology Exam Evaluator v2.0

This is a modular, expandable skeleton for grading biology exams using a custom evaluator agent.

## Quick Start

1. Install deps in this folder:

```bash
npm install
```

2. Create env file from template:

```bash
cp .env.example .env
```

3. Run:

```bash
node src/index.mjs
```

To use a custom exam JSON:

```bash
node src/index.mjs src/data/sample-biology-exam.json
```

## Structure

- src/cli: command-line entrypoints
- src/config: defaults and environment mapping
- src/data: sample datasets
- src/domain: domain models and constants
- src/evaluators: evaluator registry (custom agent)
- .opencode/agents: OpenCode agent files (runtime)
- src/pipelines: orchestration flows
- src/prompts: prompt builders
- src/reports: output reporters
- src/services: external integrations (OpenCode)
- src/storage: persistence (future)
- src/types: shared types and interfaces
- src/utils: helpers
- src/validation: input validation rules

## Notes

- This is a skeleton meant for incremental expansion.
- The biology rubric and prompts live in src/prompts.
- The evaluator agent id is defined in src/evaluators.
- The agent profile lives in .opencode/agents/biology-evaluator.md.
- The agent is registered in opencode.json as biology-evaluator.
- `.env` is loaded automatically at startup.
