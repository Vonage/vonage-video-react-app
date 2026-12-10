type PromiseMap = {
  [key: string]: PromiseWithResolvers<null>;
};

/**
 * Util to block simultaneous calls to a function until the first call resolves
 * @param {Function} fn - function to be blocked, first argument must be a string key
 * @returns {Function} wrapped function
 */
const blockCallsForArgs = <Fn extends (key: string, ...args: never[]) => unknown>(fn: Fn) => {
  const callsInProgress: PromiseMap = {};
  return async (...[key, ...args]: Parameters<Fn>): Promise<Awaited<ReturnType<Fn>>> => {
    if (callsInProgress[key]) {
      await callsInProgress[key].promise;
    } else {
      const promiseWithResolvers = Promise.withResolvers<null>();
      callsInProgress[key] = promiseWithResolvers;
    }
    try {
      return (await fn(key, ...args)) as Awaited<ReturnType<Fn>>;
    } finally {
      callsInProgress[key]?.resolve(null);
      delete callsInProgress[key];
    }
  };
};

export default blockCallsForArgs;
