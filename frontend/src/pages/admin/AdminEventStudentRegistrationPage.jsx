import React, { useState, useEffect, useMemo, useRef } from 'react';
import EventHallTicket, { EventSlipPrintArea, EVENT_SLIP_PRINT_CSS } from '../../components/EventHallTicket';
import {
  UserPlus,
  School,
  Upload,
  X,
  Check,
  Trash2,
  Phone,
  Search,
  Trophy,
  Ticket,
  Camera,
  CheckCircle2,
  Printer,
  Image as ImageIcon,
} from 'lucide-react';
import { ACADEMIC_STAGES } from '../../utils/academicStages';
import { getStoredEvents } from '../../data/eventsData';
import {
  getStoredEventRegistrations,
  generateUniqueEventApplicationNumber,
  addEventStudentRegistration,
  deleteEventStudentRegistration,
  getStoredCompetitionSchedules,
  getCompetitionStorageKey,
  parseEventDateToInput,
  formatTime12h,
} from '../../utils/eventBranchStorage';
import { getActiveSession } from '../../utils/authStorage';

const CLASS_OPTIONS = ACADEMIC_STAGES.map((s) => s.className);
const LEVEL_OPTIONS = [
  'Level 1',
  'Level 2',
  'Level 3',
  'Level 4',
  'Level 5',
  'Level 6',
  'Level 7',
  'Level 8',
  'Junior',
  'Senior',
  'Open',
];
const ENTRY_CATEGORY_OPTIONS = ['Individual', 'Team', 'Group A', 'Group B', 'Group C'];

const formatHallTicketDate = (raw) => {
  const s = String(raw || '').trim();
  if (!s) return '';
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) return `${iso[3]}-${iso[2]}-${iso[1]}`;
  return s;
};

const resolveAutomaticSchoolName = (activeEventBranch, schoolsList = []) => {
  const session = getActiveSession();
  if (session?.role === 'School' && (session.schoolName || session.institution || session.name)) {
    return session.schoolName || session.institution || session.name;
  }
  if (session?.schoolName && !String(session.schoolName).toLowerCase().includes('super admin')) {
    return session.schoolName;
  }

  const branchStr = String(activeEventBranch || session?.branch || '').trim();
  const branchClean = branchStr
    .toLowerCase()
    .replace(/\b(event|regional)?\s*branch\b/g, '')
    .trim();

  if (Array.isArray(schoolsList) && schoolsList.length > 0 && branchClean) {
    const matched = schoolsList.find(
      (s) =>
        s?.name &&
        (String(s.branchName || '').toLowerCase().includes(branchClean) ||
          String(s.city || '').toLowerCase().includes(branchClean) ||
          String(s.name || '').toLowerCase().includes(branchClean))
    );
    if (matched?.name) return matched.name;
  }

  if (branchStr) {
    return branchStr.startsWith('B★SEL') ? branchStr : `B★SEL ${branchStr}`;
  }
  return 'B★SEL Tenkasi Event Branch';
};

export default function AdminEventStudentRegistrationPage({
  activeEventBranch = 'Tenkasi Event Branch',
  eventsList = null,
  schoolsList = [],
  initialView = 'form', // 'form' | 'list' | 'both'
  hideHeader = false,
  showToast = () => {},
}) {
  const [storedEvents, setStoredEvents] = useState(() => getStoredEvents());
  const [registrations, setRegistrations] = useState(() => getStoredEventRegistrations());
  const [schedulesMap, setSchedulesMap] = useState(() => getStoredCompetitionSchedules());
  const [viewOverride, setViewOverride] = useState(null);
  const viewMode = 'list';
  const setViewMode = (mode) => setViewOverride({ forInitial: initialView, mode });

  const competitions = useMemo(() => {
    const source = Array.isArray(eventsList) && eventsList.length > 0 ? eventsList : storedEvents;
    return (source || []).map((ev, idx) => {
      const catLetters = String(ev?.category || ev?.eventName || 'EV')
        .replace(/[^A-Za-z]/g, '')
        .slice(0, 2)
        .toUpperCase() || 'EV';
      const numPart = String(ev?.sNo || idx + 1)
        .replace(/\D/g, '')
        .padStart(2, '0')
        .slice(-2);
      const id = `ev-${String(ev?.sNo || idx + 1).trim()}`;
      return {
        id,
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
  }, [eventsList, storedEvents]);

  const autoSchoolName = useMemo(
    () => resolveAutomaticSchoolName(activeEventBranch, schoolsList),
    [activeEventBranch, schoolsList]
  );

  // Form state
  const [studentName, setStudentName] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('Male');
  const [className, setClassName] = useState('Class 1');
  const [level, setLevel] = useState('Level 1');
  const [entryCategory, setEntryCategory] = useState('Individual');
  const [customSchoolName, setCustomSchoolName] = useState('');
  const [isSchoolCustom, setIsSchoolCustom] = useState(false);
  const schoolName = isSchoolCustom ? customSchoolName : autoSchoolName;
  const [studentPhoto, setStudentPhoto] = useState(null);
  const [parentName, setParentName] = useState('');
  const [contactNumber, setContactNumber] = useState('');

  // Multi-competition selection: { [compId]: { competitionId, applicationNumber, photo } }
  const [selectedComps, setSelectedComps] = useState({});

  // Search & Filter for registrations list
  const [regSearch, setRegSearch] = useState('');
  const [regCompFilter, setRegCompFilter] = useState('All');

  // Students selected in the list for bulk hall ticket printing
  const [selectedRegIds, setSelectedRegIds] = useState([]);

  // Hall ticket modal state
  const [receiptRecord, setReceiptRecord] = useState(null);
  const [slipItems, setSlipItems] = useState([]);

  const mainPhotoInputRef = useRef(null);

  useEffect(() => {
    const syncEvents = () => setStoredEvents(getStoredEvents());
    const syncRegistrations = () => setRegistrations(getStoredEventRegistrations());
    const syncSchedules = () => setSchedulesMap(getStoredCompetitionSchedules());
    window.addEventListener('bsel_events_updated', syncEvents);
    window.addEventListener('bsel_event_registrations_updated', syncRegistrations);
    window.addEventListener('bsel_event_schedules_updated', syncSchedules);
    window.addEventListener('storage', syncEvents);
    window.addEventListener('storage', syncRegistrations);
    window.addEventListener('storage', syncSchedules);
    return () => {
      window.removeEventListener('bsel_events_updated', syncEvents);
      window.removeEventListener('bsel_event_registrations_updated', syncRegistrations);
      window.removeEventListener('bsel_event_schedules_updated', syncSchedules);
      window.removeEventListener('storage', syncEvents);
      window.removeEventListener('storage', syncRegistrations);
      window.removeEventListener('storage', syncSchedules);
    };
  }, []);

  // Find the event details (venue, place, date, category) for a competition
  // Falls back to matching by name for registrations saved before competitionId existed
  const eventFor = (compId, compName = '') => {
    return (
      competitions.find((c) => c.id === compId) ||
      competitions.find((c) => c.name.toLowerCase() === String(compName).toLowerCase()) ||
      {}
    );
  };

  // One hall ticket per student, listing all of their competitions & schedule details
  const buildSlipItems = (reg) => {
    const comps = reg.competitions || [];
    if (comps.length === 0) return [];

    const latestSchedules =
      typeof window !== 'undefined' ? getStoredCompetitionSchedules() : schedulesMap;
    const events = comps.map((c) => eventFor(c.competitionId, c.competitionName));
    const unique = (list) =>
      Array.from(new Set(list.map((v) => String(v || '').trim()).filter(Boolean)));

    const appNos = unique(comps.map((c) => c.applicationNumber));
    const venues = unique(events.map((e) => e.venue || e.place));
    const dates = unique(
      comps.map((c, idx) => {
        const ev = events[idx];
        const key = getCompetitionStorageKey(ev) || c.competitionId || '';
        const sched = key ? latestSchedules[key] : null;
        const slot = sched?.slots?.[c.applicationNumber];
        const rawDate = slot?.slotDate || sched?.eventDate || parseEventDateToInput(ev.date) || ev.date;
        return formatHallTicketDate(rawDate);
      })
    );
    const times = unique(
      comps.map((c, idx) => {
        const ev = events[idx];
        const key = getCompetitionStorageKey(ev) || c.competitionId || '';
        const sched = key ? latestSchedules[key] : null;
        const slot = sched?.slots?.[c.applicationNumber];
        if (slot?.startTime) return formatTime12h(slot.startTime);
        return slot?.timeSlot || '';
      })
    );
    const durations = unique(
      comps.map((c, idx) => {
        const ev = events[idx];
        const key = getCompetitionStorageKey(ev) || c.competitionId || '';
        const sched = key ? latestSchedules[key] : null;
        const mins = Number(sched?.durationMinutes);
        return mins > 0 ? `${mins} Min` : '';
      })
    );
    const levels = unique(
      comps.map((c) => c.level || reg.level || reg.className || '')
    );
    const entryCats = unique(
      comps.map((c) => c.entryCategory || reg.entryCategory || 'Individual')
    );

    return [
      {
        registration: reg,
        competition: {
          competitionName: unique(comps.map((c) => c.competitionName)).join(', '),
          applicationNumber: appNos.join(' / '),
          photo: comps.find((c) => c.photo)?.photo || null,
          level: levels.join(', '),
          category: entryCats.join(', '),
        },
        event: {
          place: venues.join(', '),
          date: dates.join(', '),
          time: times.join(', '),
          duration: durations.join(', '),
          level: levels.join(', '),
          category: entryCats.join(', '),
        },
        hallTicketNo: appNos[0],
      },
    ];
  };

  // Opens the hall ticket modal for one or more students
  const openHallTicketsFor = (regs) => {
    const items = regs.flatMap((r) => buildSlipItems(r));
    if (items.length === 0) return;
    setSlipItems(items);
    setReceiptRecord({
      studentName: regs.length === 1 ? regs[0].studentName : `${regs.length} students`,
    });
  };

  const openSlips = (reg) => openHallTicketsFor([reg]);

  const closeSlips = () => {
    setReceiptRecord(null);
    setSlipItems([]);
  };

  const readImageFile = (file, cb) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('Please select a valid image file (JPG, PNG, etc.).');
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => cb(ev.target.result);
    reader.readAsDataURL(file);
  };

  const handleToggleCompetition = (comp) => {
    setSelectedComps((prev) => {
      const next = { ...prev };
      if (next[comp.id]) {
        delete next[comp.id];
        return next;
      }
      const reserved = Object.values(next)
        .map((c) => c.applicationNumber)
        .filter(Boolean);
      const appNo = generateUniqueEventApplicationNumber(comp.code || comp.name, reserved);
      next[comp.id] = {
        competitionId: comp.id,
        competitionName: comp.name,
        code: comp.code,
        applicationNumber: appNo,
        photo: null,
      };
      return next;
    });
  };

  const handleCompetitionPhotoUpload = (compId, file) => {
    readImageFile(file, (dataUrl) => {
      setSelectedComps((prev) => {
        if (!prev[compId]) return prev;
        return {
          ...prev,
          [compId]: {
            ...prev[compId],
            photo: dataUrl,
          },
        };
      });
    });
  };

  const handleClearCompetitionPhoto = (compId) => {
    setSelectedComps((prev) => {
      if (!prev[compId]) return prev;
      return {
        ...prev,
        [compId]: {
          ...prev[compId],
          photo: null,
        },
      };
    });
  };

  const selectedCompList = Object.values(selectedComps);

  const handleSubmitRegistration = (e) => {
    e.preventDefault();

    if (!studentName.trim()) {
      alert('Please enter the Student Name.');
      return;
    }
    if (!dob) {
      alert('Please select Date of Birth.');
      return;
    }
    if (!parentName.trim()) {
      alert('Please enter Parent / Guardian Name.');
      return;
    }
    const cleanDigits = contactNumber.replace(/\D/g, '');
    if (cleanDigits.length < 10) {
      alert('Please enter a valid 10-digit Contact Number.');
      return;
    }
    if (selectedCompList.length === 0) {
      alert('Please select at least one Competition.');
      return;
    }

    const res = addEventStudentRegistration({
      studentName,
      dob,
      gender,
      className,
      level,
      entryCategory,
      schoolName: schoolName || autoSchoolName,
      eventBranch: activeEventBranch,
      studentPhoto,
      parentName,
      contactNumber: cleanDigits.slice(-10),
      competitions: selectedCompList,
    });

    if (res.success) {
      setRegistrations(res.list);
      showToast(
        `Registered ${res.record.studentName} for ${res.record.competitions.length} competition(s)!`
      );

      // Open the hall tickets for the newly registered student
      openHallTicketsFor([res.record]);

      // Reset form cleanly while keeping automatic school name
      setStudentName('');
      setDob('');
      setGender('Male');
      setClassName('Class 1');
      setLevel('Level 1');
      setEntryCategory('Individual');
      setIsSchoolCustom(false);
      setCustomSchoolName('');
      setStudentPhoto(null);
      setParentName('');
      setContactNumber('');
      setSelectedComps({});
    }
  };

  const handleDeleteRegistration = (reg) => {
    if (!window.confirm(`Delete event registration for "${reg.studentName}"?`)) return;
    const updated = deleteEventStudentRegistration(reg.id);
    setRegistrations(updated);
    setSelectedRegIds((prev) => prev.filter((id) => id !== reg.id));
    showToast(`Deleted registration for ${reg.studentName}.`);
  };

  const filteredRegistrations = useMemo(() => {
    return (registrations || []).filter((reg) => {
      if (regCompFilter !== 'All') {
        const hasComp = (reg.competitions || []).some(
          (c) => String(c.competitionName || '').toLowerCase() === regCompFilter.toLowerCase()
        );
        if (!hasComp) return false;
      }
      if (regSearch.trim()) {
        const q = regSearch.toLowerCase().trim();
        const matchApp = (reg.competitions || []).some((c) =>
          String(c.applicationNumber || '').toLowerCase().includes(q)
        );
        const matchFields =
          String(reg.studentName || '').toLowerCase().includes(q) ||
          String(reg.schoolName || '').toLowerCase().includes(q) ||
          String(reg.parentName || '').toLowerCase().includes(q) ||
          String(reg.contactNumber || '').toLowerCase().includes(q) ||
          String(reg.className || '').toLowerCase().includes(q);
        if (!matchApp && !matchFields) return false;
      }
      return true;
    });
  }, [registrations, regCompFilter, regSearch]);

  // Selection helpers for the list
  const toggleRegSelect = (id) => {
    setSelectedRegIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const allFilteredSelected =
    filteredRegistrations.length > 0 &&
    filteredRegistrations.every((r) => selectedRegIds.includes(r.id));

  const toggleSelectAllFiltered = () => {
    const ids = filteredRegistrations.map((r) => r.id);
    setSelectedRegIds((prev) =>
      allFilteredSelected
        ? prev.filter((id) => !ids.includes(id))
        : Array.from(new Set([...prev, ...ids]))
    );
  };

  const selectedRegs = registrations.filter((r) => selectedRegIds.includes(r.id));

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      {/* Print CSS and print area: 3 hall tickets per A4 page */}
      <style>{EVENT_SLIP_PRINT_CSS}</style>
      <EventSlipPrintArea items={slipItems} />

      {/* Header Banner */}
      {!hideHeader && (
        <div className="bg-white p-3.5 sm:p-4.5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-black text-slate-950 flex items-center gap-2">
              <Trophy className="w-4 h-4 sm:w-5 sm:h-5 text-amber-500 shrink-0" />
              <span>Event Student Registration</span>
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
              View and manage registered students, school mappings, and unique Application Numbers.
            </p>
          </div>

          <span className="px-3 py-1.5 rounded-xl bg-[#0c234b] text-white text-[11px] font-black shadow-xs shrink-0">
            Registrations ({registrations.length})
          </span>
        </div>
      )}

      {/* =====================================================================
          EVENT STUDENT REGISTRATION FORM
         ===================================================================== */}
      {(viewMode === 'form' || viewMode === 'both') && (
        <form
          onSubmit={handleSubmitRegistration}
          className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
        >
          <div className="bg-gradient-to-r from-[#081d3d] via-[#0c234b] to-[#123068] px-4 sm:px-5 py-3.5 text-white flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-amber-400 shrink-0" />
              <div>
                <h3 className="text-xs sm:text-sm text-white font-black uppercase tracking-wide">
                  Student Registration — Competition Entry
                </h3>
                <p className="text-[10px] sm:text-[11px] text-blue-200/80">
                  Each selected competition automatically receives a unique Application Number.
                </p>
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-6 space-y-5 text-xs">
            {/* Row 1: Basic Student Info + Student Photo */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <div className="lg:col-span-9 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
                {/* Student Name */}
                <div className="sm:col-span-2 md:col-span-1">
                  <label className="block font-black text-slate-800 mb-1">
                    Student Name <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="Enter student full name"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-900 focus:bg-white focus:border-[#0c234b] focus:ring-2 focus:ring-[#0c234b]/10 outline-none"
                  />
                </div>

                {/* Date of Birth */}
                <div>
                  <label className="block font-black text-slate-800 mb-1">
                    Date of Birth <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-900 focus:bg-white focus:border-[#0c234b] focus:ring-2 focus:ring-[#0c234b]/10 outline-none"
                  />
                </div>

                {/* Gender */}
                <div>
                  <label className="block font-black text-slate-800 mb-1">
                    Gender <span className="text-rose-600">*</span>
                  </label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-900 focus:bg-white focus:border-[#0c234b] focus:ring-2 focus:ring-[#0c234b]/10 outline-none cursor-pointer"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                {/* Class / Grade */}
                <div>
                  <label className="block font-black text-slate-800 mb-1">
                    Class / Grade <span className="text-rose-600">*</span>
                  </label>
                  <select
                    value={className}
                    onChange={(e) => setClassName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-900 focus:bg-white focus:border-[#0c234b] focus:ring-2 focus:ring-[#0c234b]/10 outline-none cursor-pointer"
                  >
                    {CLASS_OPTIONS.map((cls) => (
                      <option key={cls} value={cls}>
                        {cls}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Level */}
                <div>
                  <label className="block font-black text-slate-800 mb-1">
                    Level <span className="text-rose-600">*</span>
                  </label>
                  <select
                    value={level}
                    onChange={(e) => setLevel(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-900 focus:bg-white focus:border-[#0c234b] focus:ring-2 focus:ring-[#0c234b]/10 outline-none cursor-pointer"
                  >
                    {LEVEL_OPTIONS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Entry Category (CAT) */}
                <div>
                  <label className="block font-black text-slate-800 mb-1">
                    Category (CAT) <span className="text-rose-600">*</span>
                  </label>
                  <select
                    value={entryCategory}
                    onChange={(e) => setEntryCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-900 focus:bg-white focus:border-[#0c234b] focus:ring-2 focus:ring-[#0c234b]/10 outline-none cursor-pointer"
                  >
                    {ENTRY_CATEGORY_OPTIONS.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                {/* School Name (Automatic) */}
                <div className="sm:col-span-2 md:col-span-1">
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-black text-slate-800 flex items-center gap-1.5">
                      <School className="w-3.5 h-3.5 text-sky-700" />
                      <span>School Name</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        if (!isSchoolCustom) {
                          setCustomSchoolName(autoSchoolName);
                        }
                        setIsSchoolCustom((v) => !v);
                      }}
                      className="text-[10px] font-bold text-sky-700 hover:underline cursor-pointer"
                    >
                      {isSchoolCustom ? 'Use Automatic' : 'Change School'}
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    readOnly={!isSchoolCustom}
                    value={schoolName}
                    onChange={(e) => setCustomSchoolName(e.target.value)}
                    placeholder="School Name (automatically filled)"
                    className={`w-full px-3 py-2 rounded-xl font-bold outline-none border ${
                      isSchoolCustom
                        ? 'bg-white border-sky-400 text-slate-900 focus:ring-2 focus:ring-sky-500/20'
                        : 'bg-sky-50/70 border-sky-200 text-sky-950 cursor-default'
                    }`}
                  />
                </div>

                {/* Parent / Guardian Name */}
                <div>
                  <label className="block font-black text-slate-800 mb-1">
                    Parent / Guardian Name <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={parentName}
                    onChange={(e) => setParentName(e.target.value)}
                    placeholder="Parent or Guardian full name"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-900 focus:bg-white focus:border-[#0c234b] focus:ring-2 focus:ring-[#0c234b]/10 outline-none"
                  />
                </div>

                {/* Contact Number */}
                <div className="sm:col-span-2 md:col-span-1">
                  <label className="block font-black text-slate-800 mb-1">
                    Contact Number <span className="text-rose-600">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      required
                      maxLength={14}
                      value={contactNumber}
                      onChange={(e) => setContactNumber(e.target.value)}
                      placeholder="10-digit mobile number"
                      className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-900 focus:bg-white focus:border-[#0c234b] focus:ring-2 focus:ring-[#0c234b]/10 outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Student Photo Upload Box */}
              <div className="lg:col-span-3 flex flex-col items-center justify-center bg-slate-50 border-2 border-dashed border-slate-300 rounded-2xl p-3.5 text-center">
                <span className="text-[11px] font-black text-slate-800 mb-2 flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5 text-amber-500" />
                  Student Photo
                </span>

                {studentPhoto ? (
                  <div className="relative w-28 h-32 rounded-xl overflow-hidden border-2 border-[#0c234b] shadow-sm bg-white">
                    <img
                      src={studentPhoto}
                      alt="Student preview"
                      className="w-full h-full object-cover object-top"
                    />
                    <button
                      type="button"
                      onClick={() => setStudentPhoto(null)}
                      className="absolute top-1 right-1 w-6 h-6 rounded-full bg-rose-600 text-white flex items-center justify-center shadow-sm hover:bg-rose-700 cursor-pointer"
                      title="Remove photo"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => mainPhotoInputRef.current?.click()}
                    className="w-28 h-32 rounded-xl bg-white border border-slate-200 hover:border-[#0c234b] flex flex-col items-center justify-center gap-1.5 text-slate-500 hover:text-[#0c234b] transition cursor-pointer shadow-2xs"
                  >
                    <Upload className="w-5 h-5 text-amber-500" />
                    <span className="text-[10px] font-black uppercase">Upload Photo</span>
                    <span className="text-[9px] text-slate-400">JPG / PNG</span>
                  </button>
                )}

                <input
                  ref={mainPhotoInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) readImageFile(f, setStudentPhoto);
                    e.target.value = '';
                  }}
                />
                {studentPhoto && (
                  <button
                    type="button"
                    onClick={() => mainPhotoInputRef.current?.click()}
                    className="mt-2 text-[10px] font-bold text-sky-700 hover:underline cursor-pointer"
                  >
                    Change Student Photo
                  </button>
                )}
              </div>
            </div>

            {/* Row 2: Competition Selection */}
            <div className="pt-4 border-t border-slate-200 space-y-3">
              <div>
                <h4 className="text-xs sm:text-sm font-black text-slate-950 flex items-center gap-1.5">
                  <Trophy className="w-4 h-4 text-amber-500" />
                  <span>Competition Selection</span>
                  <span className="text-rose-600">*</span>
                </h4>
                <p className="text-[11px] text-slate-500">
                  Select one or more competitions. Each selected competition gets a unique Application Number and optional separate photo upload.
                </p>
              </div>

              {/* Competitions Multi-Select Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {competitions.map((comp, idx) => {
                  const selEntry = selectedComps[comp.id];
                  const isSelected = Boolean(selEntry);

                  return (
                    <div
                      key={comp.id}
                      className={`rounded-2xl border p-3.5 transition flex flex-col justify-between gap-2.5 ${
                        isSelected
                          ? 'bg-sky-50/60 border-[#0c234b] ring-2 ring-[#0c234b]/10 shadow-xs'
                          : 'bg-slate-50/60 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {/* Top Checkbox + Competition Title */}
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleCompetition(comp)}
                          className="flex items-center gap-2.5 text-left flex-1 min-w-0 cursor-pointer"
                        >
                          <span
                            className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition ${
                              isSelected
                                ? 'bg-[#0c234b] border-[#0c234b] text-white'
                                : 'bg-white border-slate-300'
                            }`}
                          >
                            {isSelected && <Check className="w-3.5 h-3.5 text-amber-400" />}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="font-black text-slate-900 text-xs sm:text-sm truncate">
                              {idx + 1}. {comp.name}
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 mt-1">
                              <span className="px-1.5 py-0.5 rounded bg-sky-100 text-sky-900 text-[9px] font-black uppercase">
                                {comp.category}
                              </span>
                              <span className="text-[10px] font-mono font-bold text-slate-500">
                                {comp.code}
                              </span>
                              {comp.date && (
                                <span className="text-[10px] font-semibold text-slate-500">
                                  • {comp.date}
                                </span>
                              )}
                              {comp.fee && (
                                <span className="text-[10px] font-black text-emerald-700">
                                  • {comp.fee}
                                </span>
                              )}
                            </div>
                          </div>
                        </button>
                      </div>

                      {/* Selected State: Unique Application Number & Separate Photo Upload */}
                      {isSelected && (
                        <div className="pt-2 border-t border-sky-200/80 space-y-2">
                          <div className="flex items-center justify-between gap-1.5 bg-white px-2.5 py-1.5 rounded-lg border border-sky-200">
                            <span className="text-[10px] font-bold text-slate-500 uppercase">
                              App No:
                            </span>
                            <span className="font-mono text-[11px] font-black text-[#0c234b] select-all">
                              {selEntry.applicationNumber}
                            </span>
                          </div>

                          {/* Separate Photo Upload for this Competition */}
                          <div className="flex items-center justify-between gap-2 bg-white px-2.5 py-2 rounded-lg border border-slate-200">
                            <div className="flex items-center gap-2 min-w-0">
                              {selEntry.photo ? (
                                <img
                                  src={selEntry.photo}
                                  alt={`${comp.name} photo`}
                                  className="w-8 h-8 rounded-md object-cover border border-slate-300 shrink-0"
                                />
                              ) : (
                                <div className="w-8 h-8 rounded-md bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
                                  <ImageIcon className="w-4 h-4 text-slate-400" />
                                </div>
                              )}
                              <div className="min-w-0">
                                <div className="text-[10px] font-black text-slate-800 truncate">
                                  Competition Photo
                                </div>
                                <div className="text-[9px] text-slate-500 truncate">
                                  {selEntry.photo ? 'Separate photo uploaded' : 'Optional separate upload'}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <label className="px-2 py-1 rounded-md bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-800 text-[10px] font-black cursor-pointer transition">
                                {selEntry.photo ? 'Change' : 'Upload'}
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={(e) => {
                                    const f = e.target.files?.[0];
                                    if (f) handleCompetitionPhotoUpload(comp.id, f);
                                    e.target.value = '';
                                  }}
                                />
                              </label>
                              {selEntry.photo && (
                                <button
                                  type="button"
                                  onClick={() => handleClearCompetitionPhoto(comp.id)}
                                  className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                                  title="Clear competition photo"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Submit Bar */}
            <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="text-[11px] text-slate-500 font-semibold">
                {selectedCompList.length > 0 ? (
                  <span className="text-emerald-700 font-black">
                    Ready to generate {selectedCompList.length} unique Application Number
                    {selectedCompList.length > 1 ? 's' : ''}.
                  </span>
                ) : (
                  <span>Select at least 1 competition above to generate Application Number(s).</span>
                )}
              </div>

              <button
                type="submit"
                className="px-6 py-2.5 bg-[#0c234b] hover:bg-[#163e7c] text-white rounded-xl text-xs sm:text-sm font-black shadow-md transition flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99]"
              >
                <CheckCircle2 className="w-4 h-4 text-amber-400" />
                <span>Submit Event Registration</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* =====================================================================
          REGISTERED EVENT CANDIDATES LIST
         ===================================================================== */}
      {(viewMode === 'list' || viewMode === 'both') && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-3.5 sm:p-4 border-b border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
            <div>
              <h3 className="text-xs sm:text-sm font-black text-slate-950 flex items-center gap-2">
                <Ticket className="w-4 h-4 text-amber-500" />
                <span>Event Registrations & Application Numbers ({filteredRegistrations.length})</span>
              </h3>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <div className="relative sm:w-56">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={regSearch}
                  onChange={(e) => setRegSearch(e.target.value)}
                  placeholder="Search name, App No, phone..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-[#0c234b]"
                />
              </div>

              <select
                value={regCompFilter}
                onChange={(e) => setRegCompFilter(e.target.value)}
                className="px-3 py-1.5 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl outline-none cursor-pointer"
              >
                <option value="All">All Competitions</option>
                {competitions.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Bulk action bar, shown when students are selected */}
          {selectedRegIds.length > 0 && (
            <div className="px-3.5 sm:px-4 py-2.5 bg-sky-50 border-b border-sky-200 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-black text-[#0c234b]">
                {selectedRegIds.length} student(s) selected
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedRegIds([])}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-[11px] font-black text-slate-700 cursor-pointer"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={() => openHallTicketsFor(selectedRegs)}
                  className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#0c234b] text-[11px] font-black inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Selected (3 per A4)</span>
                </button>
              </div>
            </div>
          )}

          {filteredRegistrations.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400 font-semibold space-y-1">
              <Trophy className="w-8 h-8 text-slate-300 mx-auto" />
              <p>No event student registrations yet.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#081d3d] text-white uppercase text-[10px] tracking-wider font-black">
                  <tr>
                    <th className="py-3 px-3 w-10">
                      <input
                        type="checkbox"
                        checked={allFilteredSelected}
                        onChange={toggleSelectAllFiltered}
                        className="cursor-pointer"
                        title="Select all"
                      />
                    </th>
                    <th className="py-3 px-4">Student & School</th>
                    <th className="py-3 px-3">Class & DOB</th>
                    <th className="py-3 px-3">Parent & Contact</th>
                    <th className="py-3 px-3">Competitions & Unique Application Numbers</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRegistrations.map((reg) => (
                    <tr key={reg.id} className="hover:bg-slate-50/80 transition align-top">
                      <td className="py-3 px-3">
                        <input
                          type="checkbox"
                          checked={selectedRegIds.includes(reg.id)}
                          onChange={() => toggleRegSelect(reg.id)}
                          className="cursor-pointer"
                        />
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          {reg.studentPhoto ? (
                            <img
                              src={reg.studentPhoto}
                              alt={reg.studentName}
                              className="w-10 h-10 rounded-xl object-cover border border-slate-300 shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-900 font-black flex items-center justify-center shrink-0">
                              {String(reg.studentName || 'S').charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="font-black text-slate-950">{reg.studentName}</div>
                            <div className="text-[11px] text-slate-500 font-semibold truncate max-w-[200px]">
                              {reg.schoolName}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="flex flex-wrap items-center gap-1">
                          <span className="inline-block px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-900 font-black text-[10px]">
                            {reg.className}
                          </span>
                          {(reg.level || reg.competitions?.[0]?.level) && (
                            <span className="inline-block px-2 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-sky-900 font-black text-[10px]">
                              {reg.level || reg.competitions?.[0]?.level}
                            </span>
                          )}
                          <span className="inline-block px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-700 font-black text-[10px]">
                            {reg.entryCategory || 'Individual'}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-1">
                          {reg.gender} • {reg.dob}
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="font-bold text-slate-800">{reg.parentName}</div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <Phone className="w-3 h-3 text-emerald-600" />
                          <span>{reg.contactNumber}</span>
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <div className="flex flex-col gap-1.5">
                          {(reg.competitions || []).map((c) => (
                            <div
                              key={c.applicationNumber}
                              className="inline-flex items-center gap-2 bg-sky-50 border border-sky-200 rounded-lg px-2.5 py-1 w-fit"
                            >
                              {c.photo && (
                                <img
                                  src={c.photo}
                                  alt={c.competitionName}
                                  className="w-5 h-5 rounded object-cover border border-sky-300 shrink-0"
                                />
                              )}
                              <span className="font-black text-slate-900 text-[11px]">
                                {c.competitionName}
                              </span>
                              <span className="font-mono font-black text-[10.5px] bg-white text-[#0c234b] px-1.5 py-0.5 rounded border border-sky-200">
                                {c.applicationNumber}
                              </span>
                            </div>
                          ))}
                        </div>
                      </td>

                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openSlips(reg)}
                            className="px-2.5 py-1 rounded-lg bg-[#0c234b] hover:bg-[#163e7c] text-white text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer"
                            title="View Hall Ticket"
                          >
                            <Printer className="w-3 h-3 text-amber-400" />
                            <span>Hall Ticket</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteRegistration(reg)}
                            className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                            title="Delete registration"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          HALL TICKET PREVIEW MODAL
         ===================================================================== */}
      {receiptRecord && (
        <div className="fixed inset-0 z-[150] bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[92vh] flex flex-col border border-slate-200 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150">
            <div className="bg-[#0c234b] text-white px-5 py-4 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <div>
                  <h3 className="text-[22px] text-white">
                    {slipItems.length > 1 ? `${slipItems.length} Hall Tickets` : 'Hall Ticket'} — {receiptRecord.studentName}
                  </h3>
                  <p className="text-[11px] text-blue-200/80">
                    One hall ticket per Students. Printing puts 3 tickets on each A4 page.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeSlips}
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 bg-slate-100 space-y-4">
              {slipItems.map((item, i) => (
                <EventHallTicket key={`${item.competition?.applicationNumber}-${i}`} {...item} />
              ))}
            </div>

            <div className="flex justify-end gap-2 px-5 py-3 border-t border-slate-200 bg-white shrink-0">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-[#0c234b] rounded-xl text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Hall Ticket{slipItems.length > 1 ? 's' : ''}</span>
              </button>
              <button
                type="button"
                onClick={closeSlips}
                className="px-4 py-2 bg-[#0c234b] hover:bg-[#163e7c] text-white rounded-xl text-xs font-black cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}