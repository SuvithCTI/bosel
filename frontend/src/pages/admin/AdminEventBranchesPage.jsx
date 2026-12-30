import React, { useState, useEffect, useMemo } from 'react';
import {
  Calendar,
  Plus,
  KeyRound,
  Copy,
  Check,
  Eye,
  EyeOff,
  Edit3,
  ShieldCheck,
  Search,
  X,
  Lock,
  Mail,
  Building,
  LogIn,
  ArrowRight,
  Trash2,
  MapPin
} from 'lucide-react';
import {
  getStoredEventBranches,
  getStoredEventBranchCredentials,
  getCredentialsForEventBranch,
  addEventBranch,
  saveEventBranchCredentials,
  deleteEventBranch,
} from '../../utils/eventBranchStorage';
import { validateCredentialId } from '../../utils/credentialValidator';

export default function AdminEventBranchesPage({
  eventsList = [],
  setActiveEventBranch,
  handleRoleSwitch,
  showToast = () => {},
}) {
  const [eventBranches, setEventBranches] = useState(() => getStoredEventBranches());
  const [credentialsMap, setCredentialsMap] = useState(() => getStoredEventBranchCredentials());
  const [branchSearch, setBranchSearch] = useState('');
  const [copiedKey, setCopiedKey] = useState(null);
  const [visiblePasswords, setVisiblePasswords] = useState({});

  // Add New Event Branch Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [newBranchForm, setNewBranchForm] = useState({
    name: '',
    city: '',
    coordinator: '',
    eventName: '',
    venue: '',
    phone: '',
    userId: '',
    password: '',
  });

  // Edit Credentials Modal State
  const [editingBranch, setEditingBranch] = useState(null);
  const [editEmail, setEditEmail] = useState('');
  const [editPassword, setEditPassword] = useState('');

  useEffect(() => {
    const syncAll = () => {
      setEventBranches(getStoredEventBranches());
      setCredentialsMap(getStoredEventBranchCredentials());
    };
    window.addEventListener('bsel_event_branches_updated', syncAll);
    window.addEventListener('bsel_event_branch_credentials_updated', syncAll);
    window.addEventListener('storage', syncAll);
    return () => {
      window.removeEventListener('bsel_event_branches_updated', syncAll);
      window.removeEventListener('bsel_event_branch_credentials_updated', syncAll);
      window.removeEventListener('storage', syncAll);
    };
  }, []);

  const copyToClipboard = (text, key) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    showToast(`Copied: ${text}`);
    setTimeout(() => {
      setCopiedKey((curr) => (curr === key ? null : curr));
    }, 2000);
  };

  const togglePasswordVisibility = (key) => {
    setVisiblePasswords((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const mergedBranches = useMemo(() => {
    return (eventBranches || []).map((branch) => {
      const creds =
        (branch.slug && credentialsMap?.[branch.slug]) ||
        Object.values(credentialsMap || {}).find(
          (c) => c.code === branch.code || c.branchCode === branch.code
        ) ||
        getCredentialsForEventBranch(branch);
      return {
        ...branch,
        creds,
      };
    });
  }, [eventBranches, credentialsMap]);

  const filteredBranches = useMemo(() => {
    if (!branchSearch.trim()) return mergedBranches;
    const term = branchSearch.toLowerCase().trim();
    return mergedBranches.filter(
      (b) =>
        b.name?.toLowerCase().includes(term) ||
        b.branchName?.toLowerCase().includes(term) ||
        b.city?.toLowerCase().includes(term) ||
        b.district?.toLowerCase().includes(term) ||
        b.code?.toLowerCase().includes(term) ||
        b.eventName?.toLowerCase().includes(term) ||
        b.coordinator?.toLowerCase().includes(term) ||
        b.creds?.email?.toLowerCase().includes(term) ||
        b.creds?.userId?.toLowerCase().includes(term)
    );
  }, [mergedBranches, branchSearch]);

  const handleCreateEventBranch = (e) => {
    e?.preventDefault();
    const res = addEventBranch(newBranchForm);
    if (!res.success) {
      alert(res.message || 'Unable to add event branch.');
      return;
    }
    setEventBranches(getStoredEventBranches());
    setCredentialsMap(getStoredEventBranchCredentials());
    setNewBranchForm({
      name: '',
      city: '',
      coordinator: '',
      eventName: '',
      venue: '',
      phone: '',
      userId: '',
      password: '',
    });
    setShowAddModal(false);
    showToast(`Added "${res.branch.name}" with event branch login credentials.`);
  };

  const handleOpenEditModal = (branch) => {
    const creds = branch.creds || getCredentialsForEventBranch(branch);
    setEditingBranch({
      slug: branch.slug || creds.slug,
      code: branch.code,
      name: branch.name || branch.branchName,
      district: branch.district || branch.city,
    });
    setEditEmail(creds.userId || creds.email || '');
    setEditPassword(creds.password || '');
  };

  const handleSaveCredentials = (e) => {
    e?.preventDefault();
    if (!editingBranch) return;

    if (!editEmail.trim()) {
      alert('User ID cannot be empty');
      return;
    }
    if (!editPassword.trim()) {
      alert('Password cannot be empty');
      return;
    }

    const credValidation = validateCredentialId(editEmail);
    if (!credValidation.isValid) {
      alert(credValidation.error);
      return;
    }

    const success = saveEventBranchCredentials(
      editingBranch.slug || editingBranch.code,
      credValidation.value,
      editPassword.trim()
    );
    if (success) {
      setCredentialsMap(getStoredEventBranchCredentials());
      showToast(`Credentials updated for ${editingBranch.name}!`);
      setEditingBranch(null);
    } else {
      alert('Failed to update credentials. Please try again.');
    }
  };

  const handleDeleteBranch = (branch) => {
    if (
      !window.confirm(
        `Delete "${branch.name}"? Its login credentials and event branch coordinator account will also be removed.`
      )
    ) {
      return;
    }

    const result = deleteEventBranch(branch);
    if (!result.success) {
      alert(result.message || 'Unable to delete the event branch.');
      return;
    }
    setEventBranches(getStoredEventBranches());
    setCredentialsMap(getStoredEventBranchCredentials());
    showToast(`${branch.name} deleted.`);
  };

  const handleEnterEventBranchAdmin = (branch) => {
    const branchLabel = branch.branchName || branch.name || `${branch.district} Event Branch`;
    if (setActiveEventBranch) {
      setActiveEventBranch(branchLabel);
    }
    if (handleRoleSwitch) {
      handleRoleSwitch('Event Branch Head', branchLabel);
    }
    showToast(`Directly accessed ${branch.name} Admin Portal`);
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      {/* Header Banner with Real-Time Search & Add New Event Branch */}
      <div className="bg-white p-3.5 sm:p-4.5 rounded-2xl border border-slate-200 shadow-sm flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 sm:gap-4">
        <div>
          <h2 className="text-sm sm:text-base font-black text-slate-950 flex items-center gap-2">
            <Calendar className="w-4 h-4 sm:w-5 sm:h-5 text-amber-500 shrink-0" />
            <span>Authorized Event Branches Network</span>
          </h2>
          <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
            Super Admin sets official Event Branch login credentials and can directly jump to any Event Branch Admin portal.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-2.5 w-full lg:w-auto">
          {/* Real-time Search */}
          <div className="relative flex-1 sm:w-56 lg:w-64 min-w-0">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={branchSearch}
              onChange={(e) => setBranchSearch(e.target.value)}
              placeholder="Search event branch name or code..."
              className="w-full text-xs font-semibold pl-8 pr-7 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0c234b]/20 focus:border-[#0c234b]"
            />
            {branchSearch && (
              <button
                type="button"
                onClick={() => setBranchSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                title="Clear search"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Add New Event Branch */}
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="w-full sm:w-auto px-4 py-2 bg-[#0c234b] hover:bg-[#163e7c] text-white rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 shadow-sm cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4 text-amber-400" />
            <span>Add New Event Branch</span>
          </button>
        </div>
      </div>

      {/* Event Branch Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        {filteredBranches.map((branch) => {
          const creds = branch.creds || getCredentialsForEventBranch(branch);
          const loginId = creds.userId || creds.email;
          const emailKey = `ev_email_${branch.code}_${creds.slug}`;
          const passKey = `ev_pass_${branch.code}_${creds.slug}`;
          const isPassVisible = !!visiblePasswords[passKey];

          return (
            <div
              key={branch.code || branch.id}
              className="bg-white p-3.5 sm:p-4.5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition flex flex-col justify-between gap-3"
            >
              {/* Event Branch Header */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0"></span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-black text-slate-950 leading-snug">{branch.name}</h3>
                    <p className="mt-0.5 text-[11px] text-slate-500">{branch.city || 'Tenkasi, Tamil Nadu'}</p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span className="font-mono text-[10px] font-black text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                    {branch.code}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDeleteBranch(branch)}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2 py-1 text-[10px] font-bold text-rose-700 transition hover:bg-rose-50 cursor-pointer"
                    title={`Delete ${branch.name}`}
                  >
                    <Trash2 className="h-3 w-3" />
                    Delete
                  </button>
                </div>
              </div>

              {/* Event Coordinator & Assigned Event Box */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 space-y-1">
                <p className="text-xs text-slate-700 font-medium">
                  Event Coordinator:{' '}
                  <span className="font-bold text-slate-900">{branch.coordinator || 'Event Coordinator'}</span>
                </p>
                {branch.eventName && (
                  <p className="text-[11px] text-slate-500 flex items-center gap-1 truncate" title={branch.eventName}>
                    <MapPin className="w-3 h-3 text-amber-500 shrink-0" />
                    <span className="truncate font-semibold text-slate-600">{branch.eventName}</span>
                  </p>
                )}
              </div>

              {/* OFFICIAL EVENT BRANCH LOGIN CREDENTIALS BOX */}
              <div className="rounded-xl border border-blue-200 bg-gradient-to-br from-blue-50/80 via-sky-50/40 to-white p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-blue-900">
                    <Lock className="w-3 h-3 text-blue-600" />
                    Event Branch Login Access
                  </span>
                  <button
                    type="button"
                    onClick={() => handleOpenEditModal(branch)}
                    className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-700 hover:text-blue-900 bg-blue-100/70 hover:bg-blue-200/80 px-2 py-0.5 rounded-md transition cursor-pointer"
                    title="Edit this event branch's login User ID and password"
                  >
                    <Edit3 className="w-2.5 h-2.5" />
                    Edit
                  </button>
                </div>

                {/* Email / User ID row */}
                <div className="flex items-center justify-between gap-1.5 bg-white/90 px-2.5 py-1.5 rounded-lg border border-blue-100 text-xs">
                  <div className="flex items-center gap-1.5 truncate">
                    <Mail className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                    <span className="font-mono text-[11px] font-semibold text-slate-800 truncate" title={loginId}>
                      {loginId}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(loginId, emailKey)}
                    className="p-1 text-slate-400 hover:text-blue-700 hover:bg-blue-50 rounded transition cursor-pointer shrink-0"
                    title="Copy User ID"
                  >
                    {copiedKey === emailKey ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>

                {/* Password row */}
                <div className="flex items-center justify-between gap-1.5 bg-white/90 px-2.5 py-1.5 rounded-lg border border-blue-100 text-xs">
                  <div className="flex items-center gap-1.5 truncate">
                    <KeyRound className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span className="font-mono text-[11px] font-semibold text-slate-800">
                      {isPassVisible ? creds.password : '••••••••••••'}
                    </span>
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => togglePasswordVisibility(passKey)}
                      className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded transition cursor-pointer"
                      title={isPassVisible ? 'Hide password' : 'Show password'}
                    >
                      {isPassVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(creds.password, passKey)}
                      className="p-1 text-slate-400 hover:text-blue-700 hover:bg-blue-50 rounded transition cursor-pointer"
                      title="Copy password"
                    >
                      {copiedKey === passKey ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* DIRECT EVENT BRANCH ACCESS BUTTON */}
              <button
                type="button"
                onClick={() => handleEnterEventBranchAdmin(branch)}
                className="w-full mt-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#0c234b] via-[#123068] to-[#1a448d] hover:from-[#123068] hover:to-[#2256ad] active:scale-[0.98] text-white text-xs font-black flex items-center justify-center gap-2 shadow-sm hover:shadow-md transition-all cursor-pointer group"
                title={`Directly login and open ${branch.name} Admin Portal`}
              >
                <LogIn className="w-3.5 h-3.5 text-amber-400 group-hover:scale-110 transition-transform" />
                <span>Go to Event Branch Admin</span>
                <ArrowRight className="w-3.5 h-3.5 text-amber-400 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </div>
          );
        })}

        {filteredBranches.length === 0 && (
          <div className="col-span-full bg-white p-8 rounded-2xl border border-slate-200 text-center space-y-2">
            <Building className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-sm font-black text-slate-800">
              {branchSearch
                ? `No event branches found matching "${branchSearch}"`
                : 'No event branches have been added yet.'}
            </p>
            {branchSearch && (
              <button
                type="button"
                onClick={() => setBranchSearch('')}
                className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
              >
                Clear search filter
              </button>
            )}
          </div>
        )}
      </div>

      {/* =========================================================================
          ADD NEW EVENT BRANCH MODAL
          ========================================================================= */}
      {showAddModal && (
        <div className="fixed inset-0 z-[150] bg-black/75 backdrop-blur-xs flex items-start justify-center p-3 sm:p-6 overflow-y-auto overscroll-contain">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-150 my-auto">
            <div className="bg-[#081d3d] text-white p-4 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-white">Add New Event Branch</h3>
                <p className="text-[11px] text-slate-300">
                  Assigns unique B★SEL Event Branch Code and sets Event Coordinator credentials
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateEventBranch} className="p-5 space-y-3.5 text-xs">
              <div className="space-y-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Event Branch Name *</label>
                  <input
                    type="text"
                    required
                    value={newBranchForm.name}
                    onChange={(e) => setNewBranchForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="e.g. B★SEL Madurai Event Branch"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none font-bold"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Location / District</label>
                    <input
                      type="text"
                      value={newBranchForm.city}
                      onChange={(e) => setNewBranchForm((p) => ({ ...p, city: e.target.value }))}
                      placeholder="e.g. Madurai, Tamil Nadu"
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Event Coordinator Name</label>
                    <input
                      type="text"
                      value={newBranchForm.coordinator}
                      onChange={(e) => setNewBranchForm((p) => ({ ...p, coordinator: e.target.value }))}
                      placeholder="e.g. Mr. R. Karthik"
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Primary Event / Championship</label>
                  {Array.isArray(eventsList) && eventsList.length > 0 ? (
                    <div className="space-y-1.5">
                      <input
                        type="text"
                        list="bsel-event-branch-events"
                        value={newBranchForm.eventName}
                        onChange={(e) => setNewBranchForm((p) => ({ ...p, eventName: e.target.value }))}
                        placeholder="Select or type Event Name..."
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none"
                      />
                      <datalist id="bsel-event-branch-events">
                        {eventsList.map((ev, idx) => (
                          <option key={ev.sNo || idx} value={ev.eventName} />
                        ))}
                      </datalist>
                    </div>
                  ) : (
                    <input
                      type="text"
                      value={newBranchForm.eventName}
                      onChange={(e) => setNewBranchForm((p) => ({ ...p, eventName: e.target.value }))}
                      placeholder="e.g. State Level Abacus Olympiad"
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none"
                    />
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-slate-100">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Login User ID (Phone or Email) *</label>
                    <input
                      type="text"
                      required
                      value={newBranchForm.userId}
                      onChange={(e) => setNewBranchForm((p) => ({ ...p, userId: e.target.value }))}
                      placeholder="bseleventmadurai@bsel.org"
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Login Password *</label>
                    <input
                      type="text"
                      required
                      value={newBranchForm.password}
                      onChange={(e) => setNewBranchForm((p) => ({ ...p, password: e.target.value }))}
                      placeholder="eventmaduraibsel"
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none font-mono font-bold"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded-xl font-bold hover:bg-slate-100 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#081d3d] hover:bg-[#123068] text-white rounded-xl font-black transition cursor-pointer"
                >
                  Add Event Branch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          EDIT SPECIFIC EVENT BRANCH CREDENTIALS MODAL
          ========================================================================= */}
      {editingBranch && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-md w-full border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 bg-[#0c234b] text-white flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black flex items-center gap-1.5">
                  <KeyRound className="w-4 h-4 text-amber-400" />
                  <span>Edit Event Branch Credentials</span>
                </h3>
                <p className="text-[11px] text-blue-200/80 mt-0.5 truncate">
                  {editingBranch.name} ({editingBranch.district})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingBranch(null)}
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCredentials} className="p-5 space-y-4">
              <div className="bg-blue-50/70 p-3 rounded-xl border border-blue-200/60 text-xs text-blue-900 space-y-1">
                <div className="font-black flex items-center gap-1.5 text-blue-950">
                  <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
                  Super Admin Credentials Assignment
                </div>
                <p className="text-[11px] text-blue-800/90 leading-relaxed">
                  Only through this email/phone and password can the event branch log in to the official B★SEL Event Branch Admin desk.
                </p>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-black text-slate-800 flex items-center justify-between">
                  <span>Event Branch Login User ID (10-digit Phone or Email)</span>
                  <span className="text-[10px] text-slate-400 font-normal">Set by Super Admin</span>
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                    placeholder="10-digit Mobile or Email ID"
                  />
                </div>
                <p className="text-[10px] text-slate-500">Must be a 10-digit phone number or valid email address.</p>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-black text-slate-800 flex items-center justify-between">
                  <span>Event Branch Login Password</span>
                  <span className="text-[10px] text-slate-400 font-normal">Set by Super Admin</span>
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={editPassword}
                    onChange={(e) => setEditPassword(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                    placeholder="eventdistrictbsel"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingBranch(null)}
                  className="px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#0c234b] hover:bg-[#163e7c] text-white rounded-xl text-xs font-black transition flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Save Credentials</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
