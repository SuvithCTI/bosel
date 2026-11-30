import React, { useMemo, useState, useEffect, useRef } from 'react';
import { deletePayment } from '../../data/paymentsData';
import { getAllDistrictBranches } from '../../data/districtsData';
import { printReceiptSheets } from '../../components/admin/BselReceipt'; // adjust path if BselReceipt.jsx lives elsewhere
import {
  CreditCard,
  Plus,
  Printer,
  Trash2,
  CheckSquare,
  Search
} from 'lucide-react';

const RECEIPTS_PER_SHEET = 3;

const getPaymentSelectionKey = (payment) => JSON.stringify(payment);

export default function AdminPaymentsPage({
  filteredPayments,
  paymentSectorFilter,
  setPaymentSectorFilter,
  paymentBranchFilter,
  setPaymentBranchFilter,
  setShowAddPaymentModal,
  setSelectedReceiptForPrint,
  handleVerifyPayment,
  setPaymentsList,
  showToast
}) {
  const allBranches = useMemo(() => getAllDistrictBranches(), []);
  const [searchQuery, setSearchQuery] = useState('');

  // Search-filtered dataset
  const displayedPayments = useMemo(() => {
    if (!searchQuery.trim()) return filteredPayments;
    const q = searchQuery.toLowerCase().trim();
    return filteredPayments.filter((p) =>
      (p.payerName && p.payerName.toLowerCase().includes(q)) ||
      (p.receiptNo && p.receiptNo.toLowerCase().includes(q)) ||
      (p.id && String(p.id).toLowerCase().includes(q)) ||
      (p.program && p.program.toLowerCase().includes(q)) ||
      (p.paymentMode && p.paymentMode.toLowerCase().includes(q)) ||
      (p.branch && p.branch.toLowerCase().includes(q)) ||
      (p.sector && p.sector.toLowerCase().includes(q)) ||
      (p.amount && String(p.amount).includes(q))
    );
  }, [filteredPayments, searchQuery]);

  // ---- selection mode (checkboxes hidden until "Select Records" is clicked) ----
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const selectAllRef = useRef(null);

  // only payments that are currently visible can be printed (keeps table order)
  const selectedPayments = useMemo(
    () => displayedPayments.filter((payment) =>
      selectedIds.includes(getPaymentSelectionKey(payment))
    ),
    [displayedPayments, selectedIds]
  );

  const allSelected =
    displayedPayments.length > 0 &&
    selectedPayments.length === displayedPayments.length;
  const someSelected = selectedPayments.length > 0 && !allSelected;

  // "-" state on the header checkbox when only some rows are ticked
  useEffect(() => {
    if (selectAllRef.current) selectAllRef.current.indeterminate = someSelected;
  }, [someSelected]);

  const toggleOne = (id) =>
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );

  const toggleAll = () =>
    setSelectedIds(
      allSelected
        ? []
        : displayedPayments.map(getPaymentSelectionKey)
    );

  const exitSelection = () => {
    setIsSelectionMode(false);
    setSelectedIds([]);
  };

  const sheetCount = Math.ceil(selectedPayments.length / RECEIPTS_PER_SHEET);

  const handlePrintSelected = () => {
    if (!selectedPayments.length) {
      showToast && showToast('Select at least one payment to print.');
      return;
    }
    // 1-3 -> sheet 1, 4-6 -> sheet 2, ...
    printReceiptSheets(selectedPayments);
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      {/* Header */}
      <div className="bg-white p-4.5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-black text-slate-950 flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-emerald-600" />
            <span>Central Payment Sectors & Financial Management</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Complete ledger tracking Course Fee, Event Fee, and Franchise Fee payments as offered across the B★SEL website.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!isSelectionMode && (
            <button
              type="button"
              onClick={() => setIsSelectionMode(true)}
              className="px-2.5 py-1 sm:px-3 sm:py-1.5 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 rounded-lg text-xs font-bold transition flex items-center gap-1.5 shadow-xs cursor-pointer active:scale-95"
            >
              <CheckSquare className="w-3.5 h-3.5 text-sky-600 shrink-0" />
              <span>Select Records</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowAddPaymentModal(true)}
            className="px-2.5 py-1 sm:px-3 sm:py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-black transition flex items-center gap-1.5 shadow-xs cursor-pointer active:scale-95"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span>Record Payment / Receipt</span>
          </button>
        </div>
      </div>

      {/* Financial Sector Overview Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-[10px] font-bold text-slate-400 uppercase">Sector 1</div>
          <div className="text-xs font-black text-sky-900 mt-0.5">Entry & Monthly Fee</div>
          <div className="text-xl font-black text-slate-950 mt-1">
            ₹{filteredPayments
              .filter(p => {
                const s = (p.sector || '').toLowerCase();
                return s.includes('entry') || s.includes('monthly') || s.includes('course') || s.includes('tuition');
              })
              .reduce((acc, p) => acc + (p.amountNum || parseInt(String(p.amount || 0).replace(/\D/g, ''), 10) || 0), 0)
              .toLocaleString('en-IN')}
          </div>
          <span className="text-[10px] text-slate-500">Admissions & monthly tuition</span>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-[10px] font-bold text-slate-400 uppercase">Sector 2</div>
          <div className="text-xs font-black text-amber-900 mt-0.5">Exam & Book Fee</div>
          <div className="text-xl font-black text-slate-950 mt-1">
            ₹{filteredPayments
              .filter(p => {
                const s = (p.sector || '').toLowerCase();
                return s.includes('exam') || s.includes('book') || s.includes('toolkit') || s.includes('courseware');
              })
              .reduce((acc, p) => acc + (p.amountNum || parseInt(String(p.amount || 0).replace(/\D/g, ''), 10) || 0), 0)
              .toLocaleString('en-IN')}
          </div>
          <span className="text-[10px] text-slate-500">Examinations & workbooks</span>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-[10px] font-bold text-slate-400 uppercase">Sector 3</div>
          <div className="text-xs font-black text-purple-900 mt-0.5">Event Fee</div>
          <div className="text-xl font-black text-slate-950 mt-1">
            ₹{filteredPayments
              .filter(p => {
                const s = (p.sector || '').toLowerCase();
                return s.includes('event') || s.includes('competition');
              })
              .reduce((acc, p) => acc + (p.amountNum || parseInt(String(p.amount || 0).replace(/\D/g, ''), 10) || 0), 0)
              .toLocaleString('en-IN')}
          </div>
          <span className="text-[10px] text-slate-500">State competitions & events</span>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-[10px] font-bold text-slate-400 uppercase">Sector 4</div>
          <div className="text-xs font-black text-emerald-900 mt-0.5">Franchise Fee</div>
          <div className="text-xl font-black text-slate-950 mt-1">
            ₹{filteredPayments
              .filter(p => (p.sector || '').toLowerCase().includes('franchise'))
              .reduce((acc, p) => acc + (p.amountNum || parseInt(String(p.amount || 0).replace(/\D/g, ''), 10) || 0), 0)
              .toLocaleString('en-IN')}
          </div>
          <span className="text-[10px] text-slate-500">Academy affiliations & licenses</span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-3 sm:p-3.5 rounded-xl border border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full lg:w-auto">
          {/* Search Input */}
          <div className="relative flex-1 sm:w-52 min-w-[170px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search candidate, receipt..."
              className="w-full pl-8 pr-2.5 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-bold bg-white text-slate-800 shadow-2xs focus:border-sky-500 focus:ring-1 focus:ring-sky-100 transition"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <span className="text-xs font-bold text-slate-500 shrink-0 w-20 sm:w-auto">Fee Sector:</span>
            <select
              value={paymentSectorFilter}
              onChange={(e) => setPaymentSectorFilter(e.target.value)}
              className="flex-1 sm:flex-initial px-2.5 py-1.5 sm:py-1 text-xs border border-slate-300 rounded-lg outline-none font-bold bg-white text-slate-800 shadow-2xs"
            >
              <option value="All">All Sectors</option>
              <option value="Course Entry Fee">Course Entry Fee</option>
              <option value="Monthly Fee">Monthly Fee</option>
              <option value="Exam Fee">Exam Fee</option>
              <option value="Event Fee">Event Fee</option>
              <option value="Book Fee">Book Fee</option>
              <option value="Franchise Fee">Franchise Fee</option>
              <option value="Others">Others</option>
            </select>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <span className="text-xs font-bold text-slate-500 shrink-0 w-20 sm:hidden">Branch:</span>
            <select
              value={paymentBranchFilter}
              onChange={(e) => setPaymentBranchFilter(e.target.value)}
              className="flex-1 sm:flex-initial px-2.5 py-1.5 sm:py-1 text-xs border border-slate-300 rounded-lg outline-none font-bold bg-white text-slate-800 shadow-2xs"
            >
              <option value="All">All Branches</option>
              {allBranches.map((b) => (
                <option key={b.value} value={b.value}>
                  {b.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between sm:justify-end gap-2 sm:gap-3 w-full lg:w-auto pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100">
          <div className="text-xs font-black text-emerald-800 flex items-center justify-between sm:block">
            <span>Filtered Total: ₹{displayedPayments.reduce((acc, p) => acc + (p.amountNum || parseInt(String(p.amount || 0).replace(/\D/g, ''), 10) || 0), 0).toLocaleString('en-IN')}</span>
          </div>

          {/* Bulk print controls: only in selection mode */}
          {isSelectionMode && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-bold text-slate-600">
                {selectedPayments.length} selected
                {selectedPayments.length > 0 && (
                  <> &middot; {sheetCount} A4 sheet{sheetCount > 1 ? 's' : ''}</>
                )}
              </span>

              {selectedPayments.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="px-2 py-1 text-xs font-bold text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition cursor-pointer"
                >
                  Clear
                </button>
              )}

              <button
                type="button"
                onClick={handlePrintSelected}
                disabled={selectedPayments.length === 0}
                className="px-3.5 py-1.5 bg-[#081d3d] hover:bg-[#172b4d] disabled:bg-slate-300 disabled:cursor-not-allowed text-white rounded-lg text-xs font-black transition flex items-center gap-1.5 cursor-pointer"
                title="Print selected receipts (1 copy per selected receipt)"
              >
                <Printer className="w-4 h-4" />
                <span>Print Selected ({selectedPayments.length} Receipt{selectedPayments.length === 1 ? '' : 's'})</span>
              </button>

              <button
                type="button"
                onClick={exitSelection}
                className="px-3 py-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition cursor-pointer"
              >
                Exit Selection
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Payment Transactions Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div 
          className="w-full overflow-x-auto no-scrollbar admin-table-container"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          <table className="w-full min-w-[850px] text-left text-xs">
            <thead className="bg-[#081d3d] text-white uppercase text-[10px] tracking-wider font-black">
              <tr>
                {isSelectionMode && (
                  <th className="py-3 pl-4 pr-1 w-8">
                    <input
                      ref={selectAllRef}
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleAll}
                      disabled={displayedPayments.length === 0}
                      className="w-4 h-4 accent-emerald-500 cursor-pointer"
                      title="Select all"
                      aria-label="Select all payments"
                    />
                  </th>
                )}
                <th className="py-3 px-3">Payer Name</th>
                <th className="py-3 px-3">Branch</th>
                <th className="py-3 px-3">Payment Sector</th>
                <th className="py-3 px-3">Amount</th>
                <th className="py-3 px-3">Payment Mode</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 font-medium">
              {displayedPayments.length === 0 ? (
                <tr>
                  <td colSpan={isSelectionMode ? 7 : 6} className="py-10 text-center text-xs text-slate-400 font-semibold">
                    No payment records found matching your filter criteria.
                  </td>
                </tr>
              ) : (
                displayedPayments.map((payment) => {
                  const paymentKey = getPaymentSelectionKey(payment);
                  const isSelected = selectedIds.includes(paymentKey);

                return (
                  <tr
                    key={paymentKey}
                    className={`transition ${isSelected ? 'bg-emerald-50/60' : 'hover:bg-slate-50'}`}
                  >
                    {isSelectionMode && (
                      <td className="py-3 pl-4 pr-1">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleOne(paymentKey)}
                          className="w-4 h-4 accent-emerald-600 cursor-pointer"
                          aria-label={`Select ${payment.payerName || payment.payer_name || payment.receiptNo || payment.receipt_no || 'payment'}`}
                        />
                      </td>
                    )}

                    <td className="py-3 px-3">
                      <div className="font-extrabold text-slate-900">
                        {payment.payerName}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {payment.date}
                      </div>
                    </td>

                    <td className="py-3 px-3 text-slate-700">
                      {payment.branch}
                    </td>

                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-800">
                        {(() => {
                          const s = payment.sector || '';
                          if (s === 'Course Tuition' || s === 'Entry Fee') return 'Course Entry Fee';
                          if (s === 'Franchise Affiliation') return 'Franchise Fee';
                          if (s === 'Toolkits & Courseware') return 'Book Fee';
                          if (s === 'Competition & Events') return 'Event Fee';
                          return s || 'Fee Payment';
                        })()}
                      </span>
                    </td>

                    <td className="py-3 px-3 font-black text-emerald-800 text-sm">
                      {payment.amount}
                    </td>

                    <td className="py-3 px-3">
                      <div className="font-bold text-slate-800">
                        {payment.paymentMode}
                      </div>
                    </td>

                    <td className="py-3 px-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedReceiptForPrint(payment)}
                          className="p-1 text-slate-600 hover:text-sky-700 hover:bg-sky-50 rounded transition"
                          title="Print Receipt"
                        >
                          <Printer className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Delete payment record ${payment.id}?`)) {
                              setPaymentsList(deletePayment(payment.id));
                              setSelectedIds((prev) => prev.filter((x) => x !== payment.id));
                              showToast('Payment record removed.');
                            }
                          }}
                          className="p-1 text-slate-400 hover:text-rose-600 transition"
                          title="Delete Payment"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              }))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}