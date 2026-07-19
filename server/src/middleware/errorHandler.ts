import { ErrorRequestHandler, RequestHandler } from 'express';
import { AppError, isAppError } from '../errors';
import { logger } from '../logger';

export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(new AppError(404, `Route not found: ${req.method} ${req.originalUrl}`, 'ROUTE_NOT_FOUND'));
};

export const errorHandler: ErrorRequestHandler = (error, req, res, _next) => {
  const statusCode = isAppError(error) ? error.statusCode : 500;
  const message = isAppError(error) ? error.message : 'Internal server error';
  const code = isAppError(error) ? error.code : 'INTERNAL_SERVER_ERROR';

  logger.error('request failed', {
    method: req.method,
    path: req.originalUrl,
    statusCode,
    error,
  });

  res.status(statusCode).json({ error: message, code });
};
