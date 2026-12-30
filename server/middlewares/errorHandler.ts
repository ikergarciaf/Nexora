import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/errors.ts';
import logger from '../services/logger.ts';
import { Prisma } from '@prisma/client';
import jwt from 'jsonwebtoken';
const { JsonWebTokenError, TokenExpiredError } = jwt;

export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: err.message, code: err.code });
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2025') {
      res.status(404).json({ error: 'Recurso no encontrado', code: 'NOT_FOUND' });
      return;
    }
    if (err.code === 'P2002') {
      res.status(409).json({ error: 'Ya existe un registro con ese valor', code: 'CONFLICT' });
      return;
    }
  }

  if (err instanceof TokenExpiredError) {
    res.status(401).json({ error: 'Token expirado', code: 'TOKEN_EXPIRED' });
    return;
  }

  if (err instanceof JsonWebTokenError) {
    res.status(401).json({ error: 'Token inválido', code: 'INVALID_TOKEN' });
    return;
  }

  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({ error: 'JSON inválido en la petición', code: 'INVALID_JSON' });
    return;
  }

  logger.error({ error: err.message, stack: err.stack, name: err.name }, 'Unhandled error');

  res.status(500).json({ error: 'Error interno del servidor', code: 'INTERNAL_ERROR' });
}
