import type OpenAI from "openai";
import { openai } from "../lib/openai";
import * as ticketService from "../services/ticketService";

const MODEL = process.env.OPENAI_MODEL ?? "gpt-4o-mini";
const MAX_TOOL_ROUNDS = 3;

const tools = [
  {
    type: "function",
    name: "get_ticket_context",
    description:
      "Read the current ticket and its event timeline when live state is needed.",
    parameters: {
      type: "object",
      properties: {},
      required: [],
      additionalProperties: false,
    },
    strict: true,
  },
] satisfies OpenAI.Responses.Tool[];

export async function autoResolve(ticketId: string) {
  const ticket = await ticketService.getTicket(ticketId);
  if (!ticket) throw new Error("Ticket not found");
  const ticketBody = ticket.ticket.body;
  let input: OpenAI.Responses.ResponseInput = [
    { role: "user", content: `TICKET:\n${ticketBody}` },
  ];
  let toolRounds = 0;

  while (true) {
    const response = await openai.responses.create({
      model: MODEL,
      instructions:
        "Draft a support reply using only the ticket and tool output. " +
        "Use get_ticket_context when current state is needed. " +
        "If evidence is insufficient, say a human must review it.",
      tools,
      input,
    });

    // Preserve every model output item before continuing the conversation.
    input.push(...response.output as OpenAI.Responses.ResponseInputItem[]);

    const calls = response.output.filter(
      (item) => item.type === "function_call"
    );

    if (calls.length === 0) {
      if (!response.output_text) throw new Error("Model returned no reply");
      return { reply: response.output_text, toolRounds };
    }

    if (toolRounds >= MAX_TOOL_ROUNDS) {
      throw new Error("auto_resolve exceeded its tool-round limit");
    }

    for (const call of calls) {
      if (call.name !== "get_ticket_context") {
        throw new Error(`Unknown tool: ${call.name}`);
      }

      const context = await ticketService.getTicket(ticketId);
      if (!context) throw new Error("Ticket not found");
      console.log(context);

      input.push({
        type: "function_call_output",
        call_id: call.call_id,
        output: JSON.stringify(context),
      });
    }

    toolRounds += 1;
  }
}