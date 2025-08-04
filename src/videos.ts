import express, { type Request, type Response, type NextFunction } from 'express';
import { db } from '../db';
import { videos } from '../db/schema';
import { eq } from 'drizzle-orm';
import type { AuthRequest } from './middleware';

const router = express.Router();

router.post('/create', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { url } = req.body;
        const result = await db.insert(videos).values({
            url,
            uploadedBy: (req as AuthRequest).userId,
        }).returning({ id: videos.id });
    } catch (error) {
        next(error);
    }
})

router.get('/me', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { userId } = req as AuthRequest;
        const [video] = await db.select({
            id: videos.id,
            url: videos.url,
            uploadedBy: videos.uploadedBy,
            createdAt: videos.createdAt,
            uploadedAt: videos.uploadedAt,
        }).from(videos).where(eq(videos.uploadedBy, userId));

        res.json(video);
    } catch (error) {
        next(error);
    }
})

router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const videoId = req.params.id as string;
        const [video] = await db.select({
            id: videos.id,
            url: videos.url,
            uploadedBy: videos.uploadedBy,
            createdAt: videos.createdAt,
            uploadedAt: videos.uploadedAt,
        }).from(videos).where(eq(videos.id, videoId));

        res.json(video);
    } catch (error) {
        next(error);
    }
})

export default router;