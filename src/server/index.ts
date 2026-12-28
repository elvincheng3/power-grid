import { createServer, type IncomingMessage, type ServerResponse, type Server } from 'node:http';
import type { CommandReceipt, GameStore, StoredEvent } from '../contracts/store.js';

const ENGINE_VERSION = '0.0.1';

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(payload),
  });
  res.end(payload);
}

function sendNoContent(res: ServerResponse): void {
  res.writeHead(204);
  res.end();
}

async function readJsonBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : (chunk as Buffer));
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  if (raw.length === 0) {
    throw new Error('empty-body');
  }
  return JSON.parse(raw) as unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseSinceRevision(raw: string | null): number | null {
  if (raw === null || raw === '') {
    return null;
  }
  if (!/^\d+$/.test(raw)) {
    return null;
  }
  return Number(raw);
}

export function createGameServer(store: GameStore): Server {
  return createServer(async (req: IncomingMessage, res: ServerResponse) => {
    const method = req.method ?? 'GET';
    const rawUrl = req.url ?? '/';
    const url = new URL(rawUrl, 'http://localhost');
    const pathname = url.pathname;

    if (method === 'GET' && pathname === '/health') {
      sendJson(res, 200, { ok: true, engineVersion: ENGINE_VERSION });
      return;
    }

    if (method === 'POST' && pathname === '/games') {
      let body: unknown;
      try {
        body = await readJsonBody(req);
      } catch {
        sendJson(res, 400, { error: 'invalid-json' });
        return;
      }
      if (!isRecord(body) || typeof body.gameId !== 'string' || body.gameId.length === 0 || !('initialSnapshot' in body)) {
        sendJson(res, 400, { error: 'invalid-body' });
        return;
      }
      try {
        const record = store.create(body.gameId, body.initialSnapshot);
        sendJson(res, 201, {
          gameId: record.gameId,
          revision: record.revision,
          snapshot: record.snapshot,
        });
      } catch (err) {
        sendJson(res, 400, { error: err instanceof Error ? err.message : 'create-failed' });
      }
      return;
    }

    const commandMatch = /^\/games\/([^/]+)\/commands$/.exec(pathname);
    if (method === 'POST' && commandMatch) {
      const gameId = decodeURIComponent(commandMatch[1] ?? '');
      let body: unknown;
      try {
        body = await readJsonBody(req);
      } catch {
        sendJson(res, 400, { error: 'invalid-json' });
        return;
      }
      if (
        !isRecord(body) ||
        typeof body.commandId !== 'string' ||
        body.commandId.length === 0 ||
        typeof body.actorId !== 'string' ||
        body.actorId.length === 0 ||
        typeof body.payloadHash !== 'string' ||
        typeof body.expectedRevision !== 'number' ||
        !Number.isInteger(body.expectedRevision) ||
        !('newSnapshot' in body)
      ) {
        sendJson(res, 400, { error: 'invalid-body' });
        return;
      }
      const events: readonly StoredEvent[] = Array.isArray(body.events)
        ? (body.events as StoredEvent[])
        : [];
      const receipt: CommandReceipt = {
        commandId: body.commandId,
        actorId: body.actorId,
        payloadHash: body.payloadHash,
        revision: body.expectedRevision + 1,
        accepted: true,
      };
      const result = store.commit(
        gameId,
        body.expectedRevision,
        body.newSnapshot,
        events,
        receipt,
      );
      if (result.ok) {
        sendJson(res, 200, {
          ok: true,
          revision: result.revision,
          receipt: result.receipt,
          replayed: result.replayed,
        });
        return;
      }
      if (result.reason === 'not-found') {
        sendJson(res, 404, { error: result.reason });
        return;
      }
      sendJson(res, 409, {
        error: result.reason,
        ...(result.currentRevision !== undefined ? { currentRevision: result.currentRevision } : {}),
      });
      return;
    }

    const gameMatch = /^\/games\/([^/]+)$/.exec(pathname);
    if (method === 'GET' && gameMatch) {
      const gameId = decodeURIComponent(gameMatch[1] ?? '');
      const record = store.load(gameId);
      if (!record) {
        sendJson(res, 404, { error: 'not-found' });
        return;
      }
      const sinceRevision = parseSinceRevision(url.searchParams.get('sinceRevision'));
      if (sinceRevision !== null && sinceRevision === record.revision) {
        sendNoContent(res);
        return;
      }
      sendJson(res, 200, {
        gameId: record.gameId,
        revision: record.revision,
        snapshot: record.snapshot,
      });
      return;
    }

    sendJson(res, 404, { error: 'not-found' });
  });
}
