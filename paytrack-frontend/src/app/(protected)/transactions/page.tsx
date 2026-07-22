'use client';

import { useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { formatMoney } from '@/lib/money';

interface TransactionRow {
  id: string;
  type: 'transfer' | 'deposit';
  amount: number;
  status: string;
  direction: 'sent' | 'received' | 'deposit';
  counterparty: string | null;
  createdAt: string;
}

interface TransactionsResponse {
  data: TransactionRow[];
  page: number;
  totalPages: number;
}

const STATUS_STYLES: Record<string, string> = {
  success: 'bg-emerald-100 text-emerald-700',
  flagged: 'bg-amber-100 text-amber-700',
  failed: 'bg-red-100 text-red-700',
  pending: 'bg-slate-100 text-slate-700',
};

export default function TransactionsPage() {
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<TransactionsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams({ page: String(page), limit: '10' });
    if (type) params.set('type', type);
    if (status) params.set('status', status);

    api
      .get<TransactionsResponse>(`/transactions?${params.toString()}`)
      .then(setResult)
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load history'));
  }, [type, status, page]);

  return (
    <div>
      <h1 className="text-2xl font-semibold text-slate-900">Transaction history</h1>

      <div className="mt-4 flex gap-3">
        <select
          value={type}
          onChange={(e) => {
            setType(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
        >
          <option value="">All types</option>
          <option value="transfer">Transfer</option>
          <option value="deposit">Deposit</option>
        </select>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
        >
          <option value="">All statuses</option>
          <option value="success">Success</option>
          <option value="flagged">Flagged</option>
          <option value="failed">Failed</option>
          <option value="pending">Pending</option>
        </select>
      </div>

      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

      <div className="mt-4 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
        {result?.data.length === 0 && <p className="px-4 py-6 text-sm text-slate-500">No transactions found.</p>}
        {result?.data.map((tx) => (
          <div key={tx.id} className="flex items-center justify-between px-4 py-3">
            <div>
              <p className="text-sm font-medium text-slate-900">
                {tx.direction === 'sent' && `Sent to ${tx.counterparty}`}
                {tx.direction === 'received' && `Received from ${tx.counterparty}`}
                {tx.direction === 'deposit' && 'Added money'}
              </p>
              <p className="text-xs text-slate-500">{new Date(tx.createdAt).toLocaleString()}</p>
            </div>
            <div className="flex items-center gap-3">
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[tx.status] ?? 'bg-slate-100 text-slate-700'}`}
              >
                {tx.status}
              </span>
              <span
                className={`text-sm font-semibold ${tx.direction === 'sent' ? 'text-slate-900' : 'text-emerald-600'}`}
              >
                {tx.direction === 'sent' ? '-' : '+'}
                {formatMoney(tx.amount)}
              </span>
            </div>
          </div>
        ))}
      </div>

      {result && result.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-sm text-slate-500">
            Page {result.page} of {result.totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(result.totalPages, p + 1))}
            disabled={page >= result.totalPages}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
