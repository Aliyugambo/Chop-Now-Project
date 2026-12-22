import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { CouponService } from './coupon.service';
import { PrismaService } from '@/database/prisma.service';

describe('CouponService', () => {
  let service: CouponService;
  let prismaService: {
    coupon: { findUnique: jest.Mock };
    couponUsage: { count: jest.Mock; create: jest.Mock };
  };

  const now = new Date('2026-10-22T10:00:00.000Z');

  const mockCoupon = (overrides: any = {}) => ({
    id: 'coupon-1',
    code: 'CHOP10',
    description: '10% off',
    type: 'PERCENTAGE',
    value: 10,
    minimumOrder: 0,
    maxDiscount: null,
    usageLimit: null,
    usageCount: 0,
    perUserLimit: null,
    restaurantId: null,
    startsAt: new Date('2026-01-01T00:00:00.000Z'),
    expiresAt: new Date('2026-12-31T23:59:59.000Z'),
    isActive: true,
    ...overrides,
  });

  beforeEach(async () => {
    prismaService = {
      coupon: { findUnique: jest.fn() },
      couponUsage: { count: jest.fn(), create: jest.fn() },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [CouponService, { provide: PrismaService, useValue: prismaService }],
    }).compile();

    service = module.get<CouponService>(CouponService);
  });

  describe('resolveCoupon', () => {
    it('should throw NotFoundException when the coupon does not exist', async () => {
      prismaService.coupon.findUnique.mockResolvedValue(null);

      await expect(
        service.resolveCoupon('NOPE', 'rest-123', 10000, 'user-123', now)
      ).rejects.toThrow(NotFoundException);
    });

    it('should normalise the coupon code to upper case', async () => {
      prismaService.coupon.findUnique.mockResolvedValue(mockCoupon());

      await service.resolveCoupon('chop10', 'rest-123', 10000, 'user-123', now);

      expect(prismaService.coupon.findUnique).toHaveBeenCalledWith({
        where: { code: 'CHOP10' },
      });
    });

    it('should calculate a percentage discount', async () => {
      prismaService.coupon.findUnique.mockResolvedValue(mockCoupon());

      const result = await service.resolveCoupon('CHOP10', 'rest-123', 10000, 'user-123', now);

      expect(result.discount).toBe(1000);
      expect(result.code).toBe('CHOP10');
      expect(result.type).toBe('PERCENTAGE');
    });

    it('should calculate a fixed discount', async () => {
      prismaService.coupon.findUnique.mockResolvedValue(mockCoupon({ type: 'FIXED', value: 750 }));

      const result = await service.resolveCoupon('FLAT750', 'rest-123', 10000, 'user-123', now);

      expect(result.discount).toBe(750);
    });

    it('should cap a percentage discount at the maximum discount', async () => {
      prismaService.coupon.findUnique.mockResolvedValue(
        mockCoupon({ value: 50, maxDiscount: 2000 })
      );

      const result = await service.resolveCoupon('CHOP50', 'rest-123', 10000, 'user-123', now);

      expect(result.discount).toBe(2000);
    });

    it('should never discount more than the subtotal', async () => {
      prismaService.coupon.findUnique.mockResolvedValue(
        mockCoupon({ type: 'FIXED', value: 99999 })
      );

      const result = await service.resolveCoupon('HUGE', 'rest-123', 10000, 'user-123', now);

      expect(result.discount).toBe(10000);
    });

    it('should throw BadRequestException when the coupon is inactive', async () => {
      prismaService.coupon.findUnique.mockResolvedValue(mockCoupon({ isActive: false }));

      await expect(
        service.resolveCoupon('CHOP10', 'rest-123', 10000, 'user-123', now)
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when the coupon is not valid yet', async () => {
      prismaService.coupon.findUnique.mockResolvedValue(
        mockCoupon({ startsAt: new Date('2026-11-01T00:00:00.000Z') })
      );

      await expect(
        service.resolveCoupon('CHOP10', 'rest-123', 10000, 'user-123', now)
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when the coupon has expired', async () => {
      prismaService.coupon.findUnique.mockResolvedValue(
        mockCoupon({ expiresAt: new Date('2026-10-01T00:00:00.000Z') })
      );

      await expect(
        service.resolveCoupon('CHOP10', 'rest-123', 10000, 'user-123', now)
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when the coupon belongs to another restaurant', async () => {
      prismaService.coupon.findUnique.mockResolvedValue(mockCoupon({ restaurantId: 'other-rest' }));

      await expect(
        service.resolveCoupon('CHOP10', 'rest-123', 10000, 'user-123', now)
      ).rejects.toThrow(BadRequestException);
    });

    it('should accept a coupon restricted to the ordering restaurant', async () => {
      prismaService.coupon.findUnique.mockResolvedValue(mockCoupon({ restaurantId: 'rest-123' }));

      const result = await service.resolveCoupon('CHOP10', 'rest-123', 10000, 'user-123', now);

      expect(result.discount).toBe(1000);
    });

    it('should throw BadRequestException when the minimum order is not met', async () => {
      prismaService.coupon.findUnique.mockResolvedValue(mockCoupon({ minimumOrder: 20000 }));

      await expect(
        service.resolveCoupon('CHOP10', 'rest-123', 10000, 'user-123', now)
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when the total usage limit is reached', async () => {
      prismaService.coupon.findUnique.mockResolvedValue(
        mockCoupon({ usageLimit: 5, usageCount: 5 })
      );

      await expect(
        service.resolveCoupon('CHOP10', 'rest-123', 10000, 'user-123', now)
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when the per user usage limit is reached', async () => {
      prismaService.coupon.findUnique.mockResolvedValue(mockCoupon({ perUserLimit: 1 }));
      prismaService.couponUsage.count.mockResolvedValue(1);

      await expect(
        service.resolveCoupon('CHOP10', 'rest-123', 10000, 'user-123', now)
      ).rejects.toThrow(BadRequestException);
    });

    it('should allow the coupon when the per user usage limit is not reached', async () => {
      prismaService.coupon.findUnique.mockResolvedValue(mockCoupon({ perUserLimit: 2 }));
      prismaService.couponUsage.count.mockResolvedValue(1);

      const result = await service.resolveCoupon('CHOP10', 'rest-123', 10000, 'user-123', now);

      expect(result.discount).toBe(1000);
    });

    it('should throw BadRequestException when the discount resolves to zero', async () => {
      prismaService.coupon.findUnique.mockResolvedValue(mockCoupon({ type: 'FIXED', value: 0 }));

      await expect(
        service.resolveCoupon('CHOP10', 'rest-123', 10000, 'user-123', now)
      ).rejects.toThrow(BadRequestException);
    });

    it('should never record a coupon usage during validation', async () => {
      prismaService.coupon.findUnique.mockResolvedValue(mockCoupon());

      await service.resolveCoupon('CHOP10', 'rest-123', 10000, 'user-123', now);

      expect(prismaService.couponUsage.create).not.toHaveBeenCalled();
    });

    it('should default the evaluation time to now when it is not supplied', async () => {
      prismaService.coupon.findUnique.mockResolvedValue(
        mockCoupon({
          startsAt: new Date('2000-01-01T00:00:00.000Z'),
          expiresAt: new Date('2999-12-31T23:59:59.000Z'),
        })
      );

      const result = await service.resolveCoupon('CHOP10', 'rest-123', 10000, 'user-123');

      expect(result.discount).toBe(1000);
    });
  });
});
