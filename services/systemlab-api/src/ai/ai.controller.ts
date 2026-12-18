import { Body, Controller, Get, HttpCode, HttpStatus, Post, Res } from '@nestjs/common';
import type { Response } from 'express';
import { localized, type Locale } from '../../../shared/i18n/locale';
import { aiChatSchema, aiJsonSchema, type AiChatRequest, type AiJsonRequest } from '../../../shared/schemas/validation';
import { RequestLocale } from '../common/request-locale';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { AppError } from '../errors/app-error';
import { SettingsService, type JudgeRunner } from '../settings/settings.service';
import { detectClis } from './cli/cli-provider';

@Controller('ai')
export class AiController {
  constructor(private readonly settings: SettingsService) {}

  @Get('status')
  async status() {
    const assistant = await this.settings.assistant();
    return { assistant: assistant ? { label: assistant.label } : null };
  }

  @Get('cli')
  async cli() {
    return { items: await detectClis() };
  }

  /** Streams the answer as newline-delimited JSON: {"delta"} pieces, then {"done"} or {"error"}. */
  @Post('chat')
  async chat(@Body(new ZodValidationPipe(aiChatSchema)) input: AiChatRequest, @Res() response: Response) {
    const runner = await this.runner();
    response.status(200).setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
    response.setHeader('Cache-Control', 'no-store');
    response.flushHeaders();
    const abort = new AbortController();
    // The learner talked over the answer or left the page: stop paying for it.
    response.on('close', () => { if (!response.writableFinished) abort.abort(); });
    const send = (value: unknown) => { if (!abort.signal.aborted) response.write(`${JSON.stringify(value)}\n`); };
    try {
      await runner.provider.streamText(runner.model, input, (delta) => send({ delta }), abort.signal);
      send({ done: true });
    } catch (error) {
      send({ error: error instanceof Error ? error.message : String(error) });
    }
    response.end();
  }

  @Post('json')
  @HttpCode(HttpStatus.OK)
  async json(@Body(new ZodValidationPipe(aiJsonSchema)) input: AiJsonRequest, @RequestLocale() locale: Locale) {
    const runner = await this.runner();
    try {
      return { result: await runner.provider.completeJson(runner.model, input) };
    } catch (error) {
      const message = error instanceof Error ? error.message : locale === 'en' ? 'The model did not answer.' : 'O modelo não respondeu.';
      throw new AppError(502, 'SERVICE_UNAVAILABLE', message);
    }
  }

  private async runner(): Promise<JudgeRunner> {
    const runner = await this.settings.assistant();
    if (!runner) {
      throw new AppError(422, 'VALIDATION_ERROR', localized('Nenhuma IA assistente configurada. Escolha uma em Configurações.', 'No assistant AI is configured. Choose one in Settings.'));
    }
    return runner;
  }
}
