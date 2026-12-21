# Features

> Back to the [README](../README.md).

The Vonage Video API Reference App for React is a video conferencing app built on the [Vonage Video API](https://developer.vonage.com/en/video/client-sdks/web/overview). It covers one-to-one and multi-participant calls, recording, transcription, screen sharing, reactions and more. The [feature list](../README.md#features) is in the README, and most features can be turned on or off in [Configuration](./CONFIGURATION.md).

## Why build on it

VERA is a complete video conferencing product, maintained by the Vonage Video team under the Apache 2.0 license. Run it as it is, configure it, or extend it for your use case.

- **Security built in.** Optional OIDC sign-in uses a backend-for-frontend design: the browser never holds a token, sessions live in `HttpOnly` cookies encrypted with AES-256-GCM, and login uses PKCE. The backend sets security headers with Helmet, rate-limits requests, restricts credentialed calls to an allow-list of origins, and signs session keys with its own secret. See [Authentication](./AUTHENTICATION.md) and [Configuration](./CONFIGURATION.md).
- **Tested before every merge.** Unit tests cover every project, and end-to-end tests run on Chrome, Firefox and Mobile Chrome for every pull request from a branch in this repository. See [Testing](./TESTING.md).
- **One backend, three platforms.** The iOS and Android apps use the same backend and the same `app-config.json` and `theme.json` format.
- **Resilient sessions.** When Vonage rotates a session's media server, the app restarts recording and live captions on its own once its session, archive and captions webhooks are registered. See [Session Migration](./SESSION_MIGRATION.md).
- **Open source.** You can audit every line, and the code follows the patterns documented in [Architecture](./ARCHITECTURE.md).

The features in the app follow best practices for scalability and security. No packaged solution can guarantee absolute security, but the transparency of open-source code, together with an active open-source community and vendor, helps you address information security challenges in ways a closed-source alternative can't.
