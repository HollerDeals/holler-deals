'use client';
// Admin view of one business's results report, to print or send as their monthly results letter.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { AdminPage } from '@/components/admin';
import { ResultsReport } from '@/components/results';

export default function AdminResultsPage() {
  const { id } = useParams();
  return <AdminPage title="Results report" sub="Print it or save as PDF to send the owner">{() => <Inner id={id} />}</AdminPage>;
}

function Inner({ id }) {
  const [b, setB] = useState(null);
  useEffect(() => { supabase.from('businesses').select('id,name,created_at').eq('id', id).single().then(({ data }) => setB(data)); }, [id]);
  if (!b) return <div className="skeleton-block" />;
  return (
    <>
      <Link href={`/admin/businesses/${id}`} className="back-link no-print">← {b.name}</Link>
      <ResultsReport business={b} />
    </>
  );
}
