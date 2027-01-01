import { withAuthTimeout } from '@/utils/fetch-timeout';

const stalled = jest.fn(
  (_input: unknown, init?: RequestInit) =>
    new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(new Error('Aborted')));
    })
);

describe('withAuthTimeout', () => {
  it('gives up on a stalled auth request', async () => {
    const request = withAuthTimeout(stalled as typeof fetch, 10)('https://x.supabase.co/auth/v1/user');
    await expect(request).rejects.toThrow('Aborted');
  });

  it('leaves data requests alone', () => {
    void withAuthTimeout(stalled as typeof fetch, 10)('https://x.supabase.co/rest/v1/goals');
    expect(stalled).toHaveBeenLastCalledWith('https://x.supabase.co/rest/v1/goals', undefined);
  });
});
