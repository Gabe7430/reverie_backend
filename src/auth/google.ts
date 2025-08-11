import express        from 'express'
import jwt            from 'jsonwebtoken'
import { OAuth2Client, type GetTokenOptions } from 'google-auth-library'
import { randomUUID }  from 'crypto'

import { db }                 from '../../db'
import { users, refreshTokens } from '../../db/schema'
import { sql }                from 'drizzle-orm'

const router  = express.Router()
const client  = new OAuth2Client(process.env.GOOGLE_CLIENT_ID)

const ACCESS_TTL  = '7d'   // short-lived
const REFRESH_TTL = '365d'   // long-lived

router.post('/google', async (req, res, next) => {
  try {
    /* 1️⃣  read PKCE fields */
    const { code, codeVerifier, redirectUri } = req.body as {
      code?: string; codeVerifier?: string; redirectUri?: string;
    }
    if (!code || !codeVerifier || !redirectUri) { res.status(400).json({ error: 'Missing code / verifier / redirectUri' }) }

    const opts: GetTokenOptions = { code: code!, codeVerifier: codeVerifier!, redirect_uri: redirectUri! }
    const { tokens } = await client.getToken(opts)
    if (!tokens.id_token) { res.status(401).json({ error: 'No id_token returned' }) }

    /* 3️⃣  verify id_token */
    const ticket   = await client.verifyIdToken({
      idToken: tokens.id_token!,
      audience: process.env.GOOGLE_CLIENT_ID,
    })
    const payload  = ticket.getPayload()
    if (!payload?.sub) { res.status(401).json({ error: 'Invalid Google token' }) }

    const googleId = payload?.sub
    const email    = payload?.email ?? null
    const fullName = payload?.name  ?? null

    const [{ id: userId }] = await db
      .insert(users)
      .values({
        googleId,
        email,
        fullName,
        gender: 'unknown',
        age: 0,
        mentalIllnesses: [],
        problems: [],
        relationshipStatus: 'unknown',
        childhood: 'unknown',
        countryOfOrigin: 'unknown',
      })
      .onConflictDoUpdate({
        target: users.googleId,
        set: { email: sql`EXCLUDED.email`, fullName: sql`EXCLUDED.full_name`, updatedAt: sql`now()` },
      })
      .returning({ id: users.id })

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