import { Global, Module, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import Redis, { Redis as RedisInstance } from 'ioredis';

export const REDIS_CLIENT = Symbol('REDIS_CLIENT');

export type RedisClient = RedisInstance;

@Global()
@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: REDIS_CLIENT,
      useFactory: (configService: ConfigService): RedisClient => {
        const host = configService.get<string>('redis.host') ?? 'localhost';
        const port = configService.get<number>('redis.port') ?? 6379;
        const password = configService.get<string>('redis.password');
        const client = new Redis(port, host, {
          password,
          lazyConnect: true,
          maxRetriesPerRequest: 1,
          connectTimeout: 5000,
          retryStrategy: () => null,
        });
        client.on('error', () => {
          // Redis is optional; swallow connection errors
        });
        client.connect().catch(() => {
          // Redis is optional; continue without it
        });
        return client;
      },
      inject: [ConfigService],
    },
  ],
  exports: [REDIS_CLIENT],
})
export class RedisModule implements OnModuleInit, OnModuleDestroy {
  onModuleInit() {}
  onModuleDestroy() {}
}
