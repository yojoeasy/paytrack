'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, ApiError } from '@/lib/api';
import { formatMoney } from '@/lib/money';

interface WalletResponse {
  balance: number;
  currency: string;
}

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

export default function DashboardPage() {
  const [wallet, setWallet] = useState<WalletResponse | null>(null);
  const [recent, setRecent] = useState<TransactionRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [walletData, txData] = await Promise.all([
          api.get<WalletResponse>('/wallets/me'),
          api.get<TransactionsResponse>('/transactions?limit=5'),
        ]);
        setWallet(walletData);
        setRecent(txData.data);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Failed to load dashboard');
      }
    })();
  }, []);

  return (
    <div className="space-y-8">
      <section className="rounded-xl bg-indigo-600 p-8 text-white shadow-sm">
        <p className="text-sm text-indigo-100">Current balance</p>
        <p className="mt-2 text-4xl font-semibold">
          {wallet ? formatMoney(wallet.balance, wallet.currency) : '—'}
        </p>
        <div className="mt-6 flex gap-3">
          <Link
            href="/add-money"
            className="rounded-lg bg-white px-4 py-2 text-sm font-medium text-indigo-600 hover:bg-indigo-50"
          >
            Add money
          </Link>
          <Link
            href="/send-money"
            className="rounded-lg border border-indigo-300 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
          >
            Send money
          </Link>
        </div>
      </section>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Recent activity</h2>
          <Link href="/transactions" className="text-sm font-medium text-indigo-600 hover:underline">
            View all
          </Link>
        </div>
        <div className="mt-3 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {recent.length === 0 && <p className="px-4 py-6 text-sm text-slate-500">No transactions yet.</p>}
          {recent.map((tx) => (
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
      </section>
    </div>
  );
}
