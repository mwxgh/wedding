-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "wedding";

-- CreateEnum
CREATE TYPE "Side" AS ENUM ('BRIDE', 'GROOM', 'BOTH');

-- CreateEnum
CREATE TYPE "RsvpStatus" AS ENUM ('PENDING', 'ATTENDING', 'DECLINED', 'MAYBE');

-- CreateEnum
CREATE TYPE "ModerationStatus" AS ENUM ('PENDING', 'APPROVED', 'HIDDEN');

-- CreateEnum
CREATE TYPE "GiftMethod" AS ENUM ('CASH', 'BANK_TRANSFER', 'GOLD', 'OTHER');

-- CreateEnum
CREATE TYPE "GiftSource" AS ENUM ('MANUAL', 'PAYOS');

-- CreateEnum
CREATE TYPE "PayosStatus" AS ENUM ('PENDING', 'PAID', 'CANCELLED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "Relation" AS ENUM ('FAMILY', 'RELATIVE', 'FRIEND', 'COLLEAGUE', 'NEIGHBOR', 'OTHER');

-- CreateEnum
CREATE TYPE "PlanCategory" AS ENUM ('VENUE', 'FOOD', 'ATTIRE', 'PHOTO', 'DECOR', 'CEREMONY', 'INVITATION', 'RINGS', 'BEAUTY', 'ENTERTAINMENT', 'TRANSPORT', 'GIFTS', 'PAPERWORK', 'HONEYMOON', 'OTHER');

-- CreateTable
CREATE TABLE "wedding_info" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "bride_name" TEXT NOT NULL,
    "groom_name" TEXT NOT NULL,
    "bride_parents" TEXT,
    "groom_parents" TEXT,
    "wedding_date" TIMESTAMPTZ(3) NOT NULL,
    "story" TEXT,
    "cover_photo_key" TEXT,
    "budget" BIGINT,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "wedding_info_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "events" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "side" "Side" NOT NULL,
    "day_offset" INTEGER NOT NULL DEFAULT 0,
    "start_time" CHAR(5) NOT NULL DEFAULT '00:00',
    "end_time" CHAR(5),
    "start_at" TIMESTAMPTZ(3) NOT NULL,
    "end_at" TIMESTAMPTZ(3),
    "venue_name" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "map_url" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "invitations" (
    "id" UUID NOT NULL,
    "code" VARCHAR(16) NOT NULL,
    "name" TEXT NOT NULL,
    "side" "Side" NOT NULL,
    "relation" "Relation" NOT NULL DEFAULT 'OTHER',
    "max_guests" INTEGER NOT NULL DEFAULT 1,
    "group_name" VARCHAR(64),
    "phone" TEXT,
    "note" TEXT,
    "opened_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "invitations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "guests" (
    "id" UUID NOT NULL,
    "invitation_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "is_child" BOOLEAN NOT NULL DEFAULT false,
    "dietary_note" TEXT,

    CONSTRAINT "guests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "invitation_events" (
    "invitation_id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "status" "RsvpStatus" NOT NULL DEFAULT 'PENDING',
    "attending_count" INTEGER NOT NULL DEFAULT 0,
    "message" TEXT,
    "responded_at" TIMESTAMPTZ(3),
    "table_id" UUID,

    CONSTRAINT "invitation_events_pkey" PRIMARY KEY ("invitation_id","event_id")
);

-- CreateTable
CREATE TABLE "tables" (
    "id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "capacity" INTEGER NOT NULL DEFAULT 10,

    CONSTRAINT "tables_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "albums" (
    "id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "is_guest" BOOLEAN NOT NULL DEFAULT false,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "albums_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "photos" (
    "id" UUID NOT NULL,
    "album_id" UUID,
    "object_key" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "caption" TEXT,
    "status" "ModerationStatus" NOT NULL DEFAULT 'PENDING',
    "invitation_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "photos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "guestbook_entries" (
    "id" UUID NOT NULL,
    "invitation_id" UUID,
    "author_name" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "status" "ModerationStatus" NOT NULL DEFAULT 'PENDING',
    "photo_key" TEXT,
    "ai_note" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "guestbook_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "gifts" (
    "id" UUID NOT NULL,
    "invitation_id" UUID,
    "event_id" UUID,
    "giver_name" TEXT NOT NULL,
    "method" "GiftMethod" NOT NULL,
    "amount" BIGINT,
    "description" TEXT,
    "side" "Side",
    "source" "GiftSource" NOT NULL DEFAULT 'MANUAL',
    "message" TEXT,
    "received_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "gifts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payos_configs" (
    "side" "Side" NOT NULL,
    "client_id" TEXT NOT NULL,
    "api_key_enc" TEXT NOT NULL,
    "checksum_key_enc" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "payos_configs_pkey" PRIMARY KEY ("side")
);

-- CreateTable
CREATE TABLE "payos_payments" (
    "id" UUID NOT NULL,
    "order_code" BIGINT NOT NULL,
    "side" "Side" NOT NULL,
    "amount" BIGINT NOT NULL,
    "giver_name" TEXT NOT NULL,
    "message" TEXT,
    "invitation_id" UUID,
    "status" "PayosStatus" NOT NULL DEFAULT 'PENDING',
    "payment_link_id" TEXT NOT NULL,
    "qr_code" TEXT NOT NULL,
    "checkout_url" TEXT NOT NULL,
    "bin" VARCHAR(8) NOT NULL,
    "account_number" TEXT NOT NULL,
    "account_name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "checked_at" TIMESTAMPTZ(3),
    "paid_at" TIMESTAMPTZ(3),
    "reference" TEXT,
    "counter_account_name" TEXT,
    "gift_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "payos_payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admin_users" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "expenses" (
    "id" UUID NOT NULL,
    "category" "PlanCategory" NOT NULL,
    "name" TEXT NOT NULL,
    "vendor" TEXT,
    "estimated" BIGINT NOT NULL DEFAULT 0,
    "side" "Side" NOT NULL DEFAULT 'BOTH',
    "due_date" TIMESTAMPTZ(3),
    "note" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "expenses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "expense_payments" (
    "id" UUID NOT NULL,
    "expense_id" UUID NOT NULL,
    "amount" BIGINT NOT NULL,
    "paid_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "note" TEXT,

    CONSTRAINT "expense_payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tasks" (
    "id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "category" "PlanCategory" NOT NULL DEFAULT 'OTHER',
    "due_date" TIMESTAMPTZ(3),
    "done_at" TIMESTAMPTZ(3),
    "assignee" "Side",
    "note" TEXT,
    "expense_id" UUID,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tasks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "invitations_code_key" ON "invitations"("code");

-- CreateIndex
CREATE INDEX "invitations_side_idx" ON "invitations"("side");

-- CreateIndex
CREATE INDEX "invitations_group_name_idx" ON "invitations"("group_name");

-- CreateIndex
CREATE INDEX "guests_invitation_id_idx" ON "guests"("invitation_id");

-- CreateIndex
CREATE INDEX "invitation_events_event_id_status_idx" ON "invitation_events"("event_id", "status");

-- CreateIndex
CREATE INDEX "invitation_events_table_id_idx" ON "invitation_events"("table_id");

-- CreateIndex
CREATE UNIQUE INDEX "tables_event_id_name_key" ON "tables"("event_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "photos_object_key_key" ON "photos"("object_key");

-- CreateIndex
CREATE INDEX "photos_album_id_status_idx" ON "photos"("album_id", "status");

-- CreateIndex
CREATE INDEX "photos_invitation_id_idx" ON "photos"("invitation_id");

-- CreateIndex
CREATE INDEX "guestbook_entries_status_created_at_idx" ON "guestbook_entries"("status", "created_at");

-- CreateIndex
CREATE INDEX "guestbook_entries_invitation_id_idx" ON "guestbook_entries"("invitation_id");

-- CreateIndex
CREATE INDEX "gifts_invitation_id_idx" ON "gifts"("invitation_id");

-- CreateIndex
CREATE INDEX "gifts_event_id_idx" ON "gifts"("event_id");

-- CreateIndex
CREATE UNIQUE INDEX "payos_payments_order_code_key" ON "payos_payments"("order_code");

-- CreateIndex
CREATE UNIQUE INDEX "payos_payments_payment_link_id_key" ON "payos_payments"("payment_link_id");

-- CreateIndex
CREATE UNIQUE INDEX "payos_payments_gift_id_key" ON "payos_payments"("gift_id");

-- CreateIndex
CREATE INDEX "payos_payments_status_created_at_idx" ON "payos_payments"("status", "created_at");

-- CreateIndex
CREATE INDEX "payos_payments_invitation_id_idx" ON "payos_payments"("invitation_id");

-- CreateIndex
CREATE UNIQUE INDEX "admin_users_email_key" ON "admin_users"("email");

-- CreateIndex
CREATE INDEX "expenses_category_idx" ON "expenses"("category");

-- CreateIndex
CREATE INDEX "expense_payments_expense_id_idx" ON "expense_payments"("expense_id");

-- CreateIndex
CREATE INDEX "tasks_due_date_idx" ON "tasks"("due_date");

-- CreateIndex
CREATE INDEX "tasks_expense_id_idx" ON "tasks"("expense_id");

-- AddForeignKey
ALTER TABLE "guests" ADD CONSTRAINT "guests_invitation_id_fkey" FOREIGN KEY ("invitation_id") REFERENCES "invitations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invitation_events" ADD CONSTRAINT "invitation_events_invitation_id_fkey" FOREIGN KEY ("invitation_id") REFERENCES "invitations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invitation_events" ADD CONSTRAINT "invitation_events_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invitation_events" ADD CONSTRAINT "invitation_events_table_id_fkey" FOREIGN KEY ("table_id") REFERENCES "tables"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tables" ADD CONSTRAINT "tables_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "photos" ADD CONSTRAINT "photos_album_id_fkey" FOREIGN KEY ("album_id") REFERENCES "albums"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "photos" ADD CONSTRAINT "photos_invitation_id_fkey" FOREIGN KEY ("invitation_id") REFERENCES "invitations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "guestbook_entries" ADD CONSTRAINT "guestbook_entries_invitation_id_fkey" FOREIGN KEY ("invitation_id") REFERENCES "invitations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gifts" ADD CONSTRAINT "gifts_invitation_id_fkey" FOREIGN KEY ("invitation_id") REFERENCES "invitations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gifts" ADD CONSTRAINT "gifts_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payos_payments" ADD CONSTRAINT "payos_payments_invitation_id_fkey" FOREIGN KEY ("invitation_id") REFERENCES "invitations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payos_payments" ADD CONSTRAINT "payos_payments_gift_id_fkey" FOREIGN KEY ("gift_id") REFERENCES "gifts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "expense_payments" ADD CONSTRAINT "expense_payments_expense_id_fkey" FOREIGN KEY ("expense_id") REFERENCES "expenses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_expense_id_fkey" FOREIGN KEY ("expense_id") REFERENCES "expenses"("id") ON DELETE SET NULL ON UPDATE CASCADE;
