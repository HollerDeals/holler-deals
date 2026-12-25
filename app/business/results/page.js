'use client';
// The owner's results report: what Holler brought this business, ready to print.
import { BizShell, Loading, useAccount } from '@/components/biz';
import { ResultsReport } from '@/components/results';

export default function ResultsPage() {
  const acct = useAccount();
  if (acct.loading || !acct.business) return <BizShell><Loading /></BizShell>;
  return (
    <BizShell business={acct.business}>
      <div className="page-head no-print">
        <div><div className="eyebrow">What Holler brought you</div><h1>Your results</h1></div>
      </div>
      <ResultsReport business={acct.business} />
    </BizShell>
  );
}
