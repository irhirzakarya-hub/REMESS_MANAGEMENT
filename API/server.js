// Handle Uncaught Exceptions globally (e.g. syntax errors, undefined variables) 
process.on('uncaughtException', err => {
  console.error('UNCAUGHT EXCEPTION! 💥 Shutting down...');
  console.error(err.name, err.message, err.stack);
  process.exit(1);
});

const http = require('http');
const { Server } = require('socket.io');
const { createAdapter } = require('@socket.io/redis-adapter');
const redisClient = require('./core/db/redis');
const app = require('./app');
const { setIo } = require('./core/services/socket.service');

const server = http.createServer(app);

// Setup Redis clients for Socket.io
const pubClient = redisClient;
const subClient = pubClient.duplicate();

subClient.on('error', (err) => console.error('Redis Sub Client Error:', err));

const io = new Server(server, {
  cors: {
    origin: '*',
  },
  adapter: createAdapter(pubClient, subClient)
});

setIo(io);

const PORT = process.env.PORT || 5000;

io.on('connection', (socket) => {
  const userId = socket.handshake.query.userId;
  if (userId) {
    socket.join(userId.toString());
  }

  console.log('User connected:', socket.id, 'userId:', userId);

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

server.listen(PORT, () => {
  console.log(`✅ Server running on port ${PORT}`);
});

// Handle Unhandled Promise Rejections globally (e.g. DB connection fails)
process.on('unhandledRejection', err => {
  console.error('UNHANDLED REJECTION! 💥 Shutting down...');
  console.error(err.name, err.message);
  server.close(() => {
    process.exit(1);
  });
});

module.exports = { io };

// nodemon restart trigger
