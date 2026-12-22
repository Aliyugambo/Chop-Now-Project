import { Test, TestingModule } from '@nestjs/testing';
import { HealthService } from './health.service';
import { PrismaService } from '../database/prisma.service';

describe('HealthService', () => {
  let service: HealthService;
  let prismaService: jest.Mocked<PrismaService>;

  beforeEach(async () => {
    prismaService = {
      isHealthy: jest.fn(),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HealthService,
        {
          provide: PrismaService,
          useValue: prismaService,
        },
      ],
    }).compile();

    service = module.get<HealthService>(HealthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('checkDatabase', () => {
    it('should return true when database is healthy', async () => {
      prismaService.isHealthy.mockResolvedValue(true);

      const result = await service.checkDatabase();

      expect(result).toBe(true);
      expect(prismaService.isHealthy).toHaveBeenCalled();
    });

    it('should return false when database is unhealthy', async () => {
      prismaService.isHealthy.mockResolvedValue(false);

      const result = await service.checkDatabase();

      expect(result).toBe(false);
    });
  });
});
