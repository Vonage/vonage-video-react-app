---
name: configure
description: Change how the Vonage Video React reference app (VERA web) behaves without writing code — turn features on or off (chat, captions, recording, post-call transcription, screen share, emojis, background effects, noise suppression, device selection, waiting room, advanced settings, report issue, video stats), change languages, default layout or resolution, change colours with theme.json, point the frontend at another backend, or try a setting only on your machine with frontend/.env. Use when someone edits app-config.json, env.sh, env.defaults.sh, theme.json or frontend/.env, mentions pnpm sync:env or pnpm sync:theme-tokens, or says a setting "isn't taking effect". To ADD a new setting use the feature-flag guide.
inclusion: fileMatch
fileMatchPattern: ['app-config.json', 'env.sh', 'env.defaults.sh', 'theme.json', 'frontend/.env*']
---

# Changing VERA Web settings

In kiro this loads by itself when a config file is open; otherwise use `#vera-configure`. To add a brand-new setting, use `/feature-flag` (Claude Code) or `#vera-feature-flags` (kiro).

The steps live in `docs/CONFIGURATION.md`:

| Task | Section |
|---|---|
| Turn a feature on or off, change languages, try a value only locally | Common changes |
| A change does nothing | Common changes › My change does nothing (go through it in order) |
| Which `app-config.json` key becomes which `env.sh` name | Frontend (the mapping table) |
| `frontend/.env`, `API_URL`, `TUNNEL_DOMAIN`, the Log out button | Things to know about the mapping |
| `env.defaults.sh` | Environment Configuration, Things to know about the mapping |
| Colours and fonts | UI Customization |
| Credentials, secrets, CORS, Jira | Backend |
| Sign-in | `docs/AUTHENTICATION.md` |

Rules that always apply:

- Don't change code in `frontend/src` to turn a feature on or off.
- Never edit `env.sh` by hand. Edit `app-config.json`, then `pnpm sync:env`.
- Restart `pnpm dev` after every change.
- A theme change also changes screenshot tests: `/record-snapshots` (`#vera-snapshot-tests`).
