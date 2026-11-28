import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { QueryFailedError } from 'typeorm';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Exceptions');

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse();
    const req = ctx.getRequest();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = 'Error interno del servidor';
    let error = 'InternalServerError';

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse() as any;
      message = typeof body === 'string' ? body : body.message ?? exception.message;
      error = typeof body === 'object' && body.error ? body.error : exception.name;
    } else if (exception instanceof QueryFailedError) {
      const code = (exception as any).code;
      if (code === '23505') {
        status = HttpStatus.CONFLICT;
        message = 'El registro ya existe';
        error = 'Conflict';
      } else {
        status = HttpStatus.BAD_REQUEST;
        message = 'Consulta inválida';
        error = 'BadRequest';
      }
      this.logger.warn(`${req.method} ${req.url} → ${(exception as Error).message}`);
    } else {
      this.logger.error(
        `${req.method} ${req.url}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    res.status(status).json({
      statusCode: status,
      error,
      message,
      path: req.url,
      timestamp: new Date().toISOString(),
    });
  }
}
