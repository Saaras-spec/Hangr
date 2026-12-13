import { ExecutionContext, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { describe, expect, it, vi } from 'vitest';
import type { EnvConfig } from '../../config/env.schema';
import { AuthService } from '../auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { OriginGuard } from './origin.guard';

function createMockContext(req: Record<string, unknown>, isPublic = false): {
  context: ExecutionContext;
  reflector: Reflector;
} {
  const reflector = {
    getAllAndOverride: vi.fn().mockReturnValue(isPublic),
  } as unknown as Reflector;

  const context = {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({
      getRequest: () => req,
      getResponse: () => ({}),
    }),
  } as unknown as ExecutionContext;

  return { context, reflector };
}

describe('Security Guards & DTOs', () => {
  it('OriginGuard rejects cross-origin POST/PATCH/DELETE and allows same-origin or GET', () => {
    const configService = {
      get: (key: keyof EnvConfig) => (key === 'WEB_URL' ? 'http://127.0.0.1:3000' : ''),
    } as unknown as ConfigService<EnvConfig, true>;

    const guard = new OriginGuard(configService);

    const crossOriginPost = createMockContext({
      method: 'POST',
      headers: { origin: 'https://evil.example.com' },
    });
    expect(() => guard.canActivate(crossOriginPost.context)).toThrow(ForbiddenException);

    const crossRefererDelete = createMockContext({
      method: 'DELETE',
      headers: { referer: 'https://evil.example.com/attack.html' },
    });
    expect(() => guard.canActivate(crossRefererDelete.context)).toThrow(ForbiddenException);

    const sameOriginPost = createMockContext({
      method: 'POST',
      headers: { origin: 'http://127.0.0.1:3000' },
    });
    expect(guard.canActivate(sameOriginPost.context)).toBe(true);

    const crossOriginGet = createMockContext({
      method: 'GET',
      headers: { origin: 'https://evil.example.com' },
    });
    expect(guard.canActivate(crossOriginGet.context)).toBe(true);
  });

  it('JwtAuthGuard allows @Public() routes and rejects unauthenticated protected routes with 401', async () => {
    const publicCtx = createMockContext({ headers: {}, cookies: {} }, true);
    const publicGuard = new JwtAuthGuard(publicCtx.reflector);
    expect(publicGuard.canActivate(publicCtx.context)).toBe(true);

    const protectedCtx = createMockContext({ headers: {}, cookies: {} }, false);
    const protectedGuard = new JwtAuthGuard(protectedCtx.reflector);
    vi.spyOn(Object.getPrototypeOf(JwtAuthGuard.prototype), 'canActivate').mockRejectedValueOnce(
      new UnauthorizedException(),
    );
    await expect(protectedGuard.canActivate(protectedCtx.context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('AuthService.toUserDto never exposes googleId', () => {
    const authService = new AuthService(
      {} as never,
      {} as never,
    );

    const dto = authService.toUserDto({
      id: 'user-1',
      email: 'user@example.com',
      name: 'Test User',
      image: null,
      googleId: 'secret-google-sub-123',
      createdAt: new Date('2026-01-01T00:00:00Z'),
    });

    expect(dto).not.toHaveProperty('googleId');
    expect(dto).toEqual({
      id: 'user-1',
      email: 'user@example.com',
      name: 'Test User',
      image: null,
      createdAt: '2026-01-01T00:00:00.000Z',
    });
  });
});
