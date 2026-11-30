import React, { useState, useMemo } from 'react';
import {
  Clock,
  Calendar,
  Plus,
  Edit3,
  Trash2,
  CheckCircle2,
  Search,
  Filter
} from 'lucide-react';

export default function AdminBranchBatchesPage({
  activeBranch,
  branchBatches = [],
  coursesList = [],
  setShowAddBatchModal,
  setEditingBatch,
  setBatchForm,
  handleDeleteBatch
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const filteredBatches = useMemo(() => {
    return (branchBatches || []).filter((b) => {
      if (statusFilter !== 'All' && b.status !== statusFilter) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase().trim();
        return (
          (b.name && b.name.toLowerCase().includes(q)) ||
          (b.program && b.program.toLowerCase().includes(q)) ||
          (b.instructor && b.instructor.toLowerCase().includes(q)) ||
          (b.room && b.room.toLowerCase().includes(q)) ||
          (b.days && b.days.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [branchBatches, searchTerm, statusFilter]);

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      {/* Top Toolbar */}
      <div className="bg-white p-3.5 sm:p-4.5 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-900 flex items-center justify-center font-bold shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-black text-slate-950 flex items-center gap-2">
              <span>Available Batches & Class Timings</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-100 text-amber-900">
                {filteredBatches.length} of {branchBatches.length}
              </span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Manage branch batch schedules, timings, days, and intake capacity for {activeBranch}.
            </p>
          </div>
        </div>

        {/* Search, Filter & Add Button */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-44 min-w-[150px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search batches..."
              className="w-full pl-8 pr-2.5 py-1.5 text-xs border border-slate-200 rounded-lg focus:border-sky-500 focus:ring-1 focus:ring-sky-100 outline-none bg-slate-50/50 hover:bg-white focus:bg-white transition"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg font-bold outline-none cursor-pointer hover:border-slate-400 transition shrink-0"
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Upcoming">Upcoming</option>
            <option value="Full">Full</option>
          </select>

          <button
            type="button"
            onClick={() => {
              setEditingBatch(null);
              setBatchForm({
                name: '',
                program: coursesList[0]?.name || 'Abacus',
                days: 'Saturday & Sunday',
                startTime: '09:30 AM',
                endTime: '11:30 AM',
                room: 'Classroom 1',
                maxCapacity: 15,
                enrolledCount: 0,
                instructor: '',
                status: 'Active',
                notes: ''
              });
              setShowAddBatchModal(true);
            }}
            className="px-3.5 py-1.5 bg-[#081d3d] hover:bg-[#123068] text-white rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 shadow-sm cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4 text-amber-400" />
            <span>Create Batch</span>
          </button>
        </div>
      </div>

      {/* Batch Cards Grid */}
      {filteredBatches.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-2xl border border-slate-200 shadow-sm">
          <Clock className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-sm font-black text-slate-700">No Batches Found</h3>
          <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
            {searchTerm || statusFilter !== 'All'
              ? 'No batches match your filter criteria.'
              : 'Click "Create Batch" above to set up your first classroom timing slot.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredBatches.map((batch) => (
                  <div 
                    key={batch.id} 
                    className="bg-white rounded-2xl border border-slate-200 p-4.5 shadow-sm hover:shadow-md transition flex flex-col justify-between space-y-4"
                  >
                    <div>
                      {/* Top Badges */}
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-sky-100 text-sky-900">
                          {batch.program}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                          batch.status === 'Active' 
                            ? 'bg-emerald-100 text-emerald-800' 
                            : batch.status === 'Full' 
                            ? 'bg-rose-100 text-rose-800' 
                            : 'bg-amber-100 text-amber-800'
                        }`}>
                          {batch.status}
                        </span>
                      </div>

                      {/* Batch Name */}
                      <h3 className="text-sm font-black text-slate-950 mb-1 leading-snug">
                        {batch.name}
                      </h3>
                      {batch.batchCode && (
                        <div className="text-[10px] font-mono text-slate-400 mb-3">
                          Batch Code: {batch.batchCode}
                        </div>
                      )}

                      {/* Timing & Details Box */}
                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-2 text-xs">
                        <div className="flex items-center gap-2 text-slate-700 font-bold">
                          <Calendar className="w-4 h-4 text-sky-600 shrink-0" />
                          <span>{batch.days}</span>
                        </div>
                        <div className="flex items-center gap-2 text-slate-900 font-black">
                          <Clock className="w-4 h-4 text-amber-500 shrink-0" />
                          <span>{batch.startTime} — {batch.endTime}</span>
                        </div>
                        <div className="flex items-center justify-between pt-1 border-t border-slate-200/60 text-[11px] text-slate-500">
                          <span>Room: <strong className="text-slate-800">{batch.room || 'General Room'}</strong></span>
                          {batch.instructor && (
                            <span>Faculty: <strong className="text-slate-800">{batch.instructor}</strong></span>
                          )}
                        </div>
                      </div>

                      {batch.notes && (
                        <p className="text-[11px] text-slate-500 italic mt-2.5 line-clamp-2">
                          "{batch.notes}"
                        </p>
                      )}
                    </div>

                    {/* Bottom Controls */}
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-slate-500">
                        Intake: <strong className="text-slate-900">{batch.enrolledCount || 0} / {batch.maxCapacity || 15}</strong>
                      </span>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingBatch(batch);
                            setBatchForm({
                              name: batch.name,
                              program: batch.program,
                              days: batch.days,
                              startTime: batch.startTime,
                              endTime: batch.endTime,
                              room: batch.room || '',
                              maxCapacity: batch.maxCapacity || 15,
                              enrolledCount: batch.enrolledCount || 0,
                              instructor: batch.instructor || '',
                              status: batch.status || 'Active',
                              notes: batch.notes || ''
                            });
                            setShowAddBatchModal(true);
                          }}
                          className="px-2.5 py-1 text-slate-700 hover:text-sky-700 hover:bg-sky-50 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteBatch(batch.id, batch.name)}
                          className="px-2 py-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg text-xs font-bold transition cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
  );
}
