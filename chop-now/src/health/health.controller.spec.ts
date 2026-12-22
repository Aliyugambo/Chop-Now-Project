import { Test, TestingModule } from '@nestjs/testing';
import { HealthController } from './health.controller';
import { HealthService } from './health.service';

describe('HealthController', () => {
  let controller: HealthController;
  let service: HealthService;

  beforeEach(async () => {
    const mockHealthService = {
      checkDatabase: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        {
          provide: HealthService,
          useValue: mockHealthService,
        },
      ],
    }).compile();

    controller = module.get<HealthController>(HealthController);
    service = module.get<HealthService>(HealthService);
  });

  describe('check', () => {
    it('should return healthy status when database is connected', async () => {
      service.checkDatabase = jest.fn().mockResolvedValue(true);

      const result = await controller.check();

      expect(result.success).toBe(true);
      expect(result.message).toBe('CHOP-Now backend is healthy');
      expect(result.data.status).toBe('healthy');
      expect(result.data.database).toBe('connected');
    });

    it('should return unhealthy status when database is disconnected', async () => {
      service.checkDatabase = jest.fn().mockResolvedValue(false);

      const result = await controller.check();

      expect(result.success).toBe(false);
      expect(result.message).toBe('Database connection failed');
      expect(result.data.status).toBe('unhealthy');
      expect(result.data.database).toBe('disconnected');
    });
  });
});
