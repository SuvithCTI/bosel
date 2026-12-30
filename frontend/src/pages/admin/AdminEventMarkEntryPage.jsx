import React, { useState, useEffect, useMemo } from 'react';
import {
  Award,
  Search,
  CheckCircle2,
  Lock,
  Save,
  History,
  UserCheck,
  School,
  X,
  AlertCircle,
  Trophy,
} from 'lucide-react';
import { getStoredEvents } from '../../data/eventsData';
import { getActiveSession } from '../../utils/authStorage';
import {
  DEFAULT_AWARD_CATEGORIES,
  getStoredEventRegistrations,
  getStoredCompetitionMarks,
  getStoredCompetitionAwards,
  getCompetitionStorageKey,
  computeMarkPercentage,
  resolveAwardCategory,
  updateCompetitionDefaultTotalMarks,
  saveCompetitionMarkEntries,
  approveAndLockCompetitionMarks,
} from '../../utils/eventBranchStorage';

const buildCompetitionList = (events = []) =>
  (events || []).map((ev, idx) => {
    const catLetters =
      String(ev?.category || ev?.eventName || 'EV')
        .replace(/[^A-Za-z]/g, '')
        .slice(0, 2)
        .toUpperCase() || 'EV';
    const numPart = String(ev?.sNo || idx + 1)
      .replace(/\D/g, '')
      .padStart(2, '0')
      .slice(-2);
    return {
      id: `ev-${String(ev?.sNo || idx + 1).trim()}`,
      sNo: ev?.sNo || String(idx + 1).padStart(2, '0'),
      name: ev?.eventName || `Event ${idx + 1}`,
      category: ev?.category || 'Competition',
      date: ev?.date || '',
      code: `${catLetters}${numPart}`,
    };
  });

const normalizeText = (v) =>
  String(v || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

const formatTimestamp = (iso) => {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export default function AdminEventMarkEntryPage({
  eventsList = null,
  initialCompetitionId = null,
  showToast = () => {},
}) {
  const session = getActiveSession();
  const defaultEvaluatorName =
    session?.coordinator || session?.name || session?.email || 'Admin / Judge';
  const defaultEvaluatorRole = session?.role || 'Admin';

  const [storedEvents, setStoredEvents] = useState(() => getStoredEvents());
  const [registrations, setRegistrations] = useState(() => getStoredEventRegistrations());
  const [marksMap, setMarksMap] = useState(() => getStoredCompetitionMarks());
  const [awardsMap, setAwardsMap] = useState(() => getStoredCompetitionAwards());

  const [evaluatorName, setEvaluatorName] = useState(defaultEvaluatorName);
  const [evaluatorRole, setEvaluatorRole] = useState(
    defaultEvaluatorRole === 'Event Branch Head' ? 'Judge / Coordinator' : defaultEvaluatorRole
  );

  const competitions = useMemo(() => {
    const src = Array.isArray(eventsList) && eventsList.length > 0 ? eventsList : storedEvents;
    return buildCompetitionList(src);
  }, [eventsList, storedEvents]);

  const [selectedCompOverride, setSelectedCompOverride] = useState(null);
  const activeCompId = useMemo(() => {
    if (selectedCompOverride && competitions.some((c) => c.id === selectedCompOverride)) {
      return selectedCompOverride;
    }
    if (initialCompetitionId && competitions.some((c) => c.id === initialCompetitionId)) {
      return initialCompetitionId;
    }
    return competitions[0]?.id || '';
  }, [selectedCompOverride, initialCompetitionId, competitions]);

  const selectedComp = useMemo(
    () => competitions.find((c) => c.id === activeCompId) || competitions[0] || null,
    [competitions, activeCompId]
  );

  // Sync events, registrations, and marks state across tabs/components
  useEffect(() => {
    const syncEvents = () => setStoredEvents(getStoredEvents());
    const syncRegs = () => setRegistrations(getStoredEventRegistrations());
    const syncMarks = () => setMarksMap(getStoredCompetitionMarks());
    const syncAwards = () => setAwardsMap(getStoredCompetitionAwards());

    window.addEventListener('bsel_events_updated', syncEvents);
    window.addEventListener('bsel_event_registrations_updated', syncRegs);
    window.addEventListener('bsel_event_marks_updated', syncMarks);
    window.addEventListener('bsel_event_awards_updated', syncAwards);
    window.addEventListener('storage', syncEvents);
    window.addEventListener('storage', syncRegs);
    window.addEventListener('storage', syncMarks);
    window.addEventListener('storage', syncAwards);
    return () => {
      window.removeEventListener('bsel_events_updated', syncEvents);
      window.removeEventListener('bsel_event_registrations_updated', syncRegs);
      window.removeEventListener('bsel_event_marks_updated', syncMarks);
      window.removeEventListener('bsel_event_awards_updated', syncAwards);
      window.removeEventListener('storage', syncEvents);
      window.removeEventListener('storage', syncRegs);
      window.removeEventListener('storage', syncMarks);
      window.removeEventListener('storage', syncAwards);
    };
  }, []);

  const compKey = selectedComp ? getCompetitionStorageKey(selectedComp) : '';
  const storedCompMarks = marksMap[compKey] || {};
  const activeAwardConfig = useMemo(() => {
    const cfg = awardsMap[compKey];
    return {
      categories:
        Array.isArray(cfg?.categories) && cfg.categories.length === 7
          ? cfg.categories
          : DEFAULT_AWARD_CATEGORIES,
      participationRule: cfg?.participationRule || 'graded_within_range',
    };
  }, [awardsMap, compKey]);
  const defaultTotalMarks =
    Number(storedCompMarks.defaultTotalMarks) > 0
      ? Number(storedCompMarks.defaultTotalMarks)
      : 100;
  const isLocked = false;
  const savedEntriesMap = useMemo(
    () => (storedCompMarks.entries && typeof storedCompMarks.entries === 'object' ? storedCompMarks.entries : {}),
    [storedCompMarks.entries]
  );
  const auditLog = useMemo(
    () => (Array.isArray(storedCompMarks.auditLog) ? storedCompMarks.auditLog : []),
    [storedCompMarks.auditLog]
  );

  // Per-competition registered students across EVERY school
  const competitionEntries = useMemo(() => {
    if (!selectedComp) return [];
    const targetName = normalizeText(selectedComp.name);
    const list = [];
    registrations.forEach((reg) => {
      const items = Array.isArray(reg.competitions) ? reg.competitions : [];
      items.forEach((item) => {
        const idMatch = item.competitionId && String(item.competitionId) === String(selectedComp.id);
        const nameMatch = item.competitionName && normalizeText(item.competitionName) === targetName;
        if (idMatch || nameMatch) {
          list.push({
            registrationId: reg.id,
            studentName: reg.studentName,
            schoolName: reg.schoolName || 'Unspecified School',
            className: reg.className,
            applicationNumber: item.applicationNumber,
            photo: item.photo || reg.studentPhoto || null,
          });
        }
      });
    });
    return list;
  }, [selectedComp, registrations]);

  // Competition pill counts
  const countByCompId = useMemo(() => {
    const counts = {};
    competitions.forEach((comp) => {
      const targetName = normalizeText(comp.name);
      let n = 0;
      registrations.forEach((reg) => {
        const items = Array.isArray(reg.competitions) ? reg.competitions : [];
        if (
          items.some(
            (item) =>
              (item.competitionId && String(item.competitionId) === String(comp.id)) ||
              (item.competitionName && normalizeText(item.competitionName) === targetName)
          )
        ) {
          n += 1;
        }
      });
      counts[comp.id] = n;
    });
    return counts;
  }, [competitions, registrations]);

  // Editable draft values keyed by [compKey][applicationNumber]
  const [draftsByComp, setDraftsByComp] = useState({});
  const compDrafts = useMemo(() => draftsByComp[compKey] || {}, [draftsByComp, compKey]);

  const getRowValues = (entry) => {
    const saved = savedEntriesMap[entry.applicationNumber] || {};
    const draft = compDrafts[entry.applicationNumber] || {};
    const totalMarks =
      draft.totalMarks !== undefined
        ? draft.totalMarks
        : saved.totalMarks !== undefined
        ? saved.totalMarks
        : defaultTotalMarks;
    const obtainedMarks =
      draft.obtainedMarks !== undefined
        ? draft.obtainedMarks
        : saved.obtainedMarks !== undefined
        ? saved.obtainedMarks
        : '';
    const remarks =
      draft.remarks !== undefined
        ? draft.remarks
        : saved.remarks !== undefined
        ? saved.remarks
        : '';
    const percentage = computeMarkPercentage(obtainedMarks, totalMarks);
    const hasMarks = obtainedMarks !== '' && obtainedMarks !== null && obtainedMarks !== undefined;
    const award = resolveAwardCategory(percentage, hasMarks, activeAwardConfig);
    const hasUnsavedChanges =
      draft.totalMarks !== undefined ||
      draft.obtainedMarks !== undefined ||
      draft.remarks !== undefined;

    return {
      totalMarks,
      obtainedMarks,
      remarks,
      percentage,
      award,
      saved,
      hasUnsavedChanges,
    };
  };

  const updateRowDraft = (entry, field, value) => {
    if (isLocked || !compKey) return;
    setDraftsByComp((prev) => ({
      ...prev,
      [compKey]: {
        ...(prev[compKey] || {}),
        [entry.applicationNumber]: {
          ...((prev[compKey] || {})[entry.applicationNumber] || {}),
          [field]: value,
        },
      },
    }));
  };

  // Search & school filter
  const [searchQuery, setSearchQuery] = useState('');
  const [schoolFilter, setSchoolFilter] = useState('All');
  const [showAuditModal, setShowAuditModal] = useState(false);

  const schoolOptions = useMemo(() => {
    const set = new Set();
    competitionEntries.forEach((e) => {
      if (e.schoolName) set.add(e.schoolName);
    });
    return Array.from(set).sort();
  }, [competitionEntries]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return competitionEntries.filter((e) => {
      if (schoolFilter !== 'All' && e.schoolName !== schoolFilter) return false;
      if (!q) return true;
      return (
        String(e.studentName || '').toLowerCase().includes(q) ||
        String(e.schoolName || '').toLowerCase().includes(q) ||
        String(e.applicationNumber || '').toLowerCase().includes(q)
      );
    });
  }, [competitionEntries, searchQuery, schoolFilter]);

  const clearDraftsForComp = (appNos = null) => {
    if (!compKey) return;
    setDraftsByComp((prev) => {
      const next = { ...prev };
      if (!appNos) {
        delete next[compKey];
        return next;
      }
      const compObj = { ...(next[compKey] || {}) };
      appNos.forEach((a) => delete compObj[a]);
      next[compKey] = compObj;
      return next;
    });
  };

  const handleSaveSingleRow = (entry) => {
    if (!selectedComp || isLocked) return;
    if (!evaluatorName.trim()) {
      alert('Please enter the Evaluator / Judge name before saving marks.');
      return;
    }
    const vals = getRowValues(entry);
    if (vals.obtainedMarks === '' || vals.obtainedMarks === null) {
      alert(`Please enter Obtained Marks for ${entry.studentName}.`);
      return;
    }
    const tot = Number(vals.totalMarks);
    const obt = Number(vals.obtainedMarks);
    if (Number.isNaN(tot) || tot <= 0) {
      alert('Total Marks must be greater than 0.');
      return;
    }
    if (Number.isNaN(obt) || obt < 0 || obt > tot) {
      alert(`Obtained Marks for ${entry.studentName} must be between 0 and ${tot}.`);
      return;
    }

    const res = saveCompetitionMarkEntries(
      selectedComp,
      [
        {
          applicationNumber: entry.applicationNumber,
          studentName: entry.studentName,
          schoolName: entry.schoolName,
          totalMarks: tot,
          obtainedMarks: obt,
          remarks: vals.remarks,
        },
      ],
      { name: evaluatorName.trim(), role: evaluatorRole.trim() }
    );

    if (res.success) {
      setMarksMap(res.map);
      clearDraftsForComp([entry.applicationNumber]);
      if (res.changedCount > 0) {
        showToast(`Saved marks for ${entry.studentName} (${vals.percentage}%)`);
      } else {
        showToast(`No changes to save for ${entry.studentName}.`);
      }
    }
  };

  const handleSaveAllMarks = () => {
    if (!selectedComp || isLocked) return;
    if (!evaluatorName.trim()) {
      alert('Please enter the Evaluator / Judge name before saving marks.');
      return;
    }

    const rowsToSave = [];
    for (const entry of competitionEntries) {
      const vals = getRowValues(entry);
      if (vals.obtainedMarks === '' || vals.obtainedMarks === null) continue;
      const tot = Number(vals.totalMarks);
      const obt = Number(vals.obtainedMarks);
      if (Number.isNaN(tot) || tot <= 0) {
        alert(`Total Marks must be greater than 0 for ${entry.studentName}.`);
        return;
      }
      if (Number.isNaN(obt) || obt < 0 || obt > tot) {
        alert(`Obtained Marks for ${entry.studentName} must be between 0 and ${tot}.`);
        return;
      }
      rowsToSave.push({
        applicationNumber: entry.applicationNumber,
        studentName: entry.studentName,
        schoolName: entry.schoolName,
        totalMarks: tot,
        obtainedMarks: obt,
        remarks: vals.remarks,
      });
    }

    if (rowsToSave.length === 0) {
      alert('Please enter Obtained Marks for at least one student first.');
      return;
    }

    const res = saveCompetitionMarkEntries(selectedComp, rowsToSave, {
      name: evaluatorName.trim(),
      role: evaluatorRole.trim(),
    });
    if (res.success) {
      setMarksMap(res.map);
      clearDraftsForComp(null);
      showToast(
        res.changedCount > 0
          ? `Saved marks for ${res.changedCount} student(s) in ${selectedComp.name}!`
          : 'All marks are already up to date.'
      );
    }
  };

  const handleFinalApproveAndLock = () => {
    if (!selectedComp || isLocked) return;
    if (!evaluatorName.trim()) {
      alert('Please enter the Approving Admin / Judge name before locking results.');
      return;
    }

    // Check if there are unsaved drafts first
    const unsavedRows = competitionEntries.filter((e) => getRowValues(e).hasUnsavedChanges);
    if (unsavedRows.length > 0) {
      const saveFirst = window.confirm(
        `You have ${unsavedRows.length} unsaved mark change(s). Save them before locking final results?`
      );
      if (!saveFirst) return;
      handleSaveAllMarks();
    }

    const gradedCount = Object.keys(
      (getStoredCompetitionMarks()[compKey] || {}).entries || {}
    ).length;

    if (
      !window.confirm(
        `Final Approve & Lock results for "${selectedComp.name}" (${gradedCount} graded student entries)?\n\nOnce approved, all marks will be LOCKED and cannot be edited.`
      )
    ) {
      return;
    }

    const res = approveAndLockCompetitionMarks(selectedComp, {
      name: evaluatorName.trim(),
      role: evaluatorRole.trim(),
    });
    if (res.success) {
      setMarksMap(res.map);
      clearDraftsForComp(null);
      showToast(`Final results approved and locked for ${selectedComp.name}!`);
    }
  };

  const handleDefaultTotalMarksChange = (val) => {
    if (!selectedComp || isLocked) return;
    const updated = updateCompetitionDefaultTotalMarks(selectedComp, val);
    setMarksMap(updated);
  };

  const gradedCount = competitionEntries.filter(
    (e) => savedEntriesMap[e.applicationNumber]?.obtainedMarks !== undefined
  ).length;
  const unsavedCount = competitionEntries.filter((e) => getRowValues(e).hasUnsavedChanges).length;

  if (!selectedComp) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500 font-semibold">
        No competitions available.
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      {/* Header & Competition Selector */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-950 flex items-center gap-2 flex-wrap">
              <Award className="w-5 h-5 text-amber-500 shrink-0" />
              <span>Event Day / Mark Entry</span>
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
              Separate evaluation and mark entry workspace per competition with automatic percentage calculation.
            </p>
          </div>
        </div>

        {/* Competition Switcher Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {competitions.map((comp, idx) => {
            const isActive = comp.id === selectedComp.id;
            return (
              <button
                key={comp.id}
                type="button"
                onClick={() => {
                  setSelectedCompOverride(comp.id);
                  setSchoolFilter('All');
                }}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-black transition whitespace-nowrap flex items-center gap-1.5 cursor-pointer shrink-0 border ${
                  isActive
                    ? 'bg-[#0c234b] text-white border-[#0c234b] shadow-xs'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span>
                  {idx + 1}. {comp.name}
                </span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                    isActive ? 'bg-amber-400 text-[#0c234b]' : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {countByCompId[comp.id] || 0}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-3.5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search student name, school, or application number..."
            className="w-full pl-8 pr-3 py-2 text-xs border border-slate-300 rounded-xl outline-none font-semibold focus:border-[#0c234b]"
          />
        </div>

        <select
          value={schoolFilter}
          onChange={(e) => setSchoolFilter(e.target.value)}
          className="px-3 py-2 text-xs border border-slate-300 rounded-xl font-bold text-slate-800 outline-none bg-slate-50"
        >
          <option value="All">All Schools ({schoolOptions.length})</option>
          {schoolOptions.map((sch) => (
            <option key={sch} value={sch}>
              {sch}
            </option>
          ))}
        </select>
      </div>

      {/* Mark Entry Sheet (Mobile Cards + Desktop Table) */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {filteredEntries.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-2">
            <AlertCircle className="w-8 h-8 text-slate-300 mx-auto" />
            <div className="text-xs font-black text-slate-700">
              No students registered for {selectedComp.name} yet
            </div>
            <p className="text-[11px] text-slate-500 max-w-md mx-auto">
              Students registered for {selectedComp.name} from any school will appear here automatically for mark entry and approval.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Card Mark Entry */}
            <div className="lg:hidden divide-y divide-slate-100">
              {filteredEntries.map((entry) => {
                const vals = getRowValues(entry);
                return (
                  <div key={entry.applicationNumber} className="p-3.5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        {entry.photo ? (
                          <img
                            src={entry.photo}
                            alt={entry.studentName}
                            className="w-10 h-10 rounded-xl object-cover border border-slate-300 shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-900 font-black flex items-center justify-center shrink-0">
                            {String(entry.studentName || 'S').charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="font-black text-slate-950 text-xs truncate">
                            {entry.studentName}
                          </div>
                          <div className="text-[10.5px] font-semibold text-slate-600 flex items-center gap-1 mt-0.5">
                            <School className="w-3 h-3 text-sky-700 shrink-0" />
                            <span className="truncate">{entry.schoolName}</span>
                          </div>
                          <div className="text-[10px] font-mono font-black text-[#0c234b] mt-0.5">
                            {entry.applicationNumber}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0 flex flex-col items-end gap-1">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-lg text-xs font-black border ${
                            vals.percentage !== ''
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                              : 'bg-slate-50 border-slate-200 text-slate-400'
                          }`}
                        >
                          {vals.percentage !== '' ? `${vals.percentage}%` : '--%'}
                        </span>
                        {vals.award?.awardName && (
                          <span className="inline-block px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-950 text-[9.5px] font-black">
                            {vals.award.awardName}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">
                          Total Marks
                        </label>
                        <input
                          type="number"
                          min="1"
                          disabled={isLocked}
                          value={vals.totalMarks}
                          onChange={(e) => updateRowDraft(entry, 'totalMarks', e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 font-black text-slate-900 disabled:opacity-60 outline-none focus:border-[#0c234b]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">
                          Obtained Marks
                        </label>
                        <input
                          type="number"
                          min="0"
                          max={vals.totalMarks}
                          step="0.5"
                          disabled={isLocked}
                          value={vals.obtainedMarks}
                          onChange={(e) => updateRowDraft(entry, 'obtainedMarks', e.target.value)}
                          placeholder="Enter marks"
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-black text-[#0c234b] disabled:bg-slate-100 disabled:text-slate-600 outline-none focus:border-[#0c234b]"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-xs">
                      <input
                        type="text"
                        disabled={isLocked}
                        value={vals.remarks}
                        onChange={(e) => updateRowDraft(entry, 'remarks', e.target.value)}
                        placeholder="Remarks (optional)"
                        className="flex-1 px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold text-slate-800 disabled:bg-slate-100 outline-none focus:border-[#0c234b]"
                      />
                      {!isLocked && (
                        <button
                          type="button"
                          onClick={() => handleSaveSingleRow(entry)}
                          className="px-3.5 py-2 rounded-xl bg-[#0c234b] hover:bg-[#142f5c] text-white font-black text-xs cursor-pointer shrink-0"
                        >
                          Save
                        </button>
                      )}
                    </div>

                    {vals.saved?.enteredBy && (
                      <div className="text-[10px] text-slate-500 font-semibold">
                        Last updated by <strong>{vals.saved.enteredBy}</strong> •{' '}
                        {formatTimestamp(vals.saved.updatedAt)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Desktop Table Mark Entry */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#081d3d] text-white uppercase text-[10px] tracking-wider font-black">
                  <tr>
                    <th className="py-3 px-4">Student Name</th>
                    <th className="py-3 px-3">School Name</th>
                    <th className="py-3 px-3">Application No.</th>
                    <th className="py-3 px-3 w-28">Total Marks</th>
                    <th className="py-3 px-3 w-32">Obtained Marks</th>
                    <th className="py-3 px-3 w-24 text-center">Percentage</th>
                    <th className="py-3 px-3">Auto Award</th>
                    <th className="py-3 px-3">Remarks (Optional)</th>
                    <th className="py-3 px-3">Entered / Edited By</th>
                    {!isLocked && <th className="py-3 px-4 text-right">Action</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredEntries.map((entry) => {
                    const vals = getRowValues(entry);
                    return (
                      <tr
                        key={entry.applicationNumber}
                        className={`transition ${
                          vals.hasUnsavedChanges ? 'bg-amber-50/40' : 'hover:bg-slate-50/70'
                        }`}
                      >
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            {entry.photo ? (
                              <img
                                src={entry.photo}
                                alt={entry.studentName}
                                className="w-8 h-8 rounded-lg object-cover border border-slate-300 shrink-0"
                              />
                            ) : (
                              <div className="w-8 h-8 rounded-lg bg-sky-100 text-sky-900 font-black flex items-center justify-center shrink-0">
                                {String(entry.studentName || 'S').charAt(0).toUpperCase()}
                              </div>
                            )}
                            <div>
                              <div className="font-black text-slate-950">{entry.studentName}</div>
                              <div className="text-[10px] text-slate-500 font-semibold">
                                {entry.className}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-3">
                          <div className="font-bold text-slate-800 max-w-[180px] truncate">
                            {entry.schoolName}
                          </div>
                        </td>

                        <td className="py-3 px-3 whitespace-nowrap">
                          <span className="px-2 py-1 rounded-lg bg-sky-50 border border-sky-200 font-mono text-[11px] font-black text-[#0c234b]">
                            {entry.applicationNumber}
                          </span>
                        </td>

                        <td className="py-3 px-3">
                          <input
                            type="number"
                            min="1"
                            disabled={isLocked}
                            value={vals.totalMarks}
                            onChange={(e) => updateRowDraft(entry, 'totalMarks', e.target.value)}
                            className="w-22 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-slate-50 font-black text-slate-900 disabled:opacity-60 outline-none focus:border-[#0c234b]"
                          />
                        </td>

                        <td className="py-3 px-3">
                          <input
                            type="number"
                            min="0"
                            max={vals.totalMarks}
                            step="0.5"
                            disabled={isLocked}
                            value={vals.obtainedMarks}
                            onChange={(e) => updateRowDraft(entry, 'obtainedMarks', e.target.value)}
                            placeholder="Marks"
                            className="w-24 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-black text-[#0c234b] disabled:bg-slate-100 disabled:text-slate-700 outline-none focus:border-[#0c234b]"
                          />
                        </td>

                        <td className="py-3 px-3 text-center whitespace-nowrap">
                          <span
                            className={`inline-block px-2.5 py-1 rounded-lg font-black text-xs border ${
                              vals.percentage !== ''
                                ? Number(vals.percentage) >= 35
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                  : 'bg-rose-50 border-rose-200 text-rose-700'
                                : 'bg-slate-50 border-slate-200 text-slate-400'
                            }`}
                          >
                            {vals.percentage !== '' ? `${vals.percentage}%` : '--'}
                          </span>
                        </td>

                        <td className="py-3 px-3 whitespace-nowrap">
                          <span
                            className={`inline-block px-2.5 py-1 rounded-full text-[10.5px] font-black border ${
                              vals.award?.qualified
                                ? 'bg-amber-50 border-amber-300 text-amber-950'
                                : 'bg-slate-50 border-slate-200 text-slate-500'
                            }`}
                          >
                            {vals.award?.awardName || 'Pending Marks'}
                          </span>
                        </td>

                        <td className="py-3 px-3">
                          <input
                            type="text"
                            disabled={isLocked}
                            value={vals.remarks}
                            onChange={(e) => updateRowDraft(entry, 'remarks', e.target.value)}
                            placeholder="Optional remarks..."
                            className="w-full min-w-[140px] px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold text-slate-800 disabled:bg-slate-100 outline-none focus:border-[#0c234b]"
                          />
                        </td>

                        <td className="py-3 px-3 whitespace-nowrap">
                          {vals.saved?.enteredBy ? (
                            <div>
                              <div className="font-bold text-slate-900 text-[11px]">
                                {vals.saved.enteredBy}
                              </div>
                              <div className="text-[10px] text-slate-500">
                                {formatTimestamp(vals.saved.updatedAt)}
                              </div>
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400 font-semibold">Pending</span>
                          )}
                        </td>

                        {!isLocked && (
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleSaveSingleRow(entry)}
                              className={`px-3 py-1.5 rounded-lg text-[11px] font-black transition cursor-pointer inline-flex items-center gap-1 ${
                                vals.hasUnsavedChanges
                                  ? 'bg-amber-400 hover:bg-amber-300 text-[#0c234b]'
                                  : 'bg-[#0c234b] hover:bg-[#142f5c] text-white'
                              }`}
                            >
                              <Save className="w-3 h-3" />
                              <span>{vals.saved?.obtainedMarks !== undefined ? 'Update' : 'Save'}</span>
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Audit Log / Mark Change History Modal */}
      {showAuditModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-3xl w-full max-h-[85vh] flex flex-col overflow-hidden">
            <div className="bg-[#0c234b] text-white px-5 py-3.5 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-amber-400" />
                <div>
                  <h3 className="text-sm font-black">
                    Mark Change & Audit History — {selectedComp.name}
                  </h3>
                  <p className="text-[10.5px] text-blue-200">
                    Complete chronological log of all mark entries, updates, and final approval.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAuditModal(false)}
                className="p-1 text-slate-300 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto flex-1 space-y-2.5 text-xs">
              {auditLog.length === 0 ? (
                <div className="py-10 text-center text-slate-400 font-semibold">
                  No mark entries or edits recorded yet for {selectedComp.name}.
                </div>
              ) : (
                auditLog.map((log) => (
                  <div
                    key={log.id}
                    className={`rounded-xl border p-3 space-y-1.5 ${
                      log.action === 'Final Approved & Locked'
                        ? 'bg-emerald-50 border-emerald-200'
                        : log.action === 'Updated'
                        ? 'bg-amber-50/60 border-amber-200'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                            log.action === 'Final Approved & Locked'
                              ? 'bg-emerald-600 text-white'
                              : log.action === 'Updated'
                              ? 'bg-amber-500 text-slate-950'
                              : 'bg-[#0c234b] text-white'
                          }`}
                        >
                          {log.action}
                        </span>
                        <strong className="text-slate-950">{log.studentName}</strong>
                        {log.applicationNumber !== 'ALL' && (
                          <span className="font-mono text-[10px] font-bold text-[#0c234b] bg-white px-2 py-0.5 rounded border border-slate-200">
                            {log.applicationNumber}
                          </span>
                        )}
                      </div>
                      <span className="text-[10.5px] font-semibold text-slate-500">
                        {formatTimestamp(log.timestamp)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <div className="text-slate-700 font-semibold">
                        {log.action === 'Final Approved & Locked' ? (
                          <span>{log.newRemarks}</span>
                        ) : (
                          <>
                            Marks:{' '}
                            {log.previousObtained !== null && log.previousObtained !== undefined && (
                              <span className="line-through text-slate-400 mr-1.5">
                                {log.previousObtained}/{log.previousTotal}
                              </span>
                            )}
                            <strong className="text-slate-950">
                              {log.newObtained}/{log.newTotal} ({log.percentage}%)
                            </strong>
                            {log.newRemarks && (
                              <span className="ml-2 text-slate-600">• Remarks: &ldquo;{log.newRemarks}&rdquo;</span>
                            )}
                          </>
                        )}
                      </div>

                      <div className="text-slate-700 font-bold">
                        By: <span className="text-[#0c234b]">{log.actorName}</span> ({log.actorRole})
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setShowAuditModal(false)}
                className="px-4 py-2 rounded-xl bg-[#0c234b] text-white text-xs font-black cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
