import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

@Injectable()
export class TransformResponseInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const response = context.switchToHttp().getResponse();
    const request = context.switchToHttp().getRequest();

    return next.handle().pipe(
      map((data) => {
        if (data?.success === true && data?.message) {
          return data;
        }

        if (Array.isArray(data) || (data && typeof data === 'object')) {
          const result: Record<string, any> =
            data?.data !== undefined || data?.meta !== undefined ? data : { data };

          if (!result.message) {
            result.message = 'Operation successful';
          }
          if (result.success === undefined) {
            result.success = true;
          }

          return result;
        }

        return {
          success: true,
          message: 'Operation successful',
          data,
        };
      })
    );
  }
}
