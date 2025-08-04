import express, { type Request, type Response, type NextFunction } from 'express';
import { db } from '../db';
import { invites } from '../db/schema';
import { eq } from 'drizzle-orm';
import type { AuthRequest } from './middleware';

const router = express.Router();

router.post('/create', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { email } = req.body;
        const result = await db.insert(invites).values({
            used: false,
            createdBy: (req as AuthRequest).userId,
        }).returning({ id: invites.id });
    } catch (error) {
        next(error);
    }
})

router.get('/me', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { userId } = req as AuthRequest;
        const [invite] = await db.select({
            id: invites.id,
            used: invites.used,
            createdBy: invites.createdBy,
        }).from(invites).where(eq(invites.createdBy, userId));

        res.json(invite);
    } catch (error) {
        next(error);
    }
})

export default router;
        
    