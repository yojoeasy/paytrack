import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';
import { Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    const isHttpException = exception instanceof HttpException;
    const status = isHttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    const body = isHttpException
      ? exception.getResponse()
      : { statusCode: status, message: 'Internal server error', error: 'Internal Server Error' };

    const shaped =
      typeof body === 'string'
        ? { statusCode: status, message: body, error: HttpStatus[status] }
        : { statusCode: status, error: HttpStatus[status], ...(body as Record<string, unknown>) };

    response.status(status).json(shaped);
  }
}
