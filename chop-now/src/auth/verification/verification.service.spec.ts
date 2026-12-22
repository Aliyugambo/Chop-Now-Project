import { Test, TestingModule } from '@nestjs/testing';
import { VerificationService } from './verification.service';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../database/prisma.service';
import { REDIS_CLIENT } from '@/redis/redis.module';
import { UnauthorizedException, BadRequestException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

jest.mock('bcrypt');

describe('VerificationService', () => {
  let service: VerificationService;
  let prismaService: {
    user: { findUnique: jest.Mock; update: jest.Mock };
  };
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
    emailVerifiedAt: null,
    phoneVerifiedAt: null,
    ...overrides,
  });

  beforeEach(async () => {
    jest.clearAllMocks();

    prismaService = {
      user: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
    };

    configService = {
      get: jest.fn((key: string) => {
        const config: Record<string, any> = {
          'verification.codeLength': 6,
          'verification.codeExpirationMinutes': 10,
          'verification.maxAttempts': 5,
          'verification.attemptWindowMinutes': 15,
          'verification.maxResendAttempts': 3,
          'verification.resendWindowMinutes': 10,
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
        VerificationService,
        { provide: PrismaService, useValue: prismaService },
        { provide: ConfigService, useValue: configService },
        { provide: REDIS_CLIENT, useValue: redisClient },
      ],
    }).compile();

    service = module.get<VerificationService>(VerificationService);
    (bcrypt.hash as jest.Mock).mockClear();
    (bcrypt.compare as jest.Mock).mockClear();
  });

  describe('sendEmailVerification', () => {
    it('should return success message when user not found (no enumeration)', async () => {
      prismaService.user.findUnique.mockResolvedValue(null);

      const result = await service.sendEmailVerification('nonexistent@example.com');

      expect(result.success).toBe(true);
      expect(result.message).toBe(
        'If an account exists for this email, a verification code has been sent.'
      );
      expect(prismaService.user.update).not.toHaveBeenCalled();
    });

    it('should return already verified message when email already verified', async () => {
      prismaService.user.findUnique.mockResolvedValue(mockUser({ emailVerifiedAt: new Date() }));

      const result = await service.sendEmailVerification('test@example.com');

      expect(result.success).toBe(true);
      expect(result.message).toBe('Email already verified.');
      expect(redisClient.setex).not.toHaveBeenCalled();
    });

    it('should generate and store verification code for existing user', async () => {
      prismaService.user.findUnique.mockResolvedValue(mockUser());
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashed-code');
      redisClient.setex.mockResolvedValue('OK');
      redisClient.get.mockResolvedValue('0');

      const result = await service.sendEmailVerification('test@example.com');

      expect(result.success).toBe(true);
      expect(redisClient.setex).toHaveBeenCalled();
      expect((bcrypt.hash as jest.Mock).mock.calls[0][0]).toHaveLength(6);
    });

    it('should throw BadRequestException when resend attempts exceeded', async () => {
      prismaService.user.findUnique.mockResolvedValue(mockUser());
      redisClient.get.mockResolvedValue('3');

      await expect(service.sendEmailVerification('test@example.com')).rejects.toThrow(
        BadRequestException
      );
    });
  });

  describe('verifyEmail', () => {
    it('should throw UnauthorizedException when user not found', async () => {
      prismaService.user.findUnique.mockResolvedValue(null);

      await expect(service.verifyEmail('nonexistent@example.com', '123456')).rejects.toThrow(
        UnauthorizedException
      );
    });

    it('should return already verified when email already verified', async () => {
      prismaService.user.findUnique.mockResolvedValue(mockUser({ emailVerifiedAt: new Date() }));

      const result = await service.verifyEmail('test@example.com', '123456');

      expect(result.success).toBe(true);
      expect(result.message).toBe('Email already verified.');
    });

    it('should verify email successfully with valid code', async () => {
      prismaService.user.findUnique.mockResolvedValue(mockUser());
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      redisClient.get.mockResolvedValue('hashed-code');

      const result = await service.verifyEmail('test@example.com', '123456');

      expect(result.success).toBe(true);
      expect(result.message).toBe('Email verified successfully.');
      expect(prismaService.user.update).toHaveBeenCalledWith({
        where: { id: 'user-123' },
        data: { emailVerifiedAt: expect.any(Date) },
      });
      expect(redisClient.del).toHaveBeenCalled();
    });

    it('should throw UnauthorizedException when attempts exceeded', async () => {
      prismaService.user.findUnique.mockResolvedValue(mockUser());
      redisClient.get.mockResolvedValueOnce('5');

      await expect(service.verifyEmail('test@example.com', '123456')).rejects.toThrow(
        UnauthorizedException
      );
    });

    it('should throw UnauthorizedException when code is invalid', async () => {
      prismaService.user.findUnique.mockResolvedValue(mockUser());
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);
      redisClient.get.mockResolvedValueOnce('0').mockResolvedValueOnce('hashed-code');

      await expect(service.verifyEmail('test@example.com', '999999')).rejects.toThrow(
        UnauthorizedException
      );

      expect((bcrypt.compare as jest.Mock).mock.calls[0][0]).toBe('999999');
    });

    it('should throw UnauthorizedException when code expired', async () => {
      prismaService.user.findUnique.mockResolvedValue(mockUser());
      redisClient.get.mockResolvedValue(null);

      await expect(service.verifyEmail('test@example.com', '123456')).rejects.toThrow(
        UnauthorizedException
      );
    });

    it('should increment attempt counter on failed code', async () => {
      prismaService.user.findUnique.mockResolvedValue(mockUser());
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);
      redisClient.get
        .mockResolvedValueOnce('0')
        .mockResolvedValueOnce('hashed-code')
        .mockResolvedValueOnce('0');

      await expect(service.verifyEmail('test@example.com', 'invalid')).rejects.toThrow(
        UnauthorizedException
      );

      expect(redisClient.setex).toHaveBeenCalledWith(
        'verification:attempts:email:test@example.com',
        900,
        '1'
      );
    });
  });

  describe('sendPhoneVerification', () => {
    it('should return success message when user not found', async () => {
      prismaService.user.findUnique.mockResolvedValue(null);

      const result = await service.sendPhoneVerification('+2348000000000');

      expect(result.success).toBe(true);
      expect(result.message).toBe(
        'If an account exists for this phone, a verification code has been sent.'
      );
    });

    it('should return already verified when phone already verified', async () => {
      prismaService.user.findUnique.mockResolvedValue(mockUser({ phoneVerifiedAt: new Date() }));

      const result = await service.sendPhoneVerification('+2348012345678');

      expect(result.success).toBe(true);
      expect(result.message).toBe('Phone already verified.');
    });

    it('should generate and store verification code for existing user', async () => {
      prismaService.user.findUnique.mockResolvedValue(mockUser());
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashed-code');
      redisClient.setex.mockResolvedValue('OK');
      redisClient.get.mockResolvedValue('0');

      const result = await service.sendPhoneVerification('+2348012345678');

      expect(result.success).toBe(true);
      expect(redisClient.setex).toHaveBeenCalled();
    });

    it('should throw BadRequestException when resend attempts exceeded', async () => {
      prismaService.user.findUnique.mockResolvedValue(mockUser());
      redisClient.get.mockResolvedValue('3');

      await expect(service.sendPhoneVerification('+2348012345678')).rejects.toThrow(
        BadRequestException
      );
    });
  });

  describe('verifyPhone', () => {
    it('should throw UnauthorizedException when user not found', async () => {
      prismaService.user.findUnique.mockResolvedValue(null);

      await expect(service.verifyPhone('+2348000000000', '123456')).rejects.toThrow(
        UnauthorizedException
      );
    });

    it('should return already verified when phone already verified', async () => {
      prismaService.user.findUnique.mockResolvedValue(mockUser({ phoneVerifiedAt: new Date() }));

      const result = await service.verifyPhone('+2348012345678', '123456');

      expect(result.success).toBe(true);
      expect(result.message).toBe('Phone already verified.');
    });

    it('should verify phone successfully with valid code', async () => {
      prismaService.user.findUnique.mockResolvedValue(mockUser());
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      redisClient.get.mockResolvedValue('hashed-code');

      const result = await service.verifyPhone('+2348012345678', '123456');

      expect(result.success).toBe(true);
      expect(result.message).toBe('Phone verified successfully.');
      expect(prismaService.user.update).toHaveBeenCalledWith({
        where: { id: 'user-123' },
        data: { phoneVerifiedAt: expect.any(Date) },
      });
    });

    it('should throw UnauthorizedException when attempts exceeded', async () => {
      prismaService.user.findUnique.mockResolvedValue(mockUser());
      redisClient.get.mockResolvedValueOnce('5');

      await expect(service.verifyPhone('+2348012345678', '123456')).rejects.toThrow(
        UnauthorizedException
      );
    });

    it('should throw UnauthorizedException when code is invalid', async () => {
      prismaService.user.findUnique.mockResolvedValue(mockUser());
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);
      redisClient.get.mockResolvedValue('hashed-code');

      await expect(service.verifyPhone('+2348012345678', '999999')).rejects.toThrow(
        UnauthorizedException
      );
    });

    it('should throw UnauthorizedException when code expired', async () => {
      prismaService.user.findUnique.mockResolvedValue(mockUser());
      redisClient.get.mockResolvedValue(null);

      await expect(service.verifyPhone('+2348012345678', '123456')).rejects.toThrow(
        UnauthorizedException
      );
    });

    it('should increment attempt counter on failed code', async () => {
      prismaService.user.findUnique.mockResolvedValue(mockUser());
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);
      redisClient.get
        .mockResolvedValueOnce('0')
        .mockResolvedValueOnce('hashed-code')
        .mockResolvedValueOnce('0');

      await expect(service.verifyPhone('+2348012345678', 'invalid')).rejects.toThrow(
        UnauthorizedException
      );

      expect(redisClient.setex).toHaveBeenCalledWith(
        'verification:attempts:phone:+2348012345678',
        900,
        '1'
      );
    });
  });
});
