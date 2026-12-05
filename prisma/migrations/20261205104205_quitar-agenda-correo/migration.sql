-- AlterEnum
BEGIN;
CREATE TYPE "IntegrationProvider_new" AS ENUM ('SN4P', 'YOUTUBE', 'BUNNY', 'META', 'GITHUB', 'GITLAB', 'GITEA', 'MICROSOFT', 'UPTIME_KUMA');
ALTER TABLE "IntegrationConnection" ALTER COLUMN "provider" TYPE "IntegrationProvider_new" USING ("provider"::text::"IntegrationProvider_new");
ALTER TYPE "IntegrationProvider" RENAME TO "IntegrationProvider_old";
ALTER TYPE "IntegrationProvider_new" RENAME TO "IntegrationProvider";
DROP TYPE "public"."IntegrationProvider_old";
COMMIT;

-- DropForeignKey
ALTER TABLE "CalendarEventLink" DROP CONSTRAINT "CalendarEventLink_clientId_fkey";

-- DropForeignKey
ALTER TABLE "CalendarEventLink" DROP CONSTRAINT "CalendarEventLink_connectionId_fkey";

-- DropForeignKey
ALTER TABLE "CalendarEventLink" DROP CONSTRAINT "CalendarEventLink_projectId_fkey";

-- DropForeignKey
ALTER TABLE "MailAccount" DROP CONSTRAINT "MailAccount_connectionId_fkey";

-- DropForeignKey
ALTER TABLE "SavedMessage" DROP CONSTRAINT "SavedMessage_accountId_fkey";

-- DropForeignKey
ALTER TABLE "SavedMessage" DROP CONSTRAINT "SavedMessage_clientId_fkey";

-- DropForeignKey
ALTER TABLE "SavedMessage" DROP CONSTRAINT "SavedMessage_projectId_fkey";

-- DropTable
DROP TABLE "CalendarEventLink";

-- DropTable
DROP TABLE "MailAccount";

-- DropTable
DROP TABLE "SavedMessage";

-- DropEnum
DROP TYPE "MailProvider";
