// server/src/middleware.ts
import type { RequestHandler, Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { eq } from 'drizzle-orm';
import { db } from '../db';
import { users } from '../db/schema';

export interface AuthRequest extends Request {
  userId: string;
}

export const requireAuth: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.header('Authorization');
    const token = authHeader?.split(' ')[1];
    if (!token) {
      res.status(401).send('Missing token');
      return;
    }

    let payload: any;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET!);
    } catch {
      res.status(401).send('Invalid token');
      return;
    }
    if (typeof payload !== 'object' || !('userId' in payload)) {
      res.status(401).send('Invalid token');
      return;
    }

    const userId = (payload as any).userId as string;
    const [found] = await db
      .select()
      .from(users)
      .where(eq(users.id, userId));
    if (!found) {
      res.status(401).send('User not found');
      return;
    }

    (req as AuthRequest).userId = userId;
    next();
  } catch {
    res.status(401).send('Authentication error');
  }
};