import { z } from 'zod';

const SessionKeySecretSchema = z.object({
  sessionKeySecret: z.string().min(1, {
    message:
      'SESSION_KEY_SECRET is required: set SESSION_KEY_SECRET (generate one with `pnpm generate:secret`)',
  }),
});

function assertSessionKeySecret(sessionKeySecret: string): void {
  SessionKeySecretSchema.parse({ sessionKeySecret });
}

export default assertSessionKeySecret;
