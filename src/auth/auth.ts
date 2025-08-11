import express  from 'express'
import jwt       from 'jsonwebtoken'
import AppleAuth from 'apple-signin-auth'
import { randomUUID } from 'crypto'

import { db }                  from '../../db'
import { users, refreshTokens } from '../../db/schema'
import { sql }                 from 'drizzle-orm'

const router = express.Router()

const ACCESS_TTL  = '7d'
const REFRESH_TTL = '365d'

router.post('/apple', async (req, res, next) => {
  try {
    const { identityToken, fullName: bodyName, email: bodyEmail } = req.body as {
      identityToken: string
      fullName: string | null
      email: string | null
    }

    /* 1️⃣  Verify Apple token */
    const appleClaims = await AppleAuth.verifyIdToken(identityToken, {
      audience: process.env.APPLE_CLIENT_ID!,
      ignoreExpiration: false,
    })
    const appleId = appleClaims.sub as string

    /* 2️⃣  upsert user */
    const [{ id: userId }] = await db
      .insert(users)
      .values({
        appleId,
        email: bodyEmail,
        fullName: bodyName,
        gender: 'unknown',
        age: 0,
        mentalIllnesses: [],
        problems: [],
        relationshipStatus: 'unknown',
        childhood: 'unknown',
        countryOfOrigin: 'unknown',
      })
      .onConflictDoUpdate({
        target: users.appleId,
        set: { email: sql`EXCLUDED.email`, name: sql`EXCLUDED.name`, updatedAt: sql`now()` },
      })
      .returning({ id: users.id })

    /* 3️⃣  issue tokens */
    const accessToken  = jwt.sign({ userId }, process.env.JWT_SECRET!, { expiresIn: ACCESS_TTL })
    const refreshToken = jwt.sign(
      { jti: randomUUID(), userId },
      process.env.JWT_REFRESH_SECRET!,
      { expiresIn: REFRESH_TTL },
    )

    await db.insert(refreshTokens).values({
      token: refreshToken,
      userId,
      revoked: false,
      expiresAt: sql`now() + interval '${REFRESH_TTL}'`,
    })

    res.json({ accessToken, refreshToken, userId })
  } catch (err) {
    next(err)
  }
})

export default router