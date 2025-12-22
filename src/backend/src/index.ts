import express, { Request, Response } from 'express';
import { createServer } from 'http';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import routes from './routes';
import { initializeSocket } from './websocket/socket';
import { reservationScheduler } from './services/reservation-scheduler.service';
import { dataRetentionService } from './services/data-retention.service';

dotenv.config();

const app = express();
const httpServer = createServer(app);
const PORT = process.env.PORT || 3000;

// Initialize Socket.IO
const io = initializeSocket(httpServer);

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Make io available to routes if needed
app.set('io', io);

// Basic health check route
app.get('/health', (req: Request, res: Response) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
    websocket: 'enabled',
  });
});

// Mount API routes
app.use('/api/v1', routes);

// 404 handler
app.use((req: Request, res: Response) => {
  res.status(404).json({ error: 'Route not found' });
});

// Start server (only when not in test mode)
if (process.env.NODE_ENV !== 'test') {
  httpServer.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`WebSocket server ready`);
    console.log(`Environment: ${process.env.NODE_ENV}`);
    
    // Start the reservation scheduler
    reservationScheduler.start();
    
    // Start the data retention scheduler
    dataRetentionService.start();
  });
}

export default app;
export { io, httpServer };
