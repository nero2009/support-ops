import { Router } from 'express';
import * as annotationService from '../services/annotationService';
import * as judgeService from '../services/judgeService';

const router = Router();

// GET /api/runs/:runId/annotation — the human annotation for a run (if any)
router.get('/:runId/annotation', async (req, res) => {
  const { runId } = req.params;

  const result = await annotationService.getAnnotation(runId);
  res.json(result);
});

// PUT /api/runs/:runId/annotation — create or update the run's annotation
router.put('/:runId/annotation', async (req, res) => {
  const { runId } = req.params;

  const result = await annotationService.upsertAnnotation(runId, req.body);
  res.json(result);
});

// POST /api/runs/:runId/judge — manually trigger an LLM-as-judge verdict on
// this run's escalation (needs_human_review) decision
router.post('/:runId/judge', async (req, res) => {
  const { runId } = req.params;

  const result = await judgeService.triggerJudge(runId);
  res.status(201).json(result);
});

export default router;
