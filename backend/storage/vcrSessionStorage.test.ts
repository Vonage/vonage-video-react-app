import { expect, it, vi } from 'vitest';

const values = new Map<string, unknown>();
const lists = new Map<string, unknown[]>();

const redisLikeInstanceState = {
  get: (key: string) => Promise.resolve(values.get(key) ?? null),
  set: (key: string, value: unknown) => Promise.resolve(void values.set(key, value)),
  delete: (key: string) => Promise.resolve(void (lists.delete(key) || values.delete(key))),
  expire: vi.fn(() => Promise.resolve('1')),
  listAppend: (list: string, value: unknown) => {
    lists.set(list, [...(lists.get(list) ?? []), value]);
    return Promise.resolve(String(lists.get(list)?.length));
  },
  listPrepend: (list: string, value: unknown) => {
    lists.set(list, [value, ...(lists.get(list) ?? [])]);
    return Promise.resolve(String(lists.get(list)?.length));
  },
  listTrim: (list: string, startPos: number, endPos: number) =>
    Promise.resolve(void lists.set(list, (lists.get(list) ?? []).slice(startPos, endPos + 1))),
  listRange: (list: string, startPos: number, endPos: number) =>
    Promise.resolve((lists.get(list) ?? []).slice(startPos, endPos + 1)),
};

vi.mock('@vonage/vcr-sdk', () => ({
  vcr: { getInstanceState: () => redisLikeInstanceState },
}));

const VcrSessionStorage = (await import('./vcrSessionStorage')).default;

it('gives a pod that claims second the first pod key, and lets setSession replace it', async () => {
  const firstPod = new VcrSessionStorage();
  const secondPod = new VcrSessionStorage();

  await firstPod.claimSessionKeyForRoomName({ roomName: 'daily', sessionKey: 'first-pod-key' });
  const secondPodKey = await secondPod.claimSessionKeyForRoomName({
    roomName: 'daily',
    sessionKey: 'second-pod-key',
  });

  expect(secondPodKey).toEqual('first-pod-key');
  expect(redisLikeInstanceState.expire).toHaveBeenCalledTimes(1);

  await secondPod.setSession({ roomName: 'daily', sessionKey: 'replacement-key', sessionId: 'id' });

  expect(await firstPod.getSessionKeyByRoomName({ roomName: 'daily' })).toEqual('replacement-key');
});

it('stores the captions restart flag with a 60 second expiry, and deletes it when cleared', async () => {
  const storage = new VcrSessionStorage();
  redisLikeInstanceState.expire.mockClear();

  await storage.setCaptionsRestartFlag({ sessionId: 'session-1', captionsId: 'captions-1' });

  expect(await storage.getCaptionsRestartFlag({ sessionId: 'session-1' })).toEqual('captions-1');
  expect(redisLikeInstanceState.expire).toHaveBeenCalledWith('session-1:captionsRestartFlag', 60);

  await storage.setCaptionsRestartFlag({ sessionId: 'session-1', captionsId: null });

  expect(await storage.getCaptionsRestartFlag({ sessionId: 'session-1' })).toBeNull();
});
