import { type MiddlewareConsumer, Module, type NestModule } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuthController } from './auth/auth.controller';
import { AuthGuard } from './auth/auth.guard';
import { AuthMiddleware } from './auth/auth.middleware';
import { AuthService } from './auth/auth.service';
import { JourneyController } from './journey/journey.controller';
import { JourneyService } from './journey/journey.service';
import { AiController } from './ai/ai.controller';
import { RecordsController } from './records/records.controller';
import { VoiceController } from './voice/voice.controller';
import { VoiceService } from './voice/voice.service';
import { APP_CONFIG, loadConfig } from './config/app-config';
import { ContentService } from './content/content.service';
import { HubController } from './content/hub.controller';
import { HubService } from './content/hub.service';
import { HealthController } from './health.controller';
import { RunnerController } from './runner/runner.controller';
import { RunnerService } from './runner/runner.service';
import { LabsController } from './labs/labs.controller';
import { LabsService } from './labs/labs.service';
import { PostgresService } from './persistence/postgres.service';
import { RecordStore } from './persistence/record-store';
import { SettingsController } from './settings/settings.controller';
import { SettingsService } from './settings/settings.service';
import { WorkbenchController } from './workbench.controller';
import { WorkbenchService } from './workbench.service';

@Module({
  controllers: [HealthController, WorkbenchController, SettingsController, HubController, AiController, RecordsController, VoiceController, RunnerController, LabsController, AuthController, JourneyController],
  providers: [
    { provide: APP_CONFIG, useFactory: loadConfig },
    PostgresService,
    RecordStore,
    SettingsService,
    ContentService,
    HubService,
    WorkbenchService,
    VoiceService,
    RunnerService,
    LabsService,
    AuthService,
    JourneyService,
    { provide: APP_GUARD, useClass: AuthGuard },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(AuthMiddleware).forRoutes('*');
  }
}
