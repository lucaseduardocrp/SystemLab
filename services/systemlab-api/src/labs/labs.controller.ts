import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post } from '@nestjs/common';
import { recordIdSchema } from '../../../shared/schemas/validation';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import {
  auditSchema, environmentUpdateSchema, newAttemptSchema, newEnvironmentSchema,
  type AuditInput, type EnvironmentUpdateInput, type NewAttemptInput, type NewEnvironmentInput,
} from './labs.schemas';
import { LabsService } from './labs.service';

@Controller('labs')
export class LabsController {
  constructor(private readonly labs: LabsService) {}

  @Get('environments')
  async listEnvironments() {
    return { items: await this.labs.listEnvironments() };
  }

  @Post('environments')
  async createEnvironment(@Body(new ZodValidationPipe(newEnvironmentSchema)) body: NewEnvironmentInput) {
    return { item: await this.labs.createEnvironment(body) };
  }

  @Post('environments/reconcile')
  @HttpCode(HttpStatus.OK)
  reconcile() {
    return this.labs.reconcile();
  }

  @Get('environments/:id')
  async getEnvironment(@Param('id', new ZodValidationPipe(recordIdSchema)) id: string) {
    return { item: await this.labs.getEnvironment(id) };
  }

  @Patch('environments/:id')
  async updateEnvironment(
    @Param('id', new ZodValidationPipe(recordIdSchema)) id: string,
    @Body(new ZodValidationPipe(environmentUpdateSchema)) body: EnvironmentUpdateInput,
  ) {
    return { item: await this.labs.updateEnvironment(id, body) };
  }

  @Delete('environments/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async destroyEnvironment(@Param('id', new ZodValidationPipe(recordIdSchema)) id: string) {
    await this.labs.destroyEnvironment(id);
  }

  @Get('attempts')
  async listAttempts() {
    return { items: await this.labs.listAttempts() };
  }

  @Post('attempts')
  async saveAttempt(@Body(new ZodValidationPipe(newAttemptSchema)) body: NewAttemptInput) {
    return { item: await this.labs.saveAttempt(body) };
  }

  @Get('attempts/:id')
  async getAttempt(@Param('id', new ZodValidationPipe(recordIdSchema)) id: string) {
    return { item: await this.labs.getAttempt(id) };
  }

  @Get('audit')
  async listAudit() {
    return { items: await this.labs.listAudit() };
  }

  @Post('audit')
  async addAudit(@Body(new ZodValidationPipe(auditSchema)) body: AuditInput) {
    return { item: await this.labs.audit(body) };
  }
}
