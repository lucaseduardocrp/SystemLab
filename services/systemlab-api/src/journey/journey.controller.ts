import { Body, Controller, Get, Post, Put, Query } from '@nestjs/common';
import { z } from 'zod';
import { NODE_KINDS } from '../../../shared/journey/rules';
import { currentUser } from '../auth/request-context';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { JourneyService } from './journey.service';

const profileSchema = z.object({
  goals: z.array(z.string().max(40)).max(10).optional(),
  dailyGoalMinutes: z.number().int().optional(),
  timeZone: z.string().max(64).optional(),
}).strict();
const heartbeatSchema = z.object({ timeZone: z.string().max(64).optional() }).strict();
const syncSchema = z.object({
  completed: z.array(z.object({
    id: z.string().regex(/^[a-z]+:[A-Za-z0-9._-]{1,100}$/),
    kind: z.enum(NODE_KINDS as unknown as [string, ...string[]]),
    tier: z.number().int().min(0).max(2).optional(),
  }).strict()).max(1000),
}).strict();
const historyQuerySchema = z.object({ days: z.coerce.number().int().min(1).max(366).default(120) });

const me = (): string => currentUser()!.id;

@Controller('journey')
export class JourneyController {
  constructor(private readonly journey: JourneyService) {}

  @Get()
  async state() {
    return { state: await this.journey.getState(me()) };
  }

  @Put('profile')
  update(@Body(new ZodValidationPipe(profileSchema)) body: z.infer<typeof profileSchema>) {
    return this.journey.updateProfile(me(), body);
  }

  @Post('heartbeat')
  heartbeat(@Body(new ZodValidationPipe(heartbeatSchema)) body: z.infer<typeof heartbeatSchema>) {
    return this.journey.heartbeat(me(), body.timeZone);
  }

  @Post('sync')
  sync(@Body(new ZodValidationPipe(syncSchema)) body: z.infer<typeof syncSchema>) {
    return this.journey.syncCompleted(me(), body.completed as Parameters<JourneyService['syncCompleted']>[1]);
  }

  @Get('history')
  history(@Query(new ZodValidationPipe(historyQuerySchema)) query: z.infer<typeof historyQuerySchema>) {
    return this.journey.history(me(), query.days);
  }
}
