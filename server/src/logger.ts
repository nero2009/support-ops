type LogLevel = 'info' | 'warn' | 'error';
type LogMeta = Record<string, unknown>;

function serializeMeta(meta: LogMeta): LogMeta {
  return Object.fromEntries(
    Object.entries(meta).map(([key, value]) => {
      if (value instanceof Error) {
        return [key, { message: value.message, stack: value.stack }];
      }

      return [key, value];
    })
  );
}

function log(level: LogLevel, message: string, meta: LogMeta = {}) {
  const entry = {
    level,
    message,
    timestamp: new Date().toISOString(),
    ...serializeMeta(meta),
  };

  const line = JSON.stringify(entry);
  if (level === 'error') {
    console.error(line);
    return;
  }

  if (level === 'warn') {
    console.warn(line);
    return;
  }

  console.log(line);
}

export const logger = {
  info: (message: string, meta?: LogMeta) => log('info', message, meta),
  warn: (message: string, meta?: LogMeta) => log('warn', message, meta),
  error: (message: string, meta?: LogMeta) => log('error', message, meta),
};
