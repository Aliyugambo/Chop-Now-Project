import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '@/database/prisma.service';
import { InjectRedis } from '@/redis/inject-redis.decorator';
import { REDIS_CLIENT, RedisClient } from '@/redis/redis.module';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import {
  RegisterDto,
  RegisterRiderDto,
  RegisterRestaurantOwnerDto,
  LoginDto,
  ForgotPasswordDto,
  ResetPasswordDto,
} from './dto';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prismaService: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    @InjectRedis() private readonly redisClient: RedisClient
  ) {}

  async register(dto: RegisterDto) {
    const existingUser = await this.prismaService.user.findUnique({
      where: { email: dto.email },
    });

    if (existingUser) {
      throw new ConflictException('Email already registered');
    }

    if (dto.phone) {
      const existingPhone = await this.prismaService.user.findUnique({
        where: { phone: dto.phone },
      });

      if (existingPhone) {
        throw new ConflictException('Phone number already registered');
      }
    }

    const bcryptRounds = this.configService.get<number>('bcrypt.rounds') ?? 10;

    const hashedPassword = await bcrypt.hash(dto.password, bcryptRounds);

    const user = await this.prismaService.user.create({
      data: {
        email: dto.email,
        phone: dto.phone,
        password: hashedPassword,
        firstName: dto.firstName,
        lastName: dto.lastName,
        role: 'CUSTOMER',
        status: 'ACTIVE',
        isVerified: false,
      },
      select: {
        id: true,
        email: true,
        phone: true,
        firstName: true,
        lastName: true,
        role: true,
        status: true,
        isVerified: true,
        profileImage: true,
        createdAt: true,
      },
    });

    return {
      success: true,
      message: 'User registered successfully',
      data: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        status: user.status,
        isVerified: user.isVerified,
        profileImage: user.profileImage,
        createdAt: user.createdAt,
      },
    };
  }

  async registerRider(dto: RegisterRiderDto) {
    const existingUser = await this.prismaService.user.findFirst({
      where: {
        OR: [
          { email: dto.email },
          { phone: dto.phone },
        ],
      },
    });
    if (existingUser) {
      throw new ConflictException('Email or phone already registered');
    }

    const bcryptRounds = this.configService.get<number>('bcrypt.rounds') ?? 10;
    const hashedPassword = await bcrypt.hash(dto.password, bcryptRounds);

    const user = await this.prismaService.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          email: dto.email,
          phone: dto.phone,
          password: hashedPassword,
          firstName: dto.firstName,
          lastName: dto.lastName,
          role: 'RIDER',
          status: 'ACTIVE',
          isVerified: false,
        },
      });

      await tx.rider.create({
        data: {
          userId: createdUser.id,
          vehicleType: dto.vehicleType,
          vehiclePlate: dto.vehiclePlate,
          documents: dto.documents ?? {},
          status: 'OFFLINE',
          isVerified: false,
        },
      });

      return createdUser;
    });

    return {
      success: true,
      message: 'Rider registration submitted. Your account is pending verification.',
      data: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        status: user.status,
        verificationStatus: 'PENDING',
      },
    };
  }

  async registerRestaurantOwner(dto: RegisterRestaurantOwnerDto) {
    const existingUser = await this.prismaService.user.findFirst({
      where: {
        OR: [
          { email: dto.email },
          { phone: dto.phone },
        ],
      },
    });
    if (existingUser) {
      throw new ConflictException('Email or phone already registered');
    }

    const bcryptRounds = this.configService.get<number>('bcrypt.rounds') ?? 10;
    const hashedPassword = await bcrypt.hash(dto.password, bcryptRounds);

    const user = await this.prismaService.user.create({
      data: {
        email: dto.email,
        phone: dto.phone,
        password: hashedPassword,
        firstName: dto.firstName,
        lastName: dto.lastName,
        role: 'RESTAURANT_OWNER',
        status: 'ACTIVE',
        isVerified: false,
      },
      select: {
        id: true,
        email: true,
        phone: true,
        firstName: true,
        lastName: true,
        role: true,
        status: true,
        isVerified: true,
        profileImage: true,
        createdAt: true,
      },
    });

    return {
      success: true,
      message: 'Restaurant owner account registered successfully',
      data: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        status: user.status,
        isVerified: user.isVerified,
        profileImage: user.profileImage,
        createdAt: user.createdAt,
      },
    };
  }

  async login(dto: LoginDto) {
    const user = await this.prismaService.user.findUnique({
      where: dto.email.includes('@') ? { email: dto.email } : { phone: dto.email },
      select: {
        id: true,
        email: true,
        password: true,
        firstName: true,
        lastName: true,
        role: true,
        status: true,
        isVerified: true,
        profileImage: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (user.status === 'SUSPENDED') {
      throw new UnauthorizedException('Account is suspended');
    }

    if (user.status === 'INACTIVE') {
      throw new UnauthorizedException('Account is inactive');
    }

    if (user.status === 'DELETED') {
      throw new UnauthorizedException('Account has been deleted');
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.password);

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const tokens = await this.generateTokens(user);

    return {
      success: true,
      message: 'Login successful',
      data: {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
          status: user.status,
          isVerified: user.isVerified,
          profileImage: user.profileImage,
          createdAt: user.createdAt,
        },
      },
    };
  }

  async refresh(refreshToken: string) {
    const session = await this.prismaService.session.findFirst({
      where: { refreshToken },
      include: { user: true },
    });

    if (!session) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const isExpired = new Date() > session.refreshTokenExp;
    if (isExpired) {
      await this.prismaService.session.delete({
        where: { id: session.id },
      });
      throw new UnauthorizedException('Refresh token expired');
    }

    const user = await this.prismaService.user.findUnique({
      where: { id: session.userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        status: true,
        isVerified: true,
        profileImage: true,
        createdAt: true,
      },
    });

    if (!user || user.status !== 'ACTIVE') {
      throw new UnauthorizedException('User not found or account inactive');
    }

    const tokens = await this.generateTokens(user);

    await this.prismaService.session.update({
      where: { id: session.id },
      data: {
        refreshToken: tokens.refreshToken,
        refreshTokenExp: tokens.refreshTokenExp,
      },
    });

    return {
      success: true,
      message: 'Token refreshed',
      data: {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
      },
    };
  }

  async logout(refreshToken: string, userId: string) {
    await this.prismaService.session.deleteMany({
      where: { userId, refreshToken },
    });

    return {
      success: true,
      message: 'Logged out successfully',
    };
  }

  async getMe(userId: string) {
    const user = await this.prismaService.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        phone: true,
        firstName: true,
        lastName: true,
        role: true,
        status: true,
        isVerified: true,
        profileImage: true,
        address: true,
        geoLocation: true,
        pushToken: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return {
      success: true,
      message: 'User retrieved successfully',
      data: user,
    };
  }

  async forgotPassword(email: string) {
    const user = await this.prismaService.user.findUnique({
      where: { email },
    });

    if (user) {
      const resetAttempts = await this.getResetAttempts(email);
      if (resetAttempts >= this.maxResetAttempts) {
        throw new BadRequestException('Too many password reset requests. Please try again later.');
      }

      await this.incrementResetAttempts(email);

      const resetToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');
      const resetExpirationSeconds = this.resetTokenExpirationSeconds;

      await this.redisClient.setex(
        this.getPasswordResetKey(tokenHash),
        resetExpirationSeconds,
        user.id
      );

      this.logger.log(`Password reset token generated for user: ${user.id}`);
    }

    return {
      success: true,
      message: 'If an account exists for this email, a password reset link has been sent.',
    };
  }

  async resetPassword(token: string, password: string) {
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const userId = await this.redisClient.get(this.getPasswordResetKey(tokenHash));

    if (!userId) {
      throw new UnauthorizedException('Invalid or expired reset token');
    }

    const user = await this.prismaService.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid or expired reset token');
    }

    const bcryptRounds = this.configService.get<number>('bcrypt.rounds') ?? 10;
    const hashedPassword = await bcrypt.hash(password, bcryptRounds);

    await this.prismaService.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        emailVerifiedAt: user.emailVerifiedAt ?? new Date(),
      },
    });

    await this.prismaService.session.deleteMany({
      where: { userId: user.id },
    });

    await this.redisClient.del(this.getPasswordResetKey(tokenHash));
    await this.redisClient.del(this.getResetAttemptsKey(user.email));

    return {
      success: true,
      message: 'Password reset successful',
    };
  }

  private getResetAttemptsKey(email: string): string {
    return `password-reset:attempts:${email}`;
  }

  private getPasswordResetKey(tokenHash: string): string {
    return `password-reset:token:${tokenHash}`;
  }

  private get maxResetAttempts(): number {
    return this.configService.get<number>('verification.maxResetAttempts') ?? 3;
  }

  private get resetTokenExpirationSeconds(): number {
    const minutes =
      this.configService.get<number>('verification.resetTokenExpirationMinutes') ?? 15;
    return minutes * 60;
  }

  private async getResetAttempts(email: string): Promise<number> {
    const attempts = await this.redisClient.get(this.getResetAttemptsKey(email));
    return attempts ? parseInt(attempts, 10) : 0;
  }

  private async incrementResetAttempts(email: string): Promise<void> {
    const current = await this.getResetAttempts(email);
    const windowSeconds = 60 * 60;
    await this.redisClient.setex(
      this.getResetAttemptsKey(email),
      windowSeconds,
      (current + 1).toString()
    );
  }

  private async generateTokens(user: { id: string; email: string; role: string; status: string }) {
    const accessTokenSecret =
      this.configService.get<string>('jwt.secret') || 'change-me-in-production';
    const refreshTokenSecret =
      this.configService.get<string>('jwt.refreshSecret') || 'change-me-refresh-secret';
    const accessTokenExp = this.configService.get<string>('jwt.expiresIn') || '15m';
    const refreshTokenExp = this.configService.get<string>('jwt.refreshExpiresIn') || '7d';

    const payload = { sub: user.id, email: user.email, role: user.role };

    const accessToken = this.jwtService.sign(payload, {
      secret: accessTokenSecret,
      expiresIn: accessTokenExp as any,
    });

    const refreshToken = this.jwtService.sign(payload, {
      secret: refreshTokenSecret,
      expiresIn: refreshTokenExp as any,
    });

    const refreshExpDate = new Date();
    const expiresInMs = this.parseExpiryToMs(refreshTokenExp);
    refreshExpDate.setTime(refreshExpDate.getTime() + expiresInMs);

    await this.prismaService.session.create({
      data: {
        userId: user.id,
        refreshToken,
        refreshTokenExp: refreshExpDate,
        userAgent: '',
        ipAddress: '',
      },
    });

    return {
      accessToken,
      refreshToken,
      refreshTokenExp: refreshExpDate,
    };
  }

  private parseExpiryToMs(expiry: string): number {
    const match = expiry.match(/^(\d+)([mhds])$/);
    if (!match) return 7 * 24 * 60 * 60 * 1000;

    const value = parseInt(match[1], 10);
    const unit = match[2];

    switch (unit) {
      case 'm':
        return value * 60 * 1000;
      case 'h':
        return value * 60 * 60 * 1000;
      case 'd':
        return value * 24 * 60 * 60 * 1000;
      case 's':
        return value * 1000;
      default:
        return 7 * 24 * 60 * 60 * 1000;
    }
  }
}
