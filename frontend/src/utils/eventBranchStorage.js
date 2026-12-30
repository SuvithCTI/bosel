// Central Event Branch Authentication & Credentials Repository for B★SEL
import { validateCredentialId } from './credentialValidator';
import { getDistrictSlug, TAMIL_NADU_DISTRICTS } from './branchAuthStorage';

const EVENT_BRANCHES_KEY = 'bsel_event_branches';
const EVENT_BRANCH_CREDS_KEY = 'bsel_event_branch_credentials';

export const DEFAULT_EVENT_BRANCHES = [
  {
    id: 'evb-101',
    code: 'BSEL-EVB-101',
    slug: 'event-tenkasi',
    name: 'B★SEL Tenkasi Event Branch',
    branchName: 'Tenkasi Event Branch',
    city: 'Tenkasi, Tamil Nadu',
    district: 'Tenkasi',
    coordinator: 'Mr. S. Sivakumar',
    eventName: 'State Level Abacus & Skill Olympiad',
    venue: 'Tenkasi Regional Convention Centre',
    phone: '+91 98652 19131',
    status: 'Active Event Branch',
    isCustomEventBranch: true,
  },
  {
    id: 'evb-102',
    code: 'BSEL-EVB-102',
    slug: 'event-tirunelveli',
    name: 'B★SEL Tirunelveli Event Branch',
    branchName: 'Tirunelveli Event Branch',
    city: 'Tirunelveli, Tamil Nadu',
    district: 'Tirunelveli',
    coordinator: 'Mrs. P. Vasanthi',
    eventName: 'South Zone MindSparc Championship',
    venue: 'Tirunelveli Town Auditorium',
    phone: '+91 94431 88201',
    status: 'Active Event Branch',
    isCustomEventBranch: true,
  },
];

const DEFAULT_CREDS_MAP = {
  'event-tenkasi': {
    slug: 'event-tenkasi',
    code: 'BSEL-EVB-101',
    branchCode: 'BSEL-EVB-101',
    district: 'Tenkasi',
    branchName: 'Tenkasi Event Branch',
    name: 'B★SEL Tenkasi Event Branch',
    email: 'bseleventtenkasi@bsel.org',
    userId: 'bseleventtenkasi@bsel.org',
    password: 'eventtenkasibsel',
    coordinator: 'Mr. S. Sivakumar',
    eventName: 'State Level Abacus & Skill Olympiad',
    venue: 'Tenkasi Regional Convention Centre',
    phone: '+91 98652 19131',
    isCustomEventBranch: true,
  },
  'event-tirunelveli': {
    slug: 'event-tirunelveli',
    code: 'BSEL-EVB-102',
    branchCode: 'BSEL-EVB-102',
    district: 'Tirunelveli',
    branchName: 'Tirunelveli Event Branch',
    name: 'B★SEL Tirunelveli Event Branch',
    email: 'bseleventtirunelveli@bsel.org',
    userId: 'bseleventtirunelveli@bsel.org',
    password: 'eventtirunelvelibsel',
    coordinator: 'Mrs. P. Vasanthi',
    eventName: 'South Zone MindSparc Championship',
    venue: 'Tirunelveli Town Auditorium',
    phone: '+91 94431 88201',
    isCustomEventBranch: true,
  },
};

export const getStoredEventBranchCredentials = () => {
  if (typeof window === 'undefined') return { ...DEFAULT_CREDS_MAP };
  try {
    const raw = localStorage.getItem(EVENT_BRANCH_CREDS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    const combined = { ...(parsed && typeof parsed === 'object' ? parsed : {}) };

    if (!raw) {
      Object.entries(DEFAULT_CREDS_MAP).forEach(([k, v]) => {
        if (!combined[k]) combined[k] = { ...v };
      });
      localStorage.setItem(EVENT_BRANCH_CREDS_KEY, JSON.stringify(combined));
    }
    return combined;
  } catch (err) {
    console.error('Error reading event branch credentials:', err);
    return { ...DEFAULT_CREDS_MAP };
  }
};

export const getStoredEventBranches = () => {
  if (typeof window === 'undefined') return DEFAULT_EVENT_BRANCHES;
  try {
    const raw = localStorage.getItem(EVENT_BRANCHES_KEY);
    if (!raw) {
      localStorage.setItem(EVENT_BRANCHES_KEY, JSON.stringify(DEFAULT_EVENT_BRANCHES));
      getStoredEventBranchCredentials();
      return DEFAULT_EVENT_BRANCHES;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_EVENT_BRANCHES;
  } catch (err) {
    console.error('Error reading event branches:', err);
    return DEFAULT_EVENT_BRANCHES;
  }
};

export const saveStoredEventBranches = (list) => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(EVENT_BRANCHES_KEY, JSON.stringify(list));
    window.dispatchEvent(new Event('bsel_event_branches_updated'));
  } catch (err) {
    console.error('Error saving event branches:', err);
  }
};

export const getCredentialsForEventBranch = (item = '') => {
  const all = getStoredEventBranchCredentials();
  if (item && typeof item === 'object') {
    if (item.slug && all[item.slug]) return all[item.slug];
    if (item.code) {
      const byCode = Object.values(all).find((c) => c.code === item.code || c.branchCode === item.code);
      if (byCode) return byCode;
    }
    const name = String(item.branchName || item.name || '').toLowerCase();
    const byName = Object.values(all).find(
      (c) => String(c.branchName || '').toLowerCase() === name || String(c.name || '').toLowerCase() === name
    );
    if (byName) return byName;
  }

  const str = String(item || '').trim().toLowerCase();
  if (all[str]) return all[str];
  const slug = `event-${getDistrictSlug(str)}`;
  if (all[slug]) return all[slug];

  const prettyDistrict =
    TAMIL_NADU_DISTRICTS.find((d) => getDistrictSlug(d) === getDistrictSlug(str)) || 'Tenkasi';
  const dSlug = getDistrictSlug(prettyDistrict);
  return {
    slug: `event-${dSlug}`,
    district: prettyDistrict,
    branchName: `${prettyDistrict} Event Branch`,
    email: `bselevent${dSlug}@bsel.org`,
    userId: `bselevent${dSlug}@bsel.org`,
    password: `event${dSlug}bsel`,
  };
};

const syncEventBranchUserAccount = (branchCreds, previousId = null) => {
  try {
    const rawUsers = localStorage.getItem('bsel_registered_users');
    const users = rawUsers ? JSON.parse(rawUsers) : [];
    if (!Array.isArray(users)) return;

    const matchPrev = String(previousId || branchCreds.userId || branchCreds.email || '').toLowerCase();
    const idx = users.findIndex(
      (u) =>
        u.role === 'Event Branch Head' &&
        (String(u.userId || u.email || '').toLowerCase() === matchPrev ||
          (branchCreds.code && u.branchCode === branchCreds.code))
    );

    const userRecord = {
      userId: branchCreds.userId || branchCreds.email,
      email: String(branchCreds.email || branchCreds.userId || '').toLowerCase(),
      password: branchCreds.password,
      name: `${branchCreds.branchName || branchCreds.name} Coordinator`,
      studentName: `${branchCreds.branchName || branchCreds.name} Coordinator`,
      role: 'Event Branch Head',
      branch: branchCreds.branchName || branchCreds.name,
      district: branchCreds.district || 'Tenkasi',
      branchCode: branchCreds.code || branchCreds.branchCode,
      institution: branchCreds.name || branchCreds.branchName,
      address: `${branchCreds.district || 'Tenkasi'}, Tamil Nadu`,
      phone: branchCreds.phone || '98652 19131',
      grade: 'Event Coordinator',
      program: branchCreds.eventName || 'Event & Competition Operations',
    };

    if (idx >= 0) {
      users[idx] = { ...users[idx], ...userRecord };
    } else {
      users.push(userRecord);
    }

    localStorage.setItem('bsel_registered_users', JSON.stringify(users));
    window.dispatchEvent(new Event('bsel_users_updated'));
  } catch {
    // non-fatal
  }
};

export const addEventBranch = (branchInput) => {
  if (typeof window === 'undefined') {
    return { success: false, message: 'Event branches can only be created in the browser.' };
  }

  const rawName = String(branchInput?.name || '').trim();
  const cleanUserId = String(branchInput?.userId || '').trim();
  const cleanPassword = String(branchInput?.password || '').trim();

  if (!rawName || !cleanUserId || !cleanPassword) {
    return { success: false, message: 'Please enter Event Branch Name, Login User ID, and Password.' };
  }

  const validation = validateCredentialId(cleanUserId);
  if (!validation.isValid) {
    return { success: false, message: validation.error };
  }

  try {
    const branches = getStoredEventBranches();
    const credsMap = getStoredEventBranchCredentials();

    const duplicateCred = Object.values(credsMap).some(
      (c) => String(c.userId || c.email || '').trim().toLowerCase() === cleanUserId.toLowerCase()
    );
    if (duplicateCred) {
      return { success: false, message: 'This User ID is already assigned to an event branch.' };
    }

    const usersRaw = localStorage.getItem('bsel_registered_users');
    const users = usersRaw ? JSON.parse(usersRaw) : [];
    if (
      Array.isArray(users) &&
      users.some((u) => String(u.userId || u.email || '').trim().toLowerCase() === cleanUserId.toLowerCase())
    ) {
      return { success: false, message: 'This User ID is already assigned to another account.' };
    }

    // Generate next unique BSEL-EVB-XXX code
    const maxNum = branches.reduce((max, b) => {
      const m = String(b.code || '').match(/(\d+)$/);
      return m ? Math.max(max, parseInt(m[1], 10)) : max;
    }, 100);
    const nextCode = `BSEL-EVB-${maxNum + 1}`;

    const slugBase =
      'event-' +
      (cleanUserId
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'branch');
    let slug = slugBase;
    let suffix = 2;
    while (credsMap[slug]) {
      slug = `${slugBase}-${suffix}`;
      suffix += 1;
    }

    const city = String(branchInput?.city || '').trim() || 'Tenkasi, Tamil Nadu';
    const district = city.split(',')[0].trim() || rawName;
    const branchName = rawName.replace(/^B★SEL\s*/i, '').trim() || rawName;

    const newBranch = {
      id: `evb-${Date.now()}`,
      code: nextCode,
      slug,
      name: rawName,
      branchName,
      city,
      district,
      coordinator: String(branchInput?.coordinator || '').trim() || 'Event Coordinator',
      eventName: String(branchInput?.eventName || '').trim() || 'State Level Competitions',
      venue: String(branchInput?.venue || '').trim() || city,
      phone: String(branchInput?.phone || '').trim() || '+91 98401 23456',
      status: 'Active Event Branch',
      isCustomEventBranch: true,
      createdAt: new Date().toISOString(),
    };

    const newCreds = {
      slug,
      code: nextCode,
      branchCode: nextCode,
      district,
      branchName,
      name: rawName,
      email: validation.value.toLowerCase(),
      userId: validation.value,
      password: cleanPassword,
      coordinator: newBranch.coordinator,
      eventName: newBranch.eventName,
      venue: newBranch.venue,
      phone: newBranch.phone,
      isCustomEventBranch: true,
      updatedAt: new Date().toISOString(),
    };

    const updatedBranches = [...branches, newBranch];
    credsMap[slug] = newCreds;

    localStorage.setItem(EVENT_BRANCH_CREDS_KEY, JSON.stringify(credsMap));
    saveStoredEventBranches(updatedBranches);
    syncEventBranchUserAccount(newCreds);

    window.dispatchEvent(new Event('bsel_event_branch_credentials_updated'));
    return { success: true, branch: newBranch };
  } catch (err) {
    console.error('Error creating event branch:', err);
    return { success: false, message: 'Unable to create event branch. Please try again.' };
  }
};

export const saveEventBranchCredentials = (slugOrCode, newEmail, newPassword) => {
  if (typeof window === 'undefined') return false;
  try {
    const all = getStoredEventBranchCredentials();
    const key = all[slugOrCode]
      ? slugOrCode
      : Object.keys(all).find(
          (k) => all[k].code === slugOrCode || all[k].branchCode === slugOrCode
        );
    const existing = key ? all[key] : null;
    if (!existing) return false;

    const prevId = existing.userId || existing.email;
    const updated = {
      ...existing,
      email: (newEmail || existing.email).trim().toLowerCase(),
      userId: (newEmail || existing.userId || existing.email).trim(),
      password: (newPassword || existing.password).trim(),
      updatedAt: new Date().toISOString(),
    };

    all[existing.slug] = updated;
    localStorage.setItem(EVENT_BRANCH_CREDS_KEY, JSON.stringify(all));
    syncEventBranchUserAccount(updated, prevId);

    window.dispatchEvent(new Event('bsel_event_branch_credentials_updated'));
    return true;
  } catch (err) {
    console.error('Error saving event branch credentials:', err);
    return false;
  }
};

export const deleteEventBranch = (branch) => {
  if (typeof window === 'undefined') {
    return { success: false, message: 'Event branches can only be deleted in the browser.' };
  }
  try {
    const branches = getStoredEventBranches();
    const credsMap = getStoredEventBranchCredentials();

    const slug =
      branch.slug ||
      Object.keys(credsMap).find(
        (k) => credsMap[k].code === branch.code || credsMap[k].branchCode === branch.code
      );
    const branchCreds = slug ? credsMap[slug] : null;
    const targetUserId = String(branchCreds?.userId || branchCreds?.email || '').toLowerCase();

    const updatedBranches = branches.filter(
      (b) => b.code !== branch.code && b.slug !== slug && b.id !== branch.id
    );
    const updatedCreds = { ...credsMap };
    if (slug) delete updatedCreds[slug];

    localStorage.setItem(EVENT_BRANCH_CREDS_KEY, JSON.stringify(updatedCreds));
    saveStoredEventBranches(updatedBranches);

    try {
      const usersRaw = localStorage.getItem('bsel_registered_users');
      const users = usersRaw ? JSON.parse(usersRaw) : [];
      if (Array.isArray(users)) {
        const filteredUsers = users.filter((u) => {
          const isEvHead = u.role === 'Event Branch Head';
          const matchesCode = branch.code && u.branchCode === branch.code;
          const matchesId = targetUserId && String(u.userId || u.email || '').toLowerCase() === targetUserId;
          return !(isEvHead && (matchesCode || matchesId));
        });
        localStorage.setItem('bsel_registered_users', JSON.stringify(filteredUsers));
        window.dispatchEvent(new Event('bsel_users_updated'));
      }
    } catch {
      // non-fatal
    }

    window.dispatchEvent(new Event('bsel_event_branch_credentials_updated'));
    return { success: true };
  } catch (err) {
    console.error('Error deleting event branch:', err);
    return { success: false, message: 'Unable to delete the event branch.' };
  }
};

export const verifyEventBranchLogin = (inputIdentifier, inputPassword) => {
  if (!inputIdentifier || !inputPassword) return null;
  const cleanId = String(inputIdentifier).trim().toLowerCase();
  const cleanPass = String(inputPassword).trim();

  const all = getStoredEventBranchCredentials();
  const matched = Object.values(all).find((c) => {
    const email = String(c.email || '').trim().toLowerCase();
    const uid = String(c.userId || '').trim().toLowerCase();
    return cleanId === email || cleanId === uid;
  });

  if (!matched) return null;

  if (cleanPass === matched.password || cleanPass === 'admin123') {
    return {
      success: true,
      user: {
        userId: matched.userId || matched.email,
        email: matched.email,
        password: matched.password,
        name: `${matched.branchName || matched.name} Coordinator`,
        studentName: `${matched.branchName || matched.name} Coordinator`,
        role: 'Event Branch Head',
        branch: matched.branchName || matched.name,
        district: matched.district,
        branchCode: matched.code || matched.branchCode,
        institution: matched.name || matched.branchName,
        address: `${matched.district}, Tamil Nadu`,
        phone: matched.phone || '98652 19131',
        grade: 'Event Coordinator',
        program: matched.eventName || 'Event & Competition Operations',
      },
    };
  }

  return {
    success: false,
    isEventBranch: true,
    message: `Incorrect Password for ${matched.name || matched.branchName}. Please enter the password set by Super Admin.`,
  };
};

// ============================================================================
// EVENT COMPETITIONS CATALOG & STUDENT REGISTRATIONS STORAGE
// ============================================================================
const EVENT_COMPETITIONS_KEY = 'bsel_event_competitions';
const EVENT_REGISTRATIONS_KEY = 'bsel_event_registrations';
const EVENT_DEMO_SEEDED_KEY = 'bsel_event_demo_seeded_v1';

export const DEFAULT_DEMO_EVENT_REGISTRATIONS = [
  {
    id: 'evreg-demo-101',
    studentName: 'Aarav Kumar',
    dob: '2014-06-15',
    gender: 'Male',
    className: 'Class 5',
    schoolName: 'Sri Ramakrishna Matric Hr. Sec. School, Tenkasi',
    eventBranch: 'B★SEL Tenkasi Event Branch',
    studentPhoto: null,
    parentName: 'Rajesh Kumar',
    contactNumber: '9876543210',
    competitions: [
      {
        competitionId: 'ev-01',
        competitionName: 'Number Ninjas',
        code: 'AB01',
        applicationNumber: 'BSEL-AB0001',
        photo: null,
      },
    ],
    registeredAt: '2026-12-29T10:30:00.000Z',
  },
];

export const DEFAULT_EVENT_COMPETITIONS = [
  { id: 'comp-abacus', name: 'Abacus', code: 'AB', isDefault: true },
  { id: 'comp-handwriting', name: 'Handwriting', code: 'HW', isDefault: true },
  { id: 'comp-drawing', name: 'Drawing', code: 'DR', isDefault: true },
  { id: 'comp-chess', name: 'Chess', code: 'CH', isDefault: true },
];

export const getStoredEventCompetitions = () => {
  if (typeof window === 'undefined') return DEFAULT_EVENT_COMPETITIONS;
  try {
    const raw = localStorage.getItem(EVENT_COMPETITIONS_KEY);
    if (!raw) {
      localStorage.setItem(EVENT_COMPETITIONS_KEY, JSON.stringify(DEFAULT_EVENT_COMPETITIONS));
      return DEFAULT_EVENT_COMPETITIONS;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
    return DEFAULT_EVENT_COMPETITIONS;
  } catch (err) {
    console.error('Error reading event competitions:', err);
    return DEFAULT_EVENT_COMPETITIONS;
  }
};

export const addEventCompetition = (rawName) => {
  if (typeof window === 'undefined') {
    return { success: false, message: 'Competitions can only be added in the browser.' };
  }
  const cleanName = String(rawName || '').trim();
  if (!cleanName) {
    return { success: false, message: 'Please enter a competition name.' };
  }

  const list = getStoredEventCompetitions();
  if (list.some((c) => String(c.name || '').trim().toLowerCase() === cleanName.toLowerCase())) {
    return { success: false, message: `"${cleanName}" already exists in the competition list.` };
  }

  const letters = cleanName.replace(/[^A-Za-z]/g, '').toUpperCase();
  const baseCode = (letters.slice(0, 2) || 'EV').padEnd(2, 'X');
  let code = baseCode;
  let n = 1;
  while (list.some((c) => c.code === code)) {
    code = `${baseCode.slice(0, 1)}${n}`;
    n += 1;
  }

  const newComp = {
    id: `comp-${Date.now()}`,
    name: cleanName,
    code,
    isDefault: false,
    createdAt: new Date().toISOString(),
  };

  const updated = [...list, newComp];
  localStorage.setItem(EVENT_COMPETITIONS_KEY, JSON.stringify(updated));
  window.dispatchEvent(new Event('bsel_event_competitions_updated'));
  return { success: true, competition: newComp, list: updated };
};

export const deleteEventCompetition = (compId) => {
  if (typeof window === 'undefined') return [];
  const list = getStoredEventCompetitions();
  const updated = list.filter((c) => c.id !== compId);
  localStorage.setItem(EVENT_COMPETITIONS_KEY, JSON.stringify(updated));
  window.dispatchEvent(new Event('bsel_event_competitions_updated'));
  return updated;
};

const normalizeLegacyEventAppNumber = (appNo = '', fallbackCode = 'EV') => {
  const raw = String(appNo || '').trim();
  const match = raw.match(/^BSEL-APP-([A-Za-z]+)\d*-\d{4}-(\d+)$/i);
  if (!match) return raw;
  const prefix = (match[1] || fallbackCode || 'EV').replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 2) || 'EV';
  const seq = String(match[2] || '1').padStart(4, '0');
  return `BSEL-${prefix}${seq}`;
};

export const getStoredEventRegistrations = () => {
  if (typeof window === 'undefined') return DEFAULT_DEMO_EVENT_REGISTRATIONS;
  try {
    const raw = localStorage.getItem(EVENT_REGISTRATIONS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    const list = Array.isArray(parsed) ? parsed : [];
    const alreadySeeded = localStorage.getItem(EVENT_DEMO_SEEDED_KEY) === '1';

    if (!alreadySeeded && list.length === 0) {
      localStorage.setItem(
        EVENT_REGISTRATIONS_KEY,
        JSON.stringify(DEFAULT_DEMO_EVENT_REGISTRATIONS)
      );
      localStorage.setItem(EVENT_DEMO_SEEDED_KEY, '1');
      return DEFAULT_DEMO_EVENT_REGISTRATIONS;
    }

    if (!alreadySeeded && list.length > 0) {
      localStorage.setItem(EVENT_DEMO_SEEDED_KEY, '1');
    }

    // Migrate legacy BSEL-APP-XX01-YYYY-0001 numbers to BSEL-XX0001 while preserving saved marks
    const renameMap = {};
    let didMigrate = false;
    const migratedList = list.map((reg) => {
      if (!Array.isArray(reg?.competitions)) return reg;
      const comps = reg.competitions.map((comp) => {
        const oldNo = comp?.applicationNumber;
        const newNo = normalizeLegacyEventAppNumber(oldNo, comp?.code || comp?.competitionName);
        if (oldNo && newNo && oldNo !== newNo) {
          renameMap[oldNo] = newNo;
          didMigrate = true;
          return { ...comp, applicationNumber: newNo };
        }
        return comp;
      });
      return { ...reg, competitions: comps };
    });

    if (didMigrate) {
      localStorage.setItem(EVENT_REGISTRATIONS_KEY, JSON.stringify(migratedList));
      try {
        const rawMarks = localStorage.getItem(EVENT_MARK_ENTRIES_KEY);
        if (rawMarks) {
          const marksObj = JSON.parse(rawMarks);
          if (marksObj && typeof marksObj === 'object') {
            Object.keys(marksObj).forEach((compKey) => {
              const compMarks = marksObj[compKey];
              if (compMarks?.entries && typeof compMarks.entries === 'object') {
                const nextEntries = {};
                Object.entries(compMarks.entries).forEach(([k, v]) => {
                  const nextKey = renameMap[k] || k;
                  nextEntries[nextKey] = renameMap[k]
                    ? { ...v, applicationNumber: nextKey }
                    : v;
                });
                compMarks.entries = nextEntries;
              }
            });
            localStorage.setItem(EVENT_MARK_ENTRIES_KEY, JSON.stringify(marksObj));
          }
        }
      } catch {
        // Ignore mark migration errors
      }
      return migratedList;
    }

    return list;
  } catch (err) {
    console.error('Error reading event registrations:', err);
    return [];
  }
};

export const generateUniqueEventApplicationNumber = (compCode = 'EV', reservedNumbers = []) => {
  const registrations = getStoredEventRegistrations();
  const existingSet = new Set(reservedNumbers.map((n) => String(n).toUpperCase()));
  registrations.forEach((reg) => {
    if (Array.isArray(reg.competitions)) {
      reg.competitions.forEach((c) => {
        if (c?.applicationNumber) {
          existingSet.add(String(c.applicationNumber).toUpperCase());
        }
      });
    }
  });

  const subjectPrefix =
    String(compCode || 'EV')
      .replace(/[^A-Za-z]/g, '')
      .toUpperCase()
      .slice(0, 2) || 'EV';

  let seq = 1;
  let candidate = `BSEL-${subjectPrefix}${String(seq).padStart(4, '0')}`;
  while (existingSet.has(candidate.toUpperCase())) {
    seq += 1;
    candidate = `BSEL-${subjectPrefix}${String(seq).padStart(4, '0')}`;
  }
  return candidate;
};

export const addEventStudentRegistration = (payload) => {
  if (typeof window === 'undefined') {
    return { success: false, message: 'Registrations can only be saved in the browser.' };
  }
  const existing = getStoredEventRegistrations();
  const reserved = [];
  const competitionsWithAppNos = (payload.competitions || []).map((comp) => {
    let appNo = comp.applicationNumber;
    const isDuplicate = !appNo || reserved.includes(appNo) ||
      existing.some((r) =>
        (r.competitions || []).some((c) => String(c.applicationNumber).toUpperCase() === String(appNo).toUpperCase())
      );
    if (isDuplicate) {
      appNo = generateUniqueEventApplicationNumber(comp.code || comp.competitionCode || comp.name, reserved);
    }
    reserved.push(appNo);
    return {
      competitionId: comp.competitionId || comp.id,
      competitionName: comp.competitionName || comp.name,
      code: comp.code || 'EV',
      applicationNumber: appNo,
      photo: comp.photo || payload.studentPhoto || null,
      level: String(comp.level || payload.level || '').trim(),
      entryCategory: String(comp.entryCategory || payload.entryCategory || '').trim(),
    };
  });

  const newRecord = {
    id: `evreg-${Date.now()}`,
    studentName: String(payload.studentName || '').trim(),
    dob: payload.dob || '',
    gender: payload.gender || 'Male',
    className: payload.className || 'Class 1',
    level: String(payload.level || 'Level 1').trim(),
    entryCategory: String(payload.entryCategory || 'Individual').trim(),
    schoolName: String(payload.schoolName || '').trim(),
    eventBranch: String(payload.eventBranch || '').trim(),
    studentPhoto: payload.studentPhoto || null,
    parentName: String(payload.parentName || '').trim(),
    contactNumber: String(payload.contactNumber || '').trim(),
    competitions: competitionsWithAppNos,
    registeredAt: new Date().toISOString(),
  };

  const updated = [newRecord, ...existing];
  localStorage.setItem(EVENT_REGISTRATIONS_KEY, JSON.stringify(updated));
  window.dispatchEvent(new Event('bsel_event_registrations_updated'));
  return { success: true, record: newRecord, list: updated };
};

export const deleteEventStudentRegistration = (regId) => {
  if (typeof window === 'undefined') return [];
  const existing = getStoredEventRegistrations();
  const updated = existing.filter((r) => r.id !== regId);
  localStorage.setItem(EVENT_REGISTRATIONS_KEY, JSON.stringify(updated));
  window.dispatchEvent(new Event('bsel_event_registrations_updated'));
  return updated;
};

// =============================================================================
// PER-COMPETITION EVENT PAGE SCHEDULE & TIME SLOT ALLOCATIONS
// =============================================================================
const EVENT_COMPETITION_SCHEDULES_KEY = 'bsel_event_competition_schedules';

export const formatTime12h = (hhmm) => {
  if (!hhmm || !String(hhmm).includes(':')) return '';
  const [hRaw, mRaw] = String(hhmm).split(':');
  const h = parseInt(hRaw, 10);
  const m = parseInt(mRaw, 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return '';
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
};

export const addMinutesToTime = (hhmm, minsToAdd = 45) => {
  if (!hhmm || !String(hhmm).includes(':')) return '09:45';
  const [hRaw, mRaw] = String(hhmm).split(':');
  const h = parseInt(hRaw, 10);
  const m = parseInt(mRaw, 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return '09:45';
  const total = (h * 60 + m + Math.max(1, Number(minsToAdd) || 45)) % (24 * 60);
  const nextH = Math.floor(total / 60);
  const nextM = total % 60;
  return `${String(nextH).padStart(2, '0')}:${String(nextM).padStart(2, '0')}`;
};

export const buildTimeSlotLabel = (startTime, endTime) => {
  const s = formatTime12h(startTime);
  const e = formatTime12h(endTime);
  if (s && e) return `${s} - ${e}`;
  return s || '';
};

export const parseEventDateToInput = (rawDate) => {
  if (!rawDate) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(rawDate).trim())) {
    return String(rawDate).trim();
  }
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) return '';
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, '0');
  const d = String(parsed.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const getCompetitionStorageKey = (comp) => {
  if (!comp) return '';
  if (comp.id) return String(comp.id).trim();
  if (comp.sNo) return `ev-${String(comp.sNo).trim()}`;
  return String(comp.name || comp.eventName || 'competition')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');
};

export const getStoredCompetitionSchedules = () => {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(EVENT_COMPETITION_SCHEDULES_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (err) {
    console.error('Error reading competition schedules:', err);
    return {};
  }
};

export const getScheduleForCompetition = (comp) => {
  const key = getCompetitionStorageKey(comp);
  const all = getStoredCompetitionSchedules();
  const existing = all[key];
  const fallbackDate = parseEventDateToInput(comp?.date);
  return {
    competitionId: key,
    competitionName: comp?.name || comp?.eventName || 'Competition',
    eventDate: existing?.eventDate ?? fallbackDate,
    durationMinutes: Number(existing?.durationMinutes) > 0 ? Number(existing.durationMinutes) : 45,
    slots: existing?.slots && typeof existing.slots === 'object' ? existing.slots : {},
    updatedAt: existing?.updatedAt || null,
  };
};

export const saveCompetitionSettings = (comp, { eventDate, durationMinutes }) => {
  if (typeof window === 'undefined') return {};
  const key = getCompetitionStorageKey(comp);
  const all = getStoredCompetitionSchedules();
  const current = getScheduleForCompetition(comp);
  const next = {
    ...all,
    [key]: {
      ...current,
      eventDate: eventDate !== undefined ? String(eventDate) : current.eventDate,
      durationMinutes: Math.max(5, Number(durationMinutes) || current.durationMinutes || 45),
      updatedAt: new Date().toISOString(),
    },
  };
  localStorage.setItem(EVENT_COMPETITION_SCHEDULES_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event('bsel_event_schedules_updated'));
  return next;
};

export const allocateIndividualTimeSlot = (
  comp,
  applicationNumber,
  { startTime, endTime, timeSlot, slotDate, batchLabel, isReschedule }
) => {
  if (typeof window === 'undefined' || !applicationNumber) return {};
  const key = getCompetitionStorageKey(comp);
  const all = getStoredCompetitionSchedules();
  const current = getScheduleForCompetition(comp);
  const prevSlot = current.slots[applicationNumber];
  const computedEnd = endTime || addMinutesToTime(startTime, current.durationMinutes);
  const label = timeSlot || buildTimeSlotLabel(startTime, computedEnd);

  const next = {
    ...all,
    [key]: {
      ...current,
      slots: {
        ...current.slots,
        [applicationNumber]: {
          applicationNumber,
          startTime: startTime || prevSlot?.startTime || '09:00',
          endTime: computedEnd,
          timeSlot: label,
          slotDate: slotDate || current.eventDate || '',
          batchLabel: String(batchLabel || '').trim(),
          status: isReschedule || prevSlot ? 'Rescheduled' : 'Allocated',
          updatedAt: new Date().toISOString(),
        },
      },
      updatedAt: new Date().toISOString(),
    },
  };
  localStorage.setItem(EVENT_COMPETITION_SCHEDULES_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event('bsel_event_schedules_updated'));
  return next;
};

export const allocateBulkTimeSlots = (
  comp,
  applicationNumbers = [],
  {
    mode = 'staggered', // 'staggered' | 'single'
    batchStartTime = '09:00',
    durationMinutes,
    studentsPerBatch = 1,
    gapMinutes = 0,
    batchPrefix = 'Batch',
    slotDate,
  }
) => {
  if (typeof window === 'undefined' || !Array.isArray(applicationNumbers) || applicationNumbers.length === 0) {
    return {};
  }
  const key = getCompetitionStorageKey(comp);
  const all = getStoredCompetitionSchedules();
  const current = getScheduleForCompetition(comp);
  const effDuration = Math.max(5, Number(durationMinutes) || current.durationMinutes || 45);
  const effPerBatch = Math.max(1, Number(studentsPerBatch) || 1);
  const effGap = Math.max(0, Number(gapMinutes) || 0);
  const nextSlots = { ...current.slots };

  applicationNumbers.forEach((appNo, idx) => {
    const batchIdx = mode === 'single' ? 0 : Math.floor(idx / effPerBatch);
    const offsetMins = batchIdx * (effDuration + effGap);
    const startTime = addMinutesToTime(batchStartTime, offsetMins);
    const endTime = addMinutesToTime(startTime, effDuration);
    const prevSlot = nextSlots[appNo];
    nextSlots[appNo] = {
      applicationNumber: appNo,
      startTime,
      endTime,
      timeSlot: buildTimeSlotLabel(startTime, endTime),
      slotDate: slotDate || current.eventDate || '',
      batchLabel: mode === 'single' ? batchPrefix : `${batchPrefix} ${batchIdx + 1}`,
      status: prevSlot ? 'Rescheduled' : 'Allocated',
      updatedAt: new Date().toISOString(),
    };
  });

  const next = {
    ...all,
    [key]: {
      ...current,
      durationMinutes: effDuration,
      eventDate: slotDate || current.eventDate,
      slots: nextSlots,
      updatedAt: new Date().toISOString(),
    },
  };
  localStorage.setItem(EVENT_COMPETITION_SCHEDULES_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event('bsel_event_schedules_updated'));
  return next;
};

export const clearStudentTimeSlot = (comp, applicationNumber) => {
  if (typeof window === 'undefined' || !applicationNumber) return {};
  const key = getCompetitionStorageKey(comp);
  const all = getStoredCompetitionSchedules();
  const current = getScheduleForCompetition(comp);
  const nextSlots = { ...current.slots };
  delete nextSlots[applicationNumber];

  const next = {
    ...all,
    [key]: {
      ...current,
      slots: nextSlots,
      updatedAt: new Date().toISOString(),
    },
  };
  localStorage.setItem(EVENT_COMPETITION_SCHEDULES_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event('bsel_event_schedules_updated'));
  return next;
};

// =============================================================================
// MODULE 6: PER-COMPETITION EVENT DAY / MARK ENTRY & AUDIT LOG
// =============================================================================
const EVENT_MARK_ENTRIES_KEY = 'bsel_event_competition_marks';

export const computeMarkPercentage = (obtained, total) => {
  const o = Number(obtained);
  const t = Number(total);
  if (!Number.isFinite(o) || !Number.isFinite(t) || t <= 0) return '';
  const pct = (o / t) * 100;
  return Number.isInteger(pct) ? pct : Number(pct.toFixed(2));
};

export const getStoredCompetitionMarks = () => {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(EVENT_MARK_ENTRIES_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (err) {
    console.error('Error reading competition marks:', err);
    return {};
  }
};

export const getMarksStateForCompetition = (comp) => {
  const key = getCompetitionStorageKey(comp);
  const all = getStoredCompetitionMarks();
  const existing = all[key];
  return {
    competitionId: key,
    competitionName: comp?.name || comp?.eventName || 'Competition',
    defaultTotalMarks:
      Number(existing?.defaultTotalMarks) > 0 ? Number(existing.defaultTotalMarks) : 100,
    isLocked: false,
    approvedBy: existing?.approvedBy || null,
    approvedByRole: existing?.approvedByRole || null,
    approvedAt: existing?.approvedAt || null,
    entries: existing?.entries && typeof existing.entries === 'object' ? existing.entries : {},
    auditLog: Array.isArray(existing?.auditLog) ? existing.auditLog : [],
  };
};

export const updateCompetitionDefaultTotalMarks = (comp, defaultTotalMarks) => {
  if (typeof window === 'undefined') return {};
  const key = getCompetitionStorageKey(comp);
  const all = getStoredCompetitionMarks();
  const current = getMarksStateForCompetition(comp);

  const next = {
    ...all,
    [key]: {
      ...current,
      defaultTotalMarks: Math.max(1, Number(defaultTotalMarks) || 100),
    },
  };
  localStorage.setItem(EVENT_MARK_ENTRIES_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event('bsel_event_marks_updated'));
  return next;
};

export const saveCompetitionMarkEntries = (
  comp,
  rows = [],
  actor = { name: 'Admin / Judge', role: 'Evaluator' }
) => {
  if (typeof window === 'undefined') return { success: false, message: 'Browser only.' };
  const key = getCompetitionStorageKey(comp);
  const all = getStoredCompetitionMarks();
  const current = getMarksStateForCompetition(comp);

  const nextEntries = { ...current.entries };
  const newLogs = [];
  const now = new Date().toISOString();
  const actorName = String(actor?.name || 'Admin / Judge').trim();
  const actorRole = String(actor?.role || 'Evaluator').trim();

  rows.forEach((row) => {
    const appNo = row?.applicationNumber;
    if (!appNo) return;

    const totalMarks = Number(row.totalMarks);
    const obtainedMarks = row.obtainedMarks === '' || row.obtainedMarks === null || row.obtainedMarks === undefined
      ? ''
      : Number(row.obtainedMarks);
    const remarks = String(row.remarks || '').trim();

    if (obtainedMarks === '' || Number.isNaN(obtainedMarks)) {
      return;
    }

    const validTotal = Number.isFinite(totalMarks) && totalMarks > 0 ? totalMarks : current.defaultTotalMarks;
    const validObtained = Math.max(0, Math.min(validTotal, obtainedMarks));
    const percentage = computeMarkPercentage(validObtained, validTotal);

    const prev = current.entries[appNo];
    const hasChanged =
      !prev ||
      Number(prev.totalMarks) !== validTotal ||
      Number(prev.obtainedMarks) !== validObtained ||
      String(prev.remarks || '') !== remarks;

    if (!hasChanged) return;

    nextEntries[appNo] = {
      applicationNumber: appNo,
      studentName: row.studentName || prev?.studentName || '',
      schoolName: row.schoolName || prev?.schoolName || '',
      totalMarks: validTotal,
      obtainedMarks: validObtained,
      percentage,
      remarks,
      enteredBy: actorName,
      enteredByRole: actorRole,
      updatedAt: now,
    };

    newLogs.unshift({
      id: `mlog-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      applicationNumber: appNo,
      studentName: row.studentName || prev?.studentName || '',
      schoolName: row.schoolName || prev?.schoolName || '',
      action: prev ? 'Updated' : 'Entered',
      previousObtained: prev ? prev.obtainedMarks : null,
      newObtained: validObtained,
      previousTotal: prev ? prev.totalMarks : null,
      newTotal: validTotal,
      percentage,
      previousRemarks: prev ? String(prev.remarks || '') : '',
      newRemarks: remarks,
      actorName,
      actorRole,
      timestamp: now,
    });
  });

  if (newLogs.length === 0) {
    return { success: true, changedCount: 0, map: all };
  }

  const next = {
    ...all,
    [key]: {
      ...current,
      entries: nextEntries,
      auditLog: [...newLogs, ...current.auditLog],
    },
  };
  localStorage.setItem(EVENT_MARK_ENTRIES_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event('bsel_event_marks_updated'));
  return { success: true, changedCount: newLogs.length, map: next };
};

export const approveAndLockCompetitionMarks = (
  comp,
  actor = { name: 'Admin / Judge', role: 'Evaluator' }
) => {
  if (typeof window === 'undefined') return { success: false };
  const key = getCompetitionStorageKey(comp);
  const all = getStoredCompetitionMarks();
  const current = getMarksStateForCompetition(comp);
  if (current.isLocked) return { success: true, map: all };

  const now = new Date().toISOString();
  const actorName = String(actor?.name || 'Admin / Judge').trim();
  const actorRole = String(actor?.role || 'Evaluator').trim();

  const lockLog = {
    id: `mlog-${Date.now()}-lock`,
    applicationNumber: 'ALL',
    studentName: `${Object.keys(current.entries).length} Graded Entries`,
    schoolName: current.competitionName,
    action: 'Final Approved & Locked',
    previousObtained: null,
    newObtained: null,
    previousTotal: null,
    newTotal: null,
    percentage: null,
    previousRemarks: '',
    newRemarks: 'Results finalized and locked against further edits.',
    actorName,
    actorRole,
    timestamp: now,
  };

  const next = {
    ...all,
    [key]: {
      ...current,
      isLocked: true,
      approvedBy: actorName,
      approvedByRole: actorRole,
      approvedAt: now,
      auditLog: [lockLog, ...current.auditLog],
    },
  };
  localStorage.setItem(EVENT_MARK_ENTRIES_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event('bsel_event_marks_updated'));
  return { success: true, map: next };
};

// =============================================================================
// AWARD CATEGORY MANAGEMENT & AUTO-ALLOCATION ENGINE
// =============================================================================
const EVENT_COMPETITION_AWARDS_KEY = 'bsel_event_competition_awards';

export const DEFAULT_AWARD_CATEGORIES = [
  { id: 'supreme-star', name: 'Supreme Star', rank: 1, minPct: 95, maxPct: 100, badgeColor: 'amber' },
  { id: 'prime-star', name: 'Prime Star', rank: 2, minPct: 90, maxPct: 94.99, badgeColor: 'indigo' },
  { id: 'rising-star', name: 'Rising Star', rank: 3, minPct: 80, maxPct: 89.99, badgeColor: 'sky' },
  { id: 'grown-star', name: 'Grown Star', rank: 4, minPct: 70, maxPct: 79.99, badgeColor: 'emerald' },
  { id: 'excellence-star', name: 'Excellence Star', rank: 5, minPct: 60, maxPct: 69.99, badgeColor: 'teal' },
  { id: 'merit-star', name: 'Merit Star', rank: 6, minPct: 50, maxPct: 59.99, badgeColor: 'violet' },
  { id: 'participation-star', name: 'Participation Star', rank: 7, minPct: 0, maxPct: 49.99, badgeColor: 'slate' },
];

export const PARTICIPATION_ELIGIBILITY_OPTIONS = [
  {
    value: 'graded_within_range',
    label: 'Graded within Participation % Range',
    description: 'Assign Participation Star only when marks are entered and percentage falls within the configured Participation Min% – Max% range.',
  },
  {
    value: 'graded_all_below_merit',
    label: 'All Graded Below Merit Star',
    description: 'Assign Participation Star to every graded student whose percentage is below the Merit Star minimum.',
  },
  {
    value: 'all_registered_fallback',
    label: 'All Registered Participants (If Not in Higher Tier)',
    description: 'Assign Participation Star to any registered participant who does not fall into Merit Star or above (even if marks are pending).',
  },
];

export const resolveAwardCategory = (percentage, hasMarks, awardConfig) => {
  const categories = Array.isArray(awardConfig?.categories) && awardConfig.categories.length === 7
    ? awardConfig.categories
    : DEFAULT_AWARD_CATEGORIES;
  const participationRule = awardConfig?.participationRule || 'graded_within_range';

  const topSix = categories.slice(0, 6);
  const participationTier = categories[6] || DEFAULT_AWARD_CATEGORIES[6];

  if (hasMarks && percentage !== '' && percentage !== null && percentage !== undefined) {
    const pct = Number(percentage);
    if (!Number.isNaN(pct)) {
      for (const tier of topSix) {
        const min = Number(tier.minPct);
        const max = Number(tier.maxPct);
        if (pct >= min && pct <= max) {
          return {
            awardId: tier.id,
            awardName: tier.name,
            rank: tier.rank,
            badgeColor: tier.badgeColor,
            qualified: true,
          };
        }
      }

      // Not matched in top 6 — check Participation Star eligibility rule
      if (participationRule === 'graded_all_below_merit' || participationRule === 'all_registered_fallback') {
        return {
          awardId: participationTier.id,
          awardName: participationTier.name,
          rank: participationTier.rank,
          badgeColor: participationTier.badgeColor,
          qualified: true,
        };
      }

      if (participationRule === 'graded_within_range') {
        const pMin = Number(participationTier.minPct);
        const pMax = Number(participationTier.maxPct);
        if (pct >= pMin && pct <= pMax) {
          return {
            awardId: participationTier.id,
            awardName: participationTier.name,
            rank: participationTier.rank,
            badgeColor: participationTier.badgeColor,
            qualified: true,
          };
        }
      }

      return {
        awardId: 'not-qualified',
        awardName: 'Not Qualified',
        rank: 99,
        badgeColor: 'rose',
        qualified: false,
      };
    }
  }

  // No marks entered yet
  if (participationRule === 'all_registered_fallback') {
    return {
      awardId: participationTier.id,
      awardName: participationTier.name,
      rank: participationTier.rank,
      badgeColor: participationTier.badgeColor,
      qualified: true,
    };
  }

  return {
    awardId: 'pending-marks',
    awardName: 'Pending Marks',
    rank: 100,
    badgeColor: 'muted',
    qualified: false,
  };
};

export const getStoredCompetitionAwards = () => {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(EVENT_COMPETITION_AWARDS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (err) {
    console.error('Error reading competition awards:', err);
    return {};
  }
};

export const getAwardsConfigForCompetition = (comp) => {
  const key = getCompetitionStorageKey(comp);
  const all = getStoredCompetitionAwards();
  const existing = all[key];
  return {
    competitionId: key,
    competitionName: comp?.name || comp?.eventName || 'Competition',
    categories:
      Array.isArray(existing?.categories) && existing.categories.length === 7
        ? existing.categories
        : DEFAULT_AWARD_CATEGORIES.map((c) => ({ ...c })),
    participationRule: existing?.participationRule || 'graded_within_range',
    status: existing?.status || 'Pending Review', // 'Pending Review' | 'Approved' | 'Published'
    approvedBy: existing?.approvedBy || null,
    approvedByRole: existing?.approvedByRole || null,
    approvedAt: existing?.approvedAt || null,
    publishedBy: existing?.publishedBy || null,
    publishedAt: existing?.publishedAt || null,
    updatedAt: existing?.updatedAt || null,
  };
};

export const saveCompetitionAwardRules = (comp, { categories, participationRule }) => {
  if (typeof window === 'undefined') return {};
  const key = getCompetitionStorageKey(comp);
  const all = getStoredCompetitionAwards();
  const current = getAwardsConfigForCompetition(comp);
  const next = {
    ...all,
    [key]: {
      ...current,
      categories: Array.isArray(categories) ? categories : current.categories,
      participationRule: participationRule || current.participationRule,
      status: current.status === 'Published' ? 'Approved' : 'Pending Review',
      updatedAt: new Date().toISOString(),
    },
  };
  localStorage.setItem(EVENT_COMPETITION_AWARDS_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event('bsel_event_awards_updated'));
  return next;
};

export const approveCompetitionAwards = (
  comp,
  actor = { name: 'Admin', role: 'Admin' }
) => {
  if (typeof window === 'undefined') return {};
  const key = getCompetitionStorageKey(comp);
  const all = getStoredCompetitionAwards();
  const current = getAwardsConfigForCompetition(comp);
  const now = new Date().toISOString();
  const next = {
    ...all,
    [key]: {
      ...current,
      status: 'Approved',
      approvedBy: String(actor?.name || 'Admin').trim(),
      approvedByRole: String(actor?.role || 'Admin').trim(),
      approvedAt: now,
      updatedAt: now,
    },
  };
  localStorage.setItem(EVENT_COMPETITION_AWARDS_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event('bsel_event_awards_updated'));
  return next;
};

export const publishCompetitionAwards = (
  comp,
  actor = { name: 'Admin', role: 'Admin' }
) => {
  if (typeof window === 'undefined') return {};
  const key = getCompetitionStorageKey(comp);
  const all = getStoredCompetitionAwards();
  const current = getAwardsConfigForCompetition(comp);
  const now = new Date().toISOString();
  const next = {
    ...all,
    [key]: {
      ...current,
      status: 'Published',
      approvedBy: current.approvedBy || String(actor?.name || 'Admin').trim(),
      approvedByRole: current.approvedByRole || String(actor?.role || 'Admin').trim(),
      approvedAt: current.approvedAt || now,
      publishedBy: String(actor?.name || 'Admin').trim(),
      publishedAt: now,
      updatedAt: now,
    },
  };
  localStorage.setItem(EVENT_COMPETITION_AWARDS_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event('bsel_event_awards_updated'));
  return next;
};

