import React, { useState, useMemo } from 'react';
import {
  CreditCard,
  Plus,
  Printer,
  Search,
  Filter
} from 'lucide-react';

export default function AdminBranchFeesPage({
  branchPayments = [],
  setSelectedReceiptForPrint
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const filteredPayments = useMemo(() => {
    return (branchPayments || []).filter((p) => {
      // 1. Status / Mode filter
      if (statusFilter !== 'All') {
        const target = statusFilter.toLowerCase();
        const stat = (p.status || '').toLowerCase();
        const mode = (p.paymentMode || '').toLowerCase();
        if (target === 'paid' && !stat.includes('paid') && !stat.includes('success') && !stat.includes('approved')) return false;
        if (target === 'pending' && !stat.includes('pending') && !stat.includes('due')) return false;
        if (target === 'cash' && !mode.includes('cash')) return false;
        if (target === 'online' && !mode.includes('online') && !mode.includes('upi') && !mode.includes('card') && !mode.includes('net')) return false;
      }

      // 2. Search query
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase().trim();
        const name = (p.payerName || '').toLowerCase();
        const receipt = (p.receiptNo || p.id || '').toLowerCase();
        const program = (p.program || '').toLowerCase();
        const mode = (p.paymentMode || '').toLowerCase();
        const amount = String(p.amount || '').toLowerCase();
        return name.includes(term) || receipt.includes(term) || program.includes(term) || mode.includes(term) || amount.includes(term);
      }

      return true;
    });
  }, [branchPayments, searchTerm, statusFilter]);

  const totalFilteredAmount = useMemo(() => {
    return filteredPayments.reduce((sum, p) => {
      const num = Number(p.amountNum) || parseInt(String(p.amount || '0').replace(/\D/g, ''), 10) || 0;
      return sum + num;
    }, 0);
  }, [filteredPayments]);

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      {/* Header & Filter Controls */}
      <div className="bg-white p-3.5 sm:p-4.5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-black text-slate-950 flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-emerald-600" />
            <span>Branch Fees & Payment Records</span>
            <span className="text-[10px] font-bold text-slate-500 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-full">
              {filteredPayments.length} of {branchPayments.length}
            </span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Monitor incoming fees, student receipts, and payment transactions recorded in this branch.
          </p>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Search */}
          <div className="relative flex-1 sm:w-48 min-w-[160px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search candidate, receipt..."
              className="w-full pl-8 pr-2.5 py-1.5 text-xs border border-slate-200 rounded-lg focus:border-sky-500 focus:ring-1 focus:ring-sky-100 outline-none bg-slate-50/50 hover:bg-white focus:bg-white transition"
            />
          </div>

          {/* Status / Mode Filter */}
          <div className="flex items-center gap-1.5 shrink-0">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg font-bold outline-none cursor-pointer hover:border-slate-400 transition"
            >
              <option value="All">All Transactions</option>
              <option value="Paid">Paid / Approved</option>
              <option value="Pending">Pending</option>
              <option value="Cash">Cash Payments</option>
              <option value="Online">Online / UPI</option>
            </select>
          </div>

          {/* Filtered Total Badge */}
          <div className="px-3 py-1 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-xs font-black">
            ₹{totalFilteredAmount.toLocaleString('en-IN')}
          </div>
        </div>
      </div>

      {/* Branch Payments Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div 
          className="overflow-x-auto no-scrollbar admin-table-container"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          <table className="w-full text-left text-xs">
            <thead className="bg-[#081d3d] text-white uppercase text-[10px] tracking-wider font-black">
              <tr>
                <th className="py-3 px-4">Receipt / Date</th>
                <th className="py-3 px-3">Student Name</th>
                <th className="py-3 px-3">Course / Purpose</th>
                <th className="py-3 px-3">Amount</th>
                <th className="py-3 px-3">Mode</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {filteredPayments.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-xs text-slate-400 font-semibold">
                    No payment records found matching your filter criteria.
                  </td>
                </tr>
              ) : (
                filteredPayments.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50 transition">
                    <td className="py-3 px-4">
                      <div className="font-mono font-bold text-slate-800">{p.receiptNo || p.id}</div>
                      <div className="text-[10px] text-slate-400">{p.date}</div>
                    </td>

                    <td className="py-3 px-3 font-extrabold text-slate-900 capitalize">
                      {p.payerName}
                    </td>

                    <td className="py-3 px-3 text-slate-700">
                      {p.program}
                    </td>

                    <td className="py-3 px-3 font-black text-slate-900">
                      {p.amount}
                    </td>

                    <td className="py-3 px-3 text-slate-700">
                      {p.paymentMode}
                    </td>

                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-sky-100 text-sky-900">
                        {p.status}
                      </span>
                    </td>

                    <td className="py-3 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedReceiptForPrint(p)}
                        className="px-2.5 py-1 text-slate-700 hover:text-sky-700 hover:bg-sky-50 rounded text-xs font-bold transition flex items-center gap-1 ml-auto"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Receipt</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
