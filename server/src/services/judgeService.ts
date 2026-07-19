import { judgeEscalation } from '../evals/judgeEscalation';
import { NotFoundError, ValidationError } from '../errors';
import * as judgeResultRepository from '../repositories/judgeResultRepository';
import * as runRepository from '../repositories/runRepository';
import * as ticketRepository from '../repositories/ticketRepository';

export async function triggerJudge(runId: string) {
  const run = await runRepository.getRunById(runId);
  if (!run) {
    throw new NotFoundError('Run not found');
  }

  if (run.status !== 'succeeded') {
    throw new ValidationError('Only a succeeded Run has a needs_human_review decision to judge');
  }

  const ticketBody = await ticketRepository.getTicketBody(run.ticket_id);
  if (ticketBody === null) {
    throw new NotFoundError('Ticket not found');
  }

  // Judge sees the ticket only — never run.needs_human_review — so its verdict is
  // an independent second opinion, not an echo of the triage model.
  const result = await judgeEscalation(ticketBody);
  const judgeResult = await judgeResultRepository.createJudgeResult(runId, result);

  return { judgeResult };
}
