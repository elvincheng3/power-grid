export interface CommandEnvelopeInput {
  readonly expectedRevision: number;
  readonly interactionId: string | null;
  readonly type: string;
  readonly payload: Readonly<Record<string, unknown>>;
  readonly commandId?: string;
}

export interface CommandEnvelopeOutput {
  readonly commandId: string;
  readonly expectedRevision: number;
  readonly interactionId: string | null;
  readonly type: string;
  readonly payload: Readonly<Record<string, unknown>>;
}

export function createCommandEnvelope(input: CommandEnvelopeInput): CommandEnvelopeOutput {
  const commandId =
    input.commandId ??
    (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `cmd-${Date.now()}-${Math.random().toString(16).slice(2)}`);

  return {
    commandId,
    expectedRevision: input.expectedRevision,
    interactionId: input.interactionId,
    type: input.type,
    payload: input.payload,
  };
}

export interface PollDelayOptions {
  readonly baseMs: number;
  readonly hiddenMs: number;
  readonly maxBackoffMs: number;
  readonly isHidden: boolean;
  readonly consecutiveErrors: number;
}

export function computeNextPollDelay(options: PollDelayOptions): number {
  const base = options.isHidden ? options.hiddenMs : options.baseMs;
  if (options.consecutiveErrors <= 0) return base;
  const scaled = base * Math.pow(2, options.consecutiveErrors);
  return Math.min(scaled, options.maxBackoffMs);
}

export interface PollResult {
  readonly status: 'unchanged' | 'updated' | 'finished';
  readonly revision: number;
}

export interface ApiClientOptions {
  readonly baseUrl?: string;
  readonly roomId: string;
  readonly fetchImpl?: typeof fetch;
}

export class ApiClient {
  private readonly baseUrl: string;
  private readonly roomId: string;
  private readonly fetchImpl: typeof fetch;

  constructor(options: ApiClientOptions) {
    this.baseUrl = options.baseUrl ?? '';
    this.roomId = options.roomId;
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  async fetchView(sinceRevision: number | null): Promise<Response> {
    const query = sinceRevision !== null ? `?sinceRevision=${sinceRevision}` : '';
    return this.fetchImpl(`${this.baseUrl}/api/rooms/${encodeURIComponent(this.roomId)}/view${query}`, {
      credentials: 'same-origin',
    });
  }

  async submitCommand(envelope: CommandEnvelopeOutput): Promise<Response> {
    return this.fetchImpl(`${this.baseUrl}/api/rooms/${encodeURIComponent(this.roomId)}/commands`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(envelope),
    });
  }
}

export class RevisionPoller {
  private timer: ReturnType<typeof setTimeout> | null = null;
  private stopped = false;
  private consecutiveErrors = 0;

  constructor(
    private readonly pollOnce: () => Promise<PollResult>,
    private readonly isHidden: () => boolean,
    private readonly options = { baseMs: 1500, hiddenMs: 6000, maxBackoffMs: 30000 },
  ) {}

  start(): void {
    this.stopped = false;
    this.schedule(0);
  }

  stop(): void {
    this.stopped = true;
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  private schedule(delayMs: number): void {
    if (this.stopped) return;
    this.timer = setTimeout(() => {
      void this.tick();
    }, delayMs);
  }

  private async tick(): Promise<void> {
    if (this.stopped) return;
    try {
      const result = await this.pollOnce();
      this.consecutiveErrors = 0;
      if (result.status === 'finished') {
        this.stop();
        return;
      }
    } catch {
      this.consecutiveErrors += 1;
    }
    const nextDelay = computeNextPollDelay({
      ...this.options,
      isHidden: this.isHidden(),
      consecutiveErrors: this.consecutiveErrors,
    });
    this.schedule(nextDelay);
  }
}
