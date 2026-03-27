import { Server as HttpServer } from 'http';
import { Server as SocketServer, Socket } from 'socket.io';

let io: SocketServer;

export const initSocket = (httpServer: HttpServer): SocketServer => {
  io = new SocketServer(httpServer, {
    cors: {
      origin: process.env.FRONTEND_URL || 'http://localhost:3000',
      credentials: true,
    },
  });

  io.on('connection', (socket: Socket) => {
    console.log(`🔌 Cliente conectado: ${socket.id}`);

    socket.on('join-board', (boardId: string) => {
      socket.join(`board:${boardId}`);
      console.log(`👤 Socket ${socket.id} entrou no board ${boardId}`);
    });

    socket.on('leave-board', (boardId: string) => {
      socket.leave(`board:${boardId}`);
      console.log(`👤 Socket ${socket.id} saiu do board ${boardId}`);
    });

    socket.on('disconnect', () => {
      console.log(`🔌 Cliente desconectado: ${socket.id}`);
    });
  });

  return io;
};

export const getIO = (): SocketServer => {
  if (!io) throw new Error('Socket.io não inicializado');
  return io;
};

export const emitToBoard = (boardId: string, event: string, data: unknown): void => {
  if (!io) return;
  io.to(`board:${boardId}`).emit(event, data);
};