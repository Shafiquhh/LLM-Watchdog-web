import { timingSafeEqual } from 'crypto';

// ============================================================================
// 1. True Access-Order LRU Cache with TTL and Active Sweep
// ============================================================================

export interface CachedAuthRecord {
  workspaceId: string;
  apiKeyId: string;
  plan: string;
  expiresAt: number;
}

const MAX_CACHE_SIZE = 5000;
const CACHE_TTL_MS = 60 * 1000; // 60 seconds

// In JS, Map retains insertion order. By deleting and re-inserting on access,
// the Map functions as a true access-order LRU cache.
const authCache = new Map<string, CachedAuthRecord>();

export function getCachedAuth(hashedKey: string): CachedAuthRecord | null {
  const record = authCache.get(hashedKey);
  if (!record) return null;

  // Check TTL
  if (Date.now() > record.expiresAt) {
    authCache.delete(hashedKey);
    return null;
  }

  // Refresh access order (delete and re-insert makes this entry newest)
  authCache.delete(hashedKey);
  authCache.set(hashedKey, record);
  return record;
}

export function setCachedAuth(hashedKey: string, data: Omit<CachedAuthRecord, 'expiresAt'>): void {
  // Evict oldest (least recently accessed) entry if at capacity
  if (authCache.size >= MAX_CACHE_SIZE) {
    const oldestKey = authCache.keys().next().value;
    if (oldestKey !== undefined) {
      authCache.delete(oldestKey);
    }
  }

  authCache.set(hashedKey, {
    ...data,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });
}

/**
 * Event-driven instant cache invalidation for key revocation.
 */
export function invalidateAuthCache(hashedKey: string): void {
  authCache.delete(hashedKey);
}

// Background sweep for orphaned entries (runs every 5 minutes)
if (typeof setInterval !== 'undefined') {
  const sweepInterval = setInterval(() => {
    const now = Date.now();
    for (const [key, val] of authCache.entries()) {
      if (now > val.expiresAt) {
        authCache.delete(key);
      }
    }
  }, 5 * 60 * 1000);
  if (sweepInterval && typeof sweepInterval.unref === 'function') {
    sweepInterval.unref();
  }
}

// ============================================================================
// 2. Timing-Safe Key Comparison (crypto.timingSafeEqual)
// ============================================================================

export function timingSafeKeyCompare(aHex: string, bHex: string): boolean {
  if (typeof aHex !== 'string' || typeof bHex !== 'string') return false;
  const bufA = Buffer.from(aHex, 'hex');
  const bufB = Buffer.from(bHex, 'hex');
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

// ============================================================================
// 3. Dual-Credential Secret Scrubber
// ============================================================================

const OPENAI_KEY_REGEX = /sk-[a-zA-Z0-9_\-]{20,}/g;
const WATCHDOG_KEY_REGEX = /saas_live_[a-zA-Z0-9_\-]{20,}/g;

export function scrubSecrets(input: string): string {
  if (!input || typeof input !== 'string') return input;
  return input
    .replace(OPENAI_KEY_REGEX, '[REDACTED_PROVIDER_KEY]')
    .replace(WATCHDOG_KEY_REGEX, '[REDACTED_WATCHDOG_KEY]');
}

// ============================================================================
// 4. SSRF & Path Traversal Allowlist
// ============================================================================

const ALLOWED_ENDPOINT_PATHS = new Set([
  'chat/completions',
  'completions',
  'embeddings',
  'models',
  'audio/transcriptions',
  'audio/translations',
  'images/generations',
  'moderations',
]);

export function validateEndpointPath(pathSegments: string[]): { isValid: boolean; sanitizedPath: string } {
  if (!pathSegments || pathSegments.length === 0) {
    return { isValid: false, sanitizedPath: '' };
  }

  // Reject traversal markers, dots, and backslashes
  for (const seg of pathSegments) {
    if (
      seg.includes('..') ||
      seg.includes('/') ||
      seg.includes('\\') ||
      seg.includes('%2e') ||
      seg.includes('%2E') ||
      seg.trim() === '.'
    ) {
      return { isValid: false, sanitizedPath: '' };
    }
  }

  const combined = pathSegments.join('/');
  // Check exact match or known sub-resource (e.g. models/gpt-4o)
  if (ALLOWED_ENDPOINT_PATHS.has(combined) || combined.startsWith('models/')) {
    return { isValid: true, sanitizedPath: combined };
  }

  return { isValid: false, sanitizedPath: '' };
}

// ============================================================================
// 5. In-Memory Sliding Window Rate Limiter
// (Single-instance boundary note: swap with @upstash/redis in cluster)
// ============================================================================

interface RateLimitTracker {
  timestamps: number[];
}

const ipAuthAttempts = new Map<string, RateLimitTracker>();
const keyThroughput = new Map<string, RateLimitTracker>();

export function checkIpAuthRateLimit(ip: string, maxAttempts = 10, windowMs = 60_000): boolean {
  const now = Date.now();
  let tracker = ipAuthAttempts.get(ip);
  if (!tracker) {
    tracker = { timestamps: [] };
    ipAuthAttempts.set(ip, tracker);
  }

  // Filter timestamps outside window
  tracker.timestamps = tracker.timestamps.filter((ts) => now - ts < windowMs);
  if (tracker.timestamps.length >= maxAttempts) {
    return false; // Rate limit exceeded
  }

  tracker.timestamps.push(now);
  return true;
}

export function checkKeyThroughputRateLimit(apiKeyId: string, maxReq = 120, windowMs = 60_000): boolean {
  const now = Date.now();
  let tracker = keyThroughput.get(apiKeyId);
  if (!tracker) {
    tracker = { timestamps: [] };
    keyThroughput.set(apiKeyId, tracker);
  }

  tracker.timestamps = tracker.timestamps.filter((ts) => now - ts < windowMs);
  if (tracker.timestamps.length >= maxReq) {
    return false;
  }

  tracker.timestamps.push(now);
  return true;
}

// ============================================================================
// 6. Streaming Byte Counter (Non-spoofable 10MB limit on chunked streams)
// ============================================================================

export const MAX_REQUEST_BODY_BYTES = 10 * 1024 * 1024; // 10MB

export class PayloadTooLargeError extends Error {
  constructor(message = 'Payload Too Large: Request body exceeds 10MB limit') {
    super(message);
    this.name = 'PayloadTooLargeError';
  }
}

export async function readStreamWithLimit(
  stream: ReadableStream<Uint8Array> | null,
  maxBytes = MAX_REQUEST_BODY_BYTES
): Promise<Uint8Array> {
  if (!stream) return new Uint8Array(0);

  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      if (value) {
        totalBytes += value.byteLength;
        if (totalBytes > maxBytes) {
          await reader.cancel();
          throw new PayloadTooLargeError();
        }
        chunks.push(value);
      }
    }
  } finally {
    reader.releaseLock();
  }

  const merged = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return merged;
}
