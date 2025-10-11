import express from 'express';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { randomUUID } from 'node:crypto';

import { mcpServer } from './server.js';

export const mcpRouter = express.Router();

const transports = new Map<string, StreamableHTTPServerTransport>();

mcpRouter.use((req, res, next) => {
  const ct = String(req.headers['content-type'] || '').toLowerCase();
  if (ct.includes('application/json')) {
    return express.json({ limit: '1mb' })(req, res, next);
  }
  return next();
});

function isClosed(t?: StreamableHTTPServerTransport) {
  return !t || (typeof (t as any).closed === 'boolean' && (t as any).closed);
}

mcpRouter.all('/', async (req, res) => {
  req.setTimeout(0);
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const sid = req.header('mcp-session-id') ?? undefined;
  let transport = sid ? transports.get(sid) : undefined;

  if (isClosed(transport)) {
    const newTransport = new StreamableHTTPServerTransport({
      sessionIdGenerator: () => randomUUID(),
      enableJsonResponse: true,
      onsessioninitialized: (newSid) => {
        console.log('[MCP] session initialized:', newSid);
        transports.set(newSid, newTransport);
      },
      onsessionclosed: (closedSid) => {
        console.log('[MCP] session closed:', closedSid);
        transports.get(closedSid)?.close().catch(() => {});
        transports.delete(closedSid);
      },
    });

    await mcpServer.connect(newTransport);
    transport = newTransport;
  }

  if (!transport) {
    res.status(503).json({ error: 'MCP transport unavailable' });
    return;
  }

  const ct = String(req.headers['content-type'] || '').toLowerCase();
  const body = ct.includes('application/json') ? (req as any).body : undefined;

  try {
    await transport.handleRequest(req, res, body);
  } catch (err) {
    console.error('[MCP] handleRequest error:', err);
    try { res.end(); } catch {}
  }
});

export default mcpRouter;