declare module 'node:http' {
  export interface IncomingMessage {
    method?: string;
    url?: string;
    headers: Record<string, string | string[] | undefined>;
    on(event: 'data', listener: (chunk: unknown) => void): this;
    on(event: 'end', listener: () => void): this;
    on(event: 'error', listener: (err: Error) => void): this;
    [Symbol.asyncIterator](): AsyncIterableIterator<unknown>;
  }
  export interface ServerResponse {
    statusCode: number;
    readonly headersSent: boolean;
    setHeader(name: string, value: string): this;
    writeHead(statusCode: number, headers?: Record<string, string | number>): this;
    end(chunk?: string | Uint8Array): this;
  }
  export interface Server {
    listen(port: number, host?: string, callback?: () => void): this;
    close(callback?: (err?: Error) => void): this;
    address(): string | { port: number; address: string; family: string } | null;
  }
  export function createServer(listener: (req: IncomingMessage, res: ServerResponse) => void | Promise<void>): Server;
}

declare interface Buffer extends Uint8Array {
  toString(encoding?: string): string;
}

declare const Buffer: {
  isBuffer(value: unknown): value is Buffer;
  byteLength(string: string, encoding?: string): number;
  from(input: string | Uint8Array, encoding?: string): Buffer;
  concat(chunks: readonly Uint8Array[]): Buffer;
};
