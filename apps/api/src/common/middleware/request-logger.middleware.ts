import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

@Injectable()
export class RequestLoggerMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(req: Request, res: Response, next: NextFunction): void {
    const start = Date.now();
    const { method, originalUrl } = req;
    const safePath = originalUrl.split('?')[0];

    res.on('finish', () => {
      const durationMs = Date.now() - start;
      this.logger.log(`${method} ${safePath} ${res.statusCode} ${durationMs}ms`);
    });

    next();
  }
}
