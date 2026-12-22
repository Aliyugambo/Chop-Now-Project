import { Test, TestingModule } from '@nestjs/testing';
import { UserProfileService } from './user-profile.service';
import { PrismaService } from '../database/prisma.service';
import { NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';

describe('UserProfileService', () => {
  let service: UserProfileService;
  let prismaService: {
    user: { findUnique: jest.Mock; update: jest.Mock; delete: jest.Mock };
    session: { deleteMany: jest.Mock };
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
    emailVerifiedAt: null,
    phoneVerifiedAt: null,
    profileImage: null,
    address: null,
    geoLocation: null,
    pushToken: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  });

  beforeEach(async () => {
    prismaService = {
      user: {
        findUnique: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      session: {
        deleteMany: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [UserProfileService, { provide: PrismaService, useValue: prismaService }],
    }).compile();

    service = module.get<UserProfileService>(UserProfileService);
  });

  describe('getProfile', () => {
    it('should return user profile data', async () => {
      prismaService.user.findUnique.mockResolvedValue(mockUser());

      const result = await service.getProfile('user-123');

      expect(result.success).toBe(true);
      expect(result.message).toBe('Profile retrieved successfully');
      expect(result.data.id).toBe('user-123');
      expect(result.data.email).toBe('test@example.com');
    });

    it('should throw NotFoundException for non-existent user', async () => {
      prismaService.user.findUnique.mockResolvedValue(null);

      await expect(service.getProfile('nonexistent-id')).rejects.toThrow(NotFoundException);
    });
  });

  describe('updateProfile', () => {
    it('should update firstName successfully', async () => {
      prismaService.user.findUnique.mockResolvedValue(mockUser());
      prismaService.user.update.mockResolvedValue(mockUser({ firstName: 'Updated' }));

      const result = await service.updateProfile('user-123', { firstName: 'Updated' });

      expect(result.success).toBe(true);
      expect(result.data.firstName).toBe('Updated');
      expect(prismaService.user.update).toHaveBeenCalledWith({
        where: { id: 'user-123' },
        data: { firstName: 'Updated' },
        select: expect.any(Object),
      });
    });

    it('should update lastName successfully', async () => {
      prismaService.user.findUnique.mockResolvedValue(mockUser());
      prismaService.user.update.mockResolvedValue(mockUser({ lastName: 'Updated' }));

      const result = await service.updateProfile('user-123', { lastName: 'Updated' });

      expect(result.success).toBe(true);
      expect(result.data.lastName).toBe('Updated');
    });

    it('should update email successfully when email does not exist', async () => {
      prismaService.user.findUnique.mockResolvedValueOnce(mockUser()).mockResolvedValueOnce(null);
      prismaService.user.update.mockResolvedValue(mockUser({ email: 'new@example.com' }));

      const result = await service.updateProfile('user-123', { email: 'new@example.com' });

      expect(result.success).toBe(true);
      expect(prismaService.user.update).toHaveBeenCalledWith({
        where: { id: 'user-123' },
        data: { email: 'new@example.com' },
        select: expect.any(Object),
      });
    });

    it('should throw ConflictException when email is already in use', async () => {
      prismaService.user.findUnique
        .mockResolvedValueOnce(mockUser())
        .mockResolvedValueOnce(mockUser({ id: 'other-user', email: 'other@example.com' }));

      await expect(
        service.updateProfile('user-123', { email: 'other@example.com' })
      ).rejects.toThrow(ConflictException);
    });

    it('should update phone successfully when phone does not exist', async () => {
      prismaService.user.findUnique.mockResolvedValueOnce(mockUser()).mockResolvedValueOnce(null);
      prismaService.user.update.mockResolvedValue(mockUser({ phone: '+2348099999999' }));

      const result = await service.updateProfile('user-123', { phone: '+2348099999999' });

      expect(result.success).toBe(true);
    });

    it('should throw ConflictException when phone is already in use', async () => {
      prismaService.user.findUnique
        .mockResolvedValueOnce(mockUser())
        .mockResolvedValueOnce(mockUser({ id: 'other-user', phone: '+2348099999999' }));

      await expect(service.updateProfile('user-123', { phone: '+2348099999999' })).rejects.toThrow(
        ConflictException
      );
    });

    it('should throw NotFoundException for non-existent user', async () => {
      prismaService.user.findUnique.mockResolvedValue(null);

      await expect(service.updateProfile('nonexistent-id', { firstName: 'New' })).rejects.toThrow(
        NotFoundException
      );
    });

    it('should not modify email when it is the same as current', async () => {
      prismaService.user.findUnique.mockResolvedValue(mockUser());
      prismaService.user.update.mockResolvedValue(mockUser());

      const result = await service.updateProfile('user-123', { email: 'test@example.com' });

      expect(result.success).toBe(true);
      expect(prismaService.user.update).toHaveBeenCalledWith({
        where: { id: 'user-123' },
        data: {},
        select: expect.any(Object),
      });
    });

    it('should not modify phone when it is the same as current', async () => {
      prismaService.user.findUnique.mockResolvedValue(mockUser());
      prismaService.user.update.mockResolvedValue(mockUser());

      const result = await service.updateProfile('user-123', { phone: '+2348012345678' });

      expect(result.success).toBe(true);
    });
  });

  describe('uploadAvatar', () => {
    it('should upload avatar successfully with valid base64 image', async () => {
      prismaService.user.findUnique.mockResolvedValue(mockUser());
      const validBase64Image = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD//gAX';
      prismaService.user.update.mockResolvedValue(mockUser({ profileImage: validBase64Image }));

      const result = await service.uploadAvatar('user-123', {
        image: validBase64Image,
      });

      expect(result.success).toBe(true);
      expect(result.message).toBe('Avatar uploaded successfully');
      expect(result.data.profileImage).toBe(validBase64Image);
    });

    it('should accept http URL as avatar', async () => {
      prismaService.user.findUnique.mockResolvedValue(mockUser());
      prismaService.user.update.mockResolvedValue(
        mockUser({ profileImage: 'https://example.com/avatar.jpg' })
      );

      const result = await service.uploadAvatar('user-123', {
        image: 'https://example.com/avatar.jpg',
      });

      expect(result.success).toBe(true);
      expect(result.data.profileImage).toBe('https://example.com/avatar.jpg');
    });

    it('should throw BadRequestException for invalid image data', async () => {
      prismaService.user.findUnique.mockResolvedValue(mockUser());

      await expect(
        service.uploadAvatar('user-123', { image: 'not-a-valid-image' })
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw NotFoundException for non-existent user', async () => {
      prismaService.user.findUnique.mockResolvedValue(null);

      await expect(
        service.uploadAvatar('nonexistent-id', { image: 'data:image/png;base64,iVBOR' })
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException when image is empty', async () => {
      prismaService.user.findUnique.mockResolvedValue(mockUser());

      await expect(service.uploadAvatar('user-123', { image: '' })).rejects.toThrow(
        BadRequestException
      );
    });
  });

  describe('deleteAccount', () => {
    it('should delete user and revoke all sessions', async () => {
      prismaService.user.findUnique.mockResolvedValue(mockUser());
      prismaService.session.deleteMany.mockResolvedValue({ count: 5 });
      prismaService.user.delete.mockResolvedValue({} as any);

      const result = await service.deleteAccount('user-123');

      expect(result.success).toBe(true);
      expect(result.message).toBe('Account deleted successfully');
      expect(prismaService.session.deleteMany).toHaveBeenCalledWith({
        where: { userId: 'user-123' },
      });
      expect(prismaService.user.delete).toHaveBeenCalledWith({
        where: { id: 'user-123' },
      });
    });

    it('should throw NotFoundException for non-existent user', async () => {
      prismaService.user.findUnique.mockResolvedValue(null);

      await expect(service.deleteAccount('nonexistent-id')).rejects.toThrow(NotFoundException);
    });
  });
});
