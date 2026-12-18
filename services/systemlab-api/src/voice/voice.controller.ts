import { Body, Controller, Get, HttpCode, HttpStatus, Post, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { localized } from '../../../shared/i18n/locale';
import { speechSchema } from '../../../shared/schemas/validation';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { AppError } from '../errors/app-error';
import { VoiceService } from './voice.service';

function wavBody(body: unknown): Buffer {
  if (Buffer.isBuffer(body) && body.length > 44) return body;
  throw new AppError(422, 'VALIDATION_ERROR', localized('Envie um áudio WAV.', 'Send a WAV recording.'));
}

@Controller('voice')
export class VoiceController {
  constructor(private readonly voice: VoiceService) {}

  @Get('status')
  status() {
    return this.voice.status();
  }

  @Post('speech')
  async speech(@Body(new ZodValidationPipe(speechSchema)) input: { text: string; locale: 'pt-BR' | 'en' }, @Res() response: Response) {
    const { audio, type } = await this.voice.speak(input.text, input.locale);
    response.status(200).setHeader('Content-Type', type);
    response.end(audio);
  }

  @Post('transcribe')
  @HttpCode(HttpStatus.OK)
  async transcribe(@Body() body: unknown, @Query('language') language?: string) {
    return { text: await this.voice.transcribe(wavBody(body), /^[a-z]{2}$/.test(language ?? '') ? language! : 'en') };
  }

  @Post('turn')
  @HttpCode(HttpStatus.OK)
  async turn(@Body() body: unknown) {
    return { complete: await this.voice.turnComplete(wavBody(body)) };
  }
}
