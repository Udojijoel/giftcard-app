import jwt from 'jsonwebtoken';

/**
 * Initialize Socket.io with authentication middleware
 * and room-based user connections
 */
export const initSocket = (io) => {
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Authentication required'));
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = payload.userId;
      socket.userRole = payload.role;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.userId;

    socket.join(`user:${userId}`);
    console.log(`Socket connected: user ${userId}`);

    if (['ADMIN', 'SUPER_ADMIN'].includes(socket.userRole)) {
      socket.join('admin');
      console.log(`Admin socket joined: ${userId}`);
    }

    socket.on('support:join', (ticketId) => {
      socket.join(`ticket:${ticketId}`);
    });

    socket.on('support:leave', (ticketId) => {
      socket.leave(`ticket:${ticketId}`);
    });

    socket.on('disconnect', () => {
      console.log(`Socket disconnected: user ${userId}`);
    });
  });
};
