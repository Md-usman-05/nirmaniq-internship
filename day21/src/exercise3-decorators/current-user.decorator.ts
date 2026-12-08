import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AuthUser } from './roles.enum.js';

export const CurrentUser = createParamDecorator(
  (property: keyof AuthUser | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user: AuthUser | undefined = request.user;
    return property ? user?.[property] : user;
  },
);