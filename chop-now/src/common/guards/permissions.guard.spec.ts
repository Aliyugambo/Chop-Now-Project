import { Test, TestingModule } from '@nestjs/testing';
import { ExecutionContext, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PermissionsGuard } from './permissions.guard';
import { PERMISSIONS_KEY } from '@/common/decorators/roles.decorator';

describe('PermissionsGuard', () => {
  let guard: PermissionsGuard;
  let reflector: jest.Mocked<Reflector>;

  beforeEach(async () => {
    reflector = {
      getAllAndOverride: jest.fn(),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [PermissionsGuard, { provide: Reflector, useValue: reflector }],
    }).compile();

    guard = module.get<PermissionsGuard>(PermissionsGuard);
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
    it('should allow access when no permissions are required', () => {
      reflector.getAllAndOverride.mockReturnValue(null);

      const context = mockContext({ permissions: ['CREATE:USER'] });

      expect(guard.canActivate(context)).toBe(true);
    });

    it('should allow access for SUPER_ADMIN regardless of permissions', () => {
      reflector.getAllAndOverride.mockReturnValue(['CREATE:USER']);

      const context = mockContext({
        permissions: [],
        roles: ['SUPER_ADMIN'],
      });

      expect(guard.canActivate(context)).toBe(true);
    });

    it('should allow access when user has the required permission', () => {
      reflector.getAllAndOverride.mockReturnValue(['CREATE:ORDER']);

      const context = mockContext({ permissions: ['CREATE:ORDER', 'READ:ORDER'] });

      expect(guard.canActivate(context)).toBe(true);
    });

    it('should allow access when user has all required permissions', () => {
      reflector.getAllAndOverride.mockReturnValue(['CREATE:ORDER', 'UPDATE:ORDER']);

      const context = mockContext({
        permissions: ['CREATE:ORDER', 'UPDATE:ORDER', 'READ:ORDER'],
      });

      expect(guard.canActivate(context)).toBe(true);
    });

    it('should throw ForbiddenException when user lacks required permission', () => {
      reflector.getAllAndOverride.mockReturnValue(['DELETE:USER']);

      const context = mockContext({ permissions: ['CREATE:USER'] });

      expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
    });

    it('should throw UnauthorizedException when user is not authenticated', () => {
      reflector.getAllAndOverride.mockReturnValue(['READ:MENU_ITEM']);

      const context = mockContext(null);

      expect(() => guard.canActivate(context)).toThrow(UnauthorizedException);
    });

    it('should throw ForbiddenException when user has no permissions', () => {
      reflector.getAllAndOverride.mockReturnValue(['CREATE:USER']);

      const context = mockContext({ permissions: [] });

      expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
    });
  });
});
