---
name: deploy-vcr
description: Deploy the Vonage Video React reference app (VERA web) to Vonage Cloud Runtime (VCR) — your own test instance with pnpm vcr:dev, a preview for a pull request by commenting vcr:deploy, and the automatic deploy when a pull request is merged into develop. Use when someone wants a shareable HTTPS link for testing, a cloud backend for the Android or iOS VERA app, asks about vcr-dev.yml, vcr.yml.example, vcrBuild.sh, the vcr command, the "vcr:deploy" / "vcr:remove" comments, or a deploy that fails.
inclusion: manual
---

# Deploying VERA Web to Vonage Cloud Runtime (VCR)

Use `/deploy-vcr` in Claude Code, or `#vera-deploy-vcr` in kiro.

A VCR deploy gives you the whole app on one HTTPS link. That's the easiest way to test on a phone (the camera needs HTTPS) or to give the mobile apps a backend.

| Way | Where the steps are |
|---|---|
| Your own instance from your machine (`pnpm vcr:dev`, `vcr-dev.yml`) | `docs/DEPLOY_VCR.md` › Deploy from your machine |
| Your own instance from GitHub Actions, with GitHub secrets | `docs/DEPLOY_VCR.md` › Deploy from GitHub Actions |
| Pull request preview (`vcr:deploy` / `vcr:remove` comments), shared `dev` instance, production | `docs/VONAGE_CI.md` › Deployments |
| A deploy that fails | "Problems" in `docs/DEPLOY_VCR.md`, then in `docs/VONAGE_CI.md` |

Rules that always apply:

- Use a separate Vonage application for VCR. `vcr app generate-keys` replaces the key of the application it runs on.
- Never set `VCR_PORT` in `backend/.env`.
- `vcr-gha.yml` is only for the team's CI. Don't deploy with it yourself.
