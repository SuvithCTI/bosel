import React from 'react';
import {
  Trophy,
  MapPin,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { getStoredEventBranches } from '../../utils/eventBranchStorage';
import AdminEventStudentRegistrationPage from './AdminEventStudentRegistrationPage';

export default function AdminEventBranchOverviewPage({
  activeEventBranch = 'Tenkasi Event Branch',
  eventsList = [],
  schoolsList = [],
  handleTabSelect,
  showToast = () => {},
}) {
  const allEventBranches = getStoredEventBranches();
  const branchInfo =
    allEventBranches.find(
      (b) =>
        b.branchName?.toLowerCase() === String(activeEventBranch).toLowerCase() ||
        b.name?.toLowerCase() === String(activeEventBranch).toLowerCase()
    ) || allEventBranches[0];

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

      {/* Inline Event Student Registration Form */}
      <AdminEventStudentRegistrationPage
        activeEventBranch={activeEventBranch}
        eventsList={eventsList}
        schoolsList={schoolsList}
        initialView="form"
        hideHeader={true}
        showToast={showToast}
      />
    </div>
  );
}
