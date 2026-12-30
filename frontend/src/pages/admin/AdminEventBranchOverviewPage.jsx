import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Trophy,
  ArrowRight,
  MapPin,
  ShieldCheck,
  Ticket,
  UserPlus,
  Award,
  Sparkles
} from 'lucide-react';
import { getStoredEventBranches, getStoredEventRegistrations } from '../../utils/eventBranchStorage';

export default function AdminEventBranchOverviewPage({
  activeEventBranch = 'Tenkasi Event Branch',
  eventsList = [],
  handleTabSelect,
}) {
  const [eventRegistrations, setEventRegistrations] = useState(() => getStoredEventRegistrations());

  useEffect(() => {
    const syncRegs = () => setEventRegistrations(getStoredEventRegistrations());
    window.addEventListener('bsel_event_registrations_updated', syncRegs);
    window.addEventListener('storage', syncRegs);
    return () => {
      window.removeEventListener('bsel_event_registrations_updated', syncRegs);
      window.removeEventListener('storage', syncRegs);
    };
  }, []);

  const allEventBranches = getStoredEventBranches();
  const branchInfo =
    allEventBranches.find(
      (b) =>
        b.branchName?.toLowerCase() === String(activeEventBranch).toLowerCase() ||
        b.name?.toLowerCase() === String(activeEventBranch).toLowerCase()
    ) || allEventBranches[0];

  const branchClean = String(branchInfo?.branchName || activeEventBranch || '')
    .toLowerCase()
    .replace(/b★sel|\bevent\b|\bbranch\b/g, '')
    .trim();
  const branchRegistrations = eventRegistrations.filter((r) => {
    if (!branchClean) return true;
    const regBranch = String(r?.eventBranch || '').toLowerCase();
    return !regBranch || regBranch.includes(branchClean);
  });
  const totalCompetitionEntries = branchRegistrations.reduce(
    (sum, r) => sum + (Array.isArray(r.competitions) ? r.competitions.length : 1),
    0
  );
  const displayedRegCount = branchRegistrations.length > 0 ? totalCompetitionEntries : 0;

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      {/* Hero Banner */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[#0c234b] via-[#142f5c] to-[#1e3a68] rounded-2xl shadow-md p-4 sm:p-6">
        <div className="absolute -right-10 -top-16 w-56 h-56 rounded-full bg-white/5 blur-2xl pointer-events-none" />
        <div className="absolute right-32 -bottom-20 w-48 h-48 rounded-full bg-amber-400/10 blur-2xl pointer-events-none" />

        <div className="relative flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-2xl bg-amber-400 flex items-center justify-center shrink-0 shadow-sm">
              <Trophy className="w-6 h-6 sm:w-7 sm:h-7 text-[#0c234b]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-black text-white truncate">
                  {branchInfo?.name || activeEventBranch}
                </h2>
                {branchInfo?.code && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/30 text-amber-300 text-[10px] font-mono font-black">
                    {branchInfo.code}
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl leading-relaxed">
                {branchInfo?.eventName || 'Manage competitions, student event registrations, hall tickets, and event collections.'}
              </p>
              <div className="flex flex-wrap items-center gap-3 mt-2.5 text-[11px] text-slate-200 font-semibold">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-amber-400" />
                  {branchInfo?.city || 'Tenkasi, Tamil Nadu'}
                </span>
                <span className="flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  Coordinator: {branchInfo?.coordinator || 'Event Coordinator'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto shrink-0">
            <button
              type="button"
              onClick={() => handleTabSelect?.('event_branch_student_reg')}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#0c234b] text-xs font-black shadow-md transition cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Student Registration</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => handleTabSelect?.('event_branch_events')}
          className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition text-left cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
              <Calendar className="w-4 h-4" />
            </div>
            <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-amber-500 transition" />
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-slate-950">{eventsList.length}</div>
            <div className="text-xs font-bold text-slate-500 mt-0.5">Active Events & Competitions</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => handleTabSelect?.('event_branch_student_reg')}
          className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition text-left cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <div className="w-9 h-9 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-600">
              <Ticket className="w-4 h-4" />
            </div>
            <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-sky-600 transition" />
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-slate-950">
              {displayedRegCount}
            </div>
            <div className="text-xs font-bold text-slate-500 mt-0.5">
              {branchRegistrations.length > 0
                ? `${branchRegistrations.length} Students • ${totalCompetitionEntries} Applications`
                : 'Registered Candidates'}
            </div>
          </div>
        </button>
      </div>

      {/* Quick Actions */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
        <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 mb-3">
          Event Branch Operations
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <button
            type="button"
            onClick={() => handleTabSelect?.('event_branch_student_reg')}
            className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-300 text-xs font-black text-slate-800 transition cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-indigo-600" />
              Student Registration
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => handleTabSelect?.('event_branch_events')}
            className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 hover:bg-amber-50 border border-slate-200 hover:border-amber-300 text-xs font-black text-slate-800 transition cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-amber-500" />
              Events & Competitions
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => handleTabSelect?.('event_branch_marks')}
            className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-xs font-black text-slate-800 transition cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Award className="w-4 h-4 text-emerald-600" />
              Event Day / Mark Entry
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => handleTabSelect?.('event_branch_awards')}
            className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 hover:bg-amber-50 border border-slate-200 hover:border-amber-300 text-xs font-black text-slate-800 transition cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500" />
              Award Categories
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
          </button>
        </div>
      </div>
    </div>
  );
}
