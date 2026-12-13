export type Week = {
  sol: number;
  me: number;
  days: number[];
  best: number;
  trades: number;
  more: boolean;
  word: string;
  meaning: string;
};

type Status = { state: string; result: Week | null };

async function json<T>(path: string, method = 'GET'): Promise<T> {
  const response = await fetch(`/api${path}`, { method });
  if (!response.ok) {
    throw new Error(`${response.status}`);
  }
  const body: T = await response.json();
  return body;
}

async function wait(job: string, tries: number): Promise<Week> {
  const status = await json<Status>(`/rewinds/jobs/${encodeURIComponent(job)}`);
  if (status.state === 'completed' && status.result) {
    return status.result;
  }
  if (status.state === 'failed' || tries === 0) {
    throw new Error(status.state);
  }
  await new Promise((resolve) => setTimeout(resolve, 500));
  return wait(job, tries - 1);
}

export async function week(wallet: string): Promise<Week> {
  const { job } = await json<{ job: string }>(`/rewinds/${encodeURIComponent(wallet)}`, 'POST');
  return wait(job, 40);
}

export async function price(): Promise<number> {
  const body = await json<{ solana: { usd: number } }>('/coins/solana/price');
  return body.solana.usd;
}
