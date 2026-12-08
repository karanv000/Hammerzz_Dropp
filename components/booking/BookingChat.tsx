'use client';

import { useEffect, useRef, useState } from 'react';
import type { BookingResult, BookingScenario, BookingSelection, ReservationType } from '@/lib/contracts';
import { getBookingOptions, type BookingProps } from '@/lib/booking/options';
import { EventField, PartyField, ScenarioField, TypeField } from './Fields';
import styles from './booking.module.css';

const prompts = [
  'Which night are you planning for?',
  'How many guests are joining?',
  'Entry or a table for your group?',
  'Shall I submit these demo details?',
];

function readReply(data: unknown): BookingResult {
  if (!data || typeof data !== 'object' || !('status' in data) || !('message' in data) || typeof data.message !== 'string') {
    throw new Error('Unexpected sandbox response');
  }
  if (data.status === 'accepted' && 'reference' in data && typeof data.reference === 'string') {
    return { status: 'accepted', message: data.message, reference: data.reference };
  }
  if (data.status === 'invalid' || data.status === 'retry' || data.status === 'conflict') {
    return { status: data.status, message: data.message };
  }
  throw new Error('Unexpected sandbox response');
}

function Conversation({ choices, selected, selectedType }: ReturnType<typeof getBookingOptions>) {
  const [step, setStep] = useState(0);
  const [event, setEvent] = useState(selected.value);
  const [partySize, setPartySize] = useState(2);
  const [type, setType] = useState<ReservationType>(selectedType);
  const [scenario, setScenario] = useState<BookingScenario>('available');
  const [reply, setReply] = useState<BookingResult>();
  const [pending, setPending] = useState(false);
  const requestId = useRef('');
  const inFlight = useRef(false);
  const interacted = useRef(false);
  const focusTarget = useRef<HTMLHeadingElement>(null);
  const accepted = reply?.status === 'accepted';
  const selectedLabel = choices.find(option => option.value === event)?.label;
  const responseRows = [
    ['Event or date', selectedLabel],
    ['Party size', partySize + (partySize === 1 ? ' guest' : ' guests')],
    ['Reservation type', type === 'entry' ? 'Entry' : 'Table'],
  ];

  useEffect(() => {
    if (interacted.current) focusTarget.current?.focus();
  }, [step, reply]);

  function move(next: number) {
    interacted.current = true;
    setReply(undefined);
    setStep(next);
  }

  function edit<T,>(setter: (value: T) => void, value: T) {
    requestId.current = '';
    setReply(undefined);
    setter(value);
  }

  function reset() {
    requestId.current = '';
    setEvent(selected.value);
    setPartySize(2);
    setType(selectedType);
    setScenario('available');
    move(0);
  }

  async function submit() {
    if (inFlight.current || accepted) return;
    inFlight.current = true;
    interacted.current = true;
    setPending(true);
    try {
      if (!requestId.current) {
        const bytes = crypto.getRandomValues(new Uint8Array(16));
        requestId.current = Array.from(bytes, value => value.toString(16).padStart(2, '0')).join('');
      }
      const selection: BookingSelection = { event, partySize, type, scenario, requestId: requestId.current };
      const response = await fetch('/api/booking', {
        method: 'POST', credentials: 'same-origin', cache: 'no-store', redirect: 'error',
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(selection),
        signal: AbortSignal.timeout(15000),
      });
      setReply(readReply(await response.json()));
    } catch {
      setReply({ status: 'retry', message: 'The sandbox response could not be read. Retry with the same details.' });
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  }

  return <section className={styles.chatPanel} data-booking-chat aria-labelledby="booking-chat-title">
    <noscript><style>{'[data-booking-chat]{display:none!important}'}</style></noscript>
    <header className={styles.chatHeader}>
      <div className={styles.avatar} aria-hidden="true"><i /><i /><i /><i /></div>
      <h2 className={styles.title} id="booking-chat-title">Booking assistant</h2>
    </header>
    <div className={styles.chatBody}>
      <div className={styles.progress}>
        <span>{accepted ? 'Complete' : `Step ${step + 1} of 4`}</span>
        <div className={styles.track} aria-hidden="true">
          {prompts.map((prompt, index) => <i key={prompt} data-filled={index <= step} />)}
        </div>
      </div>
      <div className={styles.bubble}>
        <h3 tabIndex={-1} ref={focusTarget} className={styles.prompt}>
          {accepted ? 'Sandbox request accepted' : reply ? 'Your request needs attention' : prompts[step]}
        </h3>
        {reply && <p>{accepted ? 'Your demo reference is ' : reply.message}
          {reply.status === 'accepted' && <strong>{reply.reference}</strong>}</p>}
      </div>
      {step > 0 && <dl className={styles.summary}>
        {responseRows.slice(0, step).map(([label, value]) =>
          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>}
      {accepted ? <button type="button" onClick={reset} className={styles.secondary}>Start another demo</button> :
        <fieldset className={styles.controls} disabled={pending}>
          <legend className={styles.srOnly}>Your response</legend>
          {step === 0 && <EventField options={choices} selected={event} onChange={value => edit(setEvent, value)} />}
          {step === 1 && <PartyField selected={partySize} onChange={value => edit(setPartySize, value)} />}
          {step === 2 && <TypeField name="chat-type" selected={type} onChange={value => edit(setType, value)} />}
          {step === 3 && <ScenarioField selected={scenario} onChange={value => edit(setScenario, value)} />}
          <div className={styles.actions}>
            {step > 0 && <button type="button" className={styles.secondary} onClick={() => move(step - 1)}>Back</button>}
            {step < 3
              ? <button type="button" className={styles.primary} onClick={() => move(step + 1)}>Continue <span aria-hidden="true">→</span></button>
              : reply?.status === 'conflict'
                ? <button type="button" className={styles.primary} onClick={reset}>Start a new demo</button>
                : <button type="button" className={styles.primary} onClick={submit} disabled={pending}>
                  {pending ? 'Submitting…' : reply?.status === 'retry' ? 'Retry demo request' : 'Submit demo request'}
                  <span aria-hidden="true">↗</span></button>}
          </div>
        </fieldset>}
      <span role="status" className={styles.srOnly}>{pending ? 'Submitting your demo request.' : ''}</span>
    </div>
  </section>;
}

export function BookingChat(props: BookingProps) {
  const config = getBookingOptions(props);
  return <Conversation key={`${config.selected.value}:${config.selectedType}`} {...config} />;
}
