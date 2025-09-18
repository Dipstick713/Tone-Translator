import dotenv from 'dotenv';
import express, { Request, Response, NextFunction } from 'express';
import { createServer } from 'http';
import { WebSocketServer } from 'ws';
import path from 'path';
import { ChatManager } from './chatManager';
import { WebSocketHandler } from './websocket';

// Load environment variables from .env file
dotenv.config();

// Load environment variables with defaults
const PORT = Number(process.env.PORT) || 3000;
const NODE_ENV = process.env.NODE_ENV || 'development';
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*';

console.log(`Starting server in ${NODE_ENV} mode on port ${PORT}`);

const app = express();
const server = createServer(app);
const wss = new WebSocketServer({ server });

// Initialize chat manager and WebSocket handler
const chatManager = new ChatManager();
const wsHandler = new WebSocketHandler(chatManager);

// Serve static files from public directory
app.use(express.static(path.join(__dirname, '..', 'public')));

// Serve the main HTML file
app.get('/', (req: Request, res: Response) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

// API endpoints
app.get('/api/health', (req: Request, res: Response) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    environment: NODE_ENV,
    port: PORT
  });
});

app.get('/api/active-chats', (req: Request, res: Response) => {
  const activeChats = chatManager.getActiveChatRooms();
  res.json({
    count: activeChats.length,
    chats: activeChats.map(chat => ({
      id: chat.id,
      participants: chat.participants.size,
      messageCount: chat.messages.length,
      tone: chat.tone,
      startTime: chat.startTime
    }))
  });
});

// Handle WebSocket connections
wss.on('connection', (ws) => {
  wsHandler.handleConnection(ws);
});

// Error handling middleware
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error('Express error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Start server
server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`WebSocket server ready for connections`);
  console.log(`Environment: ${NODE_ENV}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  server.close(() => {
    console.log('Process terminated');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully');
  server.close(() => {
    console.log('Process terminated');
    process.exit(0);
  });
});

export default app;
