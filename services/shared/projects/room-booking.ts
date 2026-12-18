import { localized as l } from '../i18n/locale';
import type { ProjectScenario } from './types';

const time = `/** Times are minutes since midnight. */
export const at = (clock: string): number => {
  const [hours, minutes] = clock.split(':').map(Number);
  return hours * 60 + minutes;
};

export interface Booking {
  room: string;
  start: number;
  end: number;
}
`;

export const roomBooking: ProjectScenario = {
  id: 'room-booking',
  title: l('Reserva de salas', 'Meeting room booking'),
  company: 'Ateliê Coworking',
  summary: l('Duas reservas caíram no mesmo horário. Corrija o conflito e mostre os horários livres.', 'Two bookings landed on the same time. Fix the conflict check and show free slots.'),
  difficulty: 'Medium',
  minutes: { orientation: 5, fix: 15, extend: 15, twist: 10, debrief: 5 },
  tickets: {
    fix: l(
      '**Reclamação.** Uma reunião 10:00–12:00 foi aceita com outra 10:30–11:00 já marcada na mesma sala. Reservas encostadas (uma termina quando a outra começa) devem continuar permitidas.',
      '**Complaint.** A 10:00–12:00 meeting was accepted while 10:30–11:00 was already booked in the same room. Back-to-back bookings (one ends as the next starts) must stay allowed.',
    ),
    extend: l(
      '**Pedido.** Crie `freeSlots(room)`: os intervalos livres entre 08:00 e 18:00, como `{ start, end }`, em ordem.',
      '**Request.** Add `freeSlots(room)`: the free intervals between 08:00 and 18:00 as `{ start, end }`, in order.',
    ),
    twist: l(
      '**Mudança.** A limpeza precisa de 15 minutos entre reservas da mesma sala: novas reservas e horários livres devem respeitar o intervalo.',
      '**Change.** Cleaning needs 15 minutes between bookings of a room: new bookings and free slots must respect the gap.',
    ),
  },
  files: {
    'README.md': `# Ateliê Coworking · room booking

- \`src/booking.ts\`: the calendar
- \`src/time.ts\`: times are minutes since midnight
`,
    'src/time.ts': time,
    'src/booking.ts': `import type { Booking } from './time';

export class Calendar {
  private readonly bookings: Booking[] = [];

  book(booking: Booking): boolean {
    const clash = this.bookings.some((other) =>
      other.room === booking.room && booking.start >= other.start && booking.start < other.end);
    if (clash || booking.end <= booking.start) return false;
    this.bookings.push(booking);
    return true;
  }

  list(room: string): Booking[] {
    return this.bookings.filter((booking) => booking.room === room);
  }
}
`,
    'tests/booking.test.ts': `import { Calendar } from '../src/booking';
import { at } from '../src/time';

const room = (start: string, end: string, name = 'ipe') => ({ room: name, start: at(start), end: at(end) });

test('rejects a booking that covers an existing one', () => {
  const calendar = new Calendar();
  calendar.book(room('10:30', '11:00'));
  expect(calendar.book(room('10:00', '12:00'))).toBe(false);
});

test('rejects a booking that starts inside another', () => {
  const calendar = new Calendar();
  calendar.book(room('10:00', '11:00'));
  expect(calendar.book(room('10:30', '11:30'))).toBe(false);
});

test('allows the same time in another room', () => {
  const calendar = new Calendar();
  calendar.book(room('10:00', '11:00'));
  expect(calendar.book(room('10:00', '11:00', 'jacaranda'))).toBe(true);
});

test('rejects an empty booking', () => {
  expect(new Calendar().book(room('11:00', '11:00'))).toBe(false);
});
`,
  },
  added: {
    extend: {
      'tests/extend.test.ts': `import { Calendar } from '../src/booking';
import { at } from '../src/time';

test('a free room is one long slot', () => {
  expect(new Calendar().freeSlots('ipe')).toEqual([{ start: at('08:00'), end: at('18:00') }]);
});

test('slots are what is left between bookings', () => {
  const calendar = new Calendar();
  calendar.book({ room: 'ipe', start: at('14:00'), end: at('15:00') });
  calendar.book({ room: 'ipe', start: at('09:00'), end: at('10:00') });
  const slots = calendar.freeSlots('ipe');
  expect(slots).toHaveLength(3);
  expect(slots[0].start).toBe(at('08:00'));
  expect(slots[2].end).toBe(at('18:00'));
});
`,
    },
    twist: {
      'tests/twist.test.ts': `import { Calendar } from '../src/booking';
import { at } from '../src/time';

test('keeps 15 minutes between bookings', () => {
  const calendar = new Calendar();
  calendar.book({ room: 'ipe', start: at('10:00'), end: at('11:00') });
  expect(calendar.book({ room: 'ipe', start: at('11:00'), end: at('12:00') })).toBe(false);
  expect(calendar.book({ room: 'ipe', start: at('11:15'), end: at('12:00') })).toBe(true);
});
`,
    },
  },
  hiddenTests: {
    'tests/hidden.test.ts': `import { Calendar } from '../src/booking';
import { at } from '../src/time';

const b = (start: string, end: string) => ({ room: 'ipe', start: at(start), end: at(end) });

test('rejects every shape of overlap', () => {
  const calendar = new Calendar();
  calendar.book(b('10:00', '11:00'));
  for (const [start, end] of [['10:00', '11:00'], ['09:30', '10:01'], ['10:59', '12:00'], ['10:15', '10:45'], ['09:00', '12:00']]) {
    expect(calendar.book(b(start, end))).toBe(false);
  }
});
test('the gap applies before an existing booking too', () => {
  const calendar = new Calendar();
  calendar.book(b('10:00', '11:00'));
  expect(calendar.book(b('09:00', '09:50'))).toBe(false);
  expect(calendar.book(b('09:00', '09:45'))).toBe(true);
});
test('free slots respect the gap', () => {
  const calendar = new Calendar();
  calendar.book(b('10:00', '11:00'));
  expect(calendar.freeSlots('ipe')).toEqual([{ start: at('08:00'), end: at('09:45') }, { start: at('11:15'), end: at('18:00') }]);
});
test('no empty slots at the edges of the day', () => {
  const calendar = new Calendar();
  calendar.book(b('08:00', '18:00'));
  expect(calendar.freeSlots('ipe')).toEqual([]);
});
`,
  },
  reference: {
    'src/booking.ts': `import { at, type Booking } from './time';

const GAP = 15;
const OPEN = at('08:00');
const CLOSE = at('18:00');

export class Calendar {
  private readonly bookings: Booking[] = [];

  book(booking: Booking): boolean {
    const clash = this.list(booking.room).some((other) => booking.start < other.end + GAP && other.start < booking.end + GAP);
    if (clash || booking.end <= booking.start) return false;
    this.bookings.push(booking);
    return true;
  }

  list(room: string): Booking[] {
    return this.bookings.filter((booking) => booking.room === room).sort((a, b) => a.start - b.start);
  }

  freeSlots(room: string): { start: number; end: number }[] {
    const slots: { start: number; end: number }[] = [];
    let free = OPEN;
    for (const booking of this.list(room)) {
      if (booking.start - GAP > free) slots.push({ start: free, end: booking.start - GAP });
      free = Math.max(free, booking.end + GAP);
    }
    if (free < CLOSE) slots.push({ start: free, end: CLOSE });
    return slots;
  }
}
`,
  },
  questions: {
    orientation: l('Como você descreveria, em uma condição, quando dois intervalos se sobrepõem?', 'How would you state, in one condition, when two intervals overlap?'),
    fix: l('Por que a condição antiga falhava? Que caso de borda você testou?', 'Why did the old condition fail? Which edge case did you test?'),
    extend: l('Qual a complexidade de `freeSlots`? Vale manter as reservas ordenadas?', 'What is the complexity of `freeSlots`? Is it worth keeping bookings sorted?'),
    twist: l('Onde o intervalo de limpeza deve morar para não se espalhar pelo código?', 'Where should the cleaning gap live so it does not spread across the code?'),
    debrief: l('Se duas pessoas reservarem ao mesmo tempo em servidores diferentes, o que acontece?', 'If two people book at the same moment on different servers, what happens?'),
  },
};
