import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { UserDto } from '@hangr/shared';
import type { Request } from 'express';

export type AuthenticatedUser = UserDto;

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedUser => {
    const request = ctx.switchToHttp().getRequest<Request & { user: AuthenticatedUser }>();
    return request.user;
  },
);
