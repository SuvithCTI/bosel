import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Users,
  Search,
  Check,
  Edit3,
  Trash2,
  School,
  Phone,
  Sparkles,
  CheckCircle2,
  RefreshCw,
  Layers,
  X,
} from 'lucide-react';
import { getStoredEvents } from '../../data/eventsData';
import {
  getStoredEventRegistrations,
  getStoredCompetitionSchedules,
  getCompetitionStorageKey,
  parseEventDateToInput,
  saveCompetitionSettings,
  allocateIndividualTimeSlot,
  allocateBulkTimeSlots,
  clearStudentTimeSlot,
  addMinutesToTime,
  buildTimeSlotLabel,
} from '../../utils/eventBranchStorage';

const DURATION_PRESETS = [30, 45, 60, 90, 120];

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
      place: ev?.place || '',
      venue: ev?.venue || '',
      fee: ev?.fee || '',
      code: `${catLetters}${numPart}`,
    };
  });

const normalizeText = (v) =>
  String(v || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

export default function AdminEventCompetitionDetailPage({
  eventsList = null,
  initialCompetitionId = null,
  onBack = null,
  showToast = () => {},
}) {
  const [storedEvents, setStoredEvents] = useState(() => getStoredEvents());
  const [registrations, setRegistrations] = useState(() => getStoredEventRegistrations());
  const [schedulesMap, setSchedulesMap] = useState(() => getStoredCompetitionSchedules());

  const competitions = useMemo(() => {
    const src = Array.isArray(eventsList) && eventsList.length > 0 ? eventsList : storedEvents;
    return buildCompetitionList(src);
  }, [eventsList, storedEvents]);

  const [selectedCompOverride, setSelectedCompOverride] = useState(null);
  const activeCompId = useMemo(() => {
    if (
      selectedCompOverride &&
      competitions.some((c) => c.id === selectedCompOverride)
    ) {
      return selectedCompOverride;
    }
    if (
      initialCompetitionId &&
      competitions.some((c) => c.id === initialCompetitionId)
    ) {
      return initialCompetitionId;
    }
    return competitions[0]?.id || '';
  }, [selectedCompOverride, initialCompetitionId, competitions]);

  const selectedComp = useMemo(
    () => competitions.find((c) => c.id === activeCompId) || competitions[0] || null,
    [competitions, activeCompId]
  );

  // Sync events, registrations, and schedules live
  useEffect(() => {
    const syncEvents = () => setStoredEvents(getStoredEvents());
    const syncRegs = () => setRegistrations(getStoredEventRegistrations());
    const syncSchedules = () => setSchedulesMap(getStoredCompetitionSchedules());

    window.addEventListener('bsel_events_updated', syncEvents);
    window.addEventListener('bsel_event_registrations_updated', syncRegs);
    window.addEventListener('bsel_event_schedules_updated', syncSchedules);
    window.addEventListener('storage', syncEvents);
    window.addEventListener('storage', syncRegs);
    window.addEventListener('storage', syncSchedules);
    return () => {
      window.removeEventListener('bsel_events_updated', syncEvents);
      window.removeEventListener('bsel_event_registrations_updated', syncRegs);
      window.removeEventListener('bsel_event_schedules_updated', syncSchedules);
      window.removeEventListener('storage', syncEvents);
      window.removeEventListener('storage', syncRegs);
      window.removeEventListener('storage', syncSchedules);
    };
  }, []);

  // Derive current schedule for selected competition
  const compKey = selectedComp ? getCompetitionStorageKey(selectedComp) : '';
  const storedSchedule = schedulesMap[compKey];
  const savedEventDate =
    storedSchedule?.eventDate ?? parseEventDateToInput(selectedComp?.date);
  const savedDurationMinutes =
    Number(storedSchedule?.durationMinutes) > 0 ? Number(storedSchedule.durationMinutes) : 45;
  const slotsMap = useMemo(
    () => (storedSchedule?.slots && typeof storedSchedule.slots === 'object' ? storedSchedule.slots : {}),
    [storedSchedule]
  );

  // Per-competition editable draft state keyed by compKey (avoids setState in useEffect)
  const [settingsDrafts, setSettingsDrafts] = useState({});
  const activeDraft = settingsDrafts[compKey] || {};
  const draftEventDate = activeDraft.eventDate !== undefined ? activeDraft.eventDate : savedEventDate;
  const draftDurationMinutes =
    activeDraft.durationMinutes !== undefined ? activeDraft.durationMinutes : savedDurationMinutes;

  const updateDraftSetting = (field, value) => {
    if (!compKey) return;
    setSettingsDrafts((prev) => ({
      ...prev,
      [compKey]: {
        ...(prev[compKey] || {}),
        [field]: value,
      },
    }));
  };

  const handleSaveCompetitionSchedule = (e) => {
    e?.preventDefault();
    if (!selectedComp) return;
    const dur = Math.max(5, Number(draftDurationMinutes) || 45);
    const updated = saveCompetitionSettings(selectedComp, {
      eventDate: draftEventDate,
      durationMinutes: dur,
    });
    setSchedulesMap(updated);
    setSettingsDrafts((prev) => {
      const next = { ...prev };
      delete next[compKey];
      return next;
    });
    showToast(`Saved schedule for ${selectedComp.name} (${dur} mins)`);
  };

  // Match all student entries registered for the active competition across EVERY school
  const competitionEntries = useMemo(() => {
    if (!selectedComp) return [];
    const targetName = normalizeText(selectedComp.name);
    const matches = [];
    registrations.forEach((reg) => {
      const compEntries = Array.isArray(reg.competitions) ? reg.competitions : [];
      compEntries.forEach((entry) => {
        const entryIdMatch =
          entry.competitionId && String(entry.competitionId) === String(selectedComp.id);
        const entryNameMatch =
          entry.competitionName && normalizeText(entry.competitionName) === targetName;
        if (entryIdMatch || entryNameMatch) {
          matches.push({
            registrationId: reg.id,
            studentName: reg.studentName,
            dob: reg.dob,
            gender: reg.gender,
            className: reg.className,
            schoolName: reg.schoolName || 'Unspecified School',
            eventBranch: reg.eventBranch || '',
            parentName: reg.parentName,
            contactNumber: reg.contactNumber,
            applicationNumber: entry.applicationNumber,
            photo: entry.photo || reg.studentPhoto || null,
            registeredAt: reg.registeredAt,
            totalCompetitionsCount: compEntries.length,
          });
        }
      });
    });
    return matches;
  }, [selectedComp, registrations]);

  // Per-competition badge counts for competition switcher tabs
  const countByCompId = useMemo(() => {
    const counts = {};
    competitions.forEach((comp) => {
      const targetName = normalizeText(comp.name);
      let count = 0;
      registrations.forEach((reg) => {
        const compEntries = Array.isArray(reg.competitions) ? reg.competitions : [];
        if (
          compEntries.some(
            (e) =>
              (e.competitionId && String(e.competitionId) === String(comp.id)) ||
              (e.competitionName && normalizeText(e.competitionName) === targetName)
          )
        ) {
          count += 1;
        }
      });
      counts[comp.id] = count;
    });
    return counts;
  }, [competitions, registrations]);

  // Distinct schools registered in this competition
  const schoolOptions = useMemo(() => {
    const set = new Set();
    competitionEntries.forEach((e) => {
      if (e.schoolName) set.add(e.schoolName);
    });
    return Array.from(set).sort();
  }, [competitionEntries]);

  // Search & filters
  const [searchQuery, setSearchQuery] = useState('');
  const [schoolFilter, setSchoolFilter] = useState('All');
  const [slotStatusFilter, setSlotStatusFilter] = useState('All');

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return competitionEntries.filter((item) => {
      if (schoolFilter !== 'All' && item.schoolName !== schoolFilter) return false;
      const slot = slotsMap[item.applicationNumber];
      if (slotStatusFilter === 'Unallocated' && slot) return false;
      if (slotStatusFilter === 'Allocated' && (!slot || slot.status === 'Rescheduled')) return false;
      if (slotStatusFilter === 'Rescheduled' && slot?.status !== 'Rescheduled') return false;
      if (!q) return true;
      return (
        String(item.studentName || '').toLowerCase().includes(q) ||
        String(item.applicationNumber || '').toLowerCase().includes(q) ||
        String(item.schoolName || '').toLowerCase().includes(q) ||
        String(item.contactNumber || '').toLowerCase().includes(q) ||
        String(item.className || '').toLowerCase().includes(q)
      );
    });
  }, [competitionEntries, searchQuery, schoolFilter, slotStatusFilter, slotsMap]);

  // Selection state scoped per active competition
  const [selectedByComp, setSelectedByComp] = useState({});
  const selectedAppNos = useMemo(
    () => selectedByComp[compKey] || [],
    [selectedByComp, compKey]
  );

  const setSelectedAppNos = (updater) => {
    if (!compKey) return;
    setSelectedByComp((prev) => {
      const current = prev[compKey] || [];
      const next = typeof updater === 'function' ? updater(current) : updater;
      return { ...prev, [compKey]: next };
    });
  };

  const toggleSelectAppNo = (appNo) => {
    setSelectedAppNos((prev) =>
      prev.includes(appNo) ? prev.filter((a) => a !== appNo) : [...prev, appNo]
    );
  };

  const handleSelectAllFiltered = () => {
    const allFiltered = filteredEntries.map((e) => e.applicationNumber);
    if (
      allFiltered.length > 0 &&
      allFiltered.every((a) => selectedAppNos.includes(a))
    ) {
      setSelectedAppNos([]);
    } else {
      setSelectedAppNos(allFiltered);
    }
  };

  const handleSelectUnallocated = () => {
    const unallocated = filteredEntries
      .filter((e) => !slotsMap[e.applicationNumber])
      .map((e) => e.applicationNumber);
    setSelectedAppNos(unallocated);
    if (unallocated.length === 0) {
      showToast('All filtered students already have allocated time slots.');
    }
  };

  // Bulk time slot allocation panel state
  const [showBulkPanel, setShowBulkPanel] = useState(false);
  const [bulkMode, setBulkMode] = useState('staggered'); // 'staggered' | 'single'
  const [bulkStartTime, setBulkStartTime] = useState('09:00');
  const [bulkPerBatch, setBulkPerBatch] = useState(1);
  const [bulkGapMinutes, setBulkGapMinutes] = useState(0);
  const [bulkBatchPrefix, setBulkBatchPrefix] = useState('Batch');

  const handleApplyBulkAllocation = (e) => {
    e?.preventDefault();
    if (!selectedComp) return;
    if (selectedAppNos.length === 0) {
      alert('Please select at least one student to allocate time slots.');
      return;
    }
    const updated = allocateBulkTimeSlots(selectedComp, selectedAppNos, {
      mode: bulkMode,
      batchStartTime: bulkStartTime,
      durationMinutes: Number(draftDurationMinutes) || savedDurationMinutes,
      studentsPerBatch: Number(bulkPerBatch) || 1,
      gapMinutes: Number(bulkGapMinutes) || 0,
      batchPrefix: bulkBatchPrefix || 'Batch',
      slotDate: draftEventDate,
    });
    setSchedulesMap(updated);
    showToast(
      `Allocated time slots to ${selectedAppNos.length} student(s) in ${selectedComp.name}!`
    );
    setSelectedAppNos([]);
    setShowBulkPanel(false);
  };

  // Individual Allocate / Edit / Reschedule modal state
  const [editingEntry, setEditingEntry] = useState(null);
  const [indStartTime, setIndStartTime] = useState('09:00');
  const [indEndTime, setIndEndTime] = useState('09:45');
  const [indSlotDate, setIndSlotDate] = useState('');
  const [indBatchLabel, setIndBatchLabel] = useState('');

  const openIndividualSlotModal = (entry) => {
    const existing = slotsMap[entry.applicationNumber];
    const start = existing?.startTime || '09:00';
    const dur = Number(draftDurationMinutes) || savedDurationMinutes;
    const end = existing?.endTime || addMinutesToTime(start, dur);
    setEditingEntry(entry);
    setIndStartTime(start);
    setIndEndTime(end);
    setIndSlotDate(existing?.slotDate || draftEventDate || '');
    setIndBatchLabel(existing?.batchLabel || '');
  };

  const handleIndStartTimeChange = (newStart) => {
    setIndStartTime(newStart);
    const dur = Number(draftDurationMinutes) || savedDurationMinutes;
    setIndEndTime(addMinutesToTime(newStart, dur));
  };

  const handleSaveIndividualSlot = (e) => {
    e?.preventDefault();
    if (!selectedComp || !editingEntry) return;
    if (!indStartTime) {
      alert('Please choose a Start Time.');
      return;
    }
    const hadSlot = Boolean(slotsMap[editingEntry.applicationNumber]);
    const updated = allocateIndividualTimeSlot(
      selectedComp,
      editingEntry.applicationNumber,
      {
        startTime: indStartTime,
        endTime: indEndTime || addMinutesToTime(indStartTime, savedDurationMinutes),
        slotDate: indSlotDate || draftEventDate,
        batchLabel: indBatchLabel,
        isReschedule: hadSlot,
      }
    );
    setSchedulesMap(updated);
    showToast(
      hadSlot
        ? `Rescheduled time slot for ${editingEntry.studentName}!`
        : `Time slot allocated for ${editingEntry.studentName}!`
    );
    setEditingEntry(null);
  };

  const handleClearSlot = (entry) => {
    if (!selectedComp) return;
    if (!window.confirm(`Clear allocated time slot for ${entry.studentName}?`)) return;
    const updated = clearStudentTimeSlot(selectedComp, entry.applicationNumber);
    setSchedulesMap(updated);
    showToast(`Cleared time slot for ${entry.studentName}.`);
  };

  const allocatedCount = competitionEntries.filter(
    (e) => Boolean(slotsMap[e.applicationNumber])
  ).length;
  const unallocatedCount = competitionEntries.length - allocatedCount;

  if (!selectedComp) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500 font-semibold">
        No competitions available yet.
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      {/* Top Bar + Competition Selector */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer shrink-0 mt-0.5"
                title="Back to All Events"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-950 flex items-center gap-2 flex-wrap">
                <span>{selectedComp.name}</span>
                <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-900 text-[10px] font-black uppercase">
                  {selectedComp.category}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-mono font-black">
                  #{selectedComp.sNo}
                </span>
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
                Dedicated competition event page displaying all registered students from every school with individual & bulk exam time slot scheduling.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <label className="text-[11px] font-black text-slate-600 uppercase shrink-0">
              Competition:
            </label>
            <select
              value={selectedComp.id}
              onChange={(e) => {
                setSelectedCompOverride(e.target.value);
                setSchoolFilter('All');
                setSlotStatusFilter('All');
                setSearchQuery('');
              }}
              className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-black text-slate-900 outline-none focus:ring-2 focus:ring-amber-400/30"
            >
              {competitions.map((comp, idx) => (
                <option key={comp.id} value={comp.id}>
                  {idx + 1}. {comp.name} ({comp.category}) — {countByCompId[comp.id] || 0} Students
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Competition Quick Switcher Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {competitions.map((comp, idx) => {
            const isActive = comp.id === selectedComp.id;
            const count = countByCompId[comp.id] || 0;
            return (
              <button
                key={comp.id}
                type="button"
                onClick={() => {
                  setSelectedCompOverride(comp.id);
                  setSchoolFilter('All');
                  setSlotStatusFilter('All');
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
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Per-Competition Schedule Settings Card (Event Date + Examination Duration) */}
      <form
        onSubmit={handleSaveCompetitionSchedule}
        className="bg-gradient-to-r from-[#081d3d] via-[#0c234b] to-[#123068] text-white rounded-2xl p-4 sm:p-5 shadow-md space-y-4"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-amber-400 text-[10px] font-black uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Competition Schedule Configuration</span>
            </div>
            <h3 className="text-sm sm:text-base font-black">
              {selectedComp.name} — Event Date & Exam Duration
            </h3>
            <p className="text-[11px] text-blue-200/80">
              {selectedComp.place || 'Examination Centre'} • {selectedComp.venue || 'Official Venue'}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-center">
            <div className="bg-white/10 border border-white/15 rounded-xl px-3 py-2">
              <div className="text-lg font-black text-white">{competitionEntries.length}</div>
              <div className="text-[10px] font-bold text-blue-200">Registered</div>
            </div>
            <div className="bg-emerald-500/20 border border-emerald-400/30 rounded-xl px-3 py-2">
              <div className="text-lg font-black text-emerald-300">{allocatedCount}</div>
              <div className="text-[10px] font-bold text-emerald-200">Slots Allocated</div>
            </div>
            <div className="col-span-2 sm:col-span-1 bg-amber-400/15 border border-amber-300/30 rounded-xl px-3 py-2">
              <div className="text-lg font-black text-amber-300">{unallocatedCount}</div>
              <div className="text-[10px] font-bold text-amber-200">Pending Slots</div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end pt-3 border-t border-white/15">
          {/* Set Event Date */}
          <div className="md:col-span-4">
            <label className="block text-[11px] font-black text-blue-100 mb-1 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-amber-400" />
              <span>Event Date</span>
            </label>
            <input
              type="date"
              value={draftEventDate}
              onChange={(e) => updateDraftSetting('eventDate', e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white text-slate-900 text-xs font-black outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>

          {/* Set Examination Duration */}
          <div className="md:col-span-5">
            <label className="block text-[11px] font-black text-blue-100 mb-1 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              <span>Examination Duration (Minutes)</span>
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="number"
                min="5"
                max="480"
                step="5"
                value={draftDurationMinutes}
                onChange={(e) => updateDraftSetting('durationMinutes', e.target.value)}
                className="w-24 px-3 py-2 rounded-xl bg-white text-slate-900 text-xs font-black outline-none focus:ring-2 focus:ring-amber-400"
              />
              <div className="flex items-center gap-1 flex-wrap">
                {DURATION_PRESETS.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => updateDraftSetting('durationMinutes', mins)}
                    className={`px-2 py-1.5 rounded-lg text-[10px] font-black transition cursor-pointer ${
                      Number(draftDurationMinutes) === mins
                        ? 'bg-amber-400 text-[#0c234b]'
                        : 'bg-white/15 hover:bg-white/25 text-white'
                    }`}
                  >
                    {mins}m
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="md:col-span-3 flex justify-end">
            <button
              type="submit"
              className="w-full px-4 py-2.5 bg-amber-400 hover:bg-amber-300 text-[#0c234b] rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 shadow-sm cursor-pointer active:scale-95"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Save Event Schedule</span>
            </button>
          </div>
        </div>
      </form>

      {/* Toolbar: Search + School Filter + Bulk Selection Actions */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search student, App No, school, phone..."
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

            <select
              value={slotStatusFilter}
              onChange={(e) => setSlotStatusFilter(e.target.value)}
              className="px-3 py-2 text-xs border border-slate-300 rounded-xl font-bold text-slate-800 outline-none bg-slate-50"
            >
              <option value="All">All Slot Statuses</option>
              <option value="Unallocated">Pending Slot ({unallocatedCount})</option>
              <option value="Allocated">Allocated</option>
              <option value="Rescheduled">Rescheduled</option>
            </select>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleSelectAllFiltered}
              className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-black transition cursor-pointer"
            >
              {filteredEntries.length > 0 &&
              filteredEntries.every((e) => selectedAppNos.includes(e.applicationNumber))
                ? 'Unselect All'
                : 'Select All'}
            </button>
            <button
              type="button"
              onClick={handleSelectUnallocated}
              className="px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-[11px] font-black transition cursor-pointer"
            >
              Select Unallocated
            </button>
            <button
              type="button"
              onClick={() => {
                if (selectedAppNos.length === 0) {
                  const unallocated = filteredEntries
                    .filter((e) => !slotsMap[e.applicationNumber])
                    .map((e) => e.applicationNumber);
                  if (unallocated.length > 0) {
                    setSelectedAppNos(unallocated);
                  }
                }
                setShowBulkPanel((v) => !v);
              }}
              className="px-3.5 py-2 rounded-xl bg-[#0c234b] hover:bg-[#142f5c] text-white text-[11px] font-black transition flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5 text-amber-400" />
              <span>
                Bulk Allocate Slots {selectedAppNos.length > 0 ? `(${selectedAppNos.length})` : ''}
              </span>
            </button>
          </div>
        </div>

        {/* Bulk Time Slot Allocation Panel */}
        {showBulkPanel && (
          <form
            onSubmit={handleApplyBulkAllocation}
            className="bg-sky-50/70 border border-sky-200 rounded-2xl p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-black text-[#0c234b] flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-sky-700" />
                  <span>Bulk Time Slot Allocation — {selectedComp.name}</span>
                </h4>
                <p className="text-[11px] text-slate-600">
                  {selectedAppNos.length} student(s) selected • Duration:{' '}
                  <strong>{Number(draftDurationMinutes) || savedDurationMinutes} mins</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowBulkPanel(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
              <div>
                <label className="block font-black text-slate-700 mb-1">Allocation Mode</label>
                <select
                  value={bulkMode}
                  onChange={(e) => setBulkMode(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-bold outline-none"
                >
                  <option value="staggered">Auto Staggered Batches</option>
                  <option value="single">Same Slot for All Selected</option>
                </select>
              </div>

              <div>
                <label className="block font-black text-slate-700 mb-1">First Slot Start Time</label>
                <input
                  type="time"
                  required
                  value={bulkStartTime}
                  onChange={(e) => setBulkStartTime(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-bold outline-none"
                />
              </div>

              {bulkMode === 'staggered' && (
                <>
                  <div>
                    <label className="block font-black text-slate-700 mb-1">Students Per Batch</label>
                    <input
                      type="number"
                      min="1"
                      max="500"
                      value={bulkPerBatch}
                      onChange={(e) => setBulkPerBatch(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-bold outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-black text-slate-700 mb-1">Gap Between Batches (Min)</label>
                    <input
                      type="number"
                      min="0"
                      max="120"
                      step="5"
                      value={bulkGapMinutes}
                      onChange={(e) => setBulkGapMinutes(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-bold outline-none"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block font-black text-slate-700 mb-1">Batch Label Prefix</label>
                <input
                  type="text"
                  value={bulkBatchPrefix}
                  onChange={(e) => setBulkBatchPrefix(e.target.value)}
                  placeholder="e.g. Batch / Hall A"
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-bold outline-none"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-sky-200/80">
              <div className="text-[11px] font-semibold text-slate-600">
                Sample Batch 1:{' '}
                <strong className="text-[#0c234b]">
                  {buildTimeSlotLabel(
                    bulkStartTime,
                    addMinutesToTime(
                      bulkStartTime,
                      Number(draftDurationMinutes) || savedDurationMinutes
                    )
                  )}
                </strong>
                {bulkMode === 'staggered' && (
                  <>
                    {' '}
                    • Batch 2:{' '}
                    <strong className="text-[#0c234b]">
                      {(() => {
                        const dur = Number(draftDurationMinutes) || savedDurationMinutes;
                        const s2 = addMinutesToTime(
                          bulkStartTime,
                          dur + (Number(bulkGapMinutes) || 0)
                        );
                        return buildTimeSlotLabel(s2, addMinutesToTime(s2, dur));
                      })()}
                    </strong>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowBulkPanel(false)}
                  className="px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={selectedAppNos.length === 0}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl text-xs font-black transition cursor-pointer"
                >
                  Allocate Slots ({selectedAppNos.length})
                </button>
              </div>
            </div>
          </form>
        )}
      </div>

      {/* Registered Students List for This Competition (All Schools) */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {filteredEntries.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-2">
            <Users className="w-8 h-8 text-slate-300 mx-auto" />
            <div className="text-xs font-black text-slate-700">
              No students registered for {selectedComp.name} yet
            </div>
            <p className="text-[11px] text-slate-500 max-w-md mx-auto">
              Whenever a student is registered for {selectedComp.name} from any school, they will automatically appear here for date, duration, and time slot allocation.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Cards View */}
            <div className="lg:hidden divide-y divide-slate-100">
              {filteredEntries.map((entry) => {
                const slot = slotsMap[entry.applicationNumber];
                const isSelected = selectedAppNos.includes(entry.applicationNumber);

                return (
                  <div
                    key={entry.applicationNumber}
                    className={`p-3.5 space-y-2.5 ${isSelected ? 'bg-sky-50/50' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <button
                          type="button"
                          onClick={() => toggleSelectAppNo(entry.applicationNumber)}
                          className={`mt-1 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 cursor-pointer ${
                            isSelected
                              ? 'bg-[#0c234b] border-[#0c234b] text-white'
                              : 'bg-white border-slate-300'
                          }`}
                        >
                          {isSelected && <Check className="w-3.5 h-3.5 text-amber-400" />}
                        </button>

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
                          <div className="text-[10px] font-mono font-bold text-[#0c234b] mt-0.5">
                            {entry.applicationNumber}
                          </div>
                          <div className="text-[10.5px] text-slate-600 font-semibold flex items-center gap-1 mt-0.5">
                            <School className="w-3 h-3 text-sky-700 shrink-0" />
                            <span className="truncate">{entry.schoolName}</span>
                          </div>
                        </div>
                      </div>

                      <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-[10px] font-black shrink-0">
                        {entry.className}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                      <div>
                        {slot ? (
                          <div className="space-y-0.5">
                            <div className="text-xs font-black text-emerald-800 flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-emerald-600" />
                              <span>{slot.timeSlot}</span>
                            </div>
                            <div className="text-[10px] text-slate-500 font-semibold">
                              {slot.slotDate || draftEventDate || 'Date TBD'}
                              {slot.batchLabel ? ` • ${slot.batchLabel}` : ''} •{' '}
                              <span
                                className={
                                  slot.status === 'Rescheduled'
                                    ? 'text-amber-700 font-black'
                                    : 'text-emerald-700 font-black'
                                }
                              >
                                {slot.status}
                              </span>
                            </div>
                          </div>
                        ) : (
                          <span className="text-[11px] font-bold text-amber-700">
                            Time Slot Not Allocated
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openIndividualSlotModal(entry)}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-black transition cursor-pointer flex items-center gap-1 ${
                            slot
                              ? 'bg-amber-100 hover:bg-amber-200 text-amber-950'
                              : 'bg-[#0c234b] hover:bg-[#163e7c] text-white'
                          }`}
                        >
                          {slot ? (
                            <>
                              <RefreshCw className="w-3 h-3" />
                              <span>Reschedule</span>
                            </>
                          ) : (
                            <>
                              <Clock className="w-3 h-3 text-amber-400" />
                              <span>Allocate</span>
                            </>
                          )}
                        </button>
                        {slot && (
                          <button
                            type="button"
                            onClick={() => handleClearSlot(entry)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                            title="Clear time slot"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table View */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#081d3d] text-white uppercase text-[10px] tracking-wider font-black">
                  <tr>
                    <th className="py-3 px-3 w-10">
                      <button
                        type="button"
                        onClick={handleSelectAllFiltered}
                        className={`w-4.5 h-4.5 rounded border flex items-center justify-center cursor-pointer ${
                          filteredEntries.length > 0 &&
                          filteredEntries.every((e) => selectedAppNos.includes(e.applicationNumber))
                            ? 'bg-amber-400 border-amber-400 text-[#0c234b]'
                            : 'border-white/40 bg-white/10'
                        }`}
                      >
                        {filteredEntries.length > 0 &&
                          filteredEntries.every((e) =>
                            selectedAppNos.includes(e.applicationNumber)
                          ) && <Check className="w-3 h-3" />}
                      </button>
                    </th>
                    <th className="py-3 px-3">Student & Photo</th>
                    <th className="py-3 px-3">Application No.</th>
                    <th className="py-3 px-3">School Name</th>
                    <th className="py-3 px-3">Class & Contact</th>
                    <th className="py-3 px-3">Allocated Time Slot</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredEntries.map((entry) => {
                    const slot = slotsMap[entry.applicationNumber];
                    const isSelected = selectedAppNos.includes(entry.applicationNumber);

                    return (
                      <tr
                        key={entry.applicationNumber}
                        className={`transition ${isSelected ? 'bg-sky-50/70' : 'hover:bg-slate-50/70'}`}
                      >
                        <td className="py-3 px-3">
                          <button
                            type="button"
                            onClick={() => toggleSelectAppNo(entry.applicationNumber)}
                            className={`w-4.5 h-4.5 rounded border flex items-center justify-center cursor-pointer ${
                              isSelected
                                ? 'bg-[#0c234b] border-[#0c234b] text-white'
                                : 'bg-white border-slate-300'
                            }`}
                          >
                            {isSelected && <Check className="w-3 h-3 text-amber-400" />}
                          </button>
                        </td>

                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2.5">
                            {entry.photo ? (
                              <img
                                src={entry.photo}
                                alt={entry.studentName}
                                className="w-9 h-9 rounded-xl object-cover border border-slate-300 shrink-0"
                              />
                            ) : (
                              <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-900 font-black flex items-center justify-center shrink-0">
                                {String(entry.studentName || 'S').charAt(0).toUpperCase()}
                              </div>
                            )}
                            <div>
                              <div className="font-black text-slate-950">{entry.studentName}</div>
                              <div className="text-[10.5px] text-slate-500 font-semibold">
                                {entry.gender} • DOB: {entry.dob}
                                {entry.totalCompetitionsCount > 1 && (
                                  <span className="ml-1.5 px-1.5 py-0.2 rounded bg-indigo-50 text-indigo-700 font-black text-[9px]">
                                    {entry.totalCompetitionsCount} Events
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-3 whitespace-nowrap">
                          <span className="px-2.5 py-1 rounded-lg bg-sky-50 border border-sky-200 font-mono text-[11px] font-black text-[#0c234b] select-all">
                            {entry.applicationNumber}
                          </span>
                        </td>

                        <td className="py-3 px-3">
                          <div className="font-bold text-slate-800 flex items-center gap-1.5 max-w-[220px]">
                            <School className="w-3.5 h-3.5 text-sky-700 shrink-0" />
                            <span className="truncate">{entry.schoolName}</span>
                          </div>
                        </td>

                        <td className="py-3 px-3 whitespace-nowrap">
                          <span className="inline-block px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-900 font-black text-[10px]">
                            {entry.className}
                          </span>
                          <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                            <Phone className="w-3 h-3 text-emerald-600" />
                            <span>{entry.contactNumber}</span>
                          </div>
                        </td>

                        <td className="py-3 px-3 whitespace-nowrap">
                          {slot ? (
                            <div className="space-y-0.5">
                              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 font-black text-[11px]">
                                <Clock className="w-3.5 h-3.5 text-emerald-600" />
                                <span>{slot.timeSlot}</span>
                              </div>
                              <div className="text-[10px] text-slate-500 font-semibold flex items-center gap-1.5">
                                <span>{slot.slotDate || draftEventDate || 'Event Date TBD'}</span>
                                {slot.batchLabel && <span>• {slot.batchLabel}</span>}
                                <span
                                  className={`px-1.5 py-0.2 rounded font-black ${
                                    slot.status === 'Rescheduled'
                                      ? 'bg-amber-100 text-amber-800'
                                      : 'bg-emerald-100 text-emerald-800'
                                  }`}
                                >
                                  {slot.status}
                                </span>
                              </div>
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold">
                              Pending Slot
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openIndividualSlotModal(entry)}
                              className={`px-3 py-1.5 rounded-lg text-[11px] font-black transition cursor-pointer inline-flex items-center gap-1 ${
                                slot
                                  ? 'bg-amber-100 hover:bg-amber-200 text-amber-950'
                                  : 'bg-[#0c234b] hover:bg-[#163e7c] text-white'
                              }`}
                            >
                              {slot ? (
                                <>
                                  <Edit3 className="w-3 h-3" />
                                  <span>Edit / Reschedule</span>
                                </>
                              ) : (
                                <>
                                  <Clock className="w-3 h-3 text-amber-400" />
                                  <span>Allocate Slot</span>
                                </>
                              )}
                            </button>
                            {slot && (
                              <button
                                type="button"
                                onClick={() => handleClearSlot(entry)}
                                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                                title="Clear time slot"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Individual Slot Allocation / Edit / Reschedule Modal */}
      {editingEntry && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveIndividualSlot}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden"
          >
            <div className="bg-[#0c234b] text-white px-5 py-3.5 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black">
                  {slotsMap[editingEntry.applicationNumber]
                    ? 'Edit / Reschedule Time Slot'
                    : 'Allocate Individual Time Slot'}
                </h3>
                <p className="text-[11px] text-amber-300 font-semibold">
                  {selectedComp.name} • {editingEntry.applicationNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingEntry(null)}
                className="p-1 text-slate-300 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3.5 text-xs">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-2">
                <div>
                  <div className="font-black text-slate-950">{editingEntry.studentName}</div>
                  <div className="text-[11px] text-slate-500 font-semibold">
                    {editingEntry.schoolName} • {editingEntry.className}
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded bg-sky-100 text-[#0c234b] font-black text-[10px]">
                  {Number(draftDurationMinutes) || savedDurationMinutes} mins
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-black text-slate-800 mb-1">Start Time *</label>
                  <input
                    type="time"
                    required
                    value={indStartTime}
                    onChange={(e) => handleIndStartTimeChange(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-black text-slate-900 outline-none focus:border-[#0c234b]"
                  />
                </div>
                <div>
                  <label className="block font-black text-slate-800 mb-1">End Time *</label>
                  <input
                    type="time"
                    required
                    value={indEndTime}
                    onChange={(e) => setIndEndTime(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-black text-slate-900 outline-none focus:border-[#0c234b]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-black text-slate-800 mb-1">Event / Slot Date</label>
                  <input
                    type="date"
                    value={indSlotDate}
                    onChange={(e) => setIndSlotDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-900 outline-none focus:border-[#0c234b]"
                  />
                </div>
                <div>
                  <label className="block font-black text-slate-800 mb-1">Batch / Hall Note</label>
                  <input
                    type="text"
                    value={indBatchLabel}
                    onChange={(e) => setIndBatchLabel(e.target.value)}
                    placeholder="e.g. Batch 1 / Hall A"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-900 outline-none focus:border-[#0c234b]"
                  />
                </div>
              </div>

              <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 text-[11px] font-bold text-emerald-900 flex items-center justify-between">
                <span>Formatted Time Slot:</span>
                <span className="font-black text-emerald-950">
                  {buildTimeSlotLabel(indStartTime, indEndTime) || 'Select time'}
                </span>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingEntry(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#0c234b] hover:bg-[#142f5c] text-white text-xs font-black transition cursor-pointer"
              >
                {slotsMap[editingEntry.applicationNumber]
                  ? 'Save Rescheduled Slot'
                  : 'Allocate Time Slot'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
