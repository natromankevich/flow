import { fromJsDate, type LocalDate } from '@/domain/dates';
import { type Clock, type IdGenerator } from '@/application/ports';

export class SystemClock implements Clock {
  today(): LocalDate {
    return fromJsDate(new Date());
  }

  nowMs(): number {
    return Date.now();
  }
}

const ID_LENGTH = 8;

export class RandomIdGenerator implements IdGenerator {
  next(): string {
    const random = Math.random().toString(36).slice(2, 2 + ID_LENGTH);
    return (random + Date.now().toString(36)).slice(0, ID_LENGTH + 4);
  }
}
