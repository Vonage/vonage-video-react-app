---
name: run-tests
description: Find and run the right tests in the Vonage Video React reference app (VERA web) with pnpm — which command runs which file (Vitest for frontend, backend and libs; Playwright for end-to-end and sign-in tests), how to run one file, watch/debug/coverage, what the git hooks and CI check, and why a test passes locally but fails in CI. Use when someone asks how to run, debug or fix a test, edits a *.spec.ts(x) or *.test.ts(x) file, a git hook fails, or wants to know what CI checks before a pull request.
inclusion: fileMatch
fileMatchPattern: ['**/*.spec.ts', '**/*.spec.tsx', '**/*.test.ts', '**/*.test.tsx']
---

# Running tests in VERA Web

In kiro this loads by itself when a test file is open; otherwise use `#vera-testing`. For screenshot tests see `/record-snapshots` (`#vera-snapshot-tests`).

Run the smallest test that proves your change. One file takes seconds.

The commands live in `docs/TESTING.md`:

| Task | Section |
|---|---|
| Which command runs my file | Which command |
| Unit test behaviour, `env.partialUpdate`, backend tests | Unit tests |
| Rules checked in review | Unit tests › Writing tests |
| Playwright, credentials, `pnpm start`, sign-in tests | End-to-end tests |
| Git hooks and pull request CI | What runs automatically |
| Passes locally, fails in CI | What runs automatically › Works locally, fails in CI |
