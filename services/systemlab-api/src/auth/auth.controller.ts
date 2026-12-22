import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Post, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { localized } from '../../../shared/i18n/locale';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { AppError } from '../errors/app-error';
import { AuthService, readCookie, SESSION_COOKIE } from './auth.service';
import { Public } from './public';
import { currentUser } from './request-context';

const clientIdSchema = z.object({ clientId: z.string().trim().regex(/^[A-Za-z0-9._-]{8,64}$/, 'Not a GitHub Client ID') }).strict();
const pollSchema = z.object({ flowId: z.string().uuid() }).strict();

const publicUser = (user: NonNullable<ReturnType<typeof currentUser>>) => ({ id: user.id, login: user.login, name: user.name, avatarUrl: user.avatarUrl });

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  /** Who is signed in (null when nobody) and whether GitHub sign-in is set up. */
  @Public()
  @Get('session')
  async session() {
    const user = currentUser();
    return { user: user ? publicUser(user) : null, ...(await this.auth.status()) };
  }

  @Public()
  @Post('github-client')
  @HttpCode(HttpStatus.NO_CONTENT)
  async saveClientId(@Body(new ZodValidationPipe(clientIdSchema)) body: z.infer<typeof clientIdSchema>) {
    // Changing the setup of an installation is for someone already in, or for the very first run (nobody has signed in yet).
    if (!currentUser() && await this.auth.hasUsers()) throw new AppError(403, 'FORBIDDEN', localized('O login com o GitHub já está configurado.', 'GitHub sign-in is already set up.'));
    await this.auth.saveClientId(body.clientId);
  }

  @Public()
  @Post('github/device')
  startDevice() {
    return this.auth.startDeviceFlow();
  }

  @Public()
  @Post('github/poll')
  async poll(@Body(new ZodValidationPipe(pollSchema)) body: z.infer<typeof pollSchema>, @Req() request: Request, @Res({ passthrough: true }) response: Response) {
    const result = await this.auth.poll(body.flowId);
    if (result.status !== 'ok') return { status: result.status };
    const secure = request.secure || request.headers['x-forwarded-proto'] === 'https';
    response.cookie(SESSION_COOKIE, result.token, { httpOnly: true, sameSite: 'lax', secure, path: '/', maxAge: result.maxAgeSeconds * 1000 });
    return { status: 'ok', user: publicUser(result.user) };
  }

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    await this.auth.signOut(readCookie(request.headers.cookie, SESSION_COOKIE));
    response.clearCookie(SESSION_COOKIE, { path: '/' });
  }

  /** Deletes the account and all of its data. */
  @Delete('account')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteAccount(@Res({ passthrough: true }) response: Response) {
    await this.auth.deleteAccount(currentUser()!.id);
    response.clearCookie(SESSION_COOKIE, { path: '/' });
  }
}
