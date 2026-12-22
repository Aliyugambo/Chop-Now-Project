import { Test, TestingModule } from '@nestjs/testing';
import { AddressService } from './address.service';
import { PrismaService } from '../../database/prisma.service';
import { NotFoundException, BadRequestException } from '@nestjs/common';

describe('AddressService', () => {
  let service: AddressService;
  let prismaService: {
    address: {
      findMany: jest.Mock;
      findFirst: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      updateMany: jest.Mock;
      delete: jest.Mock;
    };
    $transaction: jest.Mock;
  };

  const mockAddress = (overrides = {}) => ({
    id: 'addr-123',
    userId: 'user-123',
    recipientName: 'John Doe',
    recipientPhone: '+2348012345678',
    addressLine: '123 Main Street, Lekki Phase 1',
    city: 'Lagos',
    state: 'Lagos',
    latitude: 6.4541,
    longitude: 3.4763,
    label: 'Home',
    isDefault: true,
    deletedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  });

  beforeEach(async () => {
    prismaService = {
      address: {
        findMany: jest.fn(),
        findFirst: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
        delete: jest.fn(),
      },
      $transaction: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [AddressService, { provide: PrismaService, useValue: prismaService }],
    }).compile();

    service = module.get<AddressService>(AddressService);
  });

  describe('findAll', () => {
    it('should return all non-deleted addresses for the user', async () => {
      prismaService.address.findMany.mockResolvedValue([
        mockAddress(),
        mockAddress({ id: 'addr-456', isDefault: false, label: 'Work' }),
      ]);

      const result = await service.findAll('user-123');

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(2);
      expect(prismaService.address.findMany).toHaveBeenCalledWith({
        where: { userId: 'user-123', deletedAt: null },
        orderBy: { isDefault: 'desc', createdAt: 'desc' },
      });
    });

    it('should return empty array when user has no addresses', async () => {
      prismaService.address.findMany.mockResolvedValue([]);

      const result = await service.findAll('user-123');

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(0);
    });
  });

  describe('findOne', () => {
    it('should return address when found', async () => {
      prismaService.address.findFirst.mockResolvedValue(mockAddress());

      const result = await service.findOne('user-123', 'addr-123');

      expect(result.success).toBe(true);
      expect(result.data.id).toBe('addr-123');
    });

    it('should throw NotFoundException when address does not exist', async () => {
      prismaService.address.findFirst.mockResolvedValue(null);

      await expect(service.findOne('user-123', 'nonexistent-id')).rejects.toThrow(
        NotFoundException
      );
    });
  });

  describe('create', () => {
    it('should create address successfully', async () => {
      prismaService.address.updateMany.mockResolvedValue({ count: 0 });
      prismaService.address.create.mockResolvedValue(mockAddress());

      const result = await service.create('user-123', {
        recipientName: 'John Doe',
        recipientPhone: '+2348012345678',
        addressLine: '123 Main Street',
        city: 'Lagos',
        state: 'Lagos',
        latitude: 6.4541,
        longitude: 3.4763,
        label: 'Home',
        isDefault: false,
      });

      expect(result.success).toBe(true);
      expect(result.message).toBe('Address created successfully');
      expect(prismaService.address.create).toHaveBeenCalled();
    });

    it('should unset previous default when creating a new default address', async () => {
      prismaService.address.updateMany.mockResolvedValue({ count: 1 });
      prismaService.address.create.mockResolvedValue(mockAddress());

      await service.create('user-123', {
        recipientName: 'John Doe',
        recipientPhone: '+2348012345678',
        addressLine: '123 Main Street',
        city: 'Lagos',
        state: 'Lagos',
        isDefault: true,
      });

      expect(prismaService.address.updateMany).toHaveBeenCalledWith({
        where: { userId: 'user-123', isDefault: true, deletedAt: null },
        data: { isDefault: false },
      });
    });

    it('should not unset previous default when not creating default', async () => {
      prismaService.address.create.mockResolvedValue(mockAddress({ isDefault: false }));

      await service.create('user-123', {
        recipientName: 'John Doe',
        recipientPhone: '+2348012345678',
        addressLine: '123 Main Street',
        city: 'Lagos',
        state: 'Lagos',
      });

      expect(prismaService.address.updateMany).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('should update address successfully', async () => {
      prismaService.address.findFirst.mockResolvedValue(mockAddress());
      prismaService.address.update.mockResolvedValue(
        mockAddress({ recipientName: 'Updated Name' })
      );

      const result = await service.update('user-123', 'addr-123', {
        recipientName: 'Updated Name',
      });

      expect(result.success).toBe(true);
      expect(result.message).toBe('Address updated successfully');
      expect(prismaService.address.update).toHaveBeenCalledWith({
        where: { id: 'addr-123' },
        data: { recipientName: 'Updated Name' },
      });
    });

    it('should throw NotFoundException when address does not exist', async () => {
      prismaService.address.findFirst.mockResolvedValue(null);

      await expect(
        service.update('user-123', 'nonexistent-id', { recipientName: 'New' })
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('setAsDefault', () => {
    it('should set address as default and unset previous default', async () => {
      prismaService.address.findFirst.mockResolvedValue(mockAddress({ isDefault: false }));

      prismaService.$transaction.mockImplementation(async (callback) => callback(prismaService));

      prismaService.address.update.mockResolvedValue(mockAddress({ isDefault: true }));
      prismaService.address.findUnique.mockResolvedValue(mockAddress({ isDefault: true }));

      const result = await service.setAsDefault('user-123', 'addr-123');

      expect(result.success).toBe(true);
      expect(result.message).toBe('Address set as default');
      expect(prismaService.address.updateMany).toHaveBeenCalled();
      expect(prismaService.address.update).toHaveBeenCalledWith({
        where: { id: 'addr-123' },
        data: { isDefault: true },
      });
      expect(prismaService.address.findUnique).toHaveBeenCalledWith({
        where: { id: 'addr-123' },
      });
    });

    it('should throw NotFoundException when address does not exist', async () => {
      prismaService.address.findFirst.mockResolvedValue(null);

      await expect(service.setAsDefault('user-123', 'nonexistent-id')).rejects.toThrow(
        NotFoundException
      );
    });

    it('should return success when address is already default', async () => {
      prismaService.address.findFirst.mockResolvedValue(mockAddress({ isDefault: true }));

      const result = await service.setAsDefault('user-123', 'addr-123');

      expect(result.success).toBe(true);
      expect(result.message).toBe('Address is already the default');
      expect(prismaService.$transaction).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('should soft-delete address successfully', async () => {
      prismaService.address.findFirst.mockResolvedValue(
        mockAddress({ isDefault: false, id: 'addr-123' })
      );
      prismaService.address.update.mockResolvedValue(mockAddress({ deletedAt: new Date() }));

      const result = await service.remove('user-123', 'addr-123');

      expect(result.success).toBe(true);
      expect(result.message).toBe('Address deleted successfully');
      expect(prismaService.address.update).toHaveBeenCalledWith({
        where: { id: 'addr-123' },
        data: { deletedAt: expect.any(Date) },
      });
    });

    it('should throw NotFoundException when address does not exist', async () => {
      prismaService.address.findFirst.mockResolvedValue(null);

      await expect(service.remove('user-123', 'nonexistent-id')).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException when deleting the only address', async () => {
      prismaService.address.findFirst.mockResolvedValue(mockAddress({ isDefault: true }));
      prismaService.address.findMany.mockResolvedValue([]);

      await expect(service.remove('user-123', 'addr-123')).rejects.toThrow(BadRequestException);
    });

    it('should set another address as default when deleting the default', async () => {
      prismaService.address.findFirst.mockResolvedValue(mockAddress({ isDefault: true }));
      prismaService.address.findMany.mockResolvedValue([
        mockAddress({ id: 'addr-456', isDefault: false }),
      ]);
      prismaService.address.update.mockResolvedValue(mockAddress({ deletedAt: new Date() }));

      const result = await service.remove('user-123', 'addr-123');

      expect(result.success).toBe(true);
      expect(prismaService.address.update).toHaveBeenCalledWith({
        where: { id: 'addr-456' },
        data: { isDefault: true },
      });
    });
  });
});
