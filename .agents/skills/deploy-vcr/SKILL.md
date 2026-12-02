---
name: deploy-vcr
description: Deploy the Vonage Video React reference app (VERA web) to Vonage Cloud Runtime (VCR) — from your machine with pnpm vcr:dev, or with a GitHub Actions workflow that deploys whatever gets merged into main, using GitHub secrets. Also routes the Vonage team's pull request previews (the vcr:deploy / vcr:remove comments) and shared instances. Use when someone wants to deploy to production, a cloud backend for the Android or iOS VERA app, asks about vcr-dev.yml, vcr.yml.example, vcrBuild.sh, the vcr command, setting up a deploy workflow, or a deploy that fails.
---

# Deploying VERA Web to Vonage Cloud Runtime (VCR)

Use `/deploy-vcr`.

VCR hosts VERA in production: one instance serves the backend and the built frontend over HTTPS, and is the backend for the iOS and Android apps.

`docs/DEPLOY_VCR.md` shows two ways to deploy. Do "Before you start" first for either one.

| Way | Section |
|---|---|
| From your machine: `cp vcr.yml.example vcr-dev.yml`, set `application-id`, `pnpm vcr:dev` | Deploy from your machine |
| From GitHub Actions: add six repository secrets and one workflow file; every push to `main` deploys | Deploy from GitHub Actions |
| A deploy that fails | Problems |
| Pull request previews (`vcr:deploy` / `vcr:remove` comments), the shared `dev` and production instances (Vonage team) <!-- vonage-only --> | `docs/VONAGE_TEAM.md` |

Rules that always apply:

- A deploy uses two Vonage applications: the video application in `backend/.env`, and the VCR application in `application-id` of `vcr-dev.yml`. Never run `vcr app generate-keys` on the video application; it replaces that application's keys.
- Never set `VCR_PORT` in `backend/.env`.
- To turn on sign-in with the GitHub Actions deploy, set `AUTH_ENABLED='true'` in two places: the `printf` line that writes `backend/.env` (backend), and the Build step's `env` (Log out button). See `docs/DEPLOY_VCR.md` › Deploy from GitHub Actions.
