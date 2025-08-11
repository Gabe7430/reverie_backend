import express from 'express'
import jwt from 'jsonwebtoken'
import { db } from '../../db'
import { refreshTokens } from '../../db/schema'
import { eq, sql } from 'drizzle-orm'
import { randomUUID } from 'crypto'

const refreshRouter = express.Router()

const ACCESS_TTL  = '15m'
const REFRESH_TTL = '30d'

// ⬅️  route is just '/refresh'
refreshRouter.post('/refresh', async (req, res) => {
  const { refreshToken } = req.body as { refreshToken?: string }
  if (!refreshToken) res.status(400).json({ error: 'Missing refreshToken' })

  /* 1️⃣ verify */
  let payload: { userId: string; jti: string }
  try {
    payload = jwt.verify(refreshToken!, process.env.JWT_REFRESH_SECRET!) as any
  } catch {
    res.status(401).json({ error: 'Invalid or expired refresh token' })
  }

  /* 2️⃣ check DB */
  const [row] = await db
    .select({ revoked: refreshTokens.revoked })
    .from(refreshTokens)
    .where(eq(refreshTokens.token, refreshToken as string))
    .limit(1)

  if (!row || row.revoked) res.status(401).json({ error: 'Refresh token revoked' })

  /* 3️⃣ issue new access token */
  const accessToken = jwt.sign(
    { userId: payload!.userId },
    process.env.JWT_SECRET!,
    { expiresIn: ACCESS_TTL },
  )

  // (no rotation)
   res.json({ accessToken })
})

export default refreshRouter