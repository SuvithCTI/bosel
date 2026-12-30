import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Plus,
  Edit3,
  Trash2,
  Search,
  MapPin,
  UserPlus,
  Users
} from 'lucide-react';
import AdminEventCompetitionDetailPage from './AdminEventCompetitionDetailPage';
import { getStoredEventRegistrations } from '../../utils/eventBranchStorage';

export default function AdminEventsPage({
  filteredEvents,
  eventsList = [],
  setEditingEvent,
  setShowAddEventModal,
  handleDeleteEvent,
  eventSearch = '',
  setEventSearch,
  onOpenStudentRegistration,
  canManageEvents = true,
  showToast = () => {},
}) {
  const displayEvents = filteredEvents || eventsList || [];
  const [activeCompPageId, setActiveCompPageId] = useState(null);
  const [registrations, setRegistrations] = useState(() => getStoredEventRegistrations());

  useEffect(() => {
    const syncRegs = () => setRegistrations(getStoredEventRegistrations());
    window.addEventListener('bsel_event_registrations_updated', syncRegs);
    window.addEventListener('storage', syncRegs);
    return () => {
      window.removeEventListener('bsel_event_registrations_updated', syncRegs);
      window.removeEventListener('storage', syncRegs);
    };
  }, []);

  const countRegisteredForEvent = (event, index) => {
    const compId = `ev-${String(event?.sNo || index + 1).trim()}`;
    const targetName = String(event?.eventName || '').toLowerCase().trim();
    return registrations.reduce((count, reg) => {
      const hasMatch = (reg.competitions || []).some(
        (c) =>
          (c.competitionId && String(c.competitionId) === compId) ||
          (c.competitionName && String(c.competitionName).toLowerCase().trim() === targetName)
      );
      return count + (hasMatch ? 1 : 0);
    }, 0);
  };

  if (activeCompPageId) {
    return (
      <AdminEventCompetitionDetailPage
        eventsList={eventsList}
        initialCompetitionId={activeCompPageId === '__FIRST__' ? null : activeCompPageId}
        onBack={() => setActiveCompPageId(null)}
        showToast={showToast}
      />
    );
  }

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      <div className="bg-white p-4 sm:p-4.5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-black text-slate-950 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-amber-500" />
            <span>Public Event Page Management</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage competitions, Olympiads, dates, fees, venues, and live registration links on the B★SEL website.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
          {setEventSearch && (
            <div className="relative flex-1 sm:w-48">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={eventSearch}
                onChange={(e) => setEventSearch(e.target.value)}
                placeholder="Search events..."
                className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-xl outline-none font-medium focus:ring-1 focus:ring-amber-400"
              />
            </div>
          )}

          {onOpenStudentRegistration && (
            <button
              type="button"
              onClick={onOpenStudentRegistration}
              className="w-full sm:w-auto px-4 py-2 bg-[#0c234b] hover:bg-[#142f5c] text-white rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 shadow-sm cursor-pointer active:scale-95"
            >
              <UserPlus className="w-4 h-4 shrink-0 text-amber-400" />
              <span>Student Registration</span>
            </button>
          )}

          {canManageEvents && (
            <button
              type="button"
              onClick={() => setShowAddEventModal(true)}
              className="w-full sm:w-auto px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 shadow-sm cursor-pointer active:scale-95"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Publish New Event</span>
            </button>
          )}
        </div>
      </div>

      {/* Event List Container: Mobile Cards on Mobile, Full Table on Desktop */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        
        {/* MOBILE VIEW (lg:hidden): Clean, Simple Event Cards (No horizontal swipe) */}
        <div className="lg:hidden divide-y divide-slate-100">
          <div className="flex items-center justify-between px-3.5 py-2.5 bg-gradient-to-r from-amber-50 to-orange-50/50 border-b border-amber-100 text-xs font-bold text-slate-800">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
              State & National Events
            </span>
            <span className="text-[10px] font-black bg-white text-amber-800 px-2.5 py-0.5 rounded-full border border-amber-200 shadow-2xs">
              {displayEvents.length} Events
            </span>
          </div>

          {displayEvents.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400 font-semibold">
              No competitions or events found matching your search.
            </div>
          ) : (
            displayEvents.map((event, index) => {
              const sNo = event?.sNo || `0${index + 1}`;
              const compId = `ev-${String(sNo).trim()}`;
              const regCount = countRegisteredForEvent(event, index);
              return (
                <div key={sNo || index} className="p-3.5 space-y-2 hover:bg-slate-50/70 transition">
                  {/* Top Line: S.No + Event Title + Actions */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono text-[10px] font-black text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 shrink-0">
                          #{sNo}
                        </span>
                        <strong className="text-slate-950 text-xs font-black">
                          {event?.eventName || 'Unnamed Competition'}
                        </strong>
                      </div>

                      {/* Category Badge, Date & Registered Count */}
                      <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-50 text-sky-800 border border-sky-200 whitespace-nowrap shrink-0">
                          {event?.category || 'General'}
                        </span>
                        <span className="text-[11px] font-semibold text-slate-600 flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
                          <span>{event?.date || '-'}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setActiveCompPageId(compId)}
                          className="px-2 py-0.5 rounded text-[10px] font-black bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 flex items-center gap-1 cursor-pointer transition"
                        >
                          <Users className="w-3 h-3" />
                          <span>{regCount} Registered</span>
                        </button>
                      </div>
                    </div>

                    {/* Reg Fee & Action Buttons */}
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <span className="text-xs font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 shadow-2xs">
                        {event?.fee || '₹400'}
                      </span>
                      {canManageEvents && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setEditingEvent(event)}
                            className="px-2 py-1 text-slate-700 hover:text-white bg-slate-100 hover:bg-[#081d3d] rounded-lg transition cursor-pointer flex items-center gap-1 text-[11px] font-bold shadow-2xs active:scale-95"
                            title="Edit Event Details"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteEvent?.(event?.sNo, event?.eventName)}
                            className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer active:scale-95"
                            title="Delete Event"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Location & Venue Card */}
                  <div className="text-[11px] text-slate-500 bg-slate-50 p-2 rounded-xl border border-slate-100 flex items-start gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-slate-900 text-xs">
                        {event?.place || 'Venue'}
                      </div>
                      {event?.venue && (
                        <div className="text-[10.5px] text-slate-500 leading-snug mt-0.5">
                          {event.venue}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* DESKTOP VIEW (hidden lg:block): Full Event Table */}
        <div 
          className="hidden lg:block overflow-x-auto no-scrollbar admin-table-container"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          <table className="w-full text-left text-xs">
            <thead className="bg-[#081d3d] text-white uppercase text-[10px] tracking-wider font-black">
              <tr>
                <th className="py-3 px-4">S.No & Event</th>
                <th className="py-3 px-3">Category</th>
                <th className="py-3 px-3">Location & Venue</th>
                <th className="py-3 px-3">Event Date</th>
                <th className="py-3 px-3">Reg. Fee</th>
                <th className="py-3 px-3">Registered</th>
                <th className="py-3 px-3">Status</th>
                {canManageEvents && <th className="py-3 px-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {displayEvents.map((event, index) => {
                const sNo = event?.sNo || `0${index + 1}`;
                const compId = `ev-${String(sNo).trim()}`;
                const regCount = countRegisteredForEvent(event, index);
                return (
                <tr key={sNo || index} className="hover:bg-slate-50 transition">
                  <td className="py-3 px-4">
                    <span className="font-mono font-bold text-slate-400 mr-1.5">#{sNo}</span>
                    <button
                      type="button"
                      onClick={() => setActiveCompPageId(compId)}
                      className="text-slate-950 hover:text-sky-700 font-black text-xs hover:underline cursor-pointer text-left"
                    >
                      {event?.eventName || 'Unnamed Competition'}
                    </button>
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-50 text-sky-800 border border-sky-200 whitespace-nowrap">
                      {event?.category || 'General'}
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    <div className="text-slate-900 font-bold">{event?.place || 'Venue'}</div>
                    <div className="text-[10px] text-slate-500 truncate max-w-[200px]">{event?.venue || '-'}</div>
                  </td>
                  <td className="py-3 px-3 font-semibold text-slate-800 whitespace-nowrap">
                    {event?.date || '-'}
                  </td>
                  <td className="py-3 px-3 font-black text-emerald-700 whitespace-nowrap">
                    {event?.fee || '₹400'}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => setActiveCompPageId(compId)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-900 text-[10px] font-black transition cursor-pointer"
                    >
                      <Users className="w-3 h-3" />
                      <span>{regCount} Students</span>
                    </button>
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-100 text-emerald-800 border border-emerald-300">
                      {event?.status || 'Registration Open'}
                    </span>
                  </td>
                  {canManageEvents && (
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingEvent(event)}
                          className="px-2 py-1 text-slate-700 hover:text-white bg-slate-100 hover:bg-[#081d3d] rounded-lg transition cursor-pointer flex items-center gap-1 text-[11px] font-bold shadow-2xs"
                          title="Edit Event Details"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteEvent?.(event?.sNo, event?.eventName)}
                          className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                          title="Delete Event"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
                );
              })}
              {displayEvents.length === 0 && (
                <tr>
                  <td colSpan={canManageEvents ? 8 : 7} className="py-8 text-center text-slate-400 font-semibold">
                    No competitions or events found matching your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
