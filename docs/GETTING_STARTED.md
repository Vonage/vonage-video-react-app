# Getting Started

This guide takes you from a fresh copy of the code to a video call running on your machine. Run every command from the root folder of the project.

> Back to the [README](../README.md). For every available setting, see [Configuration](./CONFIGURATION.md). For how the code is organised, see [Architecture](./ARCHITECTURE.md).

## 1. Install the tools

- **Node.js 22.** With [nvm](https://github.com/creationix/nvm), run `nvm install && nvm use`; it reads the version from `.nvmrc`.
- **pnpm 12 or newer:**

  ```bash
  npm i -g pnpm@12.11.2
  ```

  Avoid `corepack enable` for this project. Corepack currently ships pnpm 11, which does not set the executable bit on package binaries, so scripts fail with "Permission denied".

Check what you have:

```bash
node -v   # v22.x
pnpm -v   # 12 or newer
```

## 2. Create a Vonage application

You need a Vonage account. You can create one at the [Vonage API Dashboard](https://dashboard.vonage.com/applications).

Once logged in, navigate to the [Applications page](https://dashboard.vonage.com/applications) via the main dashboard menu:

<details close>
<summary>Applications dashboard view</summary>
<img src="./assets/readme/1-dashboard-applications.png" alt="Applications dashboard" style="max-width: 100%; height: auto;" />
</details>

If you don't already have an application, create a new one:

<details close>
<summary>Create new app</summary>
<img src="./assets/readme/2-create-app.png" alt="Create app button" style="max-width: 100%; height: auto;" />
</details>

During the setup process, make sure to:

- Provide a name for your application.
- Generate and download the public and private keys.
- Enable **Video** capabilities.

Refer to the following image for visual guidance:

<details close>
<summary>Configuring a new app</summary>
<img src="./assets/readme/3-create-app-form.png" alt="Create app form" style="max-width: 100%; height: auto;" />
</details>

You need two things from it in step 4: the **Application ID** and the **private key** file.

## 3. Install the project

```bash
pnpm install
```

- pnpm is the only way to install. `yarn install` and `npm install` are blocked on purpose and tell you so, because a second lockfile would drift from `pnpm-lock.yaml`.
- The first install also downloads the browsers for the end-to-end tests, so it can take a few minutes.
- Installed an older checkout with yarn? Any `pnpm` script notices and offers to run `pnpm install` for you. Accept it.

## 4. Create `backend/.env`

```bash
cp backend/.env.example backend/.env
pnpm generate:secret     # prints a random secret on the last line
```

Open `backend/.env` and fill in:

```ini
VIDEO_SERVICE_PROVIDER='vonage'
VONAGE_APP_ID='<your application id>'
VONAGE_PRIVATE_KEY='-----BEGIN PRIVATE KEY-----
...paste the whole key file here...
-----END PRIVATE KEY-----'
SESSION_KEY_SECRET='<the secret from pnpm generate:secret>'
```

- **`VONAGE_APP_ID`** is on the [Applications page](https://dashboard.vonage.com/applications).
- **`VONAGE_PRIVATE_KEY`** is the content of the key file you downloaded, inside single quotes. Paste the key itself, not the path to the file.
- **`SESSION_KEY_SECRET`** signs session keys. Use a new secret for each variable and each environment.

The rest of the example file already works locally:

- `backend/.env.example` sets `AUTH_ENABLED='false'`. To require sign-in, see [Authentication › Quick start](./AUTHENTICATION.md#quick-start).
- `CORS_ALLOWED_ORIGINS='*'` is right for local work. An empty value stops the backend.
- Never set `VCR_PORT` on your machine. It is only for Vonage Cloud Runtime.

Never commit `backend/.env`, and never share the key or the secrets. Every other backend setting is described in [Configuration › Backend](./CONFIGURATION.md#backend-backendenv).

## 5. Run

```bash
pnpm dev
```

Open [http://localhost:5173](http://localhost:5173). The backend runs on port **3345** and the local OIDC provider on **3346**.

**Check it runs:** create a room, allow your camera and microphone, then open the room link in a second tab. When both tabs show both videos, the app is running.

- `pnpm dev frontend` or `pnpm dev backend` runs only one part, without the local OIDC provider.
- `pnpm dev debug` lets you attach a debugger to the backend on port 9229.

## Something went wrong?

| You see | Fix |
|---|---|
| `Dependencies cannot be installed with yarn` / `npm` | Use `pnpm install`. |
| `pnpm … is too old` or `Permission denied` | `npm i -g pnpm@12.11.2`, then `pnpm install`. |
| `Missing config values for Vonage` | Fill `VONAGE_APP_ID` and `VONAGE_PRIVATE_KEY` in `backend/.env`. |
| `ZodError` about `authSessionCookieName`, `oidcScopes`, … | Sign-in is on and `backend/.env` lacks the project-level auth settings named in the error. Add them (`backend/.env.example` has all of them with their default values), or set `AUTH_ENABLED='false'`. |
| `authCookieSecret: must be 32 bytes` | Put a new `pnpm generate:secret` value in `AUTH_COOKIE_SECRET`. |
| `SESSION_KEY_SECRET is required when AUTH_ENABLED is true` | Put a new `pnpm generate:secret` value in `SESSION_KEY_SECRET`. |
| The page can't reach `localhost:3346` | Sign-in is on but the local OIDC provider isn't running. Use plain `pnpm dev`, or turn sign-in off. |
| `EADDRINUSE` on 3345 or 3346, or Vite uses 5174 | An old run is still going. Find and stop it: `lsof -iTCP:3345 -sTCP:LISTEN`. |
| `yarn: command not found` | The git hooks, a few scripts (`ts-check`, `quality-check`, `test:ui`, `test:core`, `test:common`, `test:api`, `common:hash:update`, and `test:backend` without a file) and the Playwright auto-start still call `yarn` internally. Use the pnpm commands in [Testing](./TESTING.md), which avoid it. For the git hooks and the sign-in tests there is no pnpm-only way yet, so install yarn until those are switched to pnpm. |
| A setting change does nothing | See [Configuration › My change does nothing](./CONFIGURATION.md#my-change-does-nothing). |

## Next steps

- [Turn features on or off, change the theme or the languages](./CONFIGURATION.md)
- [Deploy to production](./DEPLOY_VCR.md)
- [Require users to sign in](./AUTHENTICATION.md#quick-start)
- [Run the tests](./TESTING.md)

---

## More ways to run

### Production-style run

```bash
pnpm start
```

This builds everything and serves it on port 3345. It copies `backend/.env` into the build, so run it again after you change `.env`.

### Open your local app on other devices

To join calls from phones and other computers while you develop, expose your local frontend and backend with **ngrok**. Phones need HTTPS for the camera, and ngrok provides it.

1. Create an account at [ngrok](https://dashboard.ngrok.com/signup) if you haven't already.

2. Follow the [Setup and Installation instructions](https://dashboard.ngrok.com/get-started/setup/) for your operating system to install and configure ngrok.

3. **Start the application locally first:**

    ```bash
    pnpm dev
    ```

    Make sure both the backend server (port 3345) and frontend dev server (port 5173) are running before proceeding to the next step.

4. **Create secure tunnels for both frontend and backend:**

    **Set up ngrok configuration:**

    First, find your ngrok config file location:
    ```bash
    ngrok config check
    ```

    Create or edit the ngrok configuration file (typically located at `~/Library/Application Support/ngrok/ngrok.yml` on macOS; `~/.config/ngrok/ngrok.yml` on Linux and `%HOMEPATH%\AppData\Local\ngrok\ngrok.yml` on Windows) with the following content:

    ```yaml
    version: "2"
    tunnels:
      frontend:
        addr: 5173
        proto: http
      backend:
        addr: 3345
        proto: http
    ```

    **Start both tunnels:**
    ```bash
    ngrok start backend frontend
    ```

    This command will create publicly accessible HTTPS URLs for both your frontend and backend. The output will appear in your terminal, similar to the image below:

    <details close>
    <summary>ngrok output example</summary>
    <img src="./assets/readme/4-forwarding.png" alt="ngrok tunnel example" style="max-width: 100%; height: auto;" />
    </details>

5. **Copy the domains** from both outputs and set them in [`frontend/.env`](../frontend/.env.example) (create it from `.env.example` if it doesn't exist). `API_URL` and `TUNNEL_DOMAIN` are runtime/environment values and are not part of `app-config.json`, so they are configured here rather than via `pnpm sync:env`:

    ```bash
    API_URL=https://your-backend-domain.ngrok.io
    TUNNEL_DOMAIN=your-frontend-domain.ngrok.io
    ```

    **Note:** ngrok assigns temporary domains. You'll need to update these values each time the domains change. No `pnpm sync:env` is required — restart the dev server to pick them up.

6. **Open the provided frontend Forwarding URL** in your browser. This exposes your entire application publicly, allowing devices on any network to access it.


### Backend for the Android or iOS app

Run only the backend, with sign-in off (`AUTH_ENABLED='false'` in `backend/.env`):

```bash
pnpm dev backend
```

The Android emulator reaches it at `http://10.0.2.2:3345`.

### Storybook

Storybook is available for developing and testing UI components in isolation.

To run Storybook for the frontend:

```bash
pnpm storybook frontend
```

This will start the Storybook dev server at [http://localhost:6006](http://localhost:6006).

To run Storybook for the UI library:

```bash
pnpm storybook ui
```

This will start the Storybook dev server at [http://localhost:6007](http://localhost:6007).
