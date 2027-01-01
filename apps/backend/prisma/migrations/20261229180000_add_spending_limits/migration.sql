-- AlterTable
ALTER TABLE "users" ADD COLUMN     "monthly_spending_limit" INTEGER;

-- CreateTable
CREATE TABLE "monthly_spending_limits" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "month" VARCHAR(7) NOT NULL,
    "amount" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "monthly_spending_limits_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "monthly_spending_limits_user_id_month_key" ON "monthly_spending_limits"("user_id", "month");

-- AddForeignKey
ALTER TABLE "monthly_spending_limits" ADD CONSTRAINT "monthly_spending_limits_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

