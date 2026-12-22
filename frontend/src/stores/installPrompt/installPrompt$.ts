import createGlobalState from 'react-global-state-hooks/createGlobalState';

export type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<unknown>;
};

const initialState = null as BeforeInstallPromptEvent | null;

const installPrompt$ = createGlobalState(initialState, {
  name: 'installPrompt',
  actions: {
    offer(event: BeforeInstallPromptEvent) {
      return ({ setState }) => {
        setState(event);
      };
    },
    clear() {
      return ({ setState }) => {
        setState(null);
      };
    },
    install() {
      return async ({ getState, setState }) => {
        const event = getState();
        // the browser accepts each prompt event only once
        setState(null);
        await event?.prompt();
      };
    },
  },
});

export default installPrompt$;
