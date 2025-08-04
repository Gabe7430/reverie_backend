// server/src/routes/appleWebhook.ts
import express from 'express'
import jwksClient from 'jwks-rsa'
import jwt from 'jsonwebtoken'
import { db } from '../db'
import { subscriptions, subscriptionCredits } from '../db/schema'
import { sql } from 'drizzle-orm'

const appleWebhookRouter = express.Router()

// JWKS client to fetch Apple’s public keys
const client = jwksClient({
  jwksUri: 'https://appleid.apple.com/auth/keys',
})

function getAppleKey(header: jwt.JwtHeader, callback: jwt.SigningKeyCallback) {
  client.getSigningKey(header.kid!, (err, key) => {
    if (err) return callback(err, undefined)
    const pubkey = (key as any).getPublicKey()
    callback(null, pubkey)
  })
}

appleWebhookRouter.post(
  '/',
  // capture raw JSON so jwt.verify sees the exact payload
  express.json({ type: '*/*' }),
  async (req, res, next) => {
    try {
      const { signedPayload } = req.body as { signedPayload: string }

      // 1) verify / decode Apple’s JWT
      const payload: any = jwt.verify(
        signedPayload,
        getAppleKey,
        { algorithms: ['ES256'] }
      )

      const { notificationType, data } = payload

      if (notificationType === 'INITIAL_BUY' || notificationType === 'DID_RENEW') {
        const userId  = data.appAccountToken            // must match your user.id
        const origTxn = data.originalTransactionId      // unique per subscriber
        const product = data.productId                  // e.g. com.app.regular or com.app.pro
        const expires = new Date(data.expiresDate)      // ISO8601
        const purchasedAt = new Date(data.purchaseDate) // ISO8601

        // 2) upsert the subscription row
        const [sub] = await db
          .insert(subscriptions)
          .values({
            userId,
            planId:           product.endsWith('.pro') ? 'pro' : 'regular',
            status:           'active',
            startDate:        purchasedAt,
            endDate:          null,
            appleOriginalTransactionId: origTxn,
            appleProductId:   product,
            appleExpiryDate:  expires,
            updatedAt:        sql`now()`,
          })
          .onConflictDoUpdate({
            target: subscriptions.appleOriginalTransactionId,
            set: {
              appleExpiryDate: expires,
              updatedAt:       sql`now()`,
            }
          })
          .returning({ id: subscriptions.id })

        // 3) create a fresh credit‐bucket for this billing period
        const total = product.endsWith('.pro') ? 15 : 6
        if (sub) {
            await db.insert(subscriptionCredits).values({
              userId,
              subscriptionId: sub.id,
              creditsTotal:   total,
              creditsUsed:    0,
              periodStart:    purchasedAt,
              periodEnd:      expires,
            });
          } else {
            // Handle the case where sub is undefined
            console.error('Subscription not created properly');
            res.status(500).send('Failed to create subscription');
            return;
          }

        res.sendStatus(200)
        return
      }

      // Just acknowledge other events
      res.sendStatus(200)
    } catch (err) {
      next(err)
    }
  }
)

export default appleWebhookRouter