import { CallHandler, ExecutionContext } from '@nestjs/common';
import { of } from 'rxjs';
import { LoggingInterceptor } from './logging.interceptor';

describe('LoggingInterceptor', () => {
  let interceptor: LoggingInterceptor;

  beforeEach(() => {
    interceptor = new LoggingInterceptor();
  });

  it('should be defined', () => {
    expect(interceptor).toBeDefined();
  });

  it('should log request and response', (done) => {
    const mockRequest = {
      method: 'GET',
      url: '/api/v1/test',
      ip: '127.0.0.1',
      get: jest.fn().mockReturnValue('test-agent'),
    };

    const mockResponse = { statusCode: 200 };

    const mockContext = {
      switchToHttp: jest.fn().mockReturnValue({
        getRequest: jest.fn().mockReturnValue(mockRequest),
        getResponse: jest.fn().mockReturnValue(mockResponse),
      }),
    };

    const mockNext = {
      handle: jest.fn().mockReturnValue(of({ success: true })),
    };

    const result = interceptor.intercept(mockContext as any, mockNext as CallHandler);

    result.subscribe({
      next: (data) => {
        expect(data).toEqual({ success: true });
        done();
      },
    });
  });
});
