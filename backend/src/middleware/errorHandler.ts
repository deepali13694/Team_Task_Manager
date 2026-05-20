import { Request, Response, NextFunction } from 'express';

export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  console.error('[Error Middleware]:', err);

  // Mongoose validation errors
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((val: any) => val.message);
    res.status(400).json({ message: 'Validation Error', errors: messages });
    return;
  }

  // Mongoose CastError (e.g. invalid object ID)
  if (err.name === 'CastError') {
    res.status(400).json({ message: `Resource not found with id of ${err.value}` });
    return;
  }

  // Mongoose duplicate key error (code 11000)
  if (err.code === 11000) {
    res.status(400).json({ message: 'Duplicate field value entered' });
    return;
  }

  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal Server Error';

  res.status(statusCode).json({
    message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
  });
};
