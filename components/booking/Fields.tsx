import type { BookingOption, BookingScenario, ReservationType } from '@/lib/contracts';
import { partySizes } from '@/lib/booking/options';
import styles from './booking.module.css';

const reservationTypes = ['entry', 'table'] as const;

export function EventField({ options, selected, onChange }: {
  options: BookingOption[]; selected: string; onChange?: (value: string) => void;
}) {
  return <label className={styles.field}>
    <span>Event or date</span>
    <select name="event" required defaultValue={selected} onChange={onChange ? e => onChange(e.target.value) : undefined}>
      {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
    </select>
  </label>;
}

export function PartyField({ selected, onChange }: { selected: number; onChange?: (value: number) => void }) {
  return <label className={styles.field}>
    <span>Party size</span>
    <select name="partySize" required defaultValue={selected} onChange={onChange ? e => onChange(Number(e.target.value)) : undefined}>
      {partySizes.map(size => <option key={size} value={size}>{size} {size === 1 ? 'guest' : 'guests'}</option>)}
    </select>
  </label>;
}

export function TypeField({ selected, onChange, name = 'type' }: {
  selected: ReservationType; onChange?: (value: ReservationType) => void; name?: string;
}) {
  return <fieldset className={styles.types}>
    <legend>Reservation type</legend>
    <div className={styles.typeOptions}>
      {reservationTypes.map(type => <label key={type} className={styles.typeChoice}>
        <input type="radio" name={name} value={type} required defaultChecked={type === selected}
          onChange={onChange ? () => onChange(type) : undefined} />
        <span>{type === 'entry' ? 'Entry' : 'Table'}</span>
      </label>)}
    </div>
  </fieldset>;
}

export function ScenarioField({ selected, onChange }: { selected: BookingScenario; onChange?: (value: BookingScenario) => void }) {
  return <label className={styles.field}>
    <span>Demo scenario</span>
    <select name="scenario" defaultValue={selected} onChange={onChange ? e => onChange(e.target.value as BookingScenario) : undefined}>
      <option value="available">Available</option>
      <option value="retry">Simulate one retry</option>
    </select>
  </label>;
}
