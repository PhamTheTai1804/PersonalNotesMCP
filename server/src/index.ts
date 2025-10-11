import express from 'express';
import cors from 'cors';
import { PORT } from './config.js';
import { connectDB } from './db.js';
import notesRouter from './routes/notes.js';
import { errorHandler } from './middleware/error.js';
import { mcpRouter } from './mcp/route.js';

async function bootstrap() {
  await connectDB();

  const app = express();
  app.use(cors({ origin: true }));
  app.use(express.json());

  // REST
  app.use('/api/notes', notesRouter);

  // MCP endpoint (HTTP)
  app.use('/mcp', mcpRouter);

  app.use(errorHandler);

  app.listen(PORT, () => {
    console.log(`[Server] http://localhost:${PORT}`);
    console.log(`[MCP]    http://localhost:${PORT}/mcp`);
  });
}

bootstrap().catch(err => {
  console.error('Bootstrap error', err);
  process.exit(1);
});