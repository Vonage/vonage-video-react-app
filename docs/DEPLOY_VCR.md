# Deploy to Vonage Cloud Runtime

[Vonage Cloud Runtime](https://developer.vonage.com/en/vonage-cloud-runtime/overview) (VCR) hosts VERA in production. One instance serves the backend and the built frontend over HTTPS, and is also the backend for the iOS and Android apps. On VCR, the backend stores room sessions in VCR's storage. On any other host it keeps them in memory, so to host elsewhere, implement the `SessionStorage` interface in `backend/storage/sessionStorage.ts` for your datastore and return it from `backend/sessionStorageService.ts`.

This guide shows two ways to deploy:

- **From GitHub Actions**, with a workflow that deploys every merge into `main`.
- **From your machine**, with `pnpm vcr:dev`, which deploys your working copy.

Sign-in follows `AUTH_ENABLED` (see [Authentication › Quick start](./AUTHENTICATION.md#quick-start)), except that `pnpm vcr:dev` always turns it off.

> Back to the [README](../README.md).

## Before you start

A deployed VERA uses two Vonage applications:

- **The video application** creates the video sessions. It's the application from [Getting Started › Create a Vonage application](./GETTING_STARTED.md#2-create-a-vonage-application), whose ID and private key are in `backend/.env` as `VONAGE_APP_ID` and `VONAGE_PRIVATE_KEY`.
- **The VCR application** links your VCR instance, the running deployment of the app, to the Vonage platform. Its ID goes in `application-id` in `vcr-dev.yml`, the VCR config file you create in the deploy steps below. VCR keeps this application's private key itself, so you never download it.

1. **Install the VCR CLI.** Follow the [installation instructions](https://developer.vonage.com/en/vonage-cloud-runtime/getting-started/working-locally#cli-installation).
2. **Configure it.** `vcr configure` asks for your Vonage API key and secret, which are in the [Vonage dashboard](https://dashboard.vonage.com), and a region:

   ```bash
   vcr configure
   ```

3. **Create the VCR application:**

   ```bash
   vcr app create --name vera-vcr
   ```

   Note the `id` it prints. You need it for `vcr-dev.yml`. If you create the application in the Vonage dashboard instead, run `vcr app generate-keys --app-id <id>` on it afterwards so VCR can use it.

   > ⚠️ Never run `vcr app generate-keys` on the video application. It replaces that application's keys, so the private key in `backend/.env` stops working.

## Deploy from your machine

1. **Create your config file** (it is not committed):

   ```bash
   cp vcr.yml.example vcr-dev.yml
   ```

   In `vcr-dev.yml`, replace `${DEV_VCR_APP_ID}` in `application-id` with the VCR application ID from [Before you start](#before-you-start). Set `project.name` and `instance.name` to your own names. A VCR project groups instances, and `vcr deploy` creates the project and the instance if they don't exist. Deploying with the same names as someone else on the same Vonage account replaces their instance.

2. **Deploy:**

   ```bash
   pnpm vcr:dev
   ```

   This builds the app, writes the backend settings into the build (first `env.defaults.sh`, then your `backend/.env`), and uploads it. The link is printed at the end.

Good to know:

- `pnpm vcr:dev` sets `AUTH_ENABLED='false'` in the build, whatever `backend/.env` says.
- `backend/.env` needs working Vonage credentials and a `SESSION_KEY_SECRET`. It must **not** contain `VCR_PORT`; VCR sets that itself.
- `frontend/.env` is included in the build too. Clear anything there you don't want deployed, and leave `API_URL` empty.
- If your pnpm version isn't exactly 12.11.2, the build installs that version globally on your machine.

**Remove your instance:** `pnpm vcr:dev rm`. This only works for the default names (`vonage-video-react-app` / `vera-dev`). If you changed them, run `vcr instance rm --project-name <yours> --instance-name <yours>`.

## Deploy from GitHub Actions

One workflow deploys every push to `main`, so whatever gets merged goes live. It uses the same build as `pnpm vcr:dev`. The values come from GitHub secrets and are written into the build's `.env` file, the same way `pnpm vcr:dev` writes your `backend/.env`.

1. **Add these repository secrets** (Settings › Secrets and variables › Actions):

   | Secret | Value |
   |---|---|
   | `VONAGE_APP_ID` | The video application's ID, as in `backend/.env` |
   | `VONAGE_PRIVATE_KEY` | The video application's private key, the whole file |
   | `SESSION_KEY_SECRET` | A new `pnpm generate:secret` value |
   | `VCR_APP_ID` | The VCR application's ID, from [Before you start](#before-you-start) |
   | `VCR_API_KEY` | Your Vonage API key |
   | `VCR_API_SECRET` | Your Vonage API secret |

2. **Add `.github/workflows/deploy-vcr.yml`:**

   ```yaml
   name: Deploy to VCR
   on:
     push:
       branches: [main]
     workflow_dispatch:
   permissions:
     contents: read
   jobs:
     deploy:
       runs-on: ubuntu-22.04
       steps:
         - uses: actions/checkout@v5
         - uses: pnpm/action-setup@v6
           with:
             version: 12.11.2
         - uses: actions/setup-node@v5
           with:
             node-version-file: .nvmrc
             cache: pnpm
         - name: Install the VCR CLI
           run: |
             curl --proto =https --max-redirs 0 -fsSL https://raw.githubusercontent.com/Vonage/cloud-runtime-cli/main/script/install.sh -o install.sh
             sudo bash install.sh
         - name: Write the backend settings and the VCR config
           env:
             VONAGE_APP_ID: ${{ secrets.VONAGE_APP_ID }}
             VONAGE_PRIVATE_KEY: ${{ secrets.VONAGE_PRIVATE_KEY }}
             SESSION_KEY_SECRET: ${{ secrets.SESSION_KEY_SECRET }}
             VCR_APP_ID: ${{ secrets.VCR_APP_ID }}
           run: |
             cp backend/.env.example backend/.env
             printf "VONAGE_APP_ID='%s'\nVONAGE_PRIVATE_KEY='%s'\nSESSION_KEY_SECRET='%s'\n" \
               "$VONAGE_APP_ID" "$VONAGE_PRIVATE_KEY" "$SESSION_KEY_SECRET" >> backend/.env
             sed -e "s/\${DEV_VCR_APP_ID}/$VCR_APP_ID/" -e "s/name: vera-dev/name: vera/" \
               vcr.yml.example > vcr-dev.yml
         - name: Build
           env:
             AUTH_ENABLED: 'false'
           run: bash vcrBuild.dev.sh
         - name: Deploy
           working-directory: backend/dist
           env:
             VCR_API_KEY: ${{ secrets.VCR_API_KEY }}
             VCR_API_SECRET: ${{ secrets.VCR_API_SECRET }}
           run: |
             set -o pipefail
             vcr deploy --filename vcr-dev.yml \
               --api-key "$VCR_API_KEY" \
               --api-secret "$VCR_API_SECRET" \
               --region aws.euw1 \
               --graphql-endpoint https://graphql.euw1.runtime.vonage.cloud/v1/graphql \
               --timeout 15m 2>&1 | tee deploy.log
             grep -Fxq '| Instance has been deployed!' deploy.log
   ```

3. **Push to `main`**, or run the workflow from the Actions tab. The link is printed in the log of the Deploy step.

Good to know:

- The workflow deploys to project `vonage-video-react-app`, instance `vera`, in region `aws.euw1`. To change them, edit the `sed` line and the `--region` and `--graphql-endpoint` values.
- The other backend values (`AUTH_ENABLED`, `CORS_ALLOWED_ORIGINS`, the sign-in defaults) come from `backend/.env.example` and `env.defaults.sh`. To change one, add it to the `printf` line, with its value in a GitHub secret if it is sensitive.
- Set `CORS_ALLOWED_ORIGINS` to the instance's `https` origin in the `printf` line. `backend/.env.example` has `*`, which is meant for local development.
- To turn on sign-in, set `AUTH_ENABLED='true'` and the provider values from [Authentication › With a real provider](./AUTHENTICATION.md#with-a-real-provider) in the `printf` line, and `AUTH_ENABLED: 'true'` in the Build step, which shows the Log out button. With sign-in on and an `https` redirect URI, the backend refuses to start with `CORS_ALLOWED_ORIGINS='*'`.

## Use it from the mobile apps

Use the instance link without a slash at the end: Android `BASE_API_URL` in `local.properties`, iOS in its config.

## Problems

| You see | Fix |
|---|---|
| `./backend/.env file not found` or `./vcr-dev.yml not found` | Do the steps in [Deploy from your machine](#deploy-from-your-machine). |
| The app opens but rooms fail | Check the instance logs for `Missing config values for Vonage`: the backend settings are missing credentials. |
| Local setup broke right after VCR setup | You ran `vcr app generate-keys` on the video application. Generate a new private key for it in the Vonage dashboard, put it in `backend/.env`, and use a different application as the VCR application. |
| Build fails with `--frozen-lockfile` | `pnpm-lock.yaml` is out of date. Run `pnpm install` and commit it. |
