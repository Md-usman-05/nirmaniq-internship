import { Controller, Get } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Controller('config-demo')
export class ConfigDemoController {
  constructor(private readonly configService: ConfigService) {}

  @Get()
  getAppConfig() {
    return {
      nodeEnv: this.configService.get<string>('NODE_ENV'),
      port: this.configService.get<number>('PORT'),
      hasDatabaseUrl: Boolean(this.configService.get<string>('DATABASE_URL')),
      hasJwtSecret: Boolean(this.configService.get<string>('JWT_SECRET')),
    };
  }
}