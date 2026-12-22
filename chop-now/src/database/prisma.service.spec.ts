import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from './prisma.service';

describe('PrismaService', () => {
  let service: PrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PrismaService],
    }).compile();

    service = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('isHealthy', () => {
    it('should return true when database responds', async () => {
      service.$queryRaw = jest.fn().mockResolvedValue([{ '?column?': 1 }]);
      const result = await service.isHealthy();
      expect(result).toBe(true);
    });

    it('should return false when database throws error', async () => {
      service.$queryRaw = jest.fn().mockRejectedValue(new Error('Connection refused'));
      const result = await service.isHealthy();
      expect(result).toBe(false);
    });
  });
});
