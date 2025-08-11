import { pgTable, varchar, uuid, timestamp, boolean, integer, text } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const users = pgTable("users", {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  name: varchar({ length: 255 }).notNull(),
  appleId: varchar({ length: 255 }).unique(),
  googleId: varchar({ length: 255 }).unique(),
  createdAt: timestamp('created_at').notNull().default(sql`now()`),
  updatedAt: timestamp('updated_at').notNull().default(sql`now()`),
});

export const images = pgTable("images", {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  url: varchar({ length: 255 }).notNull(),
  uploadedBy: uuid('uploaded_by').notNull().references(() => users.id),
  createdAt: timestamp('created_at').notNull().default(sql`now()`),
  uploadedAt: timestamp('uploaded_at').notNull().default(sql`now()`),
});

export const videos = pgTable("videos", {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  url: varchar({ length: 255 }).notNull(),
  uploadedBy: uuid('uploaded_by').notNull().references(() => users.id),
  createdAt: timestamp('created_at').notNull().default(sql`now()`),
  uploadedAt: timestamp('uploaded_at').notNull().default(sql`now()`),
});

export const invites = pgTable("invites", {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  used: boolean('used').notNull().default(false),
  createdBy: uuid('created_by').notNull().references(() => users.id),
})

export const subscriptions = pgTable(
  'subscriptions',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    userId: uuid('user_id').notNull().references(() => users.id),
    planId: varchar('plan_id', { length: 100 }).notNull(),   // e.g. "regular" or "pro"
    status: varchar('status', { length: 50 }).notNull(),     // e.g. "active"
    appleOriginalTransactionId: varchar('apple_original_txn_id', { length: 255 }).unique(),
    appleProductId: varchar('apple_product_id', { length: 100 }),
    startDate: timestamp('start_date').notNull(),
    endDate: timestamp('end_date'),
    appleExpiryDate: timestamp('apple_expiry_date'),
    createdAt: timestamp('created_at').notNull().default(sql`now()`),
    updatedAt: timestamp('updated_at').notNull().default(sql`now()`),
  }
)

// Table to track consumed “credits” per billing period
export const subscriptionCredits = pgTable(
  'subscription_credits',
  {
    id:             uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    userId:         uuid('user_id').notNull().references(() => users.id),
    subscriptionId: uuid('subscription_id').notNull().references(() => subscriptions.id),
    creditsTotal:   integer('credits_total').notNull(),   // 6 or 15
    creditsUsed:    integer('credits_used').notNull().default(0),
    periodStart:    timestamp('period_start').notNull(),
    periodEnd:      timestamp('period_end').notNull(),
    createdAt:      timestamp('created_at').notNull().default(sql`now()`),
    updatedAt:      timestamp('updated_at').notNull().default(sql`now()`),
  }
)

export const refreshTokens = pgTable('refresh_tokens', {
  token:      text('token').primaryKey(), // store full JWT or a hash
  userId:     uuid('user_id').notNull(),
  revoked:    boolean('revoked').notNull().default(false),
  expiresAt:  timestamp('expires_at').notNull(),
  createdAt:  timestamp('created_at').defaultNow(),
})