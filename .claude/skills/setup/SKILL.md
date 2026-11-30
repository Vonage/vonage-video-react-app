---
name: setup
description: First-time setup and "why won't it start" help for the Vonage Video React reference app (VERA web). Use when someone sets up the repo, installs dependencies with pnpm, runs the app for the first time, or hits errors like "Dependencies cannot be installed with yarn/npm", "pnpm … is too old", "Permission denied", "Missing config values for Vonage", a ZodError when the backend starts (authSessionCookieName, oidcScopes, authCookieSecret, sessionKeySecret, corsAllowedOrigins), "yarn: command not found", wrong Node version, git hook failures, the video-reference-apps-common hash check, or ports 3345/3346/5173 already in use. Also use when the Android or iOS VERA app needs a backend.
inclusion: manual
---

# VERA Web — Setup

Use `/setup` in Claude Code, or `#vera-setup` in kiro.

Check first, then fix only what is broken. Run every command from the repo root.

## Check

```bash
node -v; cat .nvmrc                 # should be Node 22
pnpm -v                             # should be 12 or newer
test -d node_modules/.pnpm && echo "installed" || echo "not installed with pnpm"
test -f backend/.env && echo "backend/.env found" || echo "backend/.env missing"
lsof -iTCP:3345 -iTCP:3346 -iTCP:5173 -sTCP:LISTEN   # is something already running?
```

## Fix

The steps live in `docs/GETTING_STARTED.md`. Follow the section for what the check found missing:

| Missing or broken | Section |
|---|---|
| Node or pnpm | 1. Install the tools |
| Vonage application ID or private key | 2. Create a Vonage application |
| `node_modules` | 3. Install the project |
| `backend/.env` | 4. Create `backend/.env` |
| An error message | "Something went wrong?" |

- Sign-in on: `docs/AUTHENTICATION.md` › Quick start.
- Phones, the Android or iOS backend, Storybook, `pnpm start`: "More ways to run" in `docs/GETTING_STARTED.md`.
- Features, theme or backend URL: `/configure` (Claude Code) or `#vera-configure` (kiro).
- Cloud deploy: `/deploy-vcr` or `#vera-deploy-vcr`.
- Git hooks and the `libs/common` hash check: `docs/CONTRIBUTING.md` › Git hooks.

## Remember

- Never commit `backend/.env`, `frontend/.env`, `vcr-dev.yml` or `integration-tests/auth/backend.env`.
- Don't edit `env.sh` by hand; it is generated.
- Pull requests go to `develop`, not `main`.
