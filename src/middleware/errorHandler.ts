import { Request, Response, NextFunction } from 'express';

export default function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction) {
  console.error(err);
  const status = err?.status || (err?.code === '23505' ? 409 : 500);
  res.status(status).json({ error: err?.message || 'Internal Server Error' });
}
