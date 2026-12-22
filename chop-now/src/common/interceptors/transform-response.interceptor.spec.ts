import { CallHandler, ExecutionContext } from '@nestjs/common';
import { of } from 'rxjs';
import { TransformResponseInterceptor } from './transform-response.interceptor';

describe('TransformResponseInterceptor', () => {
  let interceptor: TransformResponseInterceptor;

  beforeEach(() => {
    interceptor = new TransformResponseInterceptor();
  });

  it('should be defined', () => {
    expect(interceptor).toBeDefined();
  });

  it('should transform simple data response', (done) => {
    const mockData = { foo: 'bar' };
    const mockContext = {
      switchToHttp: jest.fn().mockReturnValue({
        getRequest: jest.fn().mockReturnValue({}),
        getResponse: jest.fn().mockReturnValue({}),
      }),
    };

    const mockNext = {
      handle: jest.fn().mockReturnValue(of(mockData)),
    };

    const result = interceptor.intercept(mockContext as any, mockNext as CallHandler);

    result.subscribe({
      next: (data) => {
        expect(data).toEqual({
          success: true,
          message: 'Operation successful',
          data: { foo: 'bar' },
        });
        done();
      },
    });
  });

  it('should pass through pre-formatted responses', (done) => {
    const mockData = { success: true, message: 'Already formatted', data: { foo: 'bar' } };
    const mockContext = {
      switchToHttp: jest.fn().mockReturnValue({
        getRequest: jest.fn().mockReturnValue({}),
        getResponse: jest.fn().mockReturnValue({}),
      }),
    };

    const mockNext = {
      handle: jest.fn().mockReturnValue(of(mockData)),
    };

    const result = interceptor.intercept(mockContext as any, mockNext as CallHandler);

    result.subscribe({
      next: (data) => {
        expect(data).toEqual(mockData);
        done();
      },
    });
  });
});
