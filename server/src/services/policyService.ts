import { getPolicy } from "../domain/policy";
import { openai } from '../lib/openai';

export async function handlePolicyAnswer(ticketBody: string, category: string) {
  const policy = getPolicy(category);
  if (!policy) return { reply: null, error: "no policy for category" };

  const completion = await openai.chat.completions.create({
    model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
    messages: [
      { role: "system", content:
        "Draft a clear, empathetic support reply grounded ONLY in the POLICY text. " +
        "Do not invent exceptions. Do not promise to break SafeLock." },
      { role: "user", content:
        `POLICY:\n${policy}\n\nTICKET:\n${ticketBody}` },
    ],
  });
  return { reply: completion.choices[0]?.message?.content ?? null, policy };
}