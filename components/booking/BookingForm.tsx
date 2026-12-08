import { randomUUID } from 'node:crypto';
import { getBookingOptions, type BookingProps } from '@/lib/booking/options';
import { EventField, PartyField, ScenarioField, TypeField } from './Fields';
import styles from './booking.module.css';

export function BookingForm(props: BookingProps) {
  const { choices, selected, selectedType } = getBookingOptions(props);
  return <section className={styles.formPanel} aria-labelledby="booking-form-title" id="reservation-form">
    <header className={styles.formHeader}>
      <h2 className={styles.title} id="booking-form-title">Reservation form</h2>
      <p>Choose your demo details and submit in one step.</p>
    </header>
    <form key={`${selected.value}:${selectedType}`} method="post" action="/api/booking" className={styles.form}>
      <input type="hidden" name="requestId" value={randomUUID()} />
      <EventField options={choices} selected={selected.value} />
      <div className={styles.formRow}><PartyField selected={2} /><TypeField selected={selectedType} /></div>
      <ScenarioField selected="available" />
      <button type="submit" className={styles.primary}>Submit demo request <span aria-hidden="true">↗</span></button>
    </form>
  </section>;
}
