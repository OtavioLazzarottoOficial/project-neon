import { injectable } from 'tsyringe';
import { PrismaService } from '@/infra/database/prisma/prisma.service';
import { WorkoutPlansRepository } from '@/modules/fitness/domain/application/repositories/workout-plans-repository';
import { WorkoutPlan } from '@/modules/fitness/domain/enterprise/entities/workout-plan';
import { PrismaWorkoutPlanMapper, workoutPlanInclude } from '@/modules/fitness/infra/database/prisma/mappers/prisma-workout-plan-mapper';

@injectable()
export class PrismaWorkoutPlansRepository implements WorkoutPlansRepository {
  constructor(private prisma: PrismaService) {}

  async findById(id: string): Promise<WorkoutPlan | null> {
    const plan = await this.prisma.workoutPlan.findUnique({ where: { id }, include: workoutPlanInclude });
    return plan ? PrismaWorkoutPlanMapper.toDomain(plan) : null;
  }

  async findByName(userId: string, name: string): Promise<WorkoutPlan | null> {
    const plan = await this.prisma.workoutPlan.findFirst({
      where: { userId, name: { equals: name, mode: 'insensitive' } },
      include: workoutPlanInclude,
    });
    return plan ? PrismaWorkoutPlanMapper.toDomain(plan) : null;
  }

  async findManyByUserId(userId: string): Promise<WorkoutPlan[]> {
    const plans = await this.prisma.workoutPlan.findMany({ where: { userId }, include: workoutPlanInclude, orderBy: { name: 'asc' } });
    return plans.map(PrismaWorkoutPlanMapper.toDomain);
  }

  async create(plan: WorkoutPlan): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.workoutPlan.create({ data: PrismaWorkoutPlanMapper.toPrisma(plan) }),
      this.prisma.planExercise.createMany({ data: PrismaWorkoutPlanMapper.exercisesToPrisma(plan) }),
      this.prisma.planSet.createMany({ data: PrismaWorkoutPlanMapper.setsToPrisma(plan) }),
    ]);
  }

  async save(plan: WorkoutPlan): Promise<void> {
    const id = plan.id.toString();
    await this.prisma.$transaction([
      this.prisma.workoutPlan.update({ where: { id }, data: PrismaWorkoutPlanMapper.toPrisma(plan) }),
      // As séries saem junto (cascade) e voltam com a lista nova
      this.prisma.planExercise.deleteMany({ where: { planId: id } }),
      this.prisma.planExercise.createMany({ data: PrismaWorkoutPlanMapper.exercisesToPrisma(plan) }),
      this.prisma.planSet.createMany({ data: PrismaWorkoutPlanMapper.setsToPrisma(plan) }),
    ]);
  }

  async delete(plan: WorkoutPlan): Promise<void> {
    await this.prisma.workoutPlan.delete({ where: { id: plan.id.toString() } });
  }
}
