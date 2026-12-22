import { Injectable, type NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { AuthService, readCookie, SESSION_COOKIE } from './auth.service';
import { requestContext } from './request-context';

/** Finds the signed-in user (if any) and keeps them for everything the request does. */
@Injectable()
export class AuthMiddleware implements NestMiddleware {
  constructor(private readonly auth: AuthService) {}

  async use(request: Request, _response: Response, next: NextFunction): Promise<void> {
    let user;
    try {
      user = await this.auth.userForToken(readCookie(request.headers.cookie, SESSION_COOKIE));
    } catch {
      user = undefined; // a database that is not ready must not turn into a login loop
    }
    requestContext.run({ user }, next);
  }
}
