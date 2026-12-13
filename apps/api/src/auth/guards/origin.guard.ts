import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import type { EnvConfig } from '../../config/env.schema';

const STATE_CHANGING_METHODS = new Set(['POST', 'PATCH', 'DELETE']);

function parseOrigin(rawUrl: string): string | null {
  try {
    return new URL(rawUrl).origin;
  } catch {
    return null;
  }
}

@Injectable()
export class OriginGuard implements CanActivate {
  private readonly allowedOrigin: string;

  constructor(configService: ConfigService<EnvConfig, true>) {
    const webUrl = configService.get('WEB_URL', { infer: true });
    this.allowedOrigin = new URL(webUrl).origin;
  }

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    if (!STATE_CHANGING_METHODS.has(req.method.toUpperCase())) {
      return true;
    }

    const originHeader = req.headers.origin;
    if (typeof originHeader === 'string' && originHeader.length > 0) {
      const origin = parseOrigin(originHeader);
      if (origin !== this.allowedOrigin) {
        throw new ForbiddenException('Cross-origin request rejected');
      }
      return true;
    }

    const refererHeader = req.headers.referer;
    if (typeof refererHeader === 'string' && refererHeader.length > 0) {
      const refererOrigin = parseOrigin(refererHeader);
      if (refererOrigin !== this.allowedOrigin) {
        throw new ForbiddenException('Cross-origin referer rejected');
      }
    }

    return true;
  }
}
