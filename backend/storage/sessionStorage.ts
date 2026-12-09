export interface SessionStorage {
  getSessionKeyByRoomName(args: { roomName: string }): Promise<string | null>;
  getSessionKeyBySessionId(args: { sessionId: string }): Promise<string | null>;
  setSession(args: { roomName?: string; sessionKey: string; sessionId: string }): Promise<void>;
  claimSessionKeyForRoomName(args: { roomName: string; sessionKey: string }): Promise<string>;

  setCaptionsId(args: { sessionId: string; captionsId: string | null }): Promise<void>;
  getCaptionsId(args: { sessionId: string }): Promise<string | null>;

  setArchiveIds(args: { sessionId: string; archiveIds: string[] }): Promise<void>;
  getArchiveIds(args: { sessionId: string }): Promise<string[]>;

  setServerRotationPending(args: { sessionId: string; pending: number }): Promise<void>;
  getServerRotationPending(args: { sessionId: string }): Promise<number>;

  setCaptionsRestartFlag(args: { sessionId: string; captionsId: string | null }): Promise<void>;
  getCaptionsRestartFlag(args: { sessionId: string }): Promise<string | null>;

  setTranscriptionWithSummary(args: { sessionId: string; withSummary: boolean }): Promise<void>;
  getTranscriptionWithSummary(args: { sessionId: string }): Promise<boolean>;
}
