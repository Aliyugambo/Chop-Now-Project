import { Test, TestingModule } from '@nestjs/testing';
import { ExecutionContext, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard';
import { ROLES_KEY } from '@/common/decorators/roles.decorator';

describe('RolesGuard', () => {
  let guard: RolesGuard;
  let reflector: jest.Mocked<Reflector>;

  beforeEach(async () => {
    reflector = {
      getAllAndOverride: jest.fn(),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [RolesGuard, { provide: Reflector, useValue: reflector }],
    }).compile();

    guard = module.get<RolesGuard>(RolesGuard);
  });

  const mockContext = (user: any): ExecutionContext => {
    return {
      switchToHttp: () => ({
        getRequest: () => ({ user }),
      }),
      getHandler: jest.fn(),
      getClass: jest.fn(),
    } as any;
  };

  describe('canActivate', () => {
    it('should allow access when no roles are required', () => {
      reflector.getAllAndOverride.mockReturnValue(null);

      const context = mockContext({ roles: ['ADMIN'] });

      expect(guard.canActivate(context)).toBe(true);
    });

    it('should allow access when SUPER_ADMIN has any required role', () => {
      reflector.getAllAndOverride.mockReturnValue(['ADMIN']);

      const context = mockContext({ roles: ['SUPER_ADMIN'] });

      expect(guard.canActivate(context)).toBe(true);
    });

    it('should allow access when user has the required role', () => {
      reflector.getAllAndOverride.mockReturnValue(['ADMIN', 'SUPPORT_AGENT']);

      const context = mockContext({ roles: ['ADMIN'] });

      expect(guard.canActivate(context)).toBe(true);
    });

    it('should throw ForbiddenException when user lacks required role', () => {
      reflector.getAllAndOverride.mockReturnValue(['ADMIN']);

      const context = mockContext({ roles: ['CUSTOMER'] });

      expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
    });

    it('should throw UnauthorizedException when user is not authenticated', () => {
      reflector.getAllAndOverride.mockReturnValue(['ADMIN']);

      const context = mockContext(null);

      expect(() => guard.canActivate(context)).toThrow(UnauthorizedException);
    });

    it('should throw ForbiddenException when user has no roles', () => {
      reflector.getAllAndOverride.mockReturnValue(['ADMIN']);

      const context = mockContext({ roles: [] });

      expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
    });
  });
});
