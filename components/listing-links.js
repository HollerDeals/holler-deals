'use client';
// Admin: which directory listings belong to this business. More than one = several locations.
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

export function ListingLinks({ businessId, toast }) {
  const [linked, setLinked] = useState([]);
  const [all, setAll] = useState(null);
  const [q, setQ] = useState('');

  const load = useCallback(async () => {
    const { data } = await supabase.from('directory').select('id,slug,name,town,address,business_id').eq('business_id', businessId).order('name');
    setLinked(data || []);
  }, [businessId]);
  useEffect(() => { load(); }, [load]);

  async function search(v) {
    setQ(v);
    if (all === null) {
      const { data } = await supabase.from('directory').select('id,slug,name,town,address,business_id').is('business_id', null).eq('is_active', true).order('name').limit(1000);
      setAll(data || []);
    }
  }
  const matches = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (t.length < 2 || !all) return [];
    return all.filter((p) => `${p.name} ${p.address || ''} ${p.town}`.toLowerCase().includes(t)).slice(0, 6);
  }, [q, all]);

  async function link(p, on) {
    const { error } = await supabase.from('directory').update({ business_id: on ? businessId : null, updated_at: new Date().toISOString() }).eq('id', p.id);
    if (error) { toast(error.message, 'error'); return; }
    toast(on ? `${p.name} linked` : `${p.name} unlinked`);
    setQ(''); setAll(null); load();
  }

  return (
    <section className="card listing-links">
      <div className="card-head"><h2>Listings and locations</h2></div>
      <p className="sub" style={{ margin: '0 0 8px' }}>Linked listings show this business’s deals on their place page, the map and Near me. Link each location they have.</p>
      {linked.length ? (
        <ul>
          {linked.map((p) => (
            <li key={p.id}>
              <span><b>{p.name}</b><small>{p.address || p.town}</small></span>
              <Link className="link-sm" href={`/places/${p.slug}`} target="_blank">View</Link>
              <button type="button" className="link-sm ll-un" onClick={() => link(p, false)}>Unlink</button>
            </li>
          ))}
        </ul>
      ) : <p className="ll-none">Not linked to a listing yet.</p>}
      <input className="ll-search" placeholder="Find a listing to link…" value={q} onChange={(e) => search(e.target.value)} />
      {matches.length ? (
        <ul className="ll-matches">
          {matches.map((p) => (
            <li key={p.id}><span><b>{p.name}</b><small>{p.address || ''}{p.town ? ` · ${p.town}` : ''}</small></span><button type="button" className="btn btn-green btn-sm" onClick={() => link(p, true)}>Link</button></li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
