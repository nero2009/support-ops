import { Router } from 'express';
import * as ticketService from '../services/ticketService';
import * as runService from '../services/runService';
import { handlePolicyAnswer } from '../services/policyService';

const router = Router();

// POST /api/tickets — create a ticket (with customer upsert)
router.post('/', async (req, res) => {
  const result = await ticketService.createTicket(req.body);
  res.status(201).json(result);
});

// GET /api/tickets?status=open&page=1&limit=20
router.get('/', async (req, res) => {
  const { query } = req;

  const result = await ticketService.listTickets(query);
  res.json(result);
});

// GET /api/tickets/:id
router.get('/:id', async (req, res) => {
  const { id } = req.params;

  const result = await ticketService.getTicket(id);
  res.json(result);
});

// PATCH /api/tickets/:id/status
router.patch('/:id/status', async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  const result = await ticketService.updateTicketStatus(id, status);
  res.json(result);
});

// PATCH /api/tickets/:id/category
router.patch('/:id/category', async (req, res) => {
  const { id } = req.params;
  const { category } = req.body;

  const result = await ticketService.updateTicketCategory(id, category);
  res.json(result);
});

// PATCH /api/tickets/:id/priority
router.patch('/:id/priority', async (req, res) => {
  const { id } = req.params;
  const { priority } = req.body;

  const result = await ticketService.updateTicketPriority(id, priority);
  res.json(result);
});

// POST /api/tickets/:id/notes
router.post('/:id/notes', async (req, res) => {
  const { id } = req.params;
  const { note } = req.body;

  const result = await ticketService.addTicketNote(id, note);
  res.status(201).json(result);
});

// POST /api/tickets/:id/runs — manually trigger an AI triage Run
router.post('/:id/runs', async (req, res) => {
  const { id } = req.params;

  const result = await runService.triggerRun(id);


  // use the route to determine the next action(tool calling)
  // const { route, output} = result;
  // console.log(route);
  // let response:  = null 
  // switch (route) {
  //   case 'escalate_human':
  //     break;
  //   case 'policy_answer':
  //     const ticketBody = await ticketService.getTicket(id);
  //     response = await handlePolicyAnswer(ticketBody.ticket.body, output.category ?? undefined );
  //     break;
  //   case 'clarify':
  //     break;
  // }
  res.status(201).json(result);
});

// GET /api/tickets/:id/runs — run history for a ticket
router.get('/:id/runs', async (req, res) => {
  const { id } = req.params;

  const result = await runService.listRuns(id);
  res.json(result);
});

export default router;
