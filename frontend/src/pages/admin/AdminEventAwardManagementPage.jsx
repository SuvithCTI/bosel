import React, { useState, useEffect, useMemo } from 'react';
import {
  Award,
  Star,
  CheckCircle2,
  Search,
  Save,
  RotateCcw,
  School,
  AlertCircle,
  Sliders,
} from 'lucide-react';
import { getStoredEvents } from '../../data/eventsData';
import EventCertificateModal from '../../components/EventCertificateModal';
import {
  DEFAULT_AWARD_CATEGORIES,
  PARTICIPATION_ELIGIBILITY_OPTIONS,
  getStoredEventRegistrations,
  getStoredCompetitionMarks,
  getStoredCompetitionAwards,
  getCompetitionStorageKey,
  resolveAwardCategory,
  saveCompetitionAwardRules,
} from '../../utils/eventBranchStorage';

const buildCompetitionList = (events = []) =>
  (events || []).map((ev, idx) => ({
    id: `ev-${String(ev?.sNo || idx + 1).trim()}`,
    sNo: ev?.sNo || String(idx + 1).padStart(2, '0'),
    name: ev?.eventName || `Event ${idx + 1}`,
    category: ev?.category || 'Competition',
    date: ev?.date || '',
  }));

const normalizeText = (v) =>
  String(v || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

const BADGE_CLASS_MAP = {
  amber: 'bg-amber-100 text-amber-950 border-amber-300',
  indigo: 'bg-indigo-100 text-indigo-950 border-indigo-300',
  sky: 'bg-sky-100 text-sky-950 border-sky-300',
  emerald: 'bg-emerald-100 text-emerald-950 border-emerald-300',
  teal: 'bg-teal-100 text-teal-950 border-teal-300',
  violet: 'bg-violet-100 text-violet-950 border-violet-300',
  slate: 'bg-slate-100 text-slate-900 border-slate-300',
  rose: 'bg-rose-50 text-rose-800 border-rose-200',
  muted: 'bg-slate-50 text-slate-500 border-slate-200',
};

export default function AdminEventAwardManagementPage({
  eventsList = null,
  initialCompetitionId = null,
  showToast = () => {},
}) {
  const [storedEvents, setStoredEvents] = useState(() => getStoredEvents());
  const [registrations, setRegistrations] = useState(() => getStoredEventRegistrations());
  const [marksMap, setMarksMap] = useState(() => getStoredCompetitionMarks());
  const [awardsMap, setAwardsMap] = useState(() => getStoredCompetitionAwards());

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

  // Sync live updates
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

  const [selectedCertData, setSelectedCertData] = useState(null);

  const compKey = selectedComp ? getCompetitionStorageKey(selectedComp) : '';
  const storedAwardConfig = awardsMap[compKey];
  const savedCategories = useMemo(
    () =>
      Array.isArray(storedAwardConfig?.categories) && storedAwardConfig.categories.length === 7
        ? storedAwardConfig.categories
        : DEFAULT_AWARD_CATEGORIES,
    [storedAwardConfig]
  );
  const savedParticipationRule =
    storedAwardConfig?.participationRule || 'graded_within_range';
  const awardStatus = storedAwardConfig?.status || 'Pending Review';

  // Draft rules keyed per competition so switching competitions keeps separate state cleanly
  const [ruleDraftsByComp, setRuleDraftsByComp] = useState({});
  const compRuleDraft = ruleDraftsByComp[compKey] || {};
  const draftCategories = compRuleDraft.categories || savedCategories;
  const draftParticipationRule =
    compRuleDraft.participationRule !== undefined
      ? compRuleDraft.participationRule
      : savedParticipationRule;
  const hasUnsavedRuleChanges = Boolean(
    compRuleDraft.categories || compRuleDraft.participationRule !== undefined
  );

  const activeConfigForEval = useMemo(
    () => ({
      categories: draftCategories,
      participationRule: draftParticipationRule,
    }),
    [draftCategories, draftParticipationRule]
  );

  const updateTierRange = (tierId, field, rawVal) => {
    if (!compKey || awardStatus === 'Published') return;
    const nextCats = draftCategories.map((c) =>
      c.id === tierId ? { ...c, [field]: rawVal === '' ? '' : Number(rawVal) } : c
    );
    setRuleDraftsByComp((prev) => ({
      ...prev,
      [compKey]: {
        ...(prev[compKey] || {}),
        categories: nextCats,
      },
    }));
  };

  const updateParticipationRule = (val) => {
    if (!compKey || awardStatus === 'Published') return;
    setRuleDraftsByComp((prev) => ({
      ...prev,
      [compKey]: {
        ...(prev[compKey] || {}),
        participationRule: val,
      },
    }));
  };

  const handleSaveRules = (e) => {
    e?.preventDefault();
    if (!selectedComp || awardStatus === 'Published') return;
    const cleaned = draftCategories.map((c) => ({
      ...c,
      minPct: Number(c.minPct) || 0,
      maxPct: Number(c.maxPct) || 0,
    }));
    for (const tier of cleaned) {
      if (tier.minPct < 0 || tier.maxPct > 100 || tier.minPct > tier.maxPct) {
        alert(
          `Invalid percentage range for ${tier.name}: Min (${tier.minPct}%) cannot exceed Max (${tier.maxPct}%), and values must be between 0 and 100.`
        );
        return;
      }
    }
    const updated = saveCompetitionAwardRules(selectedComp, {
      categories: cleaned,
      participationRule: draftParticipationRule,
    });
    setAwardsMap(updated);
    setRuleDraftsByComp((prev) => {
      const next = { ...prev };
      delete next[compKey];
      return next;
    });
    showToast(`Saved award percentage rules for ${selectedComp.name}!`);
  };

  const handleResetDefaultRules = () => {
    if (!selectedComp || awardStatus === 'Published') return;
    if (!window.confirm(`Reset percentage ranges for ${selectedComp.name} to default ranges?`)) {
      return;
    }
    const defaults = DEFAULT_AWARD_CATEGORIES.map((c) => ({ ...c }));
    const updated = saveCompetitionAwardRules(selectedComp, {
      categories: defaults,
      participationRule: 'graded_within_range',
    });
    setAwardsMap(updated);
    setRuleDraftsByComp((prev) => {
      const next = { ...prev };
      delete next[compKey];
      return next;
    });
    showToast(`Reset ${selectedComp.name} award rules to defaults.`);
  };

  // Match registered students for active competition & pair with their entered marks + auto-assigned award
  const compMarksState = marksMap[compKey] || {};
  const compMarkEntries = useMemo(
    () =>
      compMarksState.entries && typeof compMarksState.entries === 'object'
        ? compMarksState.entries
        : {},
    [compMarksState.entries]
  );

  const awardRows = useMemo(() => {
    if (!selectedComp) return [];
    const targetName = normalizeText(selectedComp.name);
    const list = [];
    registrations.forEach((reg) => {
      const items = Array.isArray(reg.competitions) ? reg.competitions : [];
      items.forEach((item) => {
        const idMatch =
          item.competitionId && String(item.competitionId) === String(selectedComp.id);
        const nameMatch =
          item.competitionName && normalizeText(item.competitionName) === targetName;
        if (idMatch || nameMatch) {
          const markEntry = compMarkEntries[item.applicationNumber] || null;
          const hasMarks =
            markEntry !== null &&
            markEntry.obtainedMarks !== undefined &&
            markEntry.obtainedMarks !== '';
          const percentage = hasMarks ? markEntry.percentage : '';
          const award = resolveAwardCategory(percentage, hasMarks, activeConfigForEval);

          list.push({
            registrationId: reg.id,
            studentName: reg.studentName,
            schoolName: reg.schoolName || 'Unspecified School',
            className: reg.className,
            applicationNumber: item.applicationNumber,
            photo: item.photo || reg.studentPhoto || null,
            hasMarks,
            obtainedMarks: hasMarks ? markEntry.obtainedMarks : null,
            totalMarks: hasMarks ? markEntry.totalMarks : null,
            percentage,
            remarks: markEntry?.remarks || '',
            award,
          });
        }
      });
    });
    // Sort by highest percentage first
    return list.sort((a, b) => {
      const pa = a.hasMarks ? Number(a.percentage) : -1;
      const pb = b.hasMarks ? Number(b.percentage) : -1;
      return pb - pa;
    });
  }, [selectedComp, registrations, compMarkEntries, activeConfigForEval]);

  // Competition student counts for switcher pills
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

  // Tier counts summary
  const tierCounts = useMemo(() => {
    const counts = {};
    DEFAULT_AWARD_CATEGORIES.forEach((t) => {
      counts[t.id] = 0;
    });
    awardRows.forEach((row) => {
      if (counts[row.award.awardId] !== undefined) {
        counts[row.award.awardId] += 1;
      }
    });
    return counts;
  }, [awardRows]);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [awardFilter, setAwardFilter] = useState('All');
  const [schoolFilter, setSchoolFilter] = useState('All');
  const [showRulesPanel, setShowRulesPanel] = useState(true);

  const schoolOptions = useMemo(() => {
    const set = new Set();
    awardRows.forEach((r) => {
      if (r.schoolName) set.add(r.schoolName);
    });
    return Array.from(set).sort();
  }, [awardRows]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return awardRows.filter((row) => {
      if (awardFilter !== 'All' && row.award.awardId !== awardFilter) return false;
      if (schoolFilter !== 'All' && row.schoolName !== schoolFilter) return false;
      if (!q) return true;
      return (
        String(row.studentName || '').toLowerCase().includes(q) ||
        String(row.schoolName || '').toLowerCase().includes(q) ||
        String(row.applicationNumber || '').toLowerCase().includes(q) ||
        String(row.award.awardName || '').toLowerCase().includes(q)
      );
    });
  }, [awardRows, awardFilter, schoolFilter, searchQuery]);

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
              <span>Award Category Management</span>
              {(awardStatus === 'Published' || awardStatus === 'Approved') && (
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase border ${
                    awardStatus === 'Published'
                      ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                      : 'bg-sky-100 text-sky-900 border-sky-300'
                  }`}
                >
                  {awardStatus}
                </span>
              )}
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
              Configure percentage ranges & Participation Star eligibility rules per competition, automatically allocate awards from entered marks, then review, approve, and publish.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={selectedComp.id}
              onChange={(e) => {
                setSelectedCompOverride(e.target.value);
                setAwardFilter('All');
                setSchoolFilter('All');
                setSearchQuery('');
              }}
              className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-black text-slate-900 outline-none focus:ring-2 focus:ring-amber-400/30"
            >
              {competitions.map((comp, idx) => (
                <option key={comp.id} value={comp.id}>
                  {idx + 1}. {comp.name} ({countByCompId[comp.id] || 0} Students)
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setShowRulesPanel((v) => !v)}
              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 rounded-xl text-xs font-black transition flex items-center gap-1.5 cursor-pointer"
            >
              <Sliders className="w-3.5 h-3.5 text-[#0c234b]" />
              <span>{showRulesPanel ? 'Hide Rules' : 'Configure Ranges'}</span>
            </button>
          </div>
        </div>

        {/* Competition Switcher Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {competitions.map((comp, idx) => {
            const isActive = comp.id === selectedComp.id;
            const status = awardsMap[comp.id]?.status || 'Pending Review';
            return (
              <button
                key={comp.id}
                type="button"
                onClick={() => {
                  setSelectedCompOverride(comp.id);
                  setAwardFilter('All');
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
                {status === 'Published' && (
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Per-Competition Percentage Range & Participation Rule Configurator */}
      {showRulesPanel && (
        <form
          onSubmit={handleSaveRules}
          className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div>
              <h3 className="text-xs sm:text-sm font-black text-slate-950 flex items-center gap-1.5">
                <Star className="w-4 h-4 text-amber-500" />
                <span>Percentage Ranges & Participation Rules — {selectedComp.name}</span>
              </h3>
              <p className="text-[11px] text-slate-500">
                Configure ranges separately for {selectedComp.name}. Award categories recalculate automatically when marks are entered or ranges change.
              </p>
            </div>
            {awardStatus !== 'Published' && (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleResetDefaultRules}
                  className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Defaults</span>
                </button>
                <button
                  type="submit"
                  className={`px-3.5 py-1.5 rounded-xl text-[11px] font-black transition flex items-center gap-1 cursor-pointer ${
                    hasUnsavedRuleChanges
                      ? 'bg-amber-400 hover:bg-amber-300 text-[#0c234b]'
                      : 'bg-[#0c234b] hover:bg-[#142f5c] text-white'
                  }`}
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Rules</span>
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
            {draftCategories.map((tier) => (
              <div
                key={tier.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${
                      BADGE_CLASS_MAP[tier.badgeColor] || BADGE_CLASS_MAP.slate
                    }`}
                  >
                    {tier.rank}. {tier.name}
                  </span>
                  <span className="text-[10px] font-black text-slate-500">
                    {tierCounts[tier.id] || 0} Awarded
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                      Min %
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      disabled={awardStatus === 'Published'}
                      value={tier.minPct}
                      onChange={(e) => updateTierRange(tier.id, 'minPct', e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-black text-slate-900 disabled:bg-slate-100 outline-none focus:border-[#0c234b]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                      Max %
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      disabled={awardStatus === 'Published'}
                      value={tier.maxPct}
                      onChange={(e) => updateTierRange(tier.id, 'maxPct', e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-black text-slate-900 disabled:bg-slate-100 outline-none focus:border-[#0c234b]"
                    />
                  </div>
                </div>
              </div>
            ))}

            {/* Participation Star Eligibility Rule Box */}
            <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-3 space-y-2 flex flex-col justify-between">
              <div>
                <label className="block text-[10px] font-black uppercase text-[#0c234b] mb-1">
                  Participation Star Eligibility Rule
                </label>
                <select
                  disabled={awardStatus === 'Published'}
                  value={draftParticipationRule}
                  onChange={(e) => updateParticipationRule(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-sky-300 bg-white text-[11px] font-bold text-slate-900 disabled:bg-slate-100 outline-none"
                >
                  {PARTICIPATION_ELIGIBILITY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <p className="text-[10px] text-slate-600 leading-snug">
                {
                  PARTICIPATION_ELIGIBILITY_OPTIONS.find(
                    (o) => o.value === draftParticipationRule
                  )?.description
                }
              </p>
            </div>
          </div>
        </form>
      )}

      {/* Search & Filter Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-3.5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search student, school, app no, or award..."
            className="w-full pl-8 pr-3 py-2 text-xs border border-slate-300 rounded-xl outline-none font-semibold focus:border-[#0c234b]"
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <select
            value={awardFilter}
            onChange={(e) => setAwardFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-300 rounded-xl font-bold text-slate-800 outline-none bg-slate-50"
          >
            <option value="All">All Award Categories</option>
            {DEFAULT_AWARD_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({tierCounts[c.id] || 0})
              </option>
            ))}
            <option value="not-qualified">Not Qualified</option>
            <option value="pending-marks">Pending Marks</option>
          </select>

          <select
            value={schoolFilter}
            onChange={(e) => setSchoolFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-300 rounded-xl font-bold text-slate-800 outline-none bg-slate-50"
          >
            <option value="All">All Schools ({schoolOptions.length})</option>
            {schoolOptions.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Auto-Allocated Award Review Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {filteredRows.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-2">
            <AlertCircle className="w-8 h-8 text-slate-300 mx-auto" />
            <div className="text-xs font-black text-slate-700">
              No student award records match the filter in {selectedComp.name}
            </div>
            <p className="text-[11px] text-slate-500 max-w-md mx-auto">
              Enter student marks in Event Day / Mark Entry to automatically compute percentages and allocate the 7 Star award tiers.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Cards View */}
            <div className="lg:hidden divide-y divide-slate-100">
              {filteredRows.map((row) => (
                <div key={row.applicationNumber} className="p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      {row.photo ? (
                        <img
                          src={row.photo}
                          alt={row.studentName}
                          className="w-10 h-10 rounded-xl object-cover border border-slate-300 shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-900 font-black flex items-center justify-center shrink-0">
                          {String(row.studentName || 'S').charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="font-black text-slate-950 text-xs truncate">
                          {row.studentName}
                        </div>
                        <div className="text-[10.5px] font-semibold text-slate-600 flex items-center gap-1 mt-0.5">
                          <School className="w-3 h-3 text-sky-700 shrink-0" />
                          <span className="truncate">{row.schoolName}</span>
                        </div>
                        <div className="text-[10px] font-mono font-black text-[#0c234b] mt-0.5">
                          {row.applicationNumber}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-black border shrink-0 ${
                        BADGE_CLASS_MAP[row.award.badgeColor] || BADGE_CLASS_MAP.slate
                      }`}
                    >
                      {row.award.awardName}
                    </span>
                  </div>

                  <div className="flex items-center justify-between bg-slate-50 px-3 py-2 rounded-xl border border-slate-200 text-xs">
                    <span className="font-bold text-slate-600">
                      Marks:{' '}
                      <strong className="text-slate-950">
                        {row.hasMarks ? `${row.obtainedMarks} / ${row.totalMarks}` : 'Pending'}
                      </strong>
                    </span>
                    <span className="font-black text-[#0c234b]">
                      {row.hasMarks ? `${row.percentage}%` : '--%'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setSelectedCertData({
                        studentName: row.studentName,
                        schoolName: row.schoolName,
                        applicationNumber: row.applicationNumber,
                        photo: row.photo,
                        className: row.className,
                        competitionName: selectedComp.name,
                        category: selectedComp.category,
                        awardName: row.award.awardName,
                        hasMarks: row.hasMarks,
                        obtainedMarks: row.obtainedMarks,
                        totalMarks: row.totalMarks,
                        percentage: row.percentage,
                      })
                    }
                    className="w-full py-2 bg-[#0c234b] hover:bg-[#142f5c] text-white rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Award className="w-3.5 h-3.5 text-amber-400" />
                    <span>View / Download Certificate</span>
                  </button>
                </div>
              ))}
            </div>

            {/* Desktop Table View */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#081d3d] text-white uppercase text-[10px] tracking-wider font-black">
                  <tr>
                    <th className="py-3 px-4">Student Name</th>
                    <th className="py-3 px-3">School Name</th>
                    <th className="py-3 px-3">Application No.</th>
                    <th className="py-3 px-3">Marks</th>
                    <th className="py-3 px-3">Percentage</th>
                    <th className="py-3 px-4">Allocated Award Category</th>
                    <th className="py-3 px-4 text-right">Certificate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRows.map((row) => (
                    <tr key={row.applicationNumber} className="hover:bg-slate-50/70 transition">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          {row.photo ? (
                            <img
                              src={row.photo}
                              alt={row.studentName}
                              className="w-8 h-8 rounded-lg object-cover border border-slate-300 shrink-0"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-lg bg-sky-100 text-sky-900 font-black flex items-center justify-center shrink-0">
                              {String(row.studentName || 'S').charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <div className="font-black text-slate-950">{row.studentName}</div>
                            <div className="text-[10px] text-slate-500 font-semibold">
                              {row.className}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-800 max-w-[220px] truncate">
                          {row.schoolName}
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="px-2 py-1 rounded-lg bg-sky-50 border border-sky-200 font-mono text-[11px] font-black text-[#0c234b]">
                          {row.applicationNumber}
                        </span>
                      </td>

                      <td className="py-3 px-3 font-bold text-slate-800 whitespace-nowrap">
                        {row.hasMarks ? `${row.obtainedMarks} / ${row.totalMarks}` : 'Pending Marks'}
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="font-black text-slate-950">
                          {row.hasMarks ? `${row.percentage}%` : '--'}
                        </span>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black border ${
                            BADGE_CLASS_MAP[row.award.badgeColor] || BADGE_CLASS_MAP.slate
                          }`}
                        >
                          <Star className="w-3 h-3 fill-current opacity-80" />
                          <span>{row.award.awardName}</span>
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedCertData({
                              studentName: row.studentName,
                              schoolName: row.schoolName,
                              applicationNumber: row.applicationNumber,
                              photo: row.photo,
                              className: row.className,
                              competitionName: selectedComp.name,
                              category: selectedComp.category,
                              awardName: row.award.awardName,
                              hasMarks: row.hasMarks,
                              obtainedMarks: row.obtainedMarks,
                              totalMarks: row.totalMarks,
                              percentage: row.percentage,
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0c234b] hover:bg-[#142f5c] text-white rounded-xl text-[11px] font-black transition cursor-pointer shadow-xs active:scale-95"
                        >
                          <Award className="w-3.5 h-3.5 text-amber-400" />
                          <span>Certificate</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      <EventCertificateModal
        isOpen={Boolean(selectedCertData)}
        onClose={() => setSelectedCertData(null)}
        data={selectedCertData}
      />
    </div>
  );
}
