import { createKeyv } from '@keyv/redis';
import { CacheModule } from '@nestjs/cache-manager';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { User } from './exercise1-entities/user.entity.js';
import { Project } from './exercise1-entities/project.entity.js';
import { Tower } from './exercise1-entities/tower.entity.js';
import { Floor } from './exercise1-entities/floor.entity.js';
import { ProgressEntry } from './exercise1-entities/progress-entry.entity.js';
import { Comment } from './exercise1-entities/comment.entity.js';
import { Exercise2Module } from './exercise2-querybuilder/exercise2.module.js';
import { DASHBOARD_TTL_MS } from './day22-ex3-redis-cache/cache-keys.js';
import { Day22Ex3CacheModule } from './day22-ex3-redis-cache/day22-ex3.module.js';
import { Day22Ex4IndexModule } from './day22-ex4-indexes/day22-ex4.module.js';
import { Day22Ex5TransactionModule } from './day22-ex5-transactions/day22-ex5.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    CacheModule.registerAsync({
      isGlobal: true,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const redisUrl =
          config.get<string>('REDIS_URL') ?? 'redis://127.0.0.1:6379';
        const redisStore = createKeyv(redisUrl);
        redisStore.on('error', (err: Error) => {
          console.error('[Redis Cache Error]', err.message);
        });
        return {
          stores: [redisStore],
          ttl: DASHBOARD_TTL_MS,
        };
      },
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        url: config.get<string>('DATABASE_URL'),
        entities: [User, Project, Tower, Floor, ProgressEntry, Comment],
        synchronize: true,
        logging: true,
      }),
    }),
    Exercise2Module,
    Day22Ex3CacheModule,
    Day22Ex4IndexModule,
    Day22Ex5TransactionModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}