-- AlterTable
ALTER TABLE "invitations" ADD COLUMN     "show_gift" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "wedding_info" ADD COLUMN     "guest_info" TEXT;
