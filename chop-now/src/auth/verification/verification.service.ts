import { Injectable, BadRequestException, UnauthorizedException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '@/database/prisma.service';
import { REDIS_CLIENT, RedisClient } from '@/redis/redis.module';
import { InjectRedis } from '@/redis/inject-redis.decorator';
import * as bcrypt from 'bcrypt';

@Injectable()
export class VerificationService {
  private readonly logger = new Logger(VerificationService.name);

  constructor(
    private readonly prismaService: PrismaService,
    private readonly configService: ConfigService,
    @InjectRedis() private readonly redisClient: RedisClient
  ) {}

  private get codeLength(): number {
    return this.configService.get<number>('verification.codeLength') ?? 6;
  }

  private get codeExpirationSeconds(): number {
    const minutes = this.configService.get<number>('verification.codeExpirationMinutes') ?? 10;
    return minutes * 60;
  }

  private get maxAttempts(): number {
    return this.configService.get<number>('verification.maxAttempts') ?? 5;
  }

  private get attemptWindowSeconds(): number {
    const minutes = this.configService.get<number>('verification.attemptWindowMinutes') ?? 15;
    return minutes * 60;
  }

  private get maxResendAttempts(): number {
    return this.configService.get<number>('verification.maxResendAttempts') ?? 3;
  }

  private get resendWindowSeconds(): number {
    const minutes = this.configService.get<number>('verification.resendWindowMinutes') ?? 10;
    return minutes * 60;
  }

  private generateCode(): string {
    let code = '';
    for (let i = 0; i < this.codeLength; i++) {
      code += Math.floor(Math.random() * 10).toString();
    }
    return code;
  }

  private getRedisKey(identifier: string, type: 'email' | 'phone'): string {
    return `verification:${type}:${identifier}`;
  }

  private getAttemptKey(identifier: string, type: 'email' | 'phone'): string {
    return `verification:attempts:${type}:${identifier}`;
  }

  private getResendKey(identifier: string, type: 'email' | 'phone'): string {
    return `verification:resend:${type}:${identifier}`;
  }

  async sendEmailVerification(email: string): Promise<{ success: boolean; message: string }> {
    const user = await this.prismaService.user.findUnique({
      where: { email },
    });

    if (!user) {
      return {
        success: true,
        message: 'If an account exists for this email, a verification code has been sent.',
      };
    }

    if (user.emailVerifiedAt) {
      return {
        success: true,
        message: 'Email already verified.',
      };
    }

    const resendAttempts = await this.getResendAttempts(email, 'email');
    if (resendAttempts >= this.maxResendAttempts) {
      throw new BadRequestException('Maximum resend attempts reached. Please try again later.');
    }

    const code = this.generateCode();
    const hashedCode = await bcrypt.hash(code, 12);

    await this.redisClient.setex(
      this.getRedisKey(email, 'email'),
      this.codeExpirationSeconds,
      hashedCode
    );

    await this.incrementResendAttempts(email, 'email');

    this.logger.log(`Verification code sent to email: ${email}. Code: ${code}`);

    return {
      success: true,
      message: 'If an account exists for this email, a verification code has been sent.',
    };
  }

  async verifyEmail(email: string, code: string): Promise<{ success: boolean; message: string }> {
    const user = await this.prismaService.user.findUnique({
      where: { email },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid verification code');
    }

    if (user.emailVerifiedAt) {
      return {
        success: true,
        message: 'Email already verified.',
      };
    }

    const attempts = await this.getAttempts(email, 'email');
    if (attempts >= this.maxAttempts) {
      await this.redisClient.del(this.getRedisKey(email, 'email'));
      throw new UnauthorizedException(
        'Maximum verification attempts exceeded. Please request a new code.'
      );
    }

    const storedCode = await this.redisClient.get(this.getRedisKey(email, 'email'));

    if (!storedCode) {
      throw new UnauthorizedException('Verification code has expired or does not exist');
    }

    const isCodeValid = await bcrypt.compare(code, storedCode);

    if (!isCodeValid) {
      await this.incrementAttempts(email, 'email', this.attemptWindowSeconds);
      throw new UnauthorizedException('Invalid verification code');
    }

    await this.prismaService.user.update({
      where: { id: user.id },
      data: {
        emailVerifiedAt: new Date(),
      },
    });

    await this.redisClient.del(this.getRedisKey(email, 'email'));
    await this.redisClient.del(this.getAttemptKey(email, 'email'));

    return {
      success: true,
      message: 'Email verified successfully.',
    };
  }

  async sendPhoneVerification(phone: string): Promise<{ success: boolean; message: string }> {
    const user = await this.prismaService.user.findUnique({
      where: { phone },
    });

    if (!user) {
      return {
        success: true,
        message: 'If an account exists for this phone, a verification code has been sent.',
      };
    }

    if (user.phoneVerifiedAt) {
      return {
        success: true,
        message: 'Phone already verified.',
      };
    }

    const resendAttempts = await this.getResendAttempts(phone, 'phone');
    if (resendAttempts >= this.maxResendAttempts) {
      throw new BadRequestException('Maximum resend attempts reached. Please try again later.');
    }

    const code = this.generateCode();
    const hashedCode = await bcrypt.hash(code, 12);

    await this.redisClient.setex(
      this.getRedisKey(phone, 'phone'),
      this.codeExpirationSeconds,
      hashedCode
    );

    await this.incrementResendAttempts(phone, 'phone');

    this.logger.log(`Verification code sent to phone: ${phone}. Code: ${code}`);

    return {
      success: true,
      message: 'If an account exists for this phone, a verification code has been sent.',
    };
  }

  async verifyPhone(phone: string, code: string): Promise<{ success: boolean; message: string }> {
    const user = await this.prismaService.user.findUnique({
      where: { phone },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid verification code');
    }

    if (user.phoneVerifiedAt) {
      return {
        success: true,
        message: 'Phone already verified.',
      };
    }

    const attempts = await this.getAttempts(phone, 'phone');
    if (attempts >= this.maxAttempts) {
      await this.redisClient.del(this.getRedisKey(phone, 'phone'));
      throw new UnauthorizedException(
        'Maximum verification attempts exceeded. Please request a new code.'
      );
    }

    const storedCode = await this.redisClient.get(this.getRedisKey(phone, 'phone'));

    if (!storedCode) {
      throw new UnauthorizedException('Verification code has expired or does not exist');
    }

    const isCodeValid = await bcrypt.compare(code, storedCode);

    if (!isCodeValid) {
      await this.incrementAttempts(phone, 'phone', this.attemptWindowSeconds);
      throw new UnauthorizedException('Invalid verification code');
    }

    await this.prismaService.user.update({
      where: { id: user.id },
      data: {
        phoneVerifiedAt: new Date(),
      },
    });

    await this.redisClient.del(this.getRedisKey(phone, 'phone'));
    await this.redisClient.del(this.getAttemptKey(phone, 'phone'));

    return {
      success: true,
      message: 'Phone verified successfully.',
    };
  }

  private async getAttempts(identifier: string, type: 'email' | 'phone'): Promise<number> {
    const attempts = await this.redisClient.get(this.getAttemptKey(identifier, type));
    return attempts ? parseInt(attempts, 10) : 0;
  }

  private async incrementAttempts(
    identifier: string,
    type: 'email' | 'phone',
    ttl: number
  ): Promise<void> {
    const key = this.getAttemptKey(identifier, type);
    const current = await this.getAttempts(identifier, type);
    await this.redisClient.setex(key, ttl, (current + 1).toString());
  }

  private async getResendAttempts(identifier: string, type: 'email' | 'phone'): Promise<number> {
    const attempts = await this.redisClient.get(this.getResendKey(identifier, type));
    return attempts ? parseInt(attempts, 10) : 0;
  }

  private async incrementResendAttempts(
    identifier: string,
    type: 'email' | 'phone'
  ): Promise<void> {
    const key = this.getResendKey(identifier, type);
    const current = await this.getResendAttempts(identifier, type);
    await this.redisClient.setex(key, this.resendWindowSeconds, (current + 1).toString());
  }
}
