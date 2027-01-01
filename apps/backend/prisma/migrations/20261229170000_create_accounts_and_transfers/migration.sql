-- Contas e transferências. Os lançamentos e recorrências que já existem vão para
-- uma conta "Principal" criada para cada usuário (nada é apagado).

-- CreateEnum
CREATE TYPE "AccountType" AS ENUM ('CHECKING', 'SAVINGS', 'CASH', 'CREDIT_CARD', 'INVESTMENT');

-- CreateTable
CREATE TABLE "accounts" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "AccountType" NOT NULL,
    "color" TEXT NOT NULL,
    "initial_balance" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transfers" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "from_account_id" TEXT NOT NULL,
    "to_account_id" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "date" DATE NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "transfers_pkey" PRIMARY KEY ("id")
);

-- Uma conta "Principal" para cada usuário
INSERT INTO "accounts" ("id", "user_id", "name", "type", "color", "initial_balance")
SELECT gen_random_uuid()::text, "id", 'Principal', 'CHECKING', 'indigo', 0 FROM "users";

-- Lançamentos e recorrências existentes vão para a conta Principal do dono
ALTER TABLE "transactions" ADD COLUMN "account_id" TEXT;
ALTER TABLE "recurrences" ADD COLUMN "account_id" TEXT;

UPDATE "transactions" t SET "account_id" = a."id"
FROM "accounts" a WHERE a."user_id" = t."user_id" AND a."name" = 'Principal';

UPDATE "recurrences" r SET "account_id" = a."id"
FROM "accounts" a WHERE a."user_id" = r."user_id" AND a."name" = 'Principal';

ALTER TABLE "transactions" ALTER COLUMN "account_id" SET NOT NULL;
ALTER TABLE "recurrences" ALTER COLUMN "account_id" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "accounts_user_id_name_key" ON "accounts"("user_id", "name");
CREATE INDEX "transfers_user_id_date_idx" ON "transfers"("user_id", "date");
CREATE INDEX "transfers_from_account_id_idx" ON "transfers"("from_account_id");
CREATE INDEX "transfers_to_account_id_idx" ON "transfers"("to_account_id");
CREATE INDEX "recurrences_account_id_idx" ON "recurrences"("account_id");
CREATE INDEX "transactions_account_id_idx" ON "transactions"("account_id");

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "recurrences" ADD CONSTRAINT "recurrences_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_from_account_id_fkey" FOREIGN KEY ("from_account_id") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_to_account_id_fkey" FOREIGN KEY ("to_account_id") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
