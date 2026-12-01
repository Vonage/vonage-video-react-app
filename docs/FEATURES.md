# Features

> Back to the [README](../README.md).

The Vonage Video API Reference App for React is a video conferencing app built on the [Vonage Video API](https://developer.vonage.com/en/video/client-sdks/web/overview). It covers one-to-one and multi-participant calls, recording, transcription, screen sharing, reactions and more.

Most features below can be turned on or off. See [Configuration](./CONFIGURATION.md).

## What the app does

- <details>
    <summary>A landing page for users to create and join meeting rooms.</summary>
    <img src="./assets/Welcome.png" alt="Screenshot of landing page">
  </details>
- <details>
    <summary>A waiting room for users to preview their audio and video device settings and set their name before entering a meeting room.</summary>
    <img src="./assets/WaitingRoom.png" alt="Screenshot of waiting room">
  </details>
- <details>
    <summary>A post-call page to navigate users to the landing page, re-enter the left room, and display archive(s), if any.</summary>
    <img src="./assets/Goodbye.png" alt="Screenshot of goodbye page">
  </details>
- A video conferencing "room" supporting around 100 participants and the following features:
  - <details>
      <summary>Input and output device selectors.</summary>
      <img src="./assets/DeviceSelector.png" alt="Screenshot of audio devices selector">
    </details>
  - <details>
      <summary>Noise suppression toggles in meeting room</summary>
      <img src="./assets/NoiseSupression.png" alt="Screenshot of noise supression toggle">
    </details>
  - <details>
      <summary>
        Video effects in meeting and waiting room. You can set predefined images, custom image or slight/strong background blur. Images can be uploaded from local device or URL in these formats: JPG, PNG, GIF or BMP. Video effects are not supported in non-Chromium-based browsers or on iOS.
        
      Please see [OT.hasMediaProcessorSupport](https://vonage.github.io/video-docs/video-js-reference/latest/OT.html#hasMediaProcessorSupport) for more information.
      </summary>
    
      <img src="./assets/BGEffects.png" alt="Screenshot of video effects">
    </details>
  - <details>
      <summary>Composed archiving capabilities to record your meetings.</summary>
      <img src="./assets/Archiving.png" alt="Screenshot of archiving dialog box">
    </details>
  - <details>
      <summary>Individual archiving capabilities to transcript your meetings.</summary>
      <img src="./assets/Transcribing.png" alt="Screenshot of transcript dialog box">
    </details>
  - <details>
      <summary>In-call tools such as screen sharing (subscriber can zoom in/out if hasMediaProcessorSupport), group chat function, and emoji reactions.</summary>
      <img src="./assets/Emojis.png" alt="Screenshot of emojis">
    </details>
  - Active speaker detection.
  - Layout manager with options to display active speaker, screen share, or all participants in a grid view.
  - The dynamic display adjusts to show new joiners, hide video tiles to conserve bandwidth, and show the "next" participant when someone previously speaking leaves.
  - <details>
      <summary>Ability to mute other participants during the meeting.</summary>
      <img src="./assets/MutingParticipant.png" alt="Screenshot of muting participant dialog box">
    </details>
  - <details>
      <summary>Call participant list with audio on/off indicator.</summary>
      <img src="./assets/ParticipantList.png" alt="Screenshot of participant list">
    </details>
  - Meeting information with an easy-to-share URL to join the meeting.
  - <details>
      <summary>A reporting tool to enable participants to file any in-call issues.</summary>
      <img src="./assets/ReportIssue.png" alt="Screenshot of report issue pane">
    </details>
- <details>
    <summary>Advanced settings panel available in both the waiting room and meeting room, allowing fine-grained control over video, audio and metrics.</summary>
    <img src="./assets/Settings.png" alt="Screenshot of advanced settings window">
  </details>

## Why build on it

VERA is a complete video conferencing product, maintained by the Vonage Video team and released under the Apache 2.0 license. You run it as it is, configure it, and extend it with the features your use case needs.

- **Security built in.** Optional OIDC sign-in uses a backend-for-frontend design: the browser never holds a token, sessions live in `HttpOnly` cookies encrypted with AES-256-GCM, and login uses PKCE. The backend sets security headers with Helmet, rate-limits requests, restricts credentialed calls to an allow-list of origins, and signs session keys with its own secret. See [Authentication](./AUTHENTICATION.md) and [Configuration](./CONFIGURATION.md).
- **Tested before every merge.** Unit tests cover every project, and end-to-end tests run on Chrome, Firefox and Mobile Chrome for every pull request from a branch in this repository. See [Testing](./TESTING.md).
- **One backend, three platforms.** The iOS and Android apps use the same backend and the same `app-config.json` and `theme.json` format.
- **Resilient sessions.** When Vonage rotates a session's media server, the app restarts recording on its own once its session and archive webhooks are registered. See [Session Migration](./SESSION_MIGRATION.md).
- **Open source.** You can audit every line, and the code follows the patterns documented in [Architecture](./ARCHITECTURE.md).

The features in the app follow best practices for scalability and security. No packaged solution can guarantee absolute security, but the transparency of open-source code, together with an active open-source community and vendor, helps you address information security challenges in ways a closed-source alternative can't.
