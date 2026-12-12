import type { UserDto } from '@hangr/shared';
import { Controller, Get, HttpCode, HttpStatus, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthGuard } from '@nestjs/passport';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import type { EnvConfig } from '../config/env.schema';
import {
  AUTH_COOKIE_NAME,
  buildAuthCookieOptions,
  JWT_EXPIRY_SECONDS,
} from './auth.constants';
import { AuthService } from './auth.service';
import { type AuthenticatedUser, CurrentUser } from './decorators/current-user.decorator';
import { JwtAuthGuard } from './guards/jwt-auth.guard';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService<EnvConfig, true>,
  ) {}

  @Get('google')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @UseGuards(AuthGuard('google'))
  googleLogin(): void {
    // Passport redirects to Google OAuth consent screen
  }

  @Get('google/callback')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @UseGuards(AuthGuard('google'))
  googleCallback(
    @Req() req: Request & { user: AuthenticatedUser },
    @Res() res: Response,
  ): void {
    const token = this.authService.signAccessToken(req.user);
    const cookieOptions = buildAuthCookieOptions(this.configService);
    res.cookie(AUTH_COOKIE_NAME, token, {
      ...cookieOptions,
      maxAge: JWT_EXPIRY_SECONDS * 1000,
    });

    const webUrl = this.configService.get('WEB_URL', { infer: true });
    res.redirect(`${webUrl}/wardrobe`);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: AuthenticatedUser): UserDto {
    return user;
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  logout(@Res({ passthrough: true }) res: Response): { ok: true } {
    res.clearCookie(AUTH_COOKIE_NAME, buildAuthCookieOptions(this.configService));
    return { ok: true };
  }
}
