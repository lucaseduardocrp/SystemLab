import { Body, Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { z } from 'zod';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { RunnerService, type RunCasesInput } from './runner.service';

const schema = z.object({
  language: z.enum(['csharp', 'python', 'go']),
  code: z.string().max(100_000),
  functionName: z.string().regex(/^[A-Za-z_][A-Za-z0-9_]*$/).max(80),
  params: z.array(z.object({ name: z.string().regex(/^[A-Za-z_][A-Za-z0-9_]*$/).max(80), type: z.string().max(400) })).max(12),
  returns: z.string().max(400),
  async: z.boolean().optional(),
  unordered: z.boolean().optional(),
  cases: z.array(z.object({ args: z.array(z.unknown()), expected: z.unknown() })).min(1).max(200),
});

@Controller('run')
export class RunnerController {
  constructor(private readonly runner: RunnerService) {}

  @Get('runtimes')
  runtimes() {
    return this.runner.runtimes();
  }

  @Post('cases')
  @HttpCode(HttpStatus.OK)
  cases(@Body(new ZodValidationPipe(schema)) input: RunCasesInput) {
    return this.runner.runCases(input);
  }
}
