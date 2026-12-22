import { Module } from '@nestjs/common';
import { OrderGateway } from './order.gateway';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';

@Module({
  imports: [
    ConfigModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>('jwt.secret') ?? 'chop-now-secret',
        signOptions: { expiresIn: configService.get<string>('jwt.expiresIn') ?? '7d' },
      }),
      inject: [ConfigService],
    }),
  ],
  providers: [OrderGateway],
  exports: [OrderGateway],
})
export class OrderGatewayModule {}
