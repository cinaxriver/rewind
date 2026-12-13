import { BadGatewayException } from '@nestjs/common';
import { z } from 'zod';

const Reply = z.object({
  content: z.array(z.object({ type: z.string(), input: z.unknown().optional() })),
});

export type Tool = { name: string; description: string; input_schema: object };

export const llm = {
  key: process.env.ANTHROPIC_API_KEY ?? '',
  model: process.env.LLM_MODEL ?? 'claude-sonnet-5-5',
};

export async function toolCall(system: string, tool: Tool, content: string): Promise<unknown> {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': llm.key,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: llm.model,
      max_tokens: 2048,
      system,
      tools: [tool],
      tool_choice: { type: 'tool', name: tool.name },
      messages: [{ role: 'user', content }],
    }),
    signal: AbortSignal.timeout(30_000),
  }).catch(() => {
    throw new BadGatewayException('Could not reach the model. Try again in a moment.');
  });
  if (!response.ok) {
    throw new BadGatewayException(`The model request failed (${response.status}).`);
  }
  const reply = Reply.safeParse(await response.json());
  return reply.success
    ? reply.data.content.find((part) => part.type === 'tool_use')?.input
    : undefined;
}
