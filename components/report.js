'use client';
// "Closed or wrong info?" link for directory listings. Visitors pick what's wrong;
// the report lands in Admin → Directory → To check.
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { supabase } from '@/lib/supabase';

const REASONS = [
  ['closed', 'It’s permanently closed'],
  ['address', 'Wrong address or it moved'],
  ['website', 'Website is wrong or broken'],
  ['other', 'Something else'],
];

export function ReportLink({ place }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [state, setState] = useState('idle'); // idle | sending | sent | error

  useEffect(() => {
    if (!open) return undefined;
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [open]);

  const close = () => { setOpen(false); setTimeout(() => { setReason(''); setNote(''); setState('idle'); }, 200); };
  async function send(e) {
    e.preventDefault();
    if (!reason) return;
    setState('sending');
    const { error } = await supabase.from('directory_reports').insert({ directory_id: place.id, reason, note: note.trim().slice(0, 500) || null });
    setState(error ? 'error' : 'sent');
  }

  return (
    <>
      <button type="button" className="rep-link" onClick={() => setOpen(true)}>Closed or wrong info?</button>
      {open ? createPortal(
        <div className="rep-back" role="presentation" onClick={close}>
          <form className="rep-box" role="dialog" aria-modal="true" aria-labelledby="rep-h" onClick={(e) => e.stopPropagation()} onSubmit={send}>
            <button type="button" className="mcard-x" aria-label="Close" onClick={close}>×</button>
            {state === 'sent' ? (
              <div className="rep-done">
                <b id="rep-h">Thanks, that helps!</b>
                <p>We’ll check {place.name} and fix the listing.</p>
                <button type="button" className="btn btn-hot btn-sm" onClick={close}>Done</button>
              </div>
            ) : (
              <>
                <b id="rep-h" className="rep-h">What’s wrong with this listing?</b>
                <span className="rep-sub">{place.name}</span>
                <div className="rep-opts" role="radiogroup" aria-label="What’s wrong">
                  {REASONS.map(([k, l]) => (
                    <label key={k} className={reason === k ? 'on' : ''}>
                      <input type="radio" name="reason" value={k} checked={reason === k} onChange={() => setReason(k)} />{l}
                    </label>
                  ))}
                </div>
                <label className="rep-note">Anything else? <span>(optional)</span>
                  <textarea rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="New address, new name, when it closed…" />
                </label>
                {state === 'error' ? <span className="rep-err">That didn’t send. Please try again.</span> : null}
                <button type="submit" className="btn btn-hot" disabled={!reason || state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Send report'}</button>
              </>
            )}
          </form>
        </div>,
        document.body,
      ) : null}
    </>
  );
}
