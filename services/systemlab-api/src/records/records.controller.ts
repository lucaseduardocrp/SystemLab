import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Put } from '@nestjs/common';
import { recordBodySchema, recordIdSchema, recordKindSchema, type RecordKind } from '../../../shared/schemas/validation';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { notFound } from '../errors/app-error';
import { RecordStore } from '../persistence/record-store';

/** Documents of the practice modules (interviews, project rounds, algorithm progress). */
@Controller('records/:kind')
export class RecordsController {
  constructor(private readonly store: RecordStore) {}

  @Get()
  async list(@Param('kind', new ZodValidationPipe(recordKindSchema)) kind: RecordKind) {
    return { items: await this.store.list(`practice-${kind}`) };
  }

  @Get(':id')
  async get(@Param('kind', new ZodValidationPipe(recordKindSchema)) kind: RecordKind, @Param('id', new ZodValidationPipe(recordIdSchema)) id: string) {
    const item = await this.store.read(`practice-${kind}`, id);
    if (!item) throw notFound('Record', id);
    return { item };
  }

  @Put(':id')
  async put(
    @Param('kind', new ZodValidationPipe(recordKindSchema)) kind: RecordKind,
    @Param('id', new ZodValidationPipe(recordIdSchema)) id: string,
    @Body(new ZodValidationPipe(recordBodySchema)) body: Record<string, unknown>,
  ) {
    return { item: await this.store.write(`practice-${kind}`, id, { ...body, id, updatedAt: new Date().toISOString() }) };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('kind', new ZodValidationPipe(recordKindSchema)) kind: RecordKind, @Param('id', new ZodValidationPipe(recordIdSchema)) id: string) {
    await this.store.remove(`practice-${kind}`, id);
  }
}
