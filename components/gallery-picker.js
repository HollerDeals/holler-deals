'use client';
// Up to 6 extra photos for a business, shown as a gallery on its deal pages.
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { photoUrl, shrinkPhoto } from '@/lib/photos';

export function GalleryPicker({ businessId, current, onMessage = () => {} }) {
  const [list, setList] = useState(current || []);
  const [busy, setBusy] = useState(false);
  useEffect(() => { setList(current || []); }, [current]);

  async function save(next) {
    const { error } = await supabase.from('businesses').update({ gallery: next }).eq('id', businessId);
    if (error) throw error;
    setList(next);
  }

  async function add(e) {
    const files = [...(e.target.files || [])].slice(0, 6 - list.length);
    e.target.value = '';
    if (!files.length) return;
    onMessage(null); setBusy(true);
    try {
      const added = [];
      for (const file of files) {
        const { blob, ext, type } = await shrinkPhoto(file, 1400);
        const path = `${businessId}/g-${Date.now().toString(36)}-${added.length}.${ext}`;
        const up = await supabase.storage.from('business-photos').upload(path, blob, { contentType: type, upsert: false });
        if (up.error) throw up.error;
        added.push(path);
      }
      await save([...list, ...added]);
      onMessage({ type: 'success', text: `${added.length === 1 ? 'Photo' : `${added.length} photos`} added to your gallery.` });
    } catch (err) {
      onMessage({ type: 'error', text: err.message || 'Those photos couldn’t be uploaded.' });
    }
    setBusy(false);
  }

  async function remove(path) {
    try {
      await save(list.filter((p) => p !== path));
      supabase.storage.from('business-photos').remove([path]);
    } catch (err) { onMessage({ type: 'error', text: err.message }); }
  }

  return (
    <section className="card gallery-card">
      <div className="gc-head">
        <div><b>Gallery</b><span>Up to 6 more photos. Visitors swipe through them on your deal page.</span></div>
        {list.length < 6 ? (
          <label className={`btn btn-ghost btn-sm ${busy ? 'disabled' : ''}`}>
            {busy ? 'Uploading…' : 'Add photos'}
            <input type="file" accept="image/*" multiple onChange={add} disabled={busy} hidden />
          </label>
        ) : null}
      </div>
      {list.length ? (
        <div className="gc-grid">
          {list.map((p) => (
            <div key={p} className="gc-item" style={{ backgroundImage: `url(${photoUrl(p)})` }}>
              <button type="button" onClick={() => remove(p)} aria-label="Remove this photo">×</button>
            </div>
          ))}
        </div>
      ) : <p className="gc-empty">No gallery photos yet.</p>}
    </section>
  );
}
