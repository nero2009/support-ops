import { annotationInputSchema } from '../domain/annotations';
import { NotFoundError, ValidationError } from '../errors';
import * as annotationRepository from '../repositories/annotationRepository';
import * as runRepository from '../repositories/runRepository';

export async function getAnnotation(runId: string) {
  const run = await runRepository.getRunById(runId);
  if (!run) {
    throw new NotFoundError('Run not found');
  }

  const annotation = await annotationRepository.getAnnotation(runId);
  return { annotation };
}

export async function upsertAnnotation(runId: string, body: unknown) {
  const run = await runRepository.getRunById(runId);
  if (!run) {
    throw new NotFoundError('Run not found');
  }

  const parsed = annotationInputSchema.safeParse(body);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? 'Invalid annotation');
  }

  const annotation = await annotationRepository.upsertAnnotation(runId, parsed.data);
  return { annotation };
}
