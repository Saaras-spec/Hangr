import { describe, expect, it } from 'vitest';
import { validateEnv } from './env.schema';

const validEnv = {
  DATABASE_URL: 'postgresql://hangr:hangr@127.0.0.1:5432/hangr',
  REDIS_URL: 'redis://127.0.0.1:6379',
  S3_ENDPOINT: 'https://example-project.storage.supabase.co/storage/v1/s3',
  S3_REGION: 'us-east-1',
  S3_BUCKET: 'hangr-media',
  S3_ACCESS_KEY: 'test-access-key',
  S3_SECRET_KEY: 'test-secret-key',
  S3_FORCE_PATH_STYLE: 'true',
  GOOGLE_CLIENT_ID: 'google-client-id',
  GOOGLE_CLIENT_SECRET: 'google-client-secret',
  GOOGLE_CALLBACK_URL: 'http://127.0.0.1:4000/api/v1/auth/google/callback',
  JWT_SECRET: 'super-secret-jwt-token-at-least-16-chars',
  WEB_URL: 'http://127.0.0.1:3000',
  API_URL: 'http://127.0.0.1:4000',
  COOKIE_DOMAIN: 'example.com',
};

describe('validateEnv', () => {
  it('accepts a valid environment configuration and coerces fields', () => {
    const parsed = validateEnv(validEnv);
    expect(parsed.PORT).toBe(4000);
    expect(parsed.NODE_ENV).toBe('development');
    expect(parsed.S3_FORCE_PATH_STYLE).toBe(true);
    expect(parsed.S3_BUCKET).toBe('hangr-media');
  });

  it('throws when required variables are missing', () => {
    const { DATABASE_URL: _removed, ...incomplete } = validEnv;
    expect(() => validateEnv(incomplete)).toThrow(/DATABASE_URL/);
  });

  it('throws when JWT_SECRET is shorter than 32 characters', () => {
    expect(() =>
      validateEnv({
        ...validEnv,
        JWT_SECRET: 'a'.repeat(31),
      }),
    ).toThrow(/JWT_SECRET/);
  });

  it('throws when WEB_URL is not a valid URL', () => {
    expect(() =>
      validateEnv({
        ...validEnv,
        WEB_URL: 'not-a-url',
      }),
    ).toThrow(/WEB_URL/);
  });

  it('accepts missing COOKIE_DOMAIN', () => {
    const { COOKIE_DOMAIN: _removed, ...withoutCookieDomain } = validEnv;
    const parsed = validateEnv(withoutCookieDomain);
    expect(parsed.COOKIE_DOMAIN).toBeUndefined();
  });

  it('accepts empty string COOKIE_DOMAIN and treats it as undefined', () => {
    const parsed = validateEnv({
      ...validEnv,
      COOKIE_DOMAIN: '',
    });
    expect(parsed.COOKIE_DOMAIN).toBeUndefined();
  });
});
