import { BadGatewayException } from '@nestjs/common';
import { z } from 'zod';

const Reply = z.object({
  choices: z.array(
    z.object({
      message: z.object({
        tool_calls: z.array(z.object({ function: z.object({ arguments: z.string() }) })).optional(),
      }),
    }),
  ),
});

export type Tool = { name: string; description: string; input_schema: object };

export const llm = {
  key: process.env.DEEPSEEK_API_KEY ?? '',
  model: process.env.LLM_MODEL ?? 'deepseek-v4-flash',
};

function parsed(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

export async function toolCall(system: string, tool: Tool, content: string): Promise<unknown> {
  const { name, description, input_schema: parameters } = tool;
  const response = await fetch('https://api.deepseek.com/chat/completions', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${llm.key}` },
    body: JSON.stringify({
      model: llm.model,
      max_tokens: 4096,
      thinking: { type: 'disabled' },
      tools: [{ type: 'function', function: { name, description, parameters } }],
      tool_choice: { type: 'function', function: { name } },
      messages: [
        { role: 'system', content: system },
        { role: 'user', content },
      ],
    }),
    signal: AbortSignal.timeout(30_000),
  }).catch(() => {
    throw new BadGatewayException('Could not reach the model. Try again in a moment.');
  });
  if (!response.ok) {
    throw new BadGatewayException(`The model request failed (${response.status}).`);
  }
  const reply = Reply.safeParse(await response.json());
  const call = reply.success ? reply.data.choices[0]?.message.tool_calls?.[0] : undefined;
  return call ? parsed(call.function.arguments) : undefined;
}
