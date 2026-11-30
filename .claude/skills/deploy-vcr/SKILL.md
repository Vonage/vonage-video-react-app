---
name: deploy-vcr
description: Deploy the Vonage Video React reference app (VERA web) to Vonage Cloud Runtime (VCR) — from your machine with pnpm vcr:dev, or with a simple GitHub Actions workflow that deploys whatever gets merged into main, using GitHub secrets. Use when someone wants a shareable HTTPS link, a cloud backend for the Android or iOS VERA app, asks about vcr-dev.yml, vcr.yml.example, vcrBuild.sh, the vcr command, setting up a deploy workflow, or a deploy that fails.
inclusion: manual
---

# Deploying VERA Web to Vonage Cloud Runtime (VCR)

Use `/deploy-vcr` in Claude Code, or `#vera-deploy-vcr` in kiro.

A VCR deploy gives you the whole app on one HTTPS link. That's the easiest way to test on a phone (the camera needs HTTPS) or to give the mobile apps a backend.

There are two ways, both in `docs/DEPLOY_VCR.md`. Do "Before you start" first for either one.

| Way | Section |
|---|---|
| From your machine: `cp vcr.yml.example vcr-dev.yml`, set `application-id`, `pnpm vcr:dev` | Deploy from your machine |
| From GitHub Actions: add six repository secrets and one workflow file; every push to `main` deploys | Deploy from GitHub Actions |
| A deploy that fails | Problems |

Rules that always apply:

- Use a separate Vonage application for VCR. `vcr app generate-keys` replaces the key of the application it runs on.
- Never set `VCR_PORT` in `backend/.env`.
- Sign-in starts off. To turn it on for a deployed app, see `docs/AUTHENTICATION.md` › Quick start.
