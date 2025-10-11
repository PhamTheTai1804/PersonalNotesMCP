import express from 'express';
import { mcpServer } from './server.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { randomUUID } from 'node:crypto';

export const mcpRouter = express.Router();
mcpRouter.use(express.json());

const transports = new Map<string, StreamableHTTPServerTransport>();

mcpRouter.all('/', async (req, res) => {
  const sid = req.header('mcp-session-id') ?? undefined;

  let transport = sid ? transports.get(sid) : undefined;

  if (!transport) {
    transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: () => randomUUID(),
      enableJsonResponse: true,
      onsessioninitialized: (newSid) => {
        console.log('[MCP] session initialized:', newSid);
        transports.set(newSid, transport!);
      },
      onsessionclosed: (closedSid) => {
        console.log('[MCP] session closed:', closedSid);
        transports.get(closedSid)?.close().catch(() => {});
        transports.delete(closedSid);
      },
    });

    await mcpServer.connect(transport);
  }

  await transport.handleRequest(req, res, req.body);
});
