import { randomBytes, createHash } from 'crypto';

export function generateApiKey(): { rawKey: string; keyPrefix: string; hashedKey: string } {
  // Generate random 24 bytes hex token
  const token = randomBytes(24).toString('hex');
  const rawKey = `saas_live_${token}`;
  const keyPrefix = rawKey.substring(0, 16); // e.g. "saas_live_3f9a2b"
  const hashedKey = hashApiKey(rawKey);

  return { rawKey, keyPrefix, hashedKey };
}

export function hashApiKey(key: string): string {
  return createHash('sha256').update(key).digest('hex');
}
