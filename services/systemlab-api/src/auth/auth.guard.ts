import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { localized } from '../../../shared/i18n/locale';
import { AppError } from '../errors/app-error';
import { PUBLIC_KEY } from './public';
import { currentUser } from './request-context';

/** Every route needs a signed-in user unless it is marked @Public(). */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    if (this.reflector.getAllAndOverride<boolean>(PUBLIC_KEY, [context.getHandler(), context.getClass()])) return true;
    if (currentUser()) return true;
    throw new AppError(401, 'UNAUTHORIZED', localized('Entre com o GitHub para continuar.', 'Sign in with GitHub to continue.'));
  }
}
