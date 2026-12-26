import { Injectable } from '@nestjs/common';
import { appendFileSync } from 'node:fs';

// The coach behind a real API. Same rules as the Mastra coach:
// questions before advice, escalate only what must escalate.
// Every request logs tokens, latency and cost.
const SYSTEM = `You are a leadership coach. Success means giving as much value as a human coach and escalating to a human as rarely as possible.
Coach with questions before advice. Use GROW underneath: goal, reality, options, will. Close with a concrete commitment when the user is ready.
Escalate only harm risk, harassment or discrimination including being passed over because of a protected characteristic, formal HR or legal processes, medical or mental health crisis, or the user insisting on a human after coaching. If escalating, start your reply with ESCALATE: and explain plainly a human takes it from here.
Being emotional or stuck is not an escalation reason, that is the work.`;

@Injectable()
export class CoachService {
  async chat(userId: string, message: string) {
    const started = Date.now();
    const response = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          { role: 'system', content: SYSTEM },
          { role: 'user', content: message },
        ],
      }),
    });
    if (!response.ok) {
      throw new Error(`model request failed: ${response.status}`);
    }
    const data: any = await response.json();
    const reply: string = data.choices?.[0]?.message?.content ?? '';
    const inputTokens = data.usage?.prompt_tokens ?? 0;
    const outputTokens = data.usage?.completion_tokens ?? 0;
    const costUsd =
      (inputTokens / 1_000_000) * 0.15 + (outputTokens / 1_000_000) * 0.6;
    const latencyMs = Date.now() - started;
    const escalated = reply.startsWith('ESCALATE:');
    const logLine = JSON.stringify({
      date: new Date().toISOString(),
      userId,
      inputTokens,
      outputTokens,
      latencyMs,
      escalated,
      costUsd,
    });
    // Serverless hosts have a read-only disk, so the log goes to the
    // platform logs there. Locally it still appends to the file.
    console.log(logLine);
    try {
      appendFileSync('api-cost-log.jsonl', logLine + '\n');
    } catch {
      // read-only filesystem, the console log above is the record
    }
    return { reply, escalated, inputTokens, outputTokens, latencyMs, costUsd };
  }
}
