import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import InMemorySessionStorage from '../inMemorySessionStorage';
import type { SessionStorage } from '../sessionStorage';

describe('InMemorySessionStorage', () => {
  let storage: SessionStorage;

  const room = 'testRoom';
  const sessionKey = 'session123';
  const sessionId = 'vonage-session-id';

  beforeEach(() => {
    storage = new InMemorySessionStorage();
  });

  describe('setSession / getSessionKeyByRoomName', () => {
    it('should store and retrieve a session key by room name', async () => {
      await storage.setSession({ roomName: room, sessionKey, sessionId });
      const result = await storage.getSessionKeyByRoomName({ roomName: room });
      expect(result).toBe(sessionKey);
    });
  });

  describe('getSessionKeyBySessionId', () => {
    it('should return the session key after a session is created', async () => {
      await storage.setSession({ roomName: room, sessionKey, sessionId });
      const result = await storage.getSessionKeyBySessionId({ sessionId });
      expect(result).toBe(sessionKey);
    });
  });

  describe('setCaptionsId / getCaptionsId', () => {
    it('should set and retrieve captionsId', async () => {
      await storage.setSession({ roomName: room, sessionKey, sessionId });
      await storage.setCaptionsId({ sessionId, captionsId: 'captionsABC' });
      const captionsId = await storage.getCaptionsId({ sessionId });
      expect(captionsId).toBe('captionsABC');
    });

    it('should throw when setting captionsId for a non-existent session', async () => {
      await expect(storage.setCaptionsId({ sessionId, captionsId: 'captionsABC' })).rejects.toThrow(
        `Session for id: ${sessionId} does not exist. Cannot set captionsId.`
      );
    });

    it('should overwrite captionsId when set again', async () => {
      await storage.setSession({ roomName: room, sessionKey, sessionId });
      await storage.setCaptionsId({ sessionId, captionsId: 'captionsABC' });
      await storage.setCaptionsId({ sessionId, captionsId: 'captionsXYZ' });
      const captionsId = await storage.getCaptionsId({ sessionId });
      expect(captionsId).toBe('captionsXYZ');
    });
  });

  describe('setSession without a room name', () => {
    it('keeps a separate captionsId for each session', async () => {
      await storage.setSession({ sessionKey: 'key-a', sessionId: 'session-a' });
      await storage.setSession({ sessionKey: 'key-b', sessionId: 'session-b' });
      await storage.setCaptionsId({ sessionId: 'session-a', captionsId: 'captions-a' });
      await storage.setCaptionsId({ sessionId: 'session-b', captionsId: 'captions-b' });

      expect(await storage.getCaptionsId({ sessionId: 'session-a' })).toBe('captions-a');
      expect(await storage.getCaptionsId({ sessionId: 'session-b' })).toBe('captions-b');
    });
  });

  describe('setSession idempotency', () => {
    it('preserves archiveIds and captionsId when setSession is called again for the same room', async () => {
      await storage.setSession({ roomName: room, sessionKey, sessionId });
      await storage.setArchiveIds({ sessionId, archiveIds: ['archive-1'] });
      await storage.setCaptionsId({ sessionId, captionsId: 'captions-1' });

      await storage.setSession({ roomName: room, sessionKey, sessionId });

      expect(await storage.getArchiveIds({ sessionId })).toEqual(['archive-1']);
      expect(await storage.getCaptionsId({ sessionId })).toBe('captions-1');
    });
  });

  describe('setArchiveIds / getArchiveIds', () => {
    it('should set and retrieve archive ids', async () => {
      await storage.setSession({ roomName: room, sessionKey, sessionId });
      await storage.setArchiveIds({ sessionId, archiveIds: ['archive1', 'archive2'] });
      const archiveIds = await storage.getArchiveIds({ sessionId });
      expect(archiveIds).toEqual(['archive1', 'archive2']);
    });

    it('should throw when setting archive ids for a non-existent session', async () => {
      await expect(storage.setArchiveIds({ sessionId, archiveIds: ['archive1'] })).rejects.toThrow(
        `Session for id: ${sessionId} does not exist. Cannot set archiveIds.`
      );
    });
  });

  describe('setServerRotationPending / getServerRotationPending', () => {
    it('should set and retrieve the pending flag', async () => {
      await storage.setSession({ roomName: room, sessionKey, sessionId });
      await storage.setServerRotationPending({ sessionId, pending: 2 });
      expect(await storage.getServerRotationPending({ sessionId })).toBe(2);
    });

    it('should silently no-op for an unknown sessionId', async () => {
      await expect(
        storage.setServerRotationPending({ sessionId, pending: 1 })
      ).resolves.toBeUndefined();
    });
  });

  describe('setCaptionsRestartFlag / getCaptionsRestartFlag', () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    it('should set and retrieve the flag', async () => {
      await storage.setSession({ roomName: room, sessionKey, sessionId });
      await storage.setCaptionsRestartFlag({ sessionId, captionsId: 'captions-abc' });
      expect(await storage.getCaptionsRestartFlag({ sessionId })).toBe('captions-abc');
    });

    it('should clear the flag when set to null', async () => {
      await storage.setSession({ roomName: room, sessionKey, sessionId });
      await storage.setCaptionsRestartFlag({ sessionId, captionsId: 'captions-abc' });
      await storage.setCaptionsRestartFlag({ sessionId, captionsId: null });
      expect(await storage.getCaptionsRestartFlag({ sessionId })).toBeNull();
    });

    it('should expire the flag after 60 seconds', async () => {
      vi.useFakeTimers();
      await storage.setSession({ roomName: room, sessionKey, sessionId });
      await storage.setCaptionsRestartFlag({ sessionId, captionsId: 'captions-abc' });

      vi.advanceTimersByTime(59_999);
      expect(await storage.getCaptionsRestartFlag({ sessionId })).toBe('captions-abc');

      vi.advanceTimersByTime(2);
      expect(await storage.getCaptionsRestartFlag({ sessionId })).toBeNull();
    });

    it('should silently no-op for an unknown sessionId', async () => {
      await expect(
        storage.setCaptionsRestartFlag({ sessionId, captionsId: 'captions-abc' })
      ).resolves.toBeUndefined();
      expect(await storage.getCaptionsRestartFlag({ sessionId })).toBeNull();
    });

    it('keeps the flag isolated between sessions', async () => {
      await storage.setSession({ sessionKey: 'key-a', sessionId: 'session-a' });
      await storage.setSession({ sessionKey: 'key-b', sessionId: 'session-b' });
      await storage.setCaptionsRestartFlag({ sessionId: 'session-a', captionsId: 'captions-a' });

      expect(await storage.getCaptionsRestartFlag({ sessionId: 'session-a' })).toBe('captions-a');
      expect(await storage.getCaptionsRestartFlag({ sessionId: 'session-b' })).toBeNull();
    });
  });

  describe('setTranscriptionWithSummary / getTranscriptionWithSummary', () => {
    it('should default to true and retrieve the preference once set', async () => {
      await storage.setSession({ roomName: room, sessionKey, sessionId });
      expect(await storage.getTranscriptionWithSummary({ sessionId })).toBe(true);

      await storage.setTranscriptionWithSummary({ sessionId, withSummary: false });
      expect(await storage.getTranscriptionWithSummary({ sessionId })).toBe(false);
    });

    it('should ignore writes and return true for an unknown sessionId', async () => {
      await expect(
        storage.setTranscriptionWithSummary({ sessionId, withSummary: false })
      ).resolves.toBeUndefined();
      expect(await storage.getTranscriptionWithSummary({ sessionId })).toBe(true);
    });
  });
});
