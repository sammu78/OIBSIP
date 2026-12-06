import http from 'node:http';
import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import { Server as SocketIOServer } from 'socket.io';
import { connectDatabase } from './config/db.js';
import { seedDatabase } from './seed/seedData.js';
import { startStockMonitorCron } from './services/stockMonitor.js';
import authRoutes from './routes/authRoutes.js';
import pizzaRoutes from './routes/pizzaRoutes.js';
import inventoryRoutes from './routes/inventoryRoutes.js';
import orderRoutes from './routes/orderRoutes.js';

dotenv.config();

const PORT = Number(process.env.PORT || 5000);
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/oibsip_pizza_delivery';
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

const app = express();
const server = http.createServer(app);

const io = new SocketIOServer(server, {
  cors: {
    origin: CLIENT_URL,
    methods: ['GET', 'POST', 'PATCH'],
  },
});

io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return next(new Error('Unauthorized'));
    }
    const secret = process.env.JWT_SECRET || 'oibsip_dev_secret';
    const payload = jwt.verify(token, secret);
    socket.user = payload;
    return next();
  } catch {
    return next(new Error('Unauthorized'));
  }
});

io.on('connection', (socket) => {
  if (socket.user?.role === 'admin') {
    socket.join('admins');
  } else if (socket.user?.sub) {
    socket.join(`user:${socket.user.sub}`);
  }
});

app.set('io', io);
app.use(cors({ origin: CLIENT_URL }));
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'PizzaCraft Full-Stack API' });
});

app.use('/api/auth', authRoutes);
app.use('/api/pizzas', pizzaRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/orders', orderRoutes);

async function bootstrap() {
  await connectDatabase(MONGO_URI);
  await seedDatabase();
  startStockMonitorCron(io);

  server.listen(PORT, () => {
    console.log(`PizzaCraft server running on http://localhost:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
