import express, { type Request, type Response, type NextFunction } from 'express';
import { db } from '../db';
import { users } from '../db/schema';
import { eq, sql } from 'drizzle-orm';
import type { AuthRequest } from './middleware';

const router = express.Router();


router.post('/create', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { name, appleId, googleId } = req.body;
        const result = await db.insert(users).values({
            name,
            appleId,
            googleId,
        }).returning({ id: users.id });
      
    } catch (error) {
        next(error);
    }
})
router.get('/me', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { userId } = req as AuthRequest;
        const [user] = await db.select({
            id: users.id,
            name: users.name,
            appleId: users.appleId,
            googleId: users.googleId,
            createdAt: users.createdAt,
            updatedAt: users.updatedAt,
        }).from(users).where(eq(users.id, userId));

        res.json(user);
    } catch (error) {
        next(error);
    }
})

router.put('/update', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { userId } = req as AuthRequest;
        const {
            name,
            appleId,
            googleId,
        } = req.body;

        const result = await db
            .update(users)
            .set({
                ...(name !== undefined && { name }),
                ...(appleId !== undefined && { appleId }),
                ...(googleId !== undefined && { googleId }),
                updatedAt: sql`now()`,
            })
            .where(eq(users.id, userId))
            .returning({ id: users.id });
        
        if (result && result.length > 0) {
            // Type assertion to help TypeScript understand the structure
            const user = result[0] as { id: string };
            res.json({ id: user.id });
        } else {
            res.status(404).json({ error: 'User not found or update failed' });
        }
    } catch (error) {
        next(error);
    }
})

// Add a new endpoint to get a user by ID
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = req.params.id as string;
        
        const [user] = await db.select({
            id: users.id,
            name: users.name,
            appleId: users.appleId,
            googleId: users.googleId,
            createdAt: users.createdAt,
            updatedAt: users.updatedAt,
        }).from(users).where(eq(users.id, userId));
        
        if (user) {
            res.json(user);
        } else {
            res.status(404).json({ error: 'User not found' });
        }
    } catch (error) {
        console.error('Error fetching user by ID:', error);
        next(error);
    }
});

export default router;