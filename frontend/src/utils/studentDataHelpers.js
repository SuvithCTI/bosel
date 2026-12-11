import student1Img from '../assets/programs/student1.jpg';
import student2Img from '../assets/programs/student2.jpg';
import student3Img from '../assets/programs/student3.jpg';
import student4Img from '../assets/programs/student4.jpg';
import student5Img from '../assets/programs/student5.jpg';
import student6Img from '../assets/programs/student6.jpg';
import { getSavedMarksheet, getGrade } from './marksheetStorage';
export { resolveBranchDetails } from './branchAuthStorage';

export const isValidGrade = (val) => {
  if (!val) return false;
  const s = String(val).trim().toUpperCase();
  if (s === 'ADMITTED' || s.includes('ADMIT')) return false;
  if (s.startsWith('LEVEL') || s.startsWith('GRADE ') || s.startsWith('CLASS') || s.startsWith('STANDARD')) return false;
  if (s.includes('PASS') || s.includes('FAIL') || s.includes('PENDING')) return false;
  return /^(A\+|A|B\+|B|C\+|C|D|O)$/i.test(s) || s.includes('OUTSTANDING') || s.includes('EXCELLENT');
};

export const cleanGrade = (val) => {
  if (!val) return '';
  const s = String(val).trim().toUpperCase();
  if (s.includes('A+')) return 'A+';
  if (s.includes('B+')) return 'B+';
  if (s.includes('C+')) return 'C+';
  if (s === 'A' || s.includes('EXCELLENT')) return 'A';
  if (s === 'B') return 'B';
  if (s === 'C') return 'C';
  if (s === 'D') return 'D';
  if (s === 'O' || s.includes('OUTSTANDING')) return 'A+';
  const match = s.match(/[A-D]\+?/);
  return match ? match[0] : '';
};

/**
 * Resolves the academic letter grade (A+, A, B+, B, C, D) strictly from the student's marksheet.
 * If marks have not been updated or the student is only admitted, returns null (no grade).
 */
export const resolveStudentGrade = (student, explicitGrade = '') => {
  let studentObj = student;
  if (typeof student === 'string') {
    studentObj = { userId: student, registerNumber: student, registrationNo: student, studentName: student };
  }

  if (studentObj) {
    try {
      const savedSheet = getSavedMarksheet(studentObj);
      if (savedSheet) {
        if (savedSheet.overallGrade && isValidGrade(savedSheet.overallGrade)) {
          return cleanGrade(savedSheet.overallGrade);
        }
        if (savedSheet.percentage !== undefined && savedSheet.percentage !== null && savedSheet.percentage !== '') {
          const pct = Number(savedSheet.percentage);
          if (!isNaN(pct)) {
            return getGrade(pct);
          }
        }
        if (Array.isArray(savedSheet.subjects) && savedSheet.subjects.length > 0) {
          const validMarks = savedSheet.subjects.filter((s) => typeof s.marks === 'number' && !isNaN(s.marks));
          if (validMarks.length > 0) {
            const total = validMarks.reduce((sum, s) => sum + s.marks, 0);
            const max = validMarks.reduce((sum, s) => sum + (s.max || 100), 0);
            if (max > 0) {
              return getGrade((total / max) * 100);
            }
          }
        }
      }
    } catch {}

    // Check registered users for updated user grade
    if (typeof window !== 'undefined') {
      try {
        const rawUsers = localStorage.getItem('bsel_registered_users');
        if (rawUsers) {
          const users = JSON.parse(rawUsers);
          const sIds = [
            studentObj.userId,
            studentObj.registerNumber,
            studentObj.registrationNo,
            studentObj.admissionNo,
            studentObj.id,
          ].map((s) => String(s || '').trim().toLowerCase()).filter(Boolean);
          const sName = String(studentObj.studentName || studentObj.name || '').trim().toLowerCase();
          const matchedUser = users.find((u) => {
            if (!u) return false;
            const uIds = [u.userId, u.registerNumber, u.registrationNo, u.admissionNo, u.id].map((s) => String(s || '').trim().toLowerCase()).filter(Boolean);
            const idMatch = sIds.some((id) => uIds.includes(id));
            const nameMatch = sName && (String(u.studentName || u.name || '').trim().toLowerCase() === sName);
            return idMatch || nameMatch;
          });
          if (matchedUser) {
            if (matchedUser.percentage !== undefined && matchedUser.percentage !== null && matchedUser.percentage !== '') {
              const p = Number(matchedUser.percentage);
              if (!isNaN(p)) return getGrade(p);
            }
            if (matchedUser.grade && isValidGrade(matchedUser.grade)) {
              return cleanGrade(matchedUser.grade);
            }
          }
        }
      } catch {}
    }

    // Check student's own results array if present
    if (Array.isArray(studentObj.results) && studentObj.results.length > 0) {
      const res = studentObj.results[0];
      const g = res.grade || res.rank;
      if (g && isValidGrade(g)) {
        return cleanGrade(g);
      }
    }

    // Check student.marksheet or student.marksheetGrade
    if (studentObj.marksheet?.overallGrade && isValidGrade(studentObj.marksheet.overallGrade)) {
      return cleanGrade(studentObj.marksheet.overallGrade);
    }

    if (studentObj.grade && isValidGrade(studentObj.grade)) {
      return cleanGrade(studentObj.grade);
    }
  }

  // Explicit grade passed in (if valid letter grade and not dummy/admitted)
  if (explicitGrade && isValidGrade(explicitGrade)) {
    return cleanGrade(explicitGrade);
  }

  return null;
};

export const SAMPLE_STUDENT_PHOTOS = [
  student1Img,
  student2Img,
  student3Img,
  student4Img,
  student5Img,
  student6Img
];

export const sanitizePhotoUrl = (raw) => {
  if (!raw || typeof raw !== 'string') return null;
  let clean = raw.trim();
  if (!clean) return null;
  const low = clean.toLowerCase();
  if (low === 'null' || low === 'undefined' || low === 'none' || low === 'n/a' || low === 'false') {
    return null;
  }
  if (clean.includes('suvith-bsel-storage')) {
    clean = clean.replace(/suvith-bsel-storage/g, 'bsel-mindsparc');
  }
  return clean;
};

export const isValidPhotoUrl = (raw) => {
  const clean = sanitizePhotoUrl(raw);
  if (!clean) return false;
  return (
    clean.startsWith('data:') ||
    clean.startsWith('http://') ||
    clean.startsWith('https://') ||
    clean.startsWith('/') ||
    clean.startsWith('blob:')
  );
};

export const getProxiedUploadUrl = (raw) => {
  const clean = sanitizePhotoUrl(raw);
  if (!clean) return null;
  if (
    (clean.startsWith('http://') || clean.startsWith('https://')) &&
    !clean.includes('/api/upload/')
  ) {
    if (typeof window !== 'undefined' && clean.startsWith(window.location.origin)) {
      return clean;
    }
    return `/api/upload/view?url=${encodeURIComponent(clean)}`;
  }
  return null;
};

export const getStudentPhotoUrl = (student, index = 0) => {
  const samplePhoto = SAMPLE_STUDENT_PHOTOS[Math.abs(index) % SAMPLE_STUDENT_PHOTOS.length];
  if (!student) return samplePhoto;

  const sanitizeUrl = sanitizePhotoUrl;

  const isRealPhoto = (raw) => {
    const clean = sanitizePhotoUrl(raw);
    if (!clean) return false;
    if (SAMPLE_STUDENT_PHOTOS.includes(clean)) return false;
    return isValidPhotoUrl(clean);
  };

  // 1. If student is an object, check all direct photo fields first
  if (typeof student === 'object') {
    const direct = sanitizeUrl(
      student.studentPhoto ||
      student.photoUrl ||
      student.photo_url ||
      student.photo ||
      student.avatar ||
      student.imageUrl ||
      student.image ||
      student.profilePhoto ||
      student.student_photo
    );
    if (isRealPhoto(direct)) return direct;
  }

  // 2. Resolve identifiers to look up stored photo caches and registered users
  let rawId = '';
  let studentName = '';
  let regNo = '';
  let studentPhone = '';

  if (typeof student === 'string') {
    rawId = student.trim();
  } else if (typeof student === 'object') {
    rawId = String(student.userId || student.id || student.studentId || '').trim();
    studentName = String(student.studentName || student.name || '').trim();
    regNo = String(student.registerNumber || student.registrationNo || student.admissionNo || '').trim();
    studentPhone = String(student.phone || student.mobile || student.contactNo || '').replace(/\D/g, '');
  }

  const cleanReg = regNo.replace(/[^a-zA-Z0-9]/g, '');
  const digitsOnly = (regNo || rawId).replace(/\D/g, '');
  const sNameLow = studentName.toLowerCase();
  const rawIdLow = rawId.toLowerCase();

  // 3. Check in-memory fast cache
  if (typeof window !== 'undefined' && window.__bsel_photo_cache) {
    const memMatch =
      (rawId && window.__bsel_photo_cache.get(rawId)) ||
      (regNo && window.__bsel_photo_cache.get(regNo)) ||
      (cleanReg && window.__bsel_photo_cache.get(cleanReg)) ||
      (studentPhone && window.__bsel_photo_cache.get(studentPhone)) ||
      (sNameLow && window.__bsel_photo_cache.get(sNameLow));
    if (isRealPhoto(memMatch)) return sanitizeUrl(memMatch);
  }

  // 4. Check localStorage direct photo caches
  if (typeof window !== 'undefined') {
    try {
      const keysToCheck = [
        rawId && `bsel_photo_${rawId}`,
        rawIdLow && `bsel_photo_${rawIdLow}`,
        regNo && `bsel_photo_${regNo}`,
        cleanReg && `bsel_photo_${cleanReg}`,
        cleanReg && `bsel_photo_${cleanReg.toLowerCase()}`,
        digitsOnly && digitsOnly.length >= 4 && `bsel_photo_${digitsOnly}`,
        studentPhone && `bsel_photo_${studentPhone}`,
        sNameLow && `bsel_photo_${sNameLow}`,
      ].filter(Boolean);

      for (const k of keysToCheck) {
        const cached = localStorage.getItem(k);
        if (isRealPhoto(cached)) {
          return sanitizeUrl(cached);
        }
      }

      // Check student individual profiles in localStorage
      if (rawIdLow) {
        const p1 = localStorage.getItem(`bsel_student_profile_${rawIdLow}`);
        if (p1) {
          try {
            const parsed = JSON.parse(p1);
            const ph = sanitizeUrl(parsed.studentPhoto || parsed.photoUrl || parsed.photo_url || parsed.photo);
            if (isRealPhoto(ph)) return ph;
          } catch {}
        }
      }
      if (studentPhone) {
        const p2 = localStorage.getItem(`bsel_student_profile_${studentPhone}`);
        if (p2) {
          try {
            const parsed = JSON.parse(p2);
            const ph = sanitizeUrl(parsed.studentPhoto || parsed.photoUrl || parsed.photo_url || parsed.photo);
            if (isRealPhoto(ph)) return ph;
          } catch {}
        }
      }

      // Check bsel_registered_student preview
      const rawRegStudent = localStorage.getItem('bsel_registered_student');
      if (rawRegStudent) {
        try {
          const parsed = JSON.parse(rawRegStudent);
          const pReg = String(parsed.registrationNo || parsed.registerNumber || '').trim();
          const pName = String(parsed.studentName || parsed.name || '').trim().toLowerCase();
          if ((regNo && pReg === regNo) || (sNameLow && pName && (pName === sNameLow || pName.includes(sNameLow)))) {
            const ph = sanitizeUrl(parsed.studentPhoto || parsed.photoUrl || parsed.photo_url || parsed.photo);
            if (isRealPhoto(ph)) return ph;
          }
        } catch {}
      }

      // 5. Search in registered users (synced from Neon DB or admission)
      const rawUsers = localStorage.getItem('bsel_registered_users');
      if (rawUsers) {
        const users = JSON.parse(rawUsers);
        if (Array.isArray(users)) {
          const matched = users.find((u) => {
            if (!u) return false;
            const uId = String(u.userId || '').toLowerCase().trim();
            const uReg = String(u.registerNumber || u.registrationNo || u.admissionNo || '').toLowerCase().trim();
            const uCleanReg = uReg.replace(/[^a-zA-Z0-9]/g, '');
            const uPhone = String(u.phone || '').replace(/\D/g, '');
            const uName = String(u.studentName || u.name || '').toLowerCase().trim();

            if (rawIdLow && uId === rawIdLow) return true;
            if (regNo && (uReg === regNo.toLowerCase() || (cleanReg && uCleanReg === cleanReg.toLowerCase()))) return true;
            if (studentPhone && uPhone && (uPhone === studentPhone || uPhone.endsWith(studentPhone) || studentPhone.endsWith(uPhone))) return true;
            if (digitsOnly && digitsOnly.length >= 4 && (uReg.includes(digitsOnly) || uPhone.endsWith(digitsOnly))) return true;
            if (sNameLow && uName && (uName === sNameLow || uName.includes(sNameLow) || sNameLow.includes(uName))) return true;
            return false;
          });

          if (matched) {
            const uPhoto = sanitizeUrl(
              matched.studentPhoto ||
              matched.photoUrl ||
              matched.photo_url ||
              matched.photo ||
              matched.avatar ||
              matched.imageUrl
            );
            if (isRealPhoto(uPhoto)) return uPhoto;
          }
        }
      }
    } catch {
      // ignore storage errors
    }
  }

  // 6. Direct fallback if student object had any photo (even sample)
  if (typeof student === 'object') {
    const directFallback = sanitizeUrl(
      student.studentPhoto ||
      student.photoUrl ||
      student.photo_url ||
      student.photo
    );
    if (directFallback) return directFallback;
  }

  return samplePhoto;
};

export const getStudentRegisterNumber = (student) => {
  if (!student) return 'AB26-001';
  if (student.admissionNo && student.admissionNo !== 'Not provided' && !student.admissionNo.startsWith('BSEL-STU-')) {
    return student.admissionNo;
  }
  if (student.registerNumber && student.registerNumber !== 'Not provided' && !student.registerNumber.startsWith('BSEL-STU-')) {
    return student.registerNumber;
  }
  if (student.registrationNo && student.registrationNo !== 'Not provided' && !student.registrationNo.startsWith('BSEL-STU-')) {
    return student.registrationNo;
  }
  const course = (student.program || student.courseName || 'Abacus Speed Arithmetic').toLowerCase();
  const prefix = course.includes('abacus') ? 'AB' :
                 course.includes('handwriting') ? 'HW' :
                 course.includes('phonics') ? 'PH' :
                 course.includes('vedic') ? 'VM' :
                 course.includes('calligraphy') ? 'CG' :
                 course.includes('art') || course.includes('draw') ? 'DR' :
                 course.includes('html') ? 'HT' :
                 course.includes('css') ? 'CS' :
                 course.includes('python') ? 'PY' :
                 course.includes('office') || course.includes('ms') ? 'MS' :
                 course.includes('canva') ? 'CV' :
                 course.includes('photo') ? 'PS' :
                 course.includes('dance') || course.includes('bharatanatyam') ? 'BN' :
                 course.includes('memory') ? 'MM' :
                 course.includes('comput') ? 'CM' :
                 course.includes('ai') ? 'AI' : 'AB';
  const digits = String(student.userId || '').replace(/\D/g, '').slice(-3) || '001';
  return `${prefix}26-${digits}`;
};

export const generateCertificateNo = (student, courseName, level) => {
  if (student?.certificateNo && !student.certificateNo.includes('BSEL/AB/11/0001') && !student.certificateNo.includes('BSEL/ABACUS/L1/0007')) {
    return student.certificateNo;
  }
  if (student?.results?.[0]?.certificateNo) {
    return student.results[0].certificateNo;
  }
  const course = (courseName || student?.program || student?.courseName || 'Abacus').toLowerCase();
  const prefix = course.includes('abacus') ? 'AB' :
                 course.includes('handwriting') ? 'HW' :
                 course.includes('phonics') ? 'PH' :
                 course.includes('vedic') ? 'VM' :
                 course.includes('calligraphy') ? 'CG' :
                 course.includes('art') || course.includes('draw') ? 'DR' :
                 course.includes('html') ? 'HT' :
                 course.includes('css') ? 'CS' :
                 course.includes('python') ? 'PY' :
                 course.includes('office') || course.includes('ms') ? 'MS' :
                 course.includes('canva') ? 'CV' :
                 course.includes('photo') ? 'PS' :
                 course.includes('dance') || course.includes('bharatanatyam') ? 'BN' :
                 course.includes('memory') ? 'MM' :
                 course.includes('comput') ? 'CM' :
                 course.includes('ai') ? 'AI' : 'AB';
  const rawLvl = String(level || student?.grade || student?.level || '1');
  const lvlNum = rawLvl.replace(/\D/g, '') || '1';
  const regNo = getStudentRegisterNumber(student);
  const regDigits = String(regNo || student?.userId || '').replace(/\D/g, '');
  const seqDigits = regDigits ? String(parseInt(regDigits.slice(-3), 10) || 1).padStart(4, '0') : '0001';
  return `BSEL/${prefix}/L${lvlNum}/${seqDigits}`;
};

export const getCourseSubjectTitle = (courseName) => {
  if (!courseName) return 'ABACUS';
  const c = String(courseName).toUpperCase();
  if (c.includes('COGNITIVE') || c.includes('MEMORY')) return 'COGNITIVE';
  if (c.includes('HANDWRITING')) return 'HANDWRITING';
  if (c.includes('CALLIGRAPHY')) return 'CALLIGRAPHY';
  if (c.includes('PHONICS')) return 'PHONICS';
  if (c.includes('VEDIC')) return 'VEDIC MATHS';
  if (c.includes('DRAWING') || c.includes('FINE ART') || c.includes('ART')) return 'DRAWING';
  if (c.includes('PYTHON') || c.includes('CODING')) return 'PYTHON CODING';
  if (c.includes('AI') || c.includes('ARTIFICIAL')) return 'ARTIFICIAL INTELLIGENCE';
  if (c.includes('BHARATANATYAM') || c.includes('DANCE')) return 'BHARATANATYAM';
  if (c.includes('OFFICE') || c.includes('EXCEL')) return 'MS OFFICE';
  if (c.includes('HTML')) return 'HTML5';
  if (c.includes('CSS')) return 'CSS3';
  if (c.includes('ABACUS')) return 'ABACUS';
  return c.split(' ')[0] || 'ABACUS';
};

export const getMarksheetSubjects = (student) => {
  const saved = getSavedMarksheet(student);
  if (saved && Array.isArray(saved.subjects) && saved.subjects.length > 0) {
    const hasAnyEnteredMark = saved.subjects.some(
      (s) => s.marks !== null && s.marks !== undefined && s.marks !== ''
    );
    if (hasAnyEnteredMark) {
      return saved.subjects.map((s, index) => {
        const m = Number(s.marks);
        const maxVal = Number(s.max) || 60;
        return {
          ...s,
          id: s.id || index + 1,
          max: maxVal,
          assessment: s.assessment !== null && s.assessment !== undefined && s.assessment !== '' ? Number(s.assessment) : 0,
          practical: s.practical !== null && s.practical !== undefined && s.practical !== '' ? Number(s.practical) : 0,
          exam: s.exam !== null && s.exam !== undefined && s.exam !== '' ? Number(s.exam) : 0,
          marks: Number.isFinite(m) ? m : 0,
          pct: Number.isFinite(m) ? `${Math.round((m / 100) * 100)}%` : '-',
          hasEnteredMarks: true
        };
      });
    }
  }

  // Also check student's own results if present
  if (Array.isArray(student?.results) && student.results.length > 0 && Array.isArray(student.results[0]?.subjects)) {
    const subList = student.results[0].subjects;
    const hasAnyEnteredMark = subList.some(
      (s) => s.marks !== null && s.marks !== undefined && s.marks !== ''
    );
    if (hasAnyEnteredMark) {
      return subList.map((s, index) => {
        const m = Number(s.marks);
        return {
          ...s,
          id: s.id || index + 1,
          max: Number(s.max) || 60,
          assessment: s.assessment !== null && s.assessment !== undefined && s.assessment !== '' ? Number(s.assessment) : 0,
          practical: s.practical !== null && s.practical !== undefined && s.practical !== '' ? Number(s.practical) : 0,
          exam: s.exam !== null && s.exam !== undefined && s.exam !== '' ? Number(s.exam) : 0,
          marks: Number.isFinite(m) ? m : 0,
          pct: Number.isFinite(m) ? `${Math.round((m / 100) * 100)}%` : '-',
          hasEnteredMarks: true
        };
      });
    }
  }

  // NO SAVED MARKS: Default course subjects without auto-assigned mock marks
  const course = (student?.program || student?.courseName || '').toLowerCase();
  
  const getSubjectNames = (c) => {
    if (c.includes('html')) {
      return [
        'HTML5 Semantic Structure & Tags',
        'Forms, Input Validation & Tables',
        'Hyperlinks, Layouts & Media Tags',
        'Responsive Architecture & Web DOM',
        'Live Web Project & Viva Voce'
      ];
    }
    if (c.includes('css')) {
      return [
        'CSS Syntax, Selectors & Cascade',
        'Box Model, Margins & Padding',
        'Flexbox & CSS Grid Page Layouts',
        'Media Queries & Responsive UI',
        'Web Styling Portfolio & Viva'
      ];
    }
    if (c.includes('art') || c.includes('draw')) {
      return [
        'Freehand Sketching & Line Contour',
        'Colour Theory & Shading Gradients',
        'Thematic Creative Composition',
        'Object, Perspective & Still Life',
        'Art Portfolio & Viva Voce'
      ];
    }
    if (c.includes('python')) {
      return [
        'Python Syntax & Data Types',
        'Control Flow & Conditional Logic',
        'Functions, Loops & String Handling',
        'Data Structures & Problem Solving',
        'Python Code Project & Viva Voce'
      ];
    }
    if (c.includes('comput')) {
      return [
        'Computer Architecture & Hardware',
        'Operating Systems & File Handling',
        'Internet Security & Cyber Safety',
        'Keyboarding & Speed Typing Drills',
        'IT Application Lab & Viva Voce'
      ];
    }
    if (c.includes('office') || c.includes('ms')) {
      return [
        'MS Word Document Formatting',
        'MS Excel Formulas & Data Charts',
        'MS PowerPoint Slide Design',
        'Office Automation & Productivity',
        'Applied Office Project & Viva'
      ];
    }
    if (c.includes('handwrit') || c.includes('calligraph')) {
      return [
        'Basic Letter Formation & Slant',
        'Cursive Flow & Ligature Joins',
        'Word Spacing & Line Proportions',
        'Speed Transcription Under Clock',
        'Spotless Notebook Presentation'
      ];
    }
    return [
      'Abacus Operations & Bead Technique',
      'Small Friend & Big Friend Formulas',
      'Mental Arithmetic & Visual Anzan',
      'Rapid Multi-Row Calculation Drills',
      'Speed Arithmetic Accuracy & Viva'
    ];
  };

  const names = getSubjectNames(course);
  return names.map((name, index) => ({
    id: index + 1,
    name,
    max: 60,
    assessment: null,
    practical: null,
    exam: null,
    marks: null,
    pct: '-',
    hasEnteredMarks: false
  }));
};

/**
 * Uniquely identifies a student for scoping document customizations
 * (School name, subtitle, motto, logo, principal signature) to prevent cross-student leakage.
 */
export const getStudentScopeKey = (studentOrData) => {
  if (!studentOrData) return 'default';
  if (typeof studentOrData === 'string') {
    const s = studentOrData.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_');
    return s || 'default';
  }

  const hasName = Boolean(studentOrData.studentName || studentOrData.name);
  const hasRealAdmission = Boolean(studentOrData.admissionNo && studentOrData.admissionNo !== 'DR26-001');
  const hasRealId = Boolean(studentOrData.studentId || studentOrData.id || studentOrData._id || studentOrData.userId);

  if (!hasName && !hasRealAdmission && !hasRealId && (!studentOrData.registrationNo || studentOrData.registrationNo === 'DR26-001' || studentOrData.registrationNo === 'AB27-001')) {
    return 'default';
  }

  const raw =
    studentOrData.admissionNo ||
    studentOrData.studentId ||
    studentOrData.registerNumber ||
    studentOrData.registrationNo ||
    studentOrData.id ||
    studentOrData._id ||
    studentOrData.userId ||
    studentOrData.studentName ||
    studentOrData.name ||
    '';

  const clean = String(raw).trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_');
  return clean || 'default';
};

export const readStudentCustomHeader = (scopeKey) => {
  if (!scopeKey) return null;
  try {
    // 1. If currently in a Franchise session, that Franchise's custom branding applies to all certificates and marksheets
    if (typeof window !== 'undefined') {
      try {
        const sessionRaw = sessionStorage.getItem('bsel_active_session') || localStorage.getItem('bsel_active_session');
        if (sessionRaw) {
          const session = JSON.parse(sessionRaw);
          if (session && (session.role === 'Franchise' || session.role === 'School' || session.schoolRole === 'School')) {
            const fcId = session.franchiseId || session.schoolId || session.id || session.name;
            const fcBranding = localStorage.getItem(`bsel_franchise_branding_${fcId}`) || 
                               sessionStorage.getItem(`bsel_franchise_branding_${fcId}`) || 
                               localStorage.getItem(`bsel_school_branding_${fcId}`) || 
                               sessionStorage.getItem(`bsel_school_branding_${fcId}`) || 
                               localStorage.getItem(`bsel_franchise_branding_${session.id}`) || 
                               sessionStorage.getItem(`bsel_franchise_branding_${session.id}`) || 
                               localStorage.getItem(`bsel_school_branding_${session.id}`) || 
                               sessionStorage.getItem(`bsel_school_branding_${session.id}`) || 
                               localStorage.getItem(`bsel_franchise_branding_${session.name}`) ||
                               sessionStorage.getItem(`bsel_franchise_branding_${session.name}`) ||
                               localStorage.getItem(`bsel_school_branding_${session.name}`) ||
                               sessionStorage.getItem(`bsel_school_branding_${session.name}`);
            if (fcBranding) {
              const parsed = JSON.parse(fcBranding);
              if (parsed && (parsed.name || parsed.schoolName || parsed.logo !== undefined)) {
                return {
                  name: parsed.schoolName || parsed.name || session.schoolName || session.name,
                  subtitle: parsed.subtitle || session.subtitle || 'VISION FOUNDATION',
                  motto: parsed.motto || session.motto || 'EDUCATION • EMPOWERMENT • EXCELLENCE',
                  logo: parsed.logo !== undefined ? parsed.logo : (session.logo || null)
                };
              }
            }
            if (session.schoolName || session.logo !== undefined) {
              return {
                name: session.schoolName || session.name,
                subtitle: session.subtitle || 'VISION FOUNDATION',
                motto: session.motto || 'EDUCATION • EMPOWERMENT • EXCELLENCE',
                logo: session.logo || null
              };
            }
          }
        }
      } catch (_) {}
    }

    // 2. Otherwise check student-scoped override
    const key = `bsel_cert_school_header_${scopeKey}`;
    const saved = localStorage.getItem(key);
    if (saved) {
      return JSON.parse(saved);
    }
    // Backward compatibility: If Sethu ('bn26-001') was customized before scoping, seed from legacy global header
    if (scopeKey === 'bn26-001') {
      const legacy = localStorage.getItem('bsel_certificate_school_header');
      if (legacy) {
        try {
          const parsed = JSON.parse(legacy);
          if (parsed && (parsed.name || parsed.subtitle || parsed.motto || parsed.logo)) {
            localStorage.setItem(key, legacy);
            return parsed;
          }
        } catch (_) {}
      }
    }

    // Fallback to global branch customization
    const globalHeader = localStorage.getItem('bsel_certificate_school_header');
    if (globalHeader) {
      try {
        return JSON.parse(globalHeader);
      } catch (_) {}
    }
  } catch (e) {
    console.warn('Failed to read student custom header:', e);
  }
  return null;
};

export const saveStudentCustomHeader = (scopeKey, data) => {
  if (!scopeKey) return;
  try {
    const key = `bsel_cert_school_header_${scopeKey}`;
    localStorage.setItem(key, JSON.stringify(data));

    // If active session is Franchise, keep franchise branding synchronized
    if (typeof window !== 'undefined') {
      try {
        const sessionRaw = sessionStorage.getItem('bsel_active_session') || localStorage.getItem('bsel_active_session');
        if (sessionRaw) {
          const session = JSON.parse(sessionRaw);
          if (session && session.role === 'Franchise') {
            const fcId = session.franchiseId || session.id || session.name;
            const fcBrandingRaw = localStorage.getItem(`bsel_franchise_branding_${fcId}`);
            const currentFc = fcBrandingRaw ? JSON.parse(fcBrandingRaw) : {};
            const updatedFc = {
              ...currentFc,
              schoolName: data.name || data.schoolName || currentFc.schoolName,
              name: data.name || currentFc.name,
              subtitle: data.subtitle !== undefined ? data.subtitle : currentFc.subtitle,
              motto: data.motto !== undefined ? data.motto : currentFc.motto,
              logo: data.logo !== undefined ? data.logo : currentFc.logo
            };
            localStorage.setItem(`bsel_franchise_branding_${fcId}`, JSON.stringify(updatedFc));
            localStorage.setItem(`bsel_franchise_branding_${session.name}`, JSON.stringify(updatedFc));
            sessionStorage.setItem('bsel_active_session', JSON.stringify({ ...session, ...updatedFc }));
            window.dispatchEvent(new CustomEvent('bsel_franchise_branding_updated', {
              detail: { franchiseId: fcId, branding: updatedFc }
            }));
          }
        }
      } catch (_) {}
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('bsel_student_custom_header_updated', {
        detail: { scopeKey, data }
      }));
    }
  } catch (e) {
    console.warn('Failed to save student custom header:', e);
  }
};

export const readStudentCustomSignature = (scopeKey) => {
  if (!scopeKey) return null;
  try {
    // 1. If currently in a Franchise session, that Franchise's custom signature applies
    if (typeof window !== 'undefined') {
      try {
        const sessionRaw = sessionStorage.getItem('bsel_active_session') || localStorage.getItem('bsel_active_session');
        if (sessionRaw) {
          const session = JSON.parse(sessionRaw);
          if (session && (session.role === 'Franchise' || session.role === 'School' || session.schoolRole === 'School')) {
            const fcId = session.franchiseId || session.schoolId || session.id || session.name;
            const fcBranding = localStorage.getItem(`bsel_franchise_branding_${fcId}`) || 
                               sessionStorage.getItem(`bsel_franchise_branding_${fcId}`) || 
                               localStorage.getItem(`bsel_school_branding_${fcId}`) || 
                               sessionStorage.getItem(`bsel_school_branding_${fcId}`) || 
                               localStorage.getItem(`bsel_franchise_branding_${session.id}`) || 
                               sessionStorage.getItem(`bsel_franchise_branding_${session.id}`) || 
                               localStorage.getItem(`bsel_school_branding_${session.id}`) || 
                               sessionStorage.getItem(`bsel_school_branding_${session.id}`) || 
                               localStorage.getItem(`bsel_franchise_branding_${session.name}`) ||
                               sessionStorage.getItem(`bsel_franchise_branding_${session.name}`) ||
                               localStorage.getItem(`bsel_school_branding_${session.name}`) ||
                               sessionStorage.getItem(`bsel_school_branding_${session.name}`);
            if (fcBranding) {
              const parsed = JSON.parse(fcBranding);
              if (parsed && (parsed.signature !== undefined || parsed.directorSignature !== undefined)) {
                return parsed.signature !== undefined ? parsed.signature : parsed.directorSignature;
              }
            }
            if (session.signature !== undefined || session.directorSignature !== undefined) {
              return session.signature !== undefined ? session.signature : session.directorSignature;
            }
          }
        }
      } catch (_) {}
    }

    // 2. Otherwise check student-scoped override
    const key = `bsel_cert_principal_signature_${scopeKey}`;
    const saved = localStorage.getItem(key);
    if (saved) {
      return saved;
    }
    // Backward compatibility: If Sethu ('bn26-001') was customized before scoping, seed from legacy global signature
    if (scopeKey === 'bn26-001') {
      const legacySign = localStorage.getItem('bsel_certificate_director_signature');
      if (legacySign) {
        localStorage.setItem(key, legacySign);
        return legacySign;
      }
    }

    // Fallback to global branch signature
    const globalSign = localStorage.getItem('bsel_certificate_director_signature');
    if (globalSign) {
      return globalSign;
    }
  } catch (e) {
    console.warn('Failed to read student custom signature:', e);
  }
  return null;
};

export const saveStudentCustomSignature = (scopeKey, dataUrl) => {
  if (!scopeKey) return;
  try {
    const key = `bsel_cert_principal_signature_${scopeKey}`;
    if (dataUrl) {
      localStorage.setItem(key, dataUrl);
    } else {
      localStorage.removeItem(key);
    }

    // If active session is Franchise, keep franchise signature synchronized
    if (typeof window !== 'undefined') {
      try {
        const sessionRaw = sessionStorage.getItem('bsel_active_session') || localStorage.getItem('bsel_active_session');
        if (sessionRaw) {
          const session = JSON.parse(sessionRaw);
          if (session && session.role === 'Franchise') {
            const fcId = session.franchiseId || session.id || session.name;
            const fcBrandingRaw = localStorage.getItem(`bsel_franchise_branding_${fcId}`);
            const currentFc = fcBrandingRaw ? JSON.parse(fcBrandingRaw) : {};
            const updatedFc = {
              ...currentFc,
              signature: dataUrl,
              directorSignature: dataUrl
            };
            localStorage.setItem(`bsel_franchise_branding_${fcId}`, JSON.stringify(updatedFc));
            localStorage.setItem(`bsel_franchise_branding_${session.name}`, JSON.stringify(updatedFc));
            sessionStorage.setItem('bsel_active_session', JSON.stringify({ ...session, ...updatedFc }));
            window.dispatchEvent(new CustomEvent('bsel_franchise_branding_updated', {
              detail: { franchiseId: fcId, branding: updatedFc }
            }));
          }
        }
      } catch (_) {}
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('bsel_student_custom_signature_updated', {
        detail: { scopeKey, signature: dataUrl }
      }));
    }
  } catch (e) {
    console.warn('Failed to save student custom signature:', e);
  }
};

/**
 * Manages custom question paper file uploads (PDF, DOCX, Images, etc.)
 * scoped per student so questions can easily be uploaded for respective students.
 */
export const readStudentUploadedQuestions = (scopeKey) => {
  if (!scopeKey) return null;
  if (typeof window !== 'undefined' && window.__BSEL_QUESTIONS_CACHE__?.[scopeKey]) {
    return window.__BSEL_QUESTIONS_CACHE__[scopeKey];
  }
  try {
    const key = `bsel_student_questions_file_${scopeKey}`;
    let saved = localStorage.getItem(key);
    if (!saved && typeof sessionStorage !== 'undefined') {
      saved = sessionStorage.getItem(key);
    }
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        return parsed.length > 0 ? parsed : null;
      }
      if (parsed && typeof parsed === 'object') {
        return [parsed];
      }
    }
  } catch (e) {
    console.warn('Failed to read student uploaded questions:', e);
  }
  return null;
};

export const saveStudentUploadedQuestions = (scopeKey, fileData) => {
  if (!scopeKey) return;
  const key = `bsel_student_questions_file_${scopeKey}`;

  // Always keep in window cache so in-memory access never fails
  if (typeof window !== 'undefined') {
    window.__BSEL_QUESTIONS_CACHE__ = window.__BSEL_QUESTIONS_CACHE__ || {};
    if (fileData && (Array.isArray(fileData) ? fileData.length > 0 : true)) {
      window.__BSEL_QUESTIONS_CACHE__[scopeKey] = fileData;
    } else {
      delete window.__BSEL_QUESTIONS_CACHE__[scopeKey];
    }
  }

  try {
    if (fileData && (Array.isArray(fileData) ? fileData.length > 0 : true)) {
      const serialized = JSON.stringify(fileData);
      try {
        localStorage.setItem(key, serialized);
      } catch (quotaErr) {
        console.warn('LocalStorage quota exceeded for question file, saving in sessionStorage:', quotaErr);
        try {
          if (typeof sessionStorage !== 'undefined') {
            sessionStorage.setItem(key, serialized);
          }
        } catch (_) {}
      }
    } else {
      try { localStorage.removeItem(key); } catch (_) {}
      try { if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem(key); } catch (_) {}
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('bsel_student_questions_updated', {
        detail: { scopeKey, fileData }
      }));
    }
  } catch (e) {
    console.warn('Failed to save student uploaded questions:', e);
  }
};

export const getBranchScopeKey = (branchName) => {
  if (!branchName) return 'default';
  return String(branchName).trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_') || 'default';
};

export const readBranchCustomHeader = (branchName) => {
  const branchKey = getBranchScopeKey(branchName);
  try {
    const key = `bsel_branch_custom_header_${branchKey}`;
    const saved = localStorage.getItem(key);
    if (saved) return JSON.parse(saved);
  } catch (_) {}
  try {
    const legacy = localStorage.getItem('bsel_certificate_school_header');
    if (legacy) return JSON.parse(legacy);
  } catch (_) {}
  return null;
};

export const saveBranchCustomHeader = (branchName, data) => {
  const branchKey = getBranchScopeKey(branchName);
  try {
    const key = `bsel_branch_custom_header_${branchKey}`;
    localStorage.setItem(key, JSON.stringify(data));
    localStorage.setItem('bsel_certificate_school_header', JSON.stringify(data));
    localStorage.setItem('bsel_cert_school_header_default', JSON.stringify(data));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('bsel_branch_custom_header_updated', {
        detail: { branchKey, branchName, data }
      }));
      window.dispatchEvent(new CustomEvent('bsel_student_custom_header_updated', {
        detail: { scopeKey: 'default', data }
      }));
    }
  } catch (e) {
    console.warn('Failed to save branch custom header:', e);
  }
};

export const readBranchCustomSignature = (branchName) => {
  const branchKey = getBranchScopeKey(branchName);
  try {
    const key = `bsel_branch_custom_signature_${branchKey}`;
    const saved = localStorage.getItem(key);
    if (saved) return saved;
  } catch (_) {}
  try {
    const legacySign = localStorage.getItem('bsel_certificate_director_signature');
    if (legacySign) return legacySign;
  } catch (_) {}
  return null;
};

export const saveBranchCustomSignature = (branchName, dataUrl) => {
  const branchKey = getBranchScopeKey(branchName);
  try {
    const key = `bsel_branch_custom_signature_${branchKey}`;
    if (dataUrl) {
      localStorage.setItem(key, dataUrl);
      localStorage.setItem('bsel_certificate_director_signature', dataUrl);
      localStorage.setItem('bsel_cert_principal_signature_default', dataUrl);
    } else {
      localStorage.removeItem(key);
      localStorage.removeItem('bsel_certificate_director_signature');
      localStorage.removeItem('bsel_cert_principal_signature_default');
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('bsel_branch_custom_signature_updated', {
        detail: { branchKey, branchName, signature: dataUrl }
      }));
      window.dispatchEvent(new CustomEvent('bsel_student_custom_signature_updated', {
        detail: { scopeKey: 'default', signature: dataUrl }
      }));
    }
  } catch (e) {
    console.warn('Failed to save branch custom signature:', e);
  }
};

/**
 * Resolves a student's admission channel category ('Branch' | 'Academy' | 'School').
 * Infers from school/franchise IDs, names, and institution even when backend DB records
 * lack an explicit admissionCategory field or defaulted it to 'Branch'.
 */
export const resolveStudentCategory = (student, knownSchools = []) => {
  if (!student) return 'Branch';

  const bName = String(student.branch || student.branchName || '').trim().toLowerCase();
  const bClean = bName.replace(/\s*(regional\s+)?branch\b/g, '').trim();

  const isJustBranch = (rawName) => {
    const n = String(rawName || '').trim().toLowerCase();
    if (!n) return true;
    if (n === bName || n === bClean) return true;
    if (n.includes('regional branch') || n.endsWith(' branch')) return true;
    if (bClean && (n === `${bClean} branch` || n === `${bClean} regional branch`)) return true;
    return false;
  };

  if (student.schoolId) return 'School';
  if (student.franchiseId) return 'Academy';

  const fName = String(student.franchiseName || '').trim();
  if (fName && !isJustBranch(fName)) {
    return 'Academy';
  }

  const cat = String(student.admissionCategory || student.category || student.channel || '').trim().toLowerCase();
  if (cat === 'school') return 'School';
  if (cat === 'academy' || cat === 'franchise') return 'Academy';

  const ACADEMY_RE = /\b(academy|franchise|studio|tuition|institute|coaching|center|centre)\b/i;
  const SCHOOL_RE = /\b(school|matric|matriculation|vidyalaya|vidhyasalai|vidhya|cbse|higher\s*secondary|hr\.?\s*sec|nursery|primary|convent|middle\s*school|high\s*school|public\s*school)\b/i;

  const sName = String(student.schoolName || '').trim();
  if (sName && !isJustBranch(sName)) {
    if (ACADEMY_RE.test(sName)) return 'Academy';
    if (SCHOOL_RE.test(sName)) return 'School';
  }

  const inst = String(student.institution || '').trim();
  if (inst && !isJustBranch(inst)) {
    if (ACADEMY_RE.test(inst)) return 'Academy';
    if (SCHOOL_RE.test(inst)) return 'School';

    // Check against configured schools / franchises in state or localStorage
    const instLower = inst.toLowerCase();
    try {
      let schools = Array.isArray(knownSchools) ? knownSchools : [];
      if (schools.length === 0 && typeof window !== 'undefined') {
        const raw = localStorage.getItem('bsel_schools_list') || localStorage.getItem('bsel_partner_schools');
        if (raw) schools = JSON.parse(raw);
      }
      if (Array.isArray(schools)) {
        const matchedSchool = schools.find((s) => s?.name && s.name.trim().toLowerCase() === instLower);
        if (matchedSchool) {
          const st = String(matchedSchool.status || '').toLowerCase();
          return st.includes('franchise') ? 'Academy' : 'School';
        }
      }
      if (typeof window !== 'undefined') {
        const rawFc = localStorage.getItem('bsel_franchises_list');
        const franchises = rawFc ? JSON.parse(rawFc) : [];
        if (Array.isArray(franchises) && franchises.some((f) => f?.name && f.name.trim().toLowerCase() === instLower)) {
          return 'Academy';
        }
      }
    } catch {}
  }

  if (cat.includes('school')) return 'School';
  if (cat.includes('franchise') || cat.includes('academy')) return 'Academy';
  if (cat === 'branch' || cat === 'individual' || cat === 'direct') return 'Branch';

  return 'Branch';
};

/**
 * Word-boundary safe course matcher so keywords like 'art' never match 'ARTIFICIAL'
 * and 'ai' matches 'AI & Digital Skills' without matching 'PAINTING'.
 */
export const matchesStudentCourseFilter = (student, courseFilter, courseOptions = []) => {
  if (!courseFilter || courseFilter === 'All') return true;

  const texts = [
    student?.courseName,
    student?.program,
    student?.course,
    ...(Array.isArray(student?.selectedCourses) ? student.selectedCourses.map((c) => c?.courseName || c?.name) : []),
    ...(Array.isArray(student?.courses) ? student.courses.map((c) => c?.courseName || c?.name) : []),
  ]
    .filter(Boolean)
    .map((v) => String(v).trim().toLowerCase())
    .filter(Boolean);

  if (texts.length === 0) return false;

  const targetLower = String(courseFilter).trim().toLowerCase();
  if (texts.some((t) => t === targetLower || t.includes(targetLower))) {
    return true;
  }

  const selectedObj = Array.isArray(courseOptions)
    ? courseOptions.find((c) => c?.value === courseFilter)
    : null;

  if (selectedObj && Array.isArray(selectedObj.keywords) && selectedObj.keywords.length > 0) {
    return selectedObj.keywords.some((kw) => {
      const k = String(kw || '').trim().toLowerCase();
      if (!k) return false;
      const escaped = k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(`\\b${escaped}\\b`, 'i');
      return texts.some((t) => re.test(t));
    });
  }

  return false;
};
