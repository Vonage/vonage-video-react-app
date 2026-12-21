import installPrompt$, { type BeforeInstallPromptEvent } from './installPrompt$';

const listenForInstallPrompt = () => {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    installPrompt$.actions.offer(event as BeforeInstallPromptEvent);
  });

  window.addEventListener('appinstalled', () => installPrompt$.actions.clear());
};

export default listenForInstallPrompt;
