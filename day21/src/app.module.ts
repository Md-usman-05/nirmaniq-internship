import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PiiSafeLoggerModule } from './exercise1-pii-logger/pii-safe-logger.module.js';
import { CorrelationIdInterceptor } from './exercise2-interceptors/correlation-id.interceptor.js';
import { ResponseEnvelopeInterceptor } from './exercise2-interceptors/response-envelope.interceptor.js';
import { DemoController } from './exercise3-decorators/demo.controller.js';
import { EventsModule } from './exercise4-events/events.module.js';
import { envValidationSchema } from './exercise5-config/env.validation.js';
import { ConfigDemoController } from './exercise5-config/config-demo.controller.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: envValidationSchema,
    }),
    EventEmitterModule.forRoot(),
    PiiSafeLoggerModule,
    EventsModule,
  ],
  controllers: [AppController, DemoController, ConfigDemoController],
  providers: [
    AppService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CorrelationIdInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: ResponseEnvelopeInterceptor,
    },
  ],
})
export class AppModule {}