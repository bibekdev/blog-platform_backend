import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { validateEnv } from './common/config/env.config';
import { DatabaseModule } from './infrastructure/database';
import { RedisModule } from './infrastructure/redis';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
      envFilePath: ['.env'],
    }),

    DatabaseModule,
    RedisModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
