import { Entity } from '@/core/entities/entity';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { Optional } from '@/core/types/optional';

export interface TaskProps {
  /** Dono da tarefa: cada usuário vê só as suas. */
  userId: UniqueEntityID;
  title: string;
  notes: string | null;
  /** Dia da tarefa (meia-noite UTC). Se repete, é o primeiro dia em que aparece. */
  date: Date;
  /** Horário opcional ("07:30"). */
  time: string | null;
  /** Importante: aparece antes das outras no dia. */
  important: boolean;
  /** Dias da semana em que repete (0 = domingo ... 6 = sábado), em ordem; vazio = não repete. */
  weekdays: number[];
  /** Quando foi feita. Só para a que não repete; a que repete é marcada dia a dia. */
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date | null;
}

export interface TaskData {
  title: string;
  notes: string | null;
  date: Date;
  time: string | null;
  important: boolean;
  weekdays: number[];
}

/** Tarefa do dia a dia: de um dia só ou que repete em certos dias da semana. */
export class Task extends Entity<TaskProps> {
  get userId() {
    return this.props.userId;
  }

  get title() {
    return this.props.title;
  }

  get notes() {
    return this.props.notes;
  }

  get date() {
    return this.props.date;
  }

  get time() {
    return this.props.time;
  }

  get important() {
    return this.props.important;
  }

  get weekdays() {
    return this.props.weekdays;
  }

  get completedAt() {
    return this.props.completedAt;
  }

  get createdAt() {
    return this.props.createdAt;
  }

  get updatedAt() {
    return this.props.updatedAt;
  }

  get repeats() {
    return this.props.weekdays.length > 0;
  }

  isOwnedBy(userId: string) {
    return this.props.userId.toString() === userId;
  }

  /** Se a tarefa aparece no dia: a de um dia só, no dia dela; a que repete, nos dias da semana a partir do início. */
  occursOn(day: Date) {
    if (!this.repeats) return this.props.date.getTime() === day.getTime();
    return day.getTime() >= this.props.date.getTime() && this.props.weekdays.includes(day.getUTCDay());
  }

  update(data: TaskData) {
    Object.assign(this.props, data);
    // Quem passa a repetir é marcado dia a dia
    if (this.repeats) this.props.completedAt = null;
    this.touch();
  }

  /** Marca ou desmarca como feita (só a que não repete). */
  setCompleted(done: boolean, now = new Date()) {
    this.props.completedAt = done ? (this.props.completedAt ?? now) : null;
    this.touch();
  }

  private touch() {
    this.props.updatedAt = new Date();
  }

  static create(props: Optional<TaskProps, 'createdAt' | 'updatedAt' | 'completedAt'>, id?: UniqueEntityID) {
    return new Task(
      {
        ...props,
        completedAt: props.completedAt ?? null,
        createdAt: props.createdAt ?? new Date(),
        updatedAt: props.updatedAt ?? null,
      },
      id,
    );
  }
}
