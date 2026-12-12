import type { ConfigService } from '@nestjs/config';
import type { CookieOptions } from 'express';
import type { EnvConfig } from '../config/env.schema';

export const AUTH_COOKIE_NAME = 'hangr_token';
export const JWT_EXPIRY_SECONDS = 7 * 24 * 60 * 60; // 7 days

export function buildAuthCookieOptions(
  configService: ConfigService<EnvConfig, true>,
): CookieOptions {
  const isProd = configService.get('NODE_ENV', { infer: true }) === 'production';
  const cookieDomain = configService.get('COOKIE_DOMAIN', { infer: true });

  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
    ...(cookieDomain ? { domain: cookieDomain } : {}),
  };
}
