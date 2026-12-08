import { createInterface } from 'node:readline';

/** The hosted, keyless MCP server; every tool runs there, this process only relays. */
export const MCP_URL = 'https://is-bleeding.com/mcp';
// A new scan takes up to about 90 seconds server-side; the margin covers the network.
const REQUEST_TIMEOUT_MS = 150_000;

const INTERNAL_ERROR = -32603;

/** The JSON-RPC messages in an SSE body (`data:` lines, one event per blank line), for a server that answers with a stream. */
function messagesInEventStream(body) {
  return body
    .split(/\r?\n\r?\n/)
    .map((event) => event.split(/\r?\n/).filter((line) => line.startsWith('data:')).map((line) => line.slice(5).trimStart()).join('\n'))
    .filter(Boolean)
    .map((data) => JSON.parse(data));
}

const errorFor = (id, message) => ({ jsonrpc: '2.0', id, error: { code: INTERNAL_ERROR, message } });

/**
 * A stdio MCP server that relays each JSON-RPC line from stdin to the hosted server and writes its answers to stdout,
 * one per line, for clients that only start local servers. Requests run concurrently, so a long scan blocks nothing.
 */
export function relayMcp({ input = process.stdin, output = process.stdout, log = process.stderr, url = MCP_URL, userAgent, fetchImpl = fetch } = {}) {
  let protocolVersion = null;
  const pending = new Set();
  const write = (message) => output.write(`${JSON.stringify(message)}\n`);

  async function relay(line) {
    let message;
    try {
      message = JSON.parse(line);
    } catch {
      write({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
      return;
    }
    const id = !Array.isArray(message) && message && 'method' in message && 'id' in message ? message.id : undefined;
    const headers = { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream', 'User-Agent': userAgent };
    if (protocolVersion) headers['MCP-Protocol-Version'] = protocolVersion;
    try {
      const response = await fetchImpl(url, { method: 'POST', headers, body: line, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
      if (response.status === 202) return;
      const body = await response.text();
      const isStream = (response.headers.get('content-type') ?? '').includes('text/event-stream');
      let answers;
      try {
        answers = isStream ? messagesInEventStream(body) : [JSON.parse(body)];
      } catch {
        if (id !== undefined) write(errorFor(id, `is-bleeding.com answered HTTP ${response.status} with no MCP message. Try again in a few minutes.`));
        return;
      }
      for (const answer of answers.flat()) {
        if (answer?.result?.protocolVersion && message.method === 'initialize') protocolVersion = answer.result.protocolVersion;
        write(answer);
      }
    } catch (err) {
      const reason = err?.name === 'TimeoutError' || err?.name === 'AbortError' ? `no answer within ${REQUEST_TIMEOUT_MS / 1000}s` : (err?.cause?.code ?? err?.message ?? 'network error');
      log.write(`is-bleeding mcp: ${url} failed: ${reason}\n`);
      if (id !== undefined) write(errorFor(id, `Could not reach is-bleeding.com (${reason}). Check the connection and try again.`));
    }
  }

  const lines = createInterface({ input, crlfDelay: Infinity });
  lines.on('line', (line) => {
    if (!line.trim()) return;
    const job = relay(line).finally(() => pending.delete(job));
    pending.add(job);
  });
  return new Promise((resolve) => lines.on('close', () => Promise.all(pending).then(() => resolve())));
}
