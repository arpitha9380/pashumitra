import { Request, Response, NextFunction } from 'express';

export const errorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {
  console.error('API Error:', err);

  const isDev = process.env.NODE_ENV === 'development';
  const statusCode = err.statusCode || err.status || 500;
  
  // Prevent sensitive database or internal stack leakage in production
  let message = err.message || 'Internal Server Error';
  if (!isDev && statusCode === 500) {
    message = 'An unexpected server error occurred. Please try again later.';
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(isDev && { stack: err.stack }),
  });
};
