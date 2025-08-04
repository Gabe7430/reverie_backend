import express, { type Request, type Response, type NextFunction } from 'express';
import { db } from '../db';
import { images } from '../db/schema';
import { eq } from 'drizzle-orm';
import type { AuthRequest } from './middleware';

const router = express.Router();

router.post('/create', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { url } = req.body;
        const result = await db.insert(images).values({
            url,
            uploadedBy: (req as AuthRequest).userId,
        }).returning({ id: images.id });
    } catch (error) {
        next(error);
    }
})

router.get('/me', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { userId } = req as AuthRequest;
        const [image] = await db.select({
            id: images.id,
            url: images.url,
            uploadedBy: images.uploadedBy,
            createdAt: images.createdAt,
            uploadedAt: images.uploadedAt,
        }).from(images).where(eq(images.uploadedBy, userId));

        res.json(image);
    } catch (error) {
        next(error);
    }
})

router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const imageId = req.params.id as string;
        const [image] = await db.select({
            id: images.id,
            url: images.url,
            uploadedBy: images.uploadedBy,
            createdAt: images.createdAt,
            uploadedAt: images.uploadedAt,
        }).from(images).where(eq(images.id, imageId));

        res.json(image);
    } catch (error) {
        next(error);
    }
})

export default router;
