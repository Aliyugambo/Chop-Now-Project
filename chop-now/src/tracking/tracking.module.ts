import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { TrackingGateway } from './tracking.gateway';
@Module({
  imports: [
    ConfigModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('jwt.secret') ?? 'chop-now-secret',
      }),
      inject: [ConfigService],
    }),
  ],
  providers: [TrackingGateway],
})
export class TrackingModule {}
