import { createServer, type IncomingMessage, type ServerResponse, type Server } from 'node:http';
import type { CommandReceipt, GameStore, StoredEvent } from '../contracts/store.js';
import type { InternalGameSnapshot } from '../contracts/projection.js';
import { projectSnapshot } from '../engine/projection.js';

const ENGINE_VERSION = '0.0.1';
const MAX_JSON_BODY_BYTES = 1024 * 1024; // 1 MiB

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
  let totalBytes = 0;
  for await (const chunk of req) {
    const buf = typeof chunk === 'string' ? Buffer.from(chunk) : (chunk as Buffer);
    totalBytes += buf.byteLength;
    if (totalBytes > MAX_JSON_BODY_BYTES) {
      throw new Error('payload-too-large');
    }
    chunks.push(buf);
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
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

function safeDecodeSegment(segment: string): string | null {
  try {
    return decodeURIComponent(segment);
  } catch {
    return null;
  }
}

export function createGameServer(store: GameStore): Server {
  return createServer(async (req: IncomingMessage, res: ServerResponse) => {
    try {
      const method = req.method ?? 'GET';
      const rawUrl = req.url ?? '/';
      let url: URL;
      try {
        url = new URL(rawUrl, 'http://localhost');
      } catch {
        sendJson(res, 400, { error: 'invalid-url' });
        return;
      }
      const pathname = url.pathname;

    if (method === 'GET' && pathname === '/health') {
      sendJson(res, 200, { ok: true, engineVersion: ENGINE_VERSION });
      return;
    }

    if (method === 'POST' && pathname === '/games') {
      let body: unknown;
      try {
        body = await readJsonBody(req);
      } catch (err) {
        const isTooLarge = err instanceof Error && err.message === 'payload-too-large';
        sendJson(res, isTooLarge ? 413 : 400, { error: isTooLarge ? 'payload-too-large' : 'invalid-json' });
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
      const gameId = safeDecodeSegment(commandMatch[1] ?? '');
      if (gameId === null || gameId.length === 0) {
        sendJson(res, 400, { error: 'invalid-game-id' });
        return;
      }
      let body: unknown;
      try {
        body = await readJsonBody(req);
      } catch (err) {
        const isTooLarge = err instanceof Error && err.message === 'payload-too-large';
        sendJson(res, isTooLarge ? 413 : 400, { error: isTooLarge ? 'payload-too-large' : 'invalid-json' });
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

    const viewMatch = /^\/games\/([^/]+)\/view$/.exec(pathname);
    if (method === 'GET' && viewMatch) {
      const gameId = safeDecodeSegment(viewMatch[1] ?? '');
      if (gameId === null || gameId.length === 0) {
        sendJson(res, 400, { error: 'invalid-game-id' });
        return;
      }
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
      const viewerId = url.searchParams.get('viewerId');
      const viewer = viewerId && viewerId.length > 0
        ? { role: 'player' as const, playerId: viewerId }
        : { role: 'spectator' as const };
      const snapshot = record.snapshot as InternalGameSnapshot;
      if (Array.isArray(snapshot?.deck) && Array.isArray(snapshot?.players)) {
        sendJson(res, 200, projectSnapshot({ ...snapshot, gameId: record.gameId, revision: record.revision }, viewer));
        return;
      }
      sendJson(res, 422, { error: 'snapshot-not-projectable' });
      return;
    }

    const gameMatch = /^\/games\/([^/]+)$/.exec(pathname);
    if (method === 'GET' && gameMatch) {
      const gameId = safeDecodeSegment(gameMatch[1] ?? '');
      if (gameId === null || gameId.length === 0) {
        sendJson(res, 400, { error: 'invalid-game-id' });
        return;
      }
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
    } catch {
      if (!res.headersSent) {
        sendJson(res, 500, { error: 'internal-error' });
      } else {
        res.end();
      }
    }
  });
}
