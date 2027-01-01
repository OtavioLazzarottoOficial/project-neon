-- Séries da ficha: cada série com as suas repetições e carga (antes: séries × repetições × carga iguais)

-- CreateTable
CREATE TABLE "plan_sets" (
    "id" TEXT NOT NULL,
    "plan_exercise_id" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "reps" INTEGER NOT NULL,
    "weight" INTEGER,

    CONSTRAINT "plan_sets_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "plan_sets_plan_exercise_id_idx" ON "plan_sets"("plan_exercise_id");

-- AddForeignKey
ALTER TABLE "plan_sets" ADD CONSTRAINT "plan_sets_plan_exercise_id_fkey" FOREIGN KEY ("plan_exercise_id") REFERENCES "plan_exercises"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Converte as fichas existentes: "4 x 10 com 60 kg" vira 4 séries iguais de 10 com 60 kg
INSERT INTO "plan_sets" ("id", "plan_exercise_id", "position", "reps", "weight")
SELECT gen_random_uuid()::text, pe."id", s.position, COALESCE(pe."reps", 10), pe."weight"
FROM "plan_exercises" pe
CROSS JOIN LATERAL generate_series(0, GREATEST(COALESCE(pe."sets", 1), 1) - 1) AS s(position)
WHERE pe."kind" = 'STRENGTH';

-- AlterTable
ALTER TABLE "plan_exercises" DROP COLUMN "reps",
DROP COLUMN "sets",
DROP COLUMN "weight";
