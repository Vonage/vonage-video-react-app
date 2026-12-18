# Deploy with Docker

Run VERA on your own server with [Docker Compose](https://docs.docker.com/compose/). One container runs the backend and serves the built frontend, and [Caddy](https://caddyserver.com/) in front of it gets an HTTPS certificate from Let's Encrypt. Browsers only allow the camera and microphone on HTTPS pages, so a public deployment needs it.

Use this guide when you can't use [Vonage Cloud Runtime](./DEPLOY_VCR.md).

> Back to the [README](../README.md).

## Before you start

- **A server** with [Docker Engine and the Compose plugin](https://docs.docker.com/engine/install/) (`docker compose version` prints `v2` or later).
- **A domain**, for example `video.example.com`, with a DNS `A` or `AAAA` record pointing at the server.
- **Ports 80 and 443 open** on the server. Caddy uses port 80 to get the certificate and redirects it to HTTPS.
- **A Vonage application** with video enabled, from [Getting Started › Create a Vonage application](./GETTING_STARTED.md#2-create-a-vonage-application).

## Deploy

1. **Clone the repository** on the server:

   ```bash
   git clone https://github.com/Vonage/vonage-video-react-app.git
   cd vonage-video-react-app
   ```

2. **Create the backend settings:**

   ```bash
   cp backend/.env.example backend/.env
   ```

   Set at least these values in `backend/.env`:

   | Variable | Value |
   |---|---|
   | `VONAGE_APP_ID` | Your Vonage application ID |
   | `VONAGE_PRIVATE_KEY` | The application's private key, in quotes. It can span several lines |
   | `SESSION_KEY_SECRET` | A random secret: `openssl rand -base64 32` |
   | `CORS_ALLOWED_ORIGINS` | `https://` followed by your domain, for example `https://video.example.com` |

   Don't set `VCR_PORT`: it turns on Vonage Cloud Runtime storage, which only works on VCR. Every other backend setting is in [Configuration › Backend](./CONFIGURATION.md).

3. **Configure the web app** (optional). Edit `app-config.json` and `theme.json` as described in [Configuration](./CONFIGURATION.md). They are built into the image, so changes need a rebuild. `frontend/.env` is not copied into the image.

4. **Set your domain.** Create a `.env` file in the repository root, next to `docker-compose.yml`:

   ```bash
   DOMAIN=video.example.com
   ```

5. **Build and start:**

   ```bash
   docker compose up -d --build
   ```

   The first build takes a few minutes. Caddy waits until the backend passes its health check, then requests the certificate.

6. **Check it works:**

   ```bash
   docker compose ps
   curl https://video.example.com/_/health
   ```

   Then open `https://video.example.com` and create a room. If something fails, read the logs with `docker compose logs backend` or `docker compose logs caddy`.

### Try it on your machine

Put these two lines in the root `.env`:

```bash
DOMAIN=localhost
API_URL=https://localhost
```

Caddy then signs the certificate with its own local authority instead of Let's Encrypt, so your browser warns about it until you accept it. `API_URL` is needed because on a `localhost` page with no `API_URL`, the web app calls the backend at `http://localhost:3345`, which the container doesn't publish.

## Update or change settings

| Change | Command |
|---|---|
| New version of VERA | `git pull`, then `docker compose up -d --build` |
| `app-config.json`, `theme.json` or `API_URL` | `docker compose up -d --build` |
| `backend/.env` | `docker compose up -d --force-recreate backend` |
| `DOMAIN` or `Caddyfile` | `docker compose up -d --force-recreate caddy` |

Caddy keeps its certificates in the `caddy-data` volume, so recreating it doesn't request new ones.

## Require sign-in

Sign-in works the same as in any other deployment: see [Authentication › With a real provider](./AUTHENTICATION.md#with-a-real-provider). With Docker, use your domain in the URLs you register with the provider:

- `OIDC_WEB_REDIRECT_URI`: `https://video.example.com/auth/callback`. Any path works, because the backend serves the callback on this URL's path.
- `OIDC_POST_LOGOUT_REDIRECT_URI`: `https://video.example.com/`.

Set `AUTH_ENABLED='true'` and an `AUTH_COOKIE_SECRET` (`openssl rand -base64 32`). With sign-in on and an `https` redirect URI, the backend refuses to start if `CORS_ALLOWED_ORIGINS` is `*`.

## Webhooks

To use the features driven by Vonage webhooks, such as [session migration](./SESSION_MIGRATION.md), register their URLs on your domain in the [Vonage dashboard](https://dashboard.vonage.com/applications), for example `https://video.example.com/v2/hooks/session`.

## Backend only

Build the image without the web app when only the [Android or iOS app](./GETTING_STARTED.md#backend-for-the-android-or-ios-app) or [your own frontend](#use-your-own-frontend) uses the backend. Add this to the root `.env`:

```bash
BUILD_SCOPE=backend
```

Then run `docker compose up -d --build`. The API routes work as before, and pages such as `/` no longer load. In the mobile apps, set the base API URL to `https://` followed by your domain. Native apps don't send an `Origin` header, so `CORS_ALLOWED_ORIGINS` doesn't affect them.

## Use your own frontend

You can host the web app somewhere else, either your own build of `frontend/` or a different app, and use this deployment as its backend. Run the backend as in [Backend only](#backend-only), and give it the backend's domain, for example `api.example.com`.

1. **Allow the frontend's origin.** Add it to `CORS_ALLOWED_ORIGINS` in `backend/.env`, for example `https://app.example.com`, then recreate the backend.
2. **Point the frontend at the backend.** For VERA's frontend, set `API_URL` when you build it:

   ```bash
   pnpm install
   API_URL=https://api.example.com pnpm build frontend
   ```

   Host the contents of `frontend/dist` on any static web server over HTTPS. Configure it to answer unknown paths with `index.html`, because room links such as `/room/<name>` are handled in the browser.

Sign-in doesn't work this way. The backend sets its session cookies on the host of `OIDC_WEB_REDIRECT_URI` only, so the browser doesn't send them to a backend on another host. To require sign-in, serve the web app from the backend instead: put your frontend changes in `frontend/` and use the default build.

## Limits

- **One backend container.** Outside VCR, the backend keeps room sessions in memory. Don't scale the `backend` service, and expect a restart to lose them. To keep them, implement `SessionStorage` (`backend/storage/sessionStorage.ts`) for your datastore and return it from `backend/sessionStorageService.ts`.
- **One proxy in front.** The backend trusts exactly one reverse proxy to report the client's IP address, which the rate limits use. If you put another proxy or a load balancer in front of Caddy, the backend sees that proxy's address for every client, so all clients share one rate limit.
