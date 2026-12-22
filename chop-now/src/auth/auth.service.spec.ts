import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../database/prisma.service';
import { REDIS_CLIENT } from '@/redis/redis.module';
import {
  ConflictException,
  UnauthorizedException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';

jest.mock('bcrypt');

describe('AuthService', () => {
  let service: AuthService;
  let prismaService: {
    user: { findUnique: jest.Mock; create: jest.Mock; update: jest.Mock; findMany: jest.Mock };
    session: {
      findFirst: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      deleteMany: jest.Mock;
      delete: jest.Mock;
    };
  };
  let jwtService: { sign: jest.Mock; verify: jest.Mock };
  let configService: { get: jest.Mock };
  let redisClient: {
    get: jest.Mock;
    setex: jest.Mock;
    del: jest.Mock;
  };

  const mockUser = (overrides = {}) => ({
    id: 'user-123',
    email: 'test@example.com',
    phone: '+2348012345678',
    password: 'hashed-password',
    firstName: 'Test',
    lastName: 'User',
    role: 'CUSTOMER',
    status: 'ACTIVE',
    isVerified: false,
    profileImage: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  });

  beforeEach(async () => {
    prismaService = {
      user: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        findMany: jest.fn(),
      },
      session: {
        findFirst: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        deleteMany: jest.fn(),
        delete: jest.fn(),
      },
    };

    jwtService = {
      sign: jest.fn().mockReturnValue('mock-token'),
      verify: jest.fn(),
    };

    configService = {
      get: jest.fn((key: string) => {
        const config: Record<string, any> = {
          'jwt.secret': 'test-secret',
          'jwt.refreshSecret': 'test-refresh-secret',
          'jwt.expiresIn': '15m',
          'jwt.refreshExpiresIn': '7d',
          'bcrypt.rounds': 10,
          'verification.maxResetAttempts': 3,
          'verification.resetTokenExpirationMinutes': 15,
        };
        return config[key];
      }),
    };

    redisClient = {
      get: jest.fn(),
      setex: jest.fn(),
      del: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prismaService },
        { provide: JwtService, useValue: jwtService },
        { provide: ConfigService, useValue: configService },
        { provide: REDIS_CLIENT, useValue: redisClient },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    (bcrypt.hash as jest.Mock).mockClear();
    (bcrypt.compare as jest.Mock).mockClear();
  });

  describe('register', () => {
    const validRegisterDto = {
      email: 'test@example.com',
      password: 'StrongP@ssw0rd!',
      firstName: 'Test',
      lastName: 'User',
      phone: '+2348012345678',
    };

    it('should register a new user successfully', async () => {
      prismaService.user.findUnique.mockResolvedValue(null);
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashed-password');
      prismaService.user.create.mockResolvedValue(mockUser({ email: validRegisterDto.email }));

      const result = await service.register(validRegisterDto);

      expect(result.success).toBe(true);
      expect(result.message).toBe('User registered successfully');
      expect(result.data.email).toBe('test@example.com');
      expect(prismaService.user.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          email: validRegisterDto.email,
          firstName: validRegisterDto.firstName,
          lastName: validRegisterDto.lastName,
          role: 'CUSTOMER',
          status: 'ACTIVE',
        }),
        select: expect.any(Object),
      });
    });

    it('should throw ConflictException for duplicate email', async () => {
      prismaService.user.findUnique.mockResolvedValue(mockUser());

      await expect(service.register(validRegisterDto)).rejects.toThrow(ConflictException);
    });

    it('should throw ConflictException for duplicate phone', async () => {
      prismaService.user.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce(mockUser());

      await expect(service.register(validRegisterDto)).rejects.toThrow(ConflictException);
    });

    it('should throw error for invalid password (too short)', async () => {
      const invalidDto = { ...validRegisterDto, password: '123' };
      prismaService.user.findUnique.mockResolvedValue(null);
      (bcrypt.hash as jest.Mock).mockRejectedValue(
        new Error('Password must be at least 8 characters')
      );

      await expect(service.register(invalidDto)).rejects.toThrow();
    });
  });

  describe('login', () => {
    const loginDto = {
      email: 'test@example.com',
      password: 'StrongP@ssw0rd!',
    };

    it('should login successfully with valid credentials', async () => {
      prismaService.user.findUnique.mockResolvedValue(mockUser({ password: 'hashed-password' }));
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      const result = await service.login(loginDto);

      expect(result.success).toBe(true);
      expect(result.message).toBe('Login successful');
      expect(result.data.accessToken).toBeDefined();
      expect(result.data.refreshToken).toBeDefined();
      expect(result.data.user.id).toBe('user-123');
    });

    it('should allow login with the account phone number', async () => {
      prismaService.user.findUnique.mockResolvedValue(mockUser({ password: 'hashed-password' }));
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      await service.login({ email: '+2348012345678', password: 'StrongP@ssw0rd!' });

      expect(prismaService.user.findUnique).toHaveBeenCalledWith(
        expect.objectContaining({ where: { phone: '+2348012345678' } })
      );
    });

    it('should throw UnauthorizedException for wrong password', async () => {
      prismaService.user.findUnique.mockResolvedValue(mockUser({ password: 'hashed-password' }));
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(service.login(loginDto)).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException for non-existent user', async () => {
      prismaService.user.findUnique.mockResolvedValue(null);

      await expect(service.login(loginDto)).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException for suspended user', async () => {
      prismaService.user.findUnique.mockResolvedValue(
        mockUser({ password: 'hashed-password', status: 'SUSPENDED' })
      );
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      await expect(service.login(loginDto)).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException for inactive user', async () => {
      prismaService.user.findUnique.mockResolvedValue(
        mockUser({ password: 'hashed-password', status: 'INACTIVE' })
      );
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      await expect(service.login(loginDto)).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('refresh', () => {
    it('should refresh tokens successfully', async () => {
      const mockSession = {
        id: 'session-123',
        refreshTokenExp: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        user: mockUser(),
      };

      prismaService.session.findFirst.mockResolvedValue(mockSession);
      prismaService.user.findUnique.mockResolvedValue({
        id: 'user-123',
        email: 'test@example.com',
        firstName: 'Test',
        lastName: 'User',
        role: 'CUSTOMER',
        status: 'ACTIVE',
        isVerified: false,
        profileImage: null,
        createdAt: new Date(),
      });
      jwtService.sign.mockReturnValue('new-token');

      const result = await service.refresh('valid-refresh-token');

      expect(result.success).toBe(true);
      expect(result.data.accessToken).toBeDefined();
      expect(result.data.refreshToken).toBeDefined();
    });

    it('should throw UnauthorizedException for invalid refresh token', async () => {
      prismaService.session.findFirst.mockResolvedValue(null);

      await expect(service.refresh('invalid-token')).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException for expired refresh token', async () => {
      const mockSession = {
        id: 'session-123',
        refreshTokenExp: new Date(Date.now() - 1000),
        user: mockUser(),
      };

      prismaService.session.findFirst.mockResolvedValue(mockSession);

      await expect(service.refresh('expired-token')).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('logout', () => {
    it('should logout and delete session', async () => {
      prismaService.session.deleteMany.mockResolvedValue({ count: 1 });

      const result = await service.logout('refresh-token', 'user-123');

      expect(result.success).toBe(true);
      expect(prismaService.session.deleteMany).toHaveBeenCalledWith({
        where: { userId: 'user-123', refreshToken: 'refresh-token' },
      });
    });
  });

  describe('getMe', () => {
    it('should return current user', async () => {
      prismaService.user.findUnique.mockResolvedValue(mockUser());

      const result = await service.getMe('user-123');

      expect(result.success).toBe(true);
      expect(result.data.email).toBe('test@example.com');
    });

    it('should throw NotFoundException for non-existent user', async () => {
      prismaService.user.findUnique.mockResolvedValue(null);

      await expect(service.getMe('unknown-id')).rejects.toThrow(NotFoundException);
    });
  });

  describe('forgotPassword', () => {
    it('should return generic message when user not found', async () => {
      prismaService.user.findUnique.mockResolvedValue(null);

      const result = await service.forgotPassword('nonexistent@example.com');

      expect(result.success).toBe(true);
      expect(result.message).toBe(
        'If an account exists for this email, a password reset link has been sent.'
      );
      expect(prismaService.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'nonexistent@example.com' },
      });
    });

    it('should generate and store reset token hash for existing user', async () => {
      prismaService.user.findUnique.mockResolvedValue(mockUser());
      redisClient.get.mockResolvedValue('0');
      redisClient.setex.mockResolvedValue('OK');

      const result = await service.forgotPassword('test@example.com');

      expect(result.success).toBe(true);
      expect(redisClient.setex).toHaveBeenCalledWith(
        expect.stringMatching(/^password-reset:token:[a-f0-9]{64}$/),
        900,
        'user-123'
      );
    });

    it('should throw BadRequestException when rate limit exceeded', async () => {
      prismaService.user.findUnique.mockResolvedValue(mockUser());
      redisClient.get.mockResolvedValue('3');

      await expect(service.forgotPassword('test@example.com')).rejects.toThrow(BadRequestException);
    });

    it('should return generic message for already-verified user', async () => {
      prismaService.user.findUnique.mockResolvedValue(mockUser({ emailVerifiedAt: new Date() }));
      redisClient.get.mockResolvedValue('0');
      redisClient.setex.mockResolvedValue('OK');

      const result = await service.forgotPassword('test@example.com');

      expect(result.success).toBe(true);
      expect(result.message).toBe(
        'If an account exists for this email, a password reset link has been sent.'
      );
    });
  });

  describe('resetPassword', () => {
    const validToken = 'a'.repeat(64);
    const tokenHash = require('crypto').createHash('sha256').update(validToken).digest('hex');

    beforeEach(() => {
      (bcrypt.hash as jest.Mock).mockClear();
    });

    it('should reset password successfully with valid token', async () => {
      redisClient.get.mockResolvedValue('user-123');
      prismaService.user.findUnique.mockResolvedValue(mockUser());
      (bcrypt.hash as jest.Mock).mockResolvedValue('new-hashed-password');
      prismaService.user.update.mockResolvedValue({});
      prismaService.session.deleteMany.mockResolvedValue({ count: 2 });

      const result = await service.resetPassword(validToken, 'NewStrongP@ss1!');

      expect(result.success).toBe(true);
      expect(result.message).toBe('Password reset successful');
      expect(prismaService.user.update).toHaveBeenCalledWith({
        where: { id: 'user-123' },
        data: {
          password: 'new-hashed-password',
          emailVerifiedAt: expect.any(Date),
        },
      });
      expect(prismaService.session.deleteMany).toHaveBeenCalledWith({
        where: { userId: 'user-123' },
      });
      expect(redisClient.del).toHaveBeenCalledWith(`password-reset:token:${tokenHash}`);
    });

    it('should throw UnauthorizedException for invalid token', async () => {
      redisClient.get.mockResolvedValue(null);

      await expect(service.resetPassword('invalid-token', 'NewStrongP@ss1!')).rejects.toThrow(
        UnauthorizedException
      );
    });

    it('should throw UnauthorizedException for nonexistent user', async () => {
      redisClient.get.mockResolvedValue('nonexistent-user-id');
      prismaService.user.findUnique.mockResolvedValue(null);

      await expect(service.resetPassword(validToken, 'NewStrongP@ss1!')).rejects.toThrow(
        UnauthorizedException
      );
    });

    it('should fail with reused token after first reset', async () => {
      redisClient.get.mockResolvedValueOnce('user-123');
      prismaService.user.findUnique.mockResolvedValue(mockUser());
      (bcrypt.hash as jest.Mock).mockResolvedValue('new-hashed-password');
      prismaService.user.update.mockResolvedValue({});
      prismaService.session.deleteMany.mockResolvedValue({ count: 2 });
      redisClient.del.mockResolvedValue(1);

      const firstResult = await service.resetPassword(validToken, 'NewStrongP@ss1!');
      expect(firstResult.success).toBe(true);

      redisClient.get.mockReset();
      redisClient.get.mockResolvedValue(null);

      await expect(service.resetPassword(validToken, 'AnotherP@ss2!')).rejects.toThrow(
        UnauthorizedException
      );
    });

    it('should throw UnauthorizedException for expired token', async () => {
      redisClient.get.mockResolvedValue(null);

      await expect(service.resetPassword(validToken, 'NewStrongP@ss1!')).rejects.toThrow(
        UnauthorizedException
      );
    });

    it('should revoke existing sessions after password reset', async () => {
      redisClient.get.mockResolvedValue('user-123');
      prismaService.user.findUnique.mockResolvedValue(mockUser());
      (bcrypt.hash as jest.Mock).mockResolvedValue('new-hashed-password');
      prismaService.user.update.mockResolvedValue({});
      prismaService.session.deleteMany.mockResolvedValue({ count: 3 });

      await service.resetPassword(validToken, 'NewStrongP@ss1!');

      expect(prismaService.session.deleteMany).toHaveBeenCalledWith({
        where: { userId: 'user-123' },
      });
    });
  });
});
