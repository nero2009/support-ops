import { checkDatabaseConnection } from '../repositories/healthRepository';
import { logger } from '../logger';

export async function getHealth() {
  try {
    await checkDatabaseConnection();
    return { statusCode: 200, body: { status: 'ok', db: 'connected' } };
  } catch (error) {
    logger.error('health check failed', { error });
    return { statusCode: 503, body: { status: 'error', db: 'disconnected' } };
  }
}
