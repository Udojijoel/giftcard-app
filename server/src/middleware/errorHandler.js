import { AppError } from '../utils/AppError.js';

export const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';

  if (err.code === 'P2002') { statusCode = 409; message = 'A record with this information already exists.'; }
  if (err.code === 'P2025') { statusCode = 404; message = 'Record not found.'; }
  if (err.name === 'MulterError') { statusCode = 400; message = err.message; }

  if (process.env.NODE_ENV === 'development') {
    console.error('ERROR:', err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

export const notFound = (req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.method} ${req.path} not found` });
};
