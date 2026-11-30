# Features

> Back to the [README](../README.md).

The Vonage Video API Reference App for React demonstrates the best practices for integrating the [Vonage Video API](https://developer.vonage.com/en/video/client-sdks/web/overview) with your application for various use cases, from one-to-one and multi-participant video calling to recording, screen sharing, reactions, and more.

Every feature below can be turned on or off. See [Configuration](./CONFIGURATION.md).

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

The Vonage Video API Reference App for React provides developers an easy-to-setup way to get started with using our APIs with React.

The application is open-source, so you can not only get started quickly, but easily extend it with features needed for your use case. Any features already implemented in the Reference App use best practices for scalability and security.

As a commercial open-source project, you can also count on a solid information security architecture. While no packaged solution can guarantee absolute security, the transparency that comes with open-source software, combined with the proactive and responsive open-source community and vendors, provides significant advantages in addressing information security challenges compared to closed-source alternatives.
