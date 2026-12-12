import { Controller, Delete, HttpCode, HttpStatus, Res, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';
import { AUTH_COOKIE_NAME, buildAuthCookieOptions } from '../auth/auth.constants';
import { type AuthenticatedUser, CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { EnvConfig } from '../config/env.schema';
import { UsersService } from './users.service';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly configService: ConfigService<EnvConfig, true>,
  ) {}

  @Delete('me')
  @HttpCode(HttpStatus.OK)
  async deleteMe(
    @CurrentUser() user: AuthenticatedUser,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ deleted: true }> {
    await this.usersService.deleteUserAndData(user.id);

    res.clearCookie(AUTH_COOKIE_NAME, buildAuthCookieOptions(this.configService));

    return { deleted: true };
  }
}
