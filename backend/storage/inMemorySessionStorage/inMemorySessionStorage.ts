/* eslint-disable @typescript-eslint/require-await */
import { SessionStorage } from '../sessionStorage';

const CAPTIONS_RESTART_FLAG_TTL_MS = 60_000;

interface SessionData {
  sessionKey: string;
  captionsId: string | null;
  archiveIds: string[];
  serverRotationPending: number;
  transcriptionWithSummary: boolean;
  captionsRestartFlag: { captionsId: string; expiresAtMs: number } | null;
}

class InMemorySessionStorage implements SessionStorage {
  private sessions: { [sessionId: string]: SessionData } = {};
  private sessionKeyByRoomName: { [roomName: string]: string } = {};

  async getSessionKeyByRoomName({ roomName }: { roomName: string }): Promise<string | null> {
    return this.sessionKeyByRoomName[roomName] ?? null;
  }

  async getSessionKeyBySessionId({ sessionId }: { sessionId: string }): Promise<string | null> {
    return this.sessions[sessionId]?.sessionKey ?? null;
  }

  async setSession({
    roomName,
    sessionKey,
    sessionId,
  }: {
    roomName?: string;
    sessionKey: string;
    sessionId: string;
  }): Promise<void> {
    const existingSession = this.sessions[sessionId];
    this.sessions[sessionId] = existingSession
      ? { ...existingSession, sessionKey }
      : {
          sessionKey,
          captionsId: null,
          archiveIds: [],
          serverRotationPending: 0,
          transcriptionWithSummary: true,
          captionsRestartFlag: null,
        };
    if (roomName) {
      this.sessionKeyByRoomName[roomName] = sessionKey;
    }
  }

  async claimSessionKeyForRoomName({
    roomName,
    sessionKey,
  }: {
    roomName: string;
    sessionKey: string;
  }): Promise<string> {
    this.sessionKeyByRoomName[roomName] ??= sessionKey;

    return this.sessionKeyByRoomName[roomName];
  }

  private getSessionBySessionId(sessionId: string): SessionData | undefined {
    return this.sessions[sessionId];
  }

  async setCaptionsId({
    sessionId,
    captionsId,
  }: {
    sessionId: string;
    captionsId: string | null;
  }): Promise<void> {
    const session = this.getSessionBySessionId(sessionId);
    if (!session) {
      throw new Error(`Session for id: ${sessionId} does not exist. Cannot set captionsId.`);
    }
    session.captionsId = captionsId;
  }

  async getCaptionsId({ sessionId }: { sessionId: string }): Promise<string | null> {
    return this.getSessionBySessionId(sessionId)?.captionsId || null;
  }

  async setArchiveIds({
    sessionId,
    archiveIds,
  }: {
    sessionId: string;
    archiveIds: string[];
  }): Promise<void> {
    const session = this.getSessionBySessionId(sessionId);
    if (!session) {
      throw new Error(`Session for id: ${sessionId} does not exist. Cannot set archiveIds.`);
    }
    session.archiveIds = archiveIds;
  }

  async getArchiveIds({ sessionId }: { sessionId: string }): Promise<string[]> {
    return this.getSessionBySessionId(sessionId)?.archiveIds ?? [];
  }

  async setServerRotationPending({
    sessionId,
    pending,
  }: {
    sessionId: string;
    pending: number;
  }): Promise<void> {
    const session = this.getSessionBySessionId(sessionId);
    if (!session) return;
    session.serverRotationPending = pending;
  }

  async getServerRotationPending({ sessionId }: { sessionId: string }): Promise<number> {
    return this.getSessionBySessionId(sessionId)?.serverRotationPending ?? 0;
  }

  async setCaptionsRestartFlag({
    sessionId,
    captionsId,
  }: {
    sessionId: string;
    captionsId: string | null;
  }): Promise<void> {
    const session = this.getSessionBySessionId(sessionId);
    if (!session) return;
    session.captionsRestartFlag =
      captionsId === null
        ? null
        : { captionsId, expiresAtMs: Date.now() + CAPTIONS_RESTART_FLAG_TTL_MS };
  }

  async getCaptionsRestartFlag({ sessionId }: { sessionId: string }): Promise<string | null> {
    const session = this.getSessionBySessionId(sessionId);
    if (!session?.captionsRestartFlag) return null;

    if (Date.now() > session.captionsRestartFlag.expiresAtMs) {
      session.captionsRestartFlag = null;
      return null;
    }

    return session.captionsRestartFlag.captionsId;
  }

  async setTranscriptionWithSummary({
    sessionId,
    withSummary,
  }: {
    sessionId: string;
    withSummary: boolean;
  }): Promise<void> {
    const session = this.getSessionBySessionId(sessionId);
    if (!session) return;
    session.transcriptionWithSummary = withSummary;
  }

  async getTranscriptionWithSummary({ sessionId }: { sessionId: string }): Promise<boolean> {
    return this.getSessionBySessionId(sessionId)?.transcriptionWithSummary ?? true;
  }
}

export default InMemorySessionStorage;
