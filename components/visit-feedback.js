'use client';
// One tap after the visit: "How was it?" Goes to the business (and Holler) so owners know what works.
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { visitorToken } from '@/lib/util';

export function VisitFeedback({ code, businessName }) {
  const [liked, setLiked] = useState(undefined);
  const [note, setNote] = useState('');
  const [sent, setSent] = useState(false);
  useEffect(() => {
    supabase.rpc('my_feedback', { p_code: code, p_visitor_token: visitorToken() }).then(({ data }) => setLiked(data ?? null));
  }, [code]);
  async function vote(v, withNote) {
    setLiked(v);
    const { error } = await supabase.rpc('leave_feedback', { p_code: code, p_visitor_token: visitorToken(), p_liked: v, p_note: withNote || null });
    if (!error && withNote !== undefined) setSent(true);
  }
  if (liked === undefined) return null;
  return (
    <section className="visit-fb">
      <b>How was {businessName}?</b>
      <div className="vf-btns">
        <button type="button" className={liked === true ? 'on' : ''} onClick={() => vote(true)} aria-pressed={liked === true}>👍 Loved it</button>
        <button type="button" className={liked === false ? 'on' : ''} onClick={() => vote(false)} aria-pressed={liked === false}>👎 Not great</button>
      </div>
      {liked !== null && !sent ? (
        <form className="vf-note" onSubmit={(e) => { e.preventDefault(); vote(liked, note); }}>
          <input value={note} onChange={(e) => setNote(e.target.value.slice(0, 280))} placeholder={liked ? 'Anything they did great? (optional)' : 'What could be better? (optional)'} aria-label="Note for the business" />
          <button type="submit" disabled={!note.trim()}>Send</button>
        </form>
      ) : null}
      {sent ? <small>Thanks! The owner will see it.</small> : liked !== null ? <small>Thanks, that helps local businesses.</small> : null}
    </section>
  );
}
