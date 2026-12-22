import { Test, TestingModule } from '@nestjs/testing';
import { OperatingHoursService } from './operating-hours.service';
import { PrismaService } from '../../database/prisma.service';
import { NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { DayOfWeek } from './dto';

describe('OperatingHoursService', () => {
  let service: OperatingHoursService;
  let prismaService: {
    restaurant: {
      findUnique: jest.Mock;
    };
    user: { findUnique: jest.Mock };
    operatingHours: {
      findMany: jest.Mock;
      findFirst: jest.Mock;
      update: jest.Mock;
      create: jest.Mock;
    };
    $transaction: jest.Mock;
  };

  const mockHours = (overrides = {}) => ({
    id: 'hours-123',
    restaurantId: 'rest-123',
    dayOfWeek: DayOfWeek.MONDAY as any,
    openTime: '09:00',
    closeTime: '22:00',
    isClosed: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  });

  const createFullWeekDto = (
    overrides: Partial<Record<number, Partial<typeof mockHours>>> = {}
  ) => {
    const days = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
    return {
      days: days.map((day, index) => ({
        dayOfWeek: day as DayOfWeek,
        openTime: '09:00',
        closeTime: '22:00',
        isClosed: false,
        ...overrides[index],
      })),
    };
  };

  beforeEach(async () => {
    prismaService = {
      restaurant: {
        findUnique: jest.fn(),
      },
      user: {
        findUnique: jest.fn(),
      },
      operatingHours: {
        findMany: jest.fn(),
        findFirst: jest.fn(),
        update: jest.fn(),
        create: jest.fn(),
      },
      $transaction: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [OperatingHoursService, { provide: PrismaService, useValue: prismaService }],
    }).compile();

    service = module.get<OperatingHoursService>(OperatingHoursService);
  });

  describe('getOperatingHours', () => {
    it('should return operating hours for restaurant owner', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.operatingHours.findMany.mockResolvedValue([
        mockHours({ dayOfWeek: 'MONDAY' }),
        mockHours({ dayOfWeek: 'TUESDAY' }),
      ]);

      const result = await service.getOperatingHours('owner-123', 'rest-123');

      expect(result.success).toBe(true);
      expect(result.data.hours).toHaveLength(2);
    });

    it('should allow admin to view any restaurant hours', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.user.findUnique.mockResolvedValue({ role: 'ADMIN' });
      prismaService.operatingHours.findMany.mockResolvedValue([mockHours()]);

      const result = await service.getOperatingHours('admin-123', 'rest-123');

      expect(result.success).toBe(true);
    });

    it('should allow super admin to view any restaurant hours', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.user.findUnique.mockResolvedValue({ role: 'SUPER_ADMIN' });
      prismaService.operatingHours.findMany.mockResolvedValue([mockHours()]);

      const result = await service.getOperatingHours('superadmin-123', 'rest-123');

      expect(result.success).toBe(true);
    });

    it('should throw ForbiddenException for non-owner non-admin', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.user.findUnique.mockResolvedValue({ role: 'CUSTOMER' });

      await expect(service.getOperatingHours('customer-123', 'rest-123')).rejects.toThrow(
        ForbiddenException
      );
    });

    it('should throw NotFoundException when restaurant does not exist', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(null);

      await expect(service.getOperatingHours('user-123', 'nonexistent-id')).rejects.toThrow(
        NotFoundException
      );
    });
  });

  describe('updateOperatingHours', () => {
    it('should update operating hours for all 7 days', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.$transaction.mockImplementation(async (callback) => callback(prismaService));
      prismaService.operatingHours.findMany.mockResolvedValue([mockHours()]);

      const result = await service.updateOperatingHours(
        'owner-123',
        'rest-123',
        createFullWeekDto()
      );

      expect(result.success).toBe(true);
      expect(prismaService.$transaction).toHaveBeenCalled();
    });

    it('should throw BadRequestException when missing days', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });

      await expect(
        service.updateOperatingHours('owner-123', 'rest-123', {
          days: [
            { dayOfWeek: DayOfWeek.MONDAY, openTime: '09:00', closeTime: '22:00', isClosed: false },
            {
              dayOfWeek: DayOfWeek.TUESDAY,
              openTime: '09:00',
              closeTime: '22:00',
              isClosed: false,
            },
          ],
        })
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when open time equals close time', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });

      await expect(
        service.updateOperatingHours('owner-123', 'rest-123', {
          days: [
            { dayOfWeek: DayOfWeek.MONDAY, openTime: '12:00', closeTime: '12:00', isClosed: false },
            {
              dayOfWeek: DayOfWeek.TUESDAY,
              openTime: '09:00',
              closeTime: '22:00',
              isClosed: false,
            },
            {
              dayOfWeek: DayOfWeek.WEDNESDAY,
              openTime: '09:00',
              closeTime: '22:00',
              isClosed: false,
            },
            {
              dayOfWeek: DayOfWeek.THURSDAY,
              openTime: '09:00',
              closeTime: '22:00',
              isClosed: false,
            },
            { dayOfWeek: DayOfWeek.FRIDAY, openTime: '09:00', closeTime: '22:00', isClosed: false },
            {
              dayOfWeek: DayOfWeek.SATURDAY,
              openTime: '09:00',
              closeTime: '22:00',
              isClosed: false,
            },
            { dayOfWeek: DayOfWeek.SUNDAY, openTime: '09:00', closeTime: '22:00', isClosed: false },
          ],
        })
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when missing times for open day', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });

      await expect(
        service.updateOperatingHours('owner-123', 'rest-123', {
          days: [
            {
              dayOfWeek: DayOfWeek.MONDAY,
              openTime: undefined,
              closeTime: undefined,
              isClosed: false,
            },
            {
              dayOfWeek: DayOfWeek.TUESDAY,
              openTime: '09:00',
              closeTime: '22:00',
              isClosed: false,
            },
            {
              dayOfWeek: DayOfWeek.WEDNESDAY,
              openTime: '09:00',
              closeTime: '22:00',
              isClosed: false,
            },
            {
              dayOfWeek: DayOfWeek.THURSDAY,
              openTime: '09:00',
              closeTime: '22:00',
              isClosed: false,
            },
            { dayOfWeek: DayOfWeek.FRIDAY, openTime: '09:00', closeTime: '22:00', isClosed: false },
            {
              dayOfWeek: DayOfWeek.SATURDAY,
              openTime: '09:00',
              closeTime: '22:00',
              isClosed: false,
            },
            { dayOfWeek: DayOfWeek.SUNDAY, openTime: '09:00', closeTime: '22:00', isClosed: false },
          ],
        })
      ).rejects.toThrow(BadRequestException);
    });

    it('should allow closed day without times', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.$transaction.mockImplementation(async (callback) => callback(prismaService));
      prismaService.operatingHours.findMany.mockResolvedValue([]);

      const dto = {
        days: [
          {
            dayOfWeek: DayOfWeek.MONDAY,
            openTime: undefined,
            closeTime: undefined,
            isClosed: true,
          },
          { dayOfWeek: DayOfWeek.TUESDAY, openTime: '09:00', closeTime: '22:00', isClosed: false },
          {
            dayOfWeek: DayOfWeek.WEDNESDAY,
            openTime: '09:00',
            closeTime: '22:00',
            isClosed: false,
          },
          { dayOfWeek: DayOfWeek.THURSDAY, openTime: '09:00', closeTime: '22:00', isClosed: false },
          { dayOfWeek: DayOfWeek.FRIDAY, openTime: '09:00', closeTime: '22:00', isClosed: false },
          { dayOfWeek: DayOfWeek.SATURDAY, openTime: '09:00', closeTime: '22:00', isClosed: false },
          { dayOfWeek: DayOfWeek.SUNDAY, openTime: '09:00', closeTime: '22:00', isClosed: false },
        ],
      };

      await expect(
        service.updateOperatingHours('owner-123', 'rest-123', dto)
      ).resolves.toHaveProperty('success', true);
    });
  });

  describe('isRestaurantOpen', () => {
    it('should return true when current time is within open hours', async () => {
      const mondayMorning = new Date('2024-01-15T10:00:00');
      prismaService.operatingHours.findFirst.mockResolvedValue(
        mockHours({ dayOfWeek: 'MONDAY', openTime: '09:00', closeTime: '22:00', isClosed: false })
      );

      const result = await service.isRestaurantOpen('rest-123', mondayMorning);

      expect(result).toBe(true);
    });

    it('should return false when current time is outside open hours', async () => {
      const mondayNight = new Date('2024-01-15T23:00:00');
      prismaService.operatingHours.findFirst.mockResolvedValue(
        mockHours({
          dayOfWeek: DayOfWeek.MONDAY,
          openTime: '09:00',
          closeTime: '22:00',
          isClosed: false,
        })
      );

      const result = await service.isRestaurantOpen('rest-123', mondayNight);

      expect(result).toBe(false);
    });

    it('should return false when day is closed', async () => {
      const monday = new Date('2024-01-15T12:00:00');
      prismaService.operatingHours.findFirst.mockResolvedValue(
        mockHours({ dayOfWeek: DayOfWeek.MONDAY, isClosed: true })
      );

      const result = await service.isRestaurantOpen('rest-123', monday);

      expect(result).toBe(false);
    });

    it('should return false when no operating hours exist for the day', async () => {
      const monday = new Date('2024-01-15T12:00:00');
      prismaService.operatingHours.findFirst.mockResolvedValue(null);

      const result = await service.isRestaurantOpen('rest-123', monday);

      expect(result).toBe(false);
    });

    it('should handle overnight hours (close time before open time)', async () => {
      const mondayLate = new Date('2024-01-15T23:00:00');
      prismaService.operatingHours.findFirst.mockResolvedValue(
        mockHours({
          dayOfWeek: DayOfWeek.MONDAY,
          openTime: '09:00',
          closeTime: '02:00',
          isClosed: false,
        })
      );

      const result = await service.isRestaurantOpen('rest-123', mondayLate);

      expect(result).toBe(true);
    });

    it('should return true during overnight hours after midnight', async () => {
      const tuesdayEarly = new Date('2024-01-16T01:00:00');
      prismaService.operatingHours.findFirst.mockResolvedValue(
        mockHours({
          dayOfWeek: DayOfWeek.TUESDAY,
          openTime: '09:00',
          closeTime: '02:00',
          isClosed: false,
        })
      );

      const result = await service.isRestaurantOpen('rest-123', tuesdayEarly);

      expect(result).toBe(true);
    });

    it('should return false outside overnight hours', async () => {
      const tuesdayMorning = new Date('2024-01-16T03:00:00');
      prismaService.operatingHours.findFirst.mockResolvedValue(
        mockHours({
          dayOfWeek: DayOfWeek.TUESDAY,
          openTime: '09:00',
          closeTime: '02:00',
          isClosed: false,
        })
      );

      const result = await service.isRestaurantOpen('rest-123', tuesdayMorning);

      expect(result).toBe(false);
    });
  });

  describe('getOpenState', () => {
    it('should report open when the time falls inside the opening hours', async () => {
      const mondayMorning = new Date('2024-01-15T10:00:00');
      prismaService.operatingHours.findMany.mockResolvedValue([
        mockHours({
          dayOfWeek: DayOfWeek.MONDAY,
          openTime: '09:00',
          closeTime: '22:00',
          isClosed: false,
        }),
      ]);

      const result = await service.getOpenState('rest-123', mondayMorning);

      expect(result.isOpen).toBe(true);
      expect(result.hasOperatingHours).toBe(true);
    });

    it('should report closed when the time falls outside the opening hours', async () => {
      const mondayNight = new Date('2024-01-15T23:00:00');
      prismaService.operatingHours.findMany.mockResolvedValue([
        mockHours({
          dayOfWeek: DayOfWeek.MONDAY,
          openTime: '09:00',
          closeTime: '22:00',
          isClosed: false,
        }),
      ]);

      const result = await service.getOpenState('rest-123', mondayNight);

      expect(result.isOpen).toBe(false);
      expect(result.hasOperatingHours).toBe(true);
    });

    it('should report closed when the day is closed', async () => {
      const monday = new Date('2024-01-15T12:00:00');
      prismaService.operatingHours.findMany.mockResolvedValue([
        mockHours({ dayOfWeek: DayOfWeek.MONDAY, isClosed: true }),
      ]);

      const result = await service.getOpenState('rest-123', monday);

      expect(result.isOpen).toBe(false);
    });

    it('should report closed when the day has no hours configured', async () => {
      const monday = new Date('2024-01-15T12:00:00');
      prismaService.operatingHours.findMany.mockResolvedValue([
        mockHours({
          dayOfWeek: DayOfWeek.TUESDAY,
          openTime: '09:00',
          closeTime: '22:00',
          isClosed: false,
        }),
      ]);

      const result = await service.getOpenState('rest-123', monday);

      expect(result.isOpen).toBe(false);
      expect(result.hasOperatingHours).toBe(true);
    });

    it('should report open when the restaurant has no operating hours at all', async () => {
      const monday = new Date('2024-01-15T12:00:00');
      prismaService.operatingHours.findMany.mockResolvedValue([]);

      const result = await service.getOpenState('rest-123', monday);

      expect(result.isOpen).toBe(true);
      expect(result.hasOperatingHours).toBe(false);
    });

    it('should report closed when the day has no open or close time', async () => {
      const monday = new Date('2024-01-15T12:00:00');
      prismaService.operatingHours.findMany.mockResolvedValue([
        mockHours({
          dayOfWeek: DayOfWeek.MONDAY,
          openTime: null,
          closeTime: null,
          isClosed: false,
        }),
      ]);

      const result = await service.getOpenState('rest-123', monday);

      expect(result.isOpen).toBe(false);
    });

    it('should handle overnight opening hours', async () => {
      const mondayLate = new Date('2024-01-15T23:00:00');
      prismaService.operatingHours.findMany.mockResolvedValue([
        mockHours({
          dayOfWeek: DayOfWeek.MONDAY,
          openTime: '09:00',
          closeTime: '02:00',
          isClosed: false,
        }),
      ]);

      const result = await service.getOpenState('rest-123', mondayLate);

      expect(result.isOpen).toBe(true);
    });

    it('should handle overnight opening hours after midnight', async () => {
      const tuesdayEarly = new Date('2024-01-16T01:00:00');
      prismaService.operatingHours.findMany.mockResolvedValue([
        mockHours({
          dayOfWeek: DayOfWeek.TUESDAY,
          openTime: '09:00',
          closeTime: '02:00',
          isClosed: false,
        }),
      ]);

      const result = await service.getOpenState('rest-123', tuesdayEarly);

      expect(result.isOpen).toBe(true);
    });

    it('should report closed outside overnight opening hours', async () => {
      const tuesdayMorning = new Date('2024-01-16T03:00:00');
      prismaService.operatingHours.findMany.mockResolvedValue([
        mockHours({
          dayOfWeek: DayOfWeek.TUESDAY,
          openTime: '09:00',
          closeTime: '02:00',
          isClosed: false,
        }),
      ]);

      const result = await service.getOpenState('rest-123', tuesdayMorning);

      expect(result.isOpen).toBe(false);
    });
  });
});
