import { vi } from 'vitest';

const mockVonageConfig = () => {
  return {
    default: vi.fn().mockImplementation(() => {
      return {
        apiKey: 'test-api-key',
        apiSecret: 'test-api-secret',
        applicationId: 'test-application-id',
        privateKey: 'test-private-key',
        provider: 'vonage',
        sessionKeySecret: process.env.SESSION_KEY_SECRET,
        gollumUrl: 'https://example.com',
        loggerVerbose: false,
        authEnabled: false,
      };
    }),
  };
};
export default mockVonageConfig;
