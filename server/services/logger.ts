import pino from 'pino';

function createLogger(): pino.Logger {
  try {
    return pino(
      {
        level: process.env.LOG_LEVEL || (process.env.NODE_ENV === 'production' ? 'info' : 'debug'),
        redact: {
          paths: ['req.headers.authorization', 'req.body.password', 'req.body.token', 'passwordHash'],
          censor: '[REDACTED]',
        },
        serializers: {
          req: (req) => ({
            method: req.method,
            url: req.url,
            headers: { 'x-tenant-id': req.headers?.['x-tenant-id'] },
          }),
          res: (res) => ({
            statusCode: res.statusCode,
          }),
          err: pino.stdSerializers.err,
        },
      },
      pino.destination(1),
    );
  } catch (err) {
    console.error('[logger] pino init failed, using fallback:', err);
    const fallback = pino({ level: 'info' }, pino.destination(1));
    return fallback;
  }
}

const logger = createLogger();

export default logger;
