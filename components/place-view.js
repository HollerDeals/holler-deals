'use client';
// Counts one view of a place page per visitor per day, so owners can see how many people looked them up.
import { useEffect } from 'react';
import { supabase } from '@/lib/supabase';

export function PlaceView({ slug }) {
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const day = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
        const key = 'holler_place_seen';
        let seen = JSON.parse(localStorage.getItem(key) || '{}');
        if (seen.day !== day) seen = { day, s: [] };
        if (seen.s.includes(slug)) return;
        supabase.rpc('record_place_view', { p_slug: slug }).then(({ error }) => {
          if (error) return;
          seen.s = [...seen.s, slug].slice(-200);
          localStorage.setItem(key, JSON.stringify(seen));
        });
      } catch { /* storage off */ }
    }, 1500);
    return () => clearTimeout(t);
  }, [slug]);
  return null;
}
