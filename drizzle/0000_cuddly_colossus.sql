CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(255) NOT NULL,
	"appleId" varchar(255),
	"googleId" varchar(255),
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "users_appleId_unique" UNIQUE("appleId"),
	CONSTRAINT "users_googleId_unique" UNIQUE("googleId")
);
