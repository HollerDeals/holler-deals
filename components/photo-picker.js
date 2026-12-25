'use client';
// Pick, shrink and upload a business photo. Used by owners (Business profile) and admins (business page).
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { photoUrl, shrinkPhoto } from '@/lib/photos';

export function PhotoPicker({ businessId, current, onMessage = () => {} }) {
  const [photo, setPhoto] = useState(current || null);
  const [uploading, setUploading] = useState(false);
  useEffect(() => { setPhoto(current || null); }, [current]);

  async function pick(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !businessId) return;
    onMessage(null); setUploading(true);
    try {
      const { blob, ext, type } = await shrinkPhoto(file);
      const path = `${businessId}/main-${Date.now().toString(36)}.${ext}`;
      const up = await supabase.storage.from('business-photos').upload(path, blob, { contentType: type, upsert: false });
      if (up.error) throw up.error;
      const { error } = await supabase.from('businesses').update({ photo_path: path }).eq('id', businessId);
      if (error) throw error;
      if (photo) supabase.storage.from('business-photos').remove([photo]);
      setPhoto(path);
      onMessage({ type: 'success', text: 'Photo saved. It now shows on every deal.' });
    } catch (err) {
      onMessage({ type: 'error', text: err.message || 'That photo couldn’t be uploaded. Try another.' });
    }
    setUploading(false);
  }

  async function remove() {
    if (!photo) return;
    const { error } = await supabase.from('businesses').update({ photo_path: null }).eq('id', businessId);
    if (error) { onMessage({ type: 'error', text: error.message }); return; }
    supabase.storage.from('business-photos').remove([photo]);
    setPhoto(null);
  }

  return (
    <section className="card photo-card">
      <div className="photo-frame" style={photo ? { backgroundImage: `url(${photoUrl(photo)})` } : undefined}>
        {!photo ? <span>No photo yet</span> : null}
      </div>
      <div className="photo-copy">
        <b>Photo</b>
        <span>Shows on every deal. A bright, wide photo of the fun part (the track, the plate, the stage) works best.</span>
        <div className="photo-acts">
          <label className={`btn btn-orange btn-sm ${uploading ? 'disabled' : ''}`}>
            {uploading ? 'Uploading…' : photo ? 'Change photo' : 'Add a photo'}
            <input type="file" accept="image/*" onChange={pick} disabled={uploading} hidden />
          </label>
          {photo ? <button type="button" className="btn btn-ghost btn-sm" onClick={remove}>Remove</button> : null}
        </div>
      </div>
    </section>
  );
}
