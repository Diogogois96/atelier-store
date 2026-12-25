-- Custom migration: `src/db/schema.ts` is rewritten by `npm run auth:generate`, so the role
-- rules live here. Keep the list in sync with USER_ROLES in src/lib/auth.ts.
UPDATE "user" SET "role" = 'customer' WHERE "role" IS NULL;--> statement-breakpoint
ALTER TABLE "user" ALTER COLUMN "role" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD CONSTRAINT "user_role_check" CHECK ("role" IN ('customer', 'admin'));
