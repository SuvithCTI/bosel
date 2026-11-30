import React, { useRef, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Upload, X, PenTool, Building2, Image as ImageIcon } from 'lucide-react';
import bselLogo from '../assets/bsel_logo.png';
import centerSeal from '../assets/cert_center_gold_emblem.png';
import msmeLogo from '../assets/msme-logo.png';
import iafLogo from '../assets/iaf-logo.png';
import isoLogo from '../assets/iso-9001-logo.png';
import {
  getStudentPhotoUrl,
  getStudentRegisterNumber,
  generateCertificateNo,
  getCourseSubjectTitle,
  getStudentScopeKey,
  readStudentCustomSignature,
  saveStudentCustomSignature,
  readStudentCustomHeader,
  saveStudentCustomHeader,
} from '../utils/studentDataHelpers';

// Official Board Seal & Authorized Signature from user uploaded artifact
const officialSealSignSrc = '/@fs/C:/Users/MANIMEGALAI/.gemini/antigravity/brain/7f8cf84b-c588-4933-90a4-412508568aab/.user_uploaded/media_1795088488947_c7047164.jpg';

const DETAIL_ROWS = [
  { field: 'regNo', label: 'Registration No.' },
  { field: 'certNo', label: 'Certificate No.' },
  { field: 'studentName', label: 'Student Name' },
  { field: 'parentName', label: 'Parent / Guardian' },
  { field: 'dob', label: 'Date of Birth / Age' },
  { field: 'genderClass', label: 'Gender & Class' },
  { field: 'courseLevel', label: 'Course & Level' },
  { field: 'duration', label: 'Duration' },
  { field: 'school', label: 'School / Exam Centre' },
  { field: 'phone', label: 'Contact Number' },
];

// Clean, professional typography for numbers, registration details, codes and tables
const NUMBER_FONT_STYLE = {
  fontFamily: "Arial, 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, sans-serif",
  fontVariantNumeric: 'tabular-nums lining-nums',
  letterSpacing: '0.015em',
};

const CornerDiamond = ({ x, y }) => {
  const d = 7;
  return (
    <polygon
      points={`${x},${y - d} ${x + d},${y} ${x},${y + d} ${x - d},${y}`}
      fill="#b8892f"
      stroke="none"
    />
  );
};

const RIGHT_HEADER_MAX_WIDTH = 190;
let measureCtx = null;
const measureAt100px = (text) => {
  const str = String(text || '');
  if (typeof document === 'undefined') return str.length * 60;
  if (!measureCtx) measureCtx = document.createElement('canvas').getContext('2d');
  measureCtx.font = "900 100px 'Cinzel', 'Outfit', Georgia, serif";
  return measureCtx.measureText(str).width;
};

const fitRightTitleSize = (text) => {
  const str = String(text || '').trim();
  if (!str) return 20;

  const widthAt20px = (measureAt100px(str) / 100) * 20 + str.length * 1.8;

  if (widthAt20px <= RIGHT_HEADER_MAX_WIDTH) return 20;

  return Math.max(
    14,
    Math.round(
      (RIGHT_HEADER_MAX_WIDTH / (measureAt100px(str) / 100 + str.length * 0.018)) * 10
    ) / 10
  );
};

const fitRightSubtitleSize = (text) => {
  const str = String(text || '').trim();
  if (!str) return 10.5;
  const widthAtTarget = (measureAt100px(str) / 100) * 10.5 + str.length * 1.2;
  if (widthAtTarget <= RIGHT_HEADER_MAX_WIDTH) return 10.5;
  return Math.max(7.5, Math.round((RIGHT_HEADER_MAX_WIDTH / (measureAt100px(str) / 100 + str.length * 0.012)) * 10) / 10);
};

const fitRightMottoSize = (text) => {
  const str = String(text || '').trim();
  if (!str) return 7;
  const widthAtTarget = (measureAt100px(str) / 100) * 7 + str.length * 0.35;
  if (widthAtTarget <= RIGHT_HEADER_MAX_WIDTH) return 7;
  return Math.max(5.5, Math.round((RIGHT_HEADER_MAX_WIDTH / (measureAt100px(str) / 100 + str.length * 0.0035)) * 10) / 10);
};

export default function QuestionPaperCoverPage({
  student,
  details = {},
  editMode = false,
  onDetailChange = () => {},
}) {
  const photoUrl = student ? getStudentPhotoUrl(student) : (details.photoUrl || null);
  const paperType = details.paperType || details.category || 'A';

  // Manual Principal / Center Director Signature state & scoping
  const signInputRef = useRef(null);
  const branchLogoInputRef = useRef(null);
  const modalLogoInputRef = useRef(null);
  const modalSignInputRef = useRef(null);
  const scopeKey = getStudentScopeKey(student || details.student || details);

  const [directorSign, setDirectorSign] = useState(() => {
    return details.directorSign || readStudentCustomSignature(scopeKey) || null;
  });

  const [customBranchLogo, setCustomBranchLogo] = useState(() => {
    return details.branchLogo || readStudentCustomHeader(scopeKey)?.logo || null;
  });

  useEffect(() => {
    const saved = details.directorSign || readStudentCustomSignature(scopeKey);
    setDirectorSign(saved || null);
  }, [scopeKey, details.directorSign]);

  useEffect(() => {
    const savedLogo = details.branchLogo || readStudentCustomHeader(scopeKey)?.logo;
    setCustomBranchLogo(savedLogo || null);
  }, [scopeKey, details.branchLogo]);

  const [customHeaderData, setCustomHeaderData] = useState(() => {
    return readStudentCustomHeader(scopeKey) || {};
  });

  useEffect(() => {
    const handleSignUpdate = (e) => {
      if (e.detail?.scopeKey === scopeKey) {
        setDirectorSign(e.detail.signature || null);
      }
    };
    const handleHeaderUpdate = (e) => {
      if (e.detail?.scopeKey === scopeKey) {
        if (e.detail?.data) {
          setCustomHeaderData(e.detail.data);
        }
        if (e.detail?.data?.logo !== undefined) {
          setCustomBranchLogo(e.detail.data.logo || null);
        }
      }
    };
    window.addEventListener('bsel_student_custom_signature_updated', handleSignUpdate);
    window.addEventListener('bsel_student_custom_header_updated', handleHeaderUpdate);
    return () => {
      window.removeEventListener('bsel_student_custom_signature_updated', handleSignUpdate);
      window.removeEventListener('bsel_student_custom_header_updated', handleHeaderUpdate);
    };
  }, [scopeKey]);

  const handleSignUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        alert('Please choose an image file (PNG, JPG, etc.) for the Principal Signature.');
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target.result;
        setDirectorSign(dataUrl);
        saveStudentCustomSignature(scopeKey, dataUrl);
        onDetailChange('directorSign', dataUrl);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveSign = (e) => {
    e.stopPropagation();
    setDirectorSign(null);
    saveStudentCustomSignature(scopeKey, null);
    onDetailChange('directorSign', null);
    if (signInputRef.current) {
      signInputRef.current.value = '';
    }
  };

  const handleBranchLogoUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        alert('Please choose an image file (PNG, JPG, SVG, etc.) for the branch logo.');
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target.result;
        setCustomBranchLogo(dataUrl);
        const prevHeader = readStudentCustomHeader(scopeKey) || {};
        saveStudentCustomHeader(scopeKey, { ...prevHeader, logo: dataUrl });
        onDetailChange('branchLogo', dataUrl);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveBranchLogo = (e) => {
    e.stopPropagation();
    setCustomBranchLogo(null);
    const prevHeader = readStudentCustomHeader(scopeKey) || {};
    saveStudentCustomHeader(scopeKey, { ...prevHeader, logo: null });
    onDetailChange('branchLogo', null);
    if (branchLogoInputRef.current) {
      branchLogoInputRef.current.value = '';
    }
  };

  // 1. Course & Level from details or student admission
  const courseDisplay =
    details.course ||
    student?.program ||
    student?.courseName ||
    student?.course ||
    'ABACUS SPEED ARITHMETIC';

  const levelDisplay =
    details.level ||
    student?.grade ||
    student?.courseLevel ||
    student?.level ||
    'LEVEL 1';

  const courseLevelDisplay = `${courseDisplay} - ${levelDisplay}`;

  // 2. Admission / Registration Number
  const regNoDisplay =
    details.regNo ||
    (student ? getStudentRegisterNumber(student) : null) ||
    student?.registrationNo ||
    student?.registerNumber ||
    student?.admissionNo ||
    'AB26-004, HW22-001';

  // 3. Certificate Number (real student cert or dynamically generated)
  const certNoDisplay =
    details.certNo ||
    student?.certificateNo ||
    (student ? generateCertificateNo(student, courseDisplay, levelDisplay) : null) ||
    'BSEL/AB/11/0001';

  // 4. Student Name
  const studentNameDisplay =
    details.studentName ||
    student?.studentName ||
    student?.name ||
    'DEMO 1326';

  // 5. Parent / Guardian Name (Father or Mother)
  const parentNameDisplay =
    details.parentName ||
    student?.parentName ||
    student?.fatherName ||
    student?.motherName ||
    'Father';

  // 6. Date of Birth & Age
  const rawDob = details.dob || student?.dob || student?.dateOfBirth || '2016-11-13';
  const ageDisplay = details.age || student?.age || '';
  const dobDisplay = rawDob;
  const dobAgeDisplay = ageDisplay ? `${dobDisplay} (Age: ${ageDisplay} Yrs)` : dobDisplay;

  // 7. Gender & Class
  const genderDisplay = details.gender || student?.gender || 'Male';
  const classDisplay = details.studentClass || student?.studentClass || student?.grade || student?.classGrade || '';
  const stageDisplay = details.studentStage || student?.studentStage || '';
  const genderClassDisplay = classDisplay
    ? `${genderDisplay} | ${classDisplay}${stageDisplay ? ` (${stageDisplay})` : ''}`
    : genderDisplay;

  // 8. Duration
  const durationDisplay =
    details.duration ||
    student?.duration ||
    student?.courseDuration ||
    '6 Months';

  // 9. School / Exam Centre
  const schoolDisplay =
    details.school ||
    details.branch ||
    student?.branch ||
    student?.school ||
    student?.institution ||
    'Tenkasi';

  // 10. Contact Number
  const phoneDisplay = details.phone || student?.phone || student?.mobile || '';

  // Branch Name, Subtitle, Tagline and Logo for right header (matching Marksheet limits: 12, 22, 45)
  // Customized values take strict precedence over default student details
  const rawBranchName =
    customHeaderData.name ||
    details.branchName ||
    student?.schoolName ||
    (student?.branch ? student.branch.replace(/\s+Branch$/i, '').toUpperCase() : 'RISING STARS');
  const branchNameDisplay = String(rawBranchName || '').trim().slice(0, 12).toUpperCase();

  const rawBranchSubtitle =
    customHeaderData.subtitle ||
    details.branchSubtitle ||
    student?.schoolSubtitle ||
    'VISION FOUNDATION';
  const branchSubtitleDisplay = String(rawBranchSubtitle || '').trim().slice(0, 22).toUpperCase();

  const rawBranchTagline =
    customHeaderData.motto ||
    details.branchTagline ||
    student?.schoolMotto ||
    'EDUCATION • EMPOWERMENT • EXCEL';
  const branchTaglineDisplay = String(rawBranchTagline || '').trim().slice(0, 45).toUpperCase();

  const branchLogoDisplay =
    customBranchLogo ||
    customHeaderData.logo ||
    details.branchLogo ||
    student?.schoolLogo ||
    null;
  const hasCustomBranchLogo = Boolean(branchLogoDisplay);

  const handleHeaderFieldChange = (field, value) => {
    let limitedValue = value;
    if (field === 'branchName') limitedValue = String(value || '').slice(0, 12);
    else if (field === 'branchSubtitle') limitedValue = String(value || '').slice(0, 22);
    else if (field === 'branchTagline') limitedValue = String(value || '').slice(0, 45);

    onDetailChange(field, limitedValue);
    const prevHeader = readStudentCustomHeader(scopeKey) || {};
    const updated = {
      ...prevHeader,
      name: field === 'branchName' ? limitedValue : (customHeaderData.name || branchNameDisplay),
      subtitle: field === 'branchSubtitle' ? limitedValue : (customHeaderData.subtitle || branchSubtitleDisplay),
      motto: field === 'branchTagline' ? limitedValue : (customHeaderData.motto || branchTaglineDisplay),
    };
    setCustomHeaderData(updated);
    saveStudentCustomHeader(scopeKey, updated);
  };

  // Customization Form Modal State (matching Marksheet & Certificate)
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [modalName, setModalName] = useState(branchNameDisplay);
  const [modalSubtitle, setModalSubtitle] = useState(branchSubtitleDisplay);
  const [modalTagline, setModalTagline] = useState(branchTaglineDisplay);

  useEffect(() => {
    const handleOpen = () => setIsFormModalOpen(true);
    window.addEventListener('bsel_open_cover_customization_modal', handleOpen);
    return () => {
      window.removeEventListener('bsel_open_cover_customization_modal', handleOpen);
    };
  }, []);

  useEffect(() => {
    if (isFormModalOpen) {
      const current = readStudentCustomHeader(scopeKey) || {};
      setModalName(current.name || branchNameDisplay);
      setModalSubtitle(current.subtitle || branchSubtitleDisplay);
      setModalTagline(current.motto || branchTaglineDisplay);
    }
  }, [isFormModalOpen, scopeKey, branchNameDisplay, branchSubtitleDisplay, branchTaglineDisplay]);

  const handleSaveAndDone = () => {
    const nameVal = String(modalName || '').trim().slice(0, 12).toUpperCase();
    const subVal = String(modalSubtitle || '').trim().slice(0, 22).toUpperCase();
    const tagVal = String(modalTagline || '').trim().slice(0, 45).toUpperCase();

    const prevHeader = readStudentCustomHeader(scopeKey) || {};
    const newHeader = {
      ...prevHeader,
      name: nameVal,
      subtitle: subVal,
      motto: tagVal,
      logo: customBranchLogo,
    };

    setCustomHeaderData(newHeader);
    saveStudentCustomHeader(scopeKey, newHeader);

    if (directorSign) {
      saveStudentCustomSignature(scopeKey, directorSign);
    }

    onDetailChange('branchName', nameVal);
    onDetailChange('branchSubtitle', subVal);
    onDetailChange('branchTagline', tagVal);
    onDetailChange('branchLogo', customBranchLogo);
    onDetailChange('directorSign', directorSign);

    setIsFormModalOpen(false);
  };

  // Section 3: MindSparc, Subject Title & Ribbon Banner (Dynamically matched to course & editable)
  const programBrandDisplay = details.programBrand || 'BSEL MindSparc™';
  const subjectTitleDisplay = details.subjectTitle || getCourseSubjectTitle(courseDisplay);
  const ribbonTitleDisplay = details.ribbonTitle || 'TEST BOOKLET';

  const handleCategoryCycle = () => {
    const list = ['A', 'B', 'C', 'D', 'E'];
    const currIdx = list.indexOf(paperType);
    const nextType = list[(currIdx + 1) % list.length];
    onDetailChange('paperType', nextType);
  };

  const renderFieldValue = (field) => {
    if (field === 'courseLevel') {
      if (editMode) {
        return (
          <div className="flex items-center gap-1 w-full" style={NUMBER_FONT_STYLE}>
            <input
              type="text"
              value={details.course ?? courseDisplay}
              onChange={(e) => onDetailChange('course', e.target.value)}
              className="w-2/3 border-b border-sky-400 bg-sky-50 px-1 py-0.5 text-[11px] sm:text-[12px] font-bold text-slate-900 outline-none"
              style={NUMBER_FONT_STYLE}
              placeholder="Course"
            />
            <span>-</span>
            <input
              type="text"
              value={details.level ?? levelDisplay}
              onChange={(e) => onDetailChange('level', e.target.value)}
              className="w-1/3 border-b border-sky-400 bg-sky-50 px-1 py-0.5 text-[11px] sm:text-[12px] font-bold text-slate-900 outline-none"
              style={NUMBER_FONT_STYLE}
              placeholder="Level"
            />
          </div>
        );
      }
      return <span className="font-bold text-slate-950 tracking-normal font-sans" style={NUMBER_FONT_STYLE}>{courseLevelDisplay}</span>;
    }

    if (field === 'dob') {
      if (editMode) {
        return (
          <div className="flex items-center gap-1 w-full" style={NUMBER_FONT_STYLE}>
            <input
              type="text"
              value={details.dob ?? dobDisplay}
              onChange={(e) => onDetailChange('dob', e.target.value)}
              className="w-2/3 border-b border-sky-400 bg-sky-50 px-1 py-0.5 text-[11px] sm:text-[12px] font-bold text-slate-900 outline-none"
              style={NUMBER_FONT_STYLE}
              placeholder="YYYY-MM-DD"
            />
            <span>Age:</span>
            <input
              type="text"
              value={details.age ?? ageDisplay}
              onChange={(e) => onDetailChange('age', e.target.value)}
              className="w-1/3 border-b border-sky-400 bg-sky-50 px-1 py-0.5 text-[11px] sm:text-[12px] font-bold text-slate-900 outline-none"
              style={NUMBER_FONT_STYLE}
              placeholder="Age"
            />
          </div>
        );
      }
      return <span className="font-bold text-slate-950 tracking-normal font-sans" style={NUMBER_FONT_STYLE}>{dobAgeDisplay}</span>;
    }

    if (field === 'genderClass') {
      if (editMode) {
        return (
          <div className="flex items-center gap-1 w-full" style={NUMBER_FONT_STYLE}>
            <input
              type="text"
              value={details.gender ?? genderDisplay}
              onChange={(e) => onDetailChange('gender', e.target.value)}
              className="w-1/3 border-b border-sky-400 bg-sky-50 px-1 py-0.5 text-[11px] sm:text-[12px] font-bold text-slate-900 outline-none"
              style={NUMBER_FONT_STYLE}
              placeholder="Gender"
            />
            <span>|</span>
            <input
              type="text"
              value={details.studentClass ?? classDisplay}
              onChange={(e) => onDetailChange('studentClass', e.target.value)}
              className="w-2/3 border-b border-sky-400 bg-sky-50 px-1 py-0.5 text-[11px] sm:text-[12px] font-bold text-slate-900 outline-none"
              style={NUMBER_FONT_STYLE}
              placeholder="Class / Grade (Stage)"
            />
          </div>
        );
      }
      return <span className="font-bold text-slate-950 tracking-normal font-sans" style={NUMBER_FONT_STYLE}>{genderClassDisplay}</span>;
    }

    const fieldMap = {
      regNo: regNoDisplay,
      certNo: certNoDisplay,
      studentName: studentNameDisplay,
      parentName: parentNameDisplay,
      duration: durationDisplay,
      school: schoolDisplay,
      phone: phoneDisplay,
    };

    if (editMode) {
      return (
        <input
          type="text"
          value={details[field] ?? fieldMap[field] ?? ''}
          onChange={(e) => onDetailChange(field, e.target.value)}
          className="w-full border-b border-sky-400 bg-sky-50 px-1 py-0.5 text-[11px] sm:text-[12px] font-bold text-slate-900 outline-none"
          style={NUMBER_FONT_STYLE}
        />
      );
    }

    return (
      <span className="font-bold text-slate-950 tracking-normal font-sans" style={NUMBER_FONT_STYLE}>
        {fieldMap[field]}
      </span>
    );
  };

  return (
    <div
      className="relative mx-auto w-[724px] max-w-[724px] bg-white text-slate-950 shadow-2xl p-4 sm:p-5 box-border select-text font-serif shrink-0"
      style={{
        minHeight: '1024px',
        fontFamily: "'Times New Roman', Times, Georgia, serif",
        touchAction: 'pan-y'
      }}
    >
      {/* Outer Double Frame: Dark Blue Border with Corner Rectangles */}
      <div className="relative w-full h-full border-[2.5px] border-[#0c2d58] p-1 box-border">
        <div className="relative w-full h-full border border-[#0c2d58] p-3 flex flex-col justify-between box-border">

          {/* Decorative Gold Corner Brackets matching the reference sheet */}
          <div className="absolute top-1 left-1 w-3.5 h-3.5 border-t-2 border-l-2 border-[#b8892f] pointer-events-none" />
          <div className="absolute top-1 right-1 w-3.5 h-3.5 border-t-2 border-r-2 border-[#b8892f] pointer-events-none" />
          <div className="absolute bottom-1 left-1 w-3.5 h-3.5 border-b-2 border-l-2 border-[#b8892f] pointer-events-none" />
          <div className="absolute bottom-1 right-1 w-3.5 h-3.5 border-b-2 border-r-2 border-[#b8892f] pointer-events-none" />

          {/* =========================================================================
              1. TOP HEADER: EXACT VECTOR MARKSHEET HEADER (WATERMARK, GOLD RULES, LOGOS & TYPOGRAPHY)
              ========================================================================= */}
          <div className="relative w-full select-none mb-1">
            {/* Hidden file input for manual branch logo upload */}
            <input
              ref={branchLogoInputRef}
              type="file"
              accept="image/*"
              onChange={handleBranchLogoUpload}
              className="hidden"
            />

            <svg
              viewBox="24 22 676 100"
              className="w-full h-auto block"
              style={{ overflow: 'visible' }}
            >
              {/* Bottom gold rule with corner diamonds */}
              <line x1="24" y1="121" x2="700" y2="121" stroke="#b8892f" strokeWidth="1.5" />
              <CornerDiamond x={24} y={121} />
              <CornerDiamond x={700} y={121} />

              {/* Left Logo: BSEL Shield Emblem (Moved to extreme left corner with enlarged size) */}
              <image
                href={bselLogo}
                xlinkHref={bselLogo}
                x="26"
                y="27"
                width="88"
                height="88"
                preserveAspectRatio="xMidYMid meet"
              />

              {/* Left Typography: B ★ SEL */}
              <text
                x="122"
                y="62"
                textAnchor="start"
                fontFamily="'Cinzel', 'Outfit', Georgia, serif"
                fontWeight="900"
                fontSize="25"
                letterSpacing="1.8"
                fill="#081d3d"
              >
                B <tspan fill="#b8892f">★</tspan> SEL
              </text>
              <text
                x="122"
                y="82"
                textAnchor="start"
                fontFamily="'Cinzel', 'Outfit', Georgia, serif"
                fontWeight="800"
                fontSize="10.5"
                letterSpacing="1.2"
                fill="#081d3d"
              >
                LEARN • GROW • ACHIEVE
              </text>
              <text
                x="122"
                y="100"
                textAnchor="start"
                fontFamily="'Cinzel', 'Outfit', Georgia, serif"
                fontWeight="700"
                fontSize="7"
                letterSpacing="0.3"
                fill="#081d3d"
              >
                BOARD OF SKILLS AND EDUCATIONAL LEARNING
              </text>

              {/* Center Seal: Gold Lion Crest */}
              <image
                href={centerSeal}
                xlinkHref={centerSeal}
                x="304"
                y="8"
                width="125"
                height="125"
                preserveAspectRatio="xMidYMid meet"
              />

              {/* Right Side: Institution Heading (Right Aligned to x="606", click to customize) */}
              {!editMode && (
                <g
                  className="cursor-pointer"
                  onClick={() => setIsFormModalOpen(true)}
                >
                  <title>Click to customize School Name, Subtitle, Motto & Logo</title>
                  <text
                    x="606"
                    y="62"
                    textAnchor="end"
                    fontFamily="'Cinzel', 'Outfit', Georgia, serif"
                    fontWeight="900"
                    fontSize={fitRightTitleSize(branchNameDisplay)}
                    letterSpacing="1.8"
                    fill="#081d3d"
                  >
                    {String(branchNameDisplay || '').toUpperCase()}
                  </text>
                  <text
                    x="606"
                    y="82"
                    textAnchor="end"
                    fontFamily="'Cinzel', 'Outfit', Georgia, serif"
                    fontWeight="800"
                    fontSize={fitRightSubtitleSize(branchSubtitleDisplay)}
                    letterSpacing="1.2"
                    fill="#081d3d"
                  >
                    {String(branchSubtitleDisplay || '').toUpperCase()}
                  </text>
                  <text
                    x="606"
                    y="100"
                    textAnchor="end"
                    fontFamily="'Cinzel', 'Outfit', Georgia, serif"
                    fontWeight="700"
                    fontSize={fitRightMottoSize(branchTaglineDisplay)}
                    letterSpacing="0.35"
                    fill="#081d3d"
                  >
                    {String(branchTaglineDisplay || '').toUpperCase()}
                  </text>
                </g>
              )}

              {/* Right Logo: Uploaded school/branch logo OR dashed placeholder [LOGO] box (Moved to extreme right corner with enlarged size) */}
              {branchLogoDisplay ? (
                <image
                  href={branchLogoDisplay}
                  xlinkHref={branchLogoDisplay}
                  x="618"
                  y="27"
                  width="80"
                  height="86"
                  preserveAspectRatio="xMidYMid meet"
                  className="cursor-pointer"
                  onClick={() => setIsFormModalOpen(true)}
                />
              ) : (
                <g
                  className="cursor-pointer"
                  onClick={() => setIsFormModalOpen(true)}
                >
                  <title>Click to upload / customize School Logo</title>
                  <rect
                    x="618"
                    y="27"
                    width="80"
                    height="86"
                    rx="4"
                    fill="#ffffff"
                    fillOpacity="0.6"
                    stroke="#0b2a55"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                    strokeOpacity="0.4"
                  />
                  <g transform="translate(646, 48) scale(0.9)" stroke="#0b2a55" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity="0.6">
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                    <circle cx="8.5" cy="8.5" r="1.5" />
                    <polyline points="21 15 16 10 5 21" />
                  </g>
                  <text
                    x="658"
                    y="92"
                    textAnchor="middle"
                    fontFamily="Arial, sans-serif"
                    fontWeight="bold"
                    fontSize="8"
                    letterSpacing="0.5"
                    fill="#0b2a55"
                    opacity="0.8"
                  >
                    LOGO
                  </text>
                </g>
              )}
            </svg>

            {/* In Edit Mode: Inline right heading inputs */}
            {editMode && (
              <div
                className="no-print absolute flex flex-col items-end gap-1 z-20"
                style={{ top: '10%', right: '11.5%', maxWidth: '38%' }}
              >
                <div className="flex items-center gap-1">
                  <span className="text-[9px] text-slate-400 font-mono">{(details.branchName ?? branchNameDisplay).length}/12</span>
                  <input
                    type="text"
                    maxLength={12}
                    value={details.branchName ?? branchNameDisplay}
                    onChange={(e) => handleHeaderFieldChange('branchName', e.target.value)}
                    className="text-right border-b border-sky-400 bg-sky-50 px-1 py-0.5 text-xs font-black text-[#0c2d58] outline-none w-36 uppercase font-serif"
                    placeholder="Branch Name (Max 12)"
                  />
                </div>
                <div className="flex items-center gap-1">
                  <span className="text-[9px] text-slate-400 font-mono">{(details.branchSubtitle ?? branchSubtitleDisplay).length}/22</span>
                  <input
                    type="text"
                    maxLength={22}
                    value={details.branchSubtitle ?? branchSubtitleDisplay}
                    onChange={(e) => handleHeaderFieldChange('branchSubtitle', e.target.value)}
                    className="text-right border-b border-sky-400 bg-sky-50 px-1 py-0.5 text-[10px] font-bold text-[#0c2d58] outline-none w-44 uppercase font-sans"
                    placeholder="Subtitle (Max 22)"
                  />
                </div>
                <div className="flex items-center gap-1">
                  <span className="text-[9px] text-slate-400 font-mono">{(details.branchTagline ?? branchTaglineDisplay).length}/45</span>
                  <input
                    type="text"
                    maxLength={45}
                    value={details.branchTagline ?? branchTaglineDisplay}
                    onChange={(e) => handleHeaderFieldChange('branchTagline', e.target.value)}
                    className="text-right border-b border-sky-400 bg-sky-50 px-1 py-0.5 text-[9px] font-bold text-slate-600 outline-none w-52 uppercase font-sans"
                    placeholder="Motto / Tagline (Max 45)"
                  />
                </div>
              </div>
            )}
          </div>

          {/* =========================================================================
              2. NAVY BANNER 1: LEVEL EXAMINATION - TEST BOOKLET (TEXT LENGTH BACKGROUND)
              ========================================================================= */}
          <div className="mt-2 flex justify-center w-full">
            <div
              className="py-1 px-5 text-center rounded-2xs shadow-xs"
              style={{ backgroundColor: '#0c2d58', color: '#ffffff' }}
            >
              <span
                className="text-xs sm:text-[13px] font-black uppercase tracking-[0.16em] font-sans !text-white whitespace-nowrap block"
                style={{ color: '#ffffff' }}
              >
                LEVEL EXAMINATION - TEST BOOKLET
              </span>
            </div>
          </div>

          {/* =========================================================================
              3. MINDSPARC ABACUS & CATEGORY BADGE ROW (EDITABLE & PIXEL-MATCHED)
              ========================================================================= */}
          <div className="relative py-2 flex items-center justify-between border-b border-slate-300 min-h-[82px]">
            {/* Left spacer matching right badges width so title is perfectly centered */}
            <div className="w-[116px] shrink-0" />

            {/* Center: Title + Ribbon (Editable) */}
            <div className="flex-1 flex flex-col items-center justify-center text-center">
              {editMode ? (
                <input
                  type="text"
                  value={details.programBrand ?? programBrandDisplay}
                  onChange={(e) => onDetailChange('programBrand', e.target.value)}
                  className="border-b border-sky-400 bg-sky-50 px-2 py-0.5 text-center text-xs font-semibold text-slate-800 outline-none max-w-[170px]"
                  placeholder="Program Brand"
                />
              ) : (
                <span className="text-[11px] sm:text-xs font-semibold text-slate-700 font-sans tracking-wide">
                  {programBrandDisplay}
                </span>
              )}

              {/* Main Course Title with Gold Arched Highlights */}
              <div className="relative my-0.5">
                {editMode ? (
                  <input
                    type="text"
                    value={details.subjectTitle ?? subjectTitleDisplay}
                    onChange={(e) => onDetailChange('subjectTitle', e.target.value)}
                    className="border-b border-sky-400 bg-sky-50 px-2 py-0.5 text-center text-2xl sm:text-3xl font-black text-[#0c2d58] outline-none max-w-[220px]"
                    placeholder="Subject Title"
                  />
                ) : (
                  <div className="relative">
                    {/* Top gold curved arc highlight */}
                    <div className="absolute -top-0.5 left-1/2 -translate-x-1/2 w-4/5 h-[1.5px] bg-gradient-to-r from-transparent via-amber-400 to-transparent" />
                    <span className="text-2xl sm:text-3xl font-black text-[#0c2d58] tracking-wider leading-none font-sans block px-2">
                      {subjectTitleDisplay}
                    </span>
                    {/* Bottom gold curved arc highlight */}
                    <div className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-4/5 h-[1.5px] bg-gradient-to-r from-transparent via-amber-400 to-transparent" />
                  </div>
                )}
              </div>

              {/* Swallowtail Ribbon Banner matching reference image */}
              <div
                className="relative mt-1 text-[10px] sm:text-[10.5px] font-black uppercase tracking-widest px-8 py-0.5 shadow-xs font-sans !text-white"
                style={{
                  clipPath: 'polygon(0% 0%, 100% 0%, calc(100% - 7px) 50%, 100% 100%, 0% 100%, 7px 50%)',
                  backgroundColor: '#0c2d58',
                  color: '#ffffff',
                }}
              >
                {editMode ? (
                  <input
                    type="text"
                    value={details.ribbonTitle ?? ribbonTitleDisplay}
                    onChange={(e) => onDetailChange('ribbonTitle', e.target.value)}
                    className="bg-transparent border-b border-white text-center text-[10px] sm:text-[10.5px] font-black uppercase text-white outline-none max-w-[130px] !text-white"
                    style={{ color: '#ffffff' }}
                    placeholder="Ribbon Label"
                  />
                ) : (
                  <span>{ribbonTitleDisplay}</span>
                )}
              </div>
            </div>

            {/* Right badges: Square "TEST BOOKLET" with CATEGORY label + Tall Category "A" Card */}
            <div className="flex items-center gap-2.5 shrink-0 pr-1 w-[116px] justify-end">
              {/* Square Box with Circular Navy TEST BOOKLET + CATEGORY label below */}
              <div className="flex flex-col items-center shrink-0">
                <div className="w-11 h-11 sm:w-12 sm:h-12 border border-[#0c2d58] bg-white rounded-2xs flex items-center justify-center p-0.5 shadow-2xs">
                  <div
                    className="w-8.5 h-8.5 sm:w-9.5 sm:h-9.5 rounded-full flex flex-col items-center justify-center text-center p-0.5 leading-none font-sans shrink-0 !text-white"
                    style={{ backgroundColor: '#0c2d58', color: '#ffffff' }}
                  >
                    <span className="text-[7px] sm:text-[7.5px] font-black tracking-wider uppercase !text-white" style={{ color: '#ffffff' }}>TEST</span>
                    <span className="text-[6px] sm:text-[6.5px] font-black tracking-wider uppercase mt-0.5 !text-white" style={{ color: '#ffffff' }}>BOOKLET</span>
                  </div>
                </div>
                <span className="text-[7.5px] sm:text-[8px] font-black uppercase tracking-wider text-[#0c2d58] mt-0.5 font-sans">
                  CATEGORY
                </span>
              </div>

              {/* Tall Double-Bordered Category Card with Blue Circle (Clickable & Editable) */}
              <div className="flex flex-col items-center shrink-0">
                <div
                  onClick={handleCategoryCycle}
                  className="w-12 h-15 sm:w-13 sm:h-16 border border-[#0c2d58] bg-white p-0.5 flex items-center justify-center shrink-0 shadow-xs cursor-pointer group hover:border-amber-500 transition rounded-2xs"
                  title="Click to cycle Category (A, B, C, D, E)"
                >
                  <div className="w-full h-full border border-[#c59b27] bg-[#fbfbfb] flex items-center justify-center p-1">
                    <div className="w-8.5 h-8.5 sm:w-9.5 sm:h-9.5 rounded-full bg-[#0284c7] text-white flex items-center justify-center font-sans font-black text-lg sm:text-xl shadow-inner group-hover:scale-105 transition-transform select-none">
                      {paperType}
                    </div>
                  </div>
                </div>
                {editMode && (
                  <div className="flex items-center gap-0.5 mt-0.5">
                    {['A', 'B', 'C', 'D', 'E'].map((typeOption) => (
                      <button
                        key={typeOption}
                        type="button"
                        onClick={() => onDetailChange('paperType', typeOption)}
                        className={`text-[7px] font-black px-0.5 rounded cursor-pointer ${
                          paperType === typeOption
                            ? 'bg-[#0c2d58] text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {typeOption}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* =========================================================================
              4. NAVY BANNER 2: STUDENT & EXAM DETAILS (TEXT LENGTH BACKGROUND)
              ========================================================================= */}
          <div className="mt-2 flex justify-center w-full">
            <div
              className="py-1 px-5 text-center rounded-2xs shadow-xs"
              style={{ backgroundColor: '#0c2d58', color: '#ffffff' }}
            >
              <span
                className="text-xs sm:text-[12.5px] font-black uppercase tracking-[0.16em] font-sans !text-white whitespace-nowrap block"
                style={{ color: '#ffffff' }}
              >
                STUDENT &amp; EXAM DETAILS
              </span>
            </div>
          </div>

          {/* =========================================================================
              5. STUDENT DETAILS 2-COLUMN GRID + PHOTO
              ========================================================================= */}
          <div className="mt-2 flex items-start justify-between gap-3 px-1 py-1">
            {/* Left: 10 Admission Data Rows */}
            <div className="flex-1 space-y-1 sm:space-y-1.5 text-xs sm:text-[12px] font-sans" style={NUMBER_FONT_STYLE}>
              {DETAIL_ROWS.map(({ field, label }) => (
                <div key={field} className="grid grid-cols-[165px_12px_1fr] items-center">
                  <span className="font-bold text-[#0c2d58]" style={{ ...NUMBER_FONT_STYLE, color: '#0c2d58' }}>{label}</span>
                  <span className="font-bold text-[#0c2d58] text-center" style={{ color: '#0c2d58' }}>:</span>
                  <div className="min-w-0 pr-1">
                    {renderFieldValue(field)}
                  </div>
                </div>
              ))}
            </div>

            {/* Right: Passport Photo Box with Gold Border & Light Sky Fill */}
            <div className="w-28 h-36 sm:w-32 sm:h-40 border border-[#0c2d58] bg-[#d9effc] p-1 flex items-center justify-center shrink-0 shadow-md rounded-xs">
              <div className="w-full h-full border border-[#c59b27] bg-[#eaf5fc] flex items-center justify-center overflow-hidden">
                {photoUrl ? (
                  <img
                    src={photoUrl}
                    alt={studentNameDisplay}
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-center p-2 text-sky-800">
                    <svg className="w-9 h-9 text-sky-600 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                    <span className="text-[8px] font-bold uppercase tracking-wider leading-tight">
                      Student Photo
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* =========================================================================
              6. NAVY BANNER 3: ASSESSMENT & EVALUATION
              ========================================================================= */}
          <div
            className="mt-2 py-1 px-3 text-center rounded-2xs shadow-xs"
            style={{ backgroundColor: '#0c2d58', color: '#ffffff' }}
          >
            <div
              className="text-xs sm:text-[12.5px] font-black uppercase tracking-[0.16em] font-sans !text-white"
              style={{ color: '#ffffff' }}
            >
              ASSESSMENT &amp; EVALUATION
            </div>
          </div>

          {/* =========================================================================
              7. ASSESSMENT & EVALUATION TABLE (NAVY HEADER, 5 ROWS + SUMMARY ROW)
              ========================================================================= */}
          <div className="mt-1 border border-[#0c2d58] overflow-hidden text-xs">
            <table className="w-full border-collapse text-center">
              <thead>
                <tr
                  className="font-bold text-[11px] sm:text-xs font-sans"
                  style={{ backgroundColor: '#0c2d58', color: '#ffffff' }}
                >
                  <th className="border-r border-white/40 py-1.5 px-1.5 w-[8%] !text-white" style={{ color: '#ffffff' }}>S.No.</th>
                  <th className="border-r border-white/40 py-1.5 px-2 text-center w-[44%] !text-white" style={{ color: '#ffffff' }}>Subject/Module</th>
                  <th className="border-r border-white/40 py-1.5 px-2 w-[16%] !text-white" style={{ color: '#ffffff' }}>Max Marks</th>
                  <th className="border-r border-white/40 py-1.5 px-2 w-[16%] !text-white" style={{ color: '#ffffff' }}>Marks Obtained</th>
                  <th className="py-1.5 px-2 w-[16%] !text-white" style={{ color: '#ffffff' }}>Percentage</th>
                </tr>
              </thead>
              <tbody>
                {[1, 2, 3, 4, 5].map((rowNum) => (
                  <tr key={rowNum} className="border-b border-[#0c2d58] h-6 sm:h-7 text-[11px]">
                    <td className="border-r border-[#0c2d58] font-bold text-slate-900 bg-white" style={NUMBER_FONT_STYLE}>
                      {rowNum}
                    </td>
                    <td className="border-r border-[#0c2d58] px-2 text-left bg-white"></td>
                    <td className="border-r border-[#0c2d58] px-1 bg-white"></td>
                    <td className="border-r border-[#0c2d58] px-1 bg-white"></td>
                    <td className="px-1 bg-white"></td>
                  </tr>
                ))}
                {/* Total Marks & Summary Row */}
                <tr className="bg-white font-bold text-slate-950 text-[11px] sm:text-xs border-t-2 border-[#0c2d58] h-6 sm:h-7">
                  <td colSpan={2} className="border-r border-[#0c2d58] px-3 text-right font-black uppercase tracking-wider font-sans">
                    TOTAL MARKS
                  </td>
                  <td className="border-r border-[#0c2d58] px-2 bg-white"></td>
                  <td className="border-r border-[#0c2d58] px-2 font-black uppercase tracking-wider font-sans bg-white">
                    PERCENTAGE
                  </td>
                  <td className="px-2 font-black uppercase tracking-wider font-sans bg-white">
                    GRADE
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* =========================================================================
              8. REMARKS & GENERAL INSTRUCTIONS (SIDE-BY-SIDE)
              ========================================================================= */}
          <div className="mt-2 grid grid-cols-[28%_1fr] gap-2 items-stretch">
            {/* Left: Remarks Box */}
            <div className="border border-[#0c2d58] flex flex-col justify-between rounded-xs overflow-hidden">
              <div
                className="px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-center font-sans !text-white"
                style={{ backgroundColor: '#0c2d58', color: '#ffffff' }}
              >
                REMARKS
              </div>
              <div className="flex-1 min-h-[50px] p-2 flex items-center justify-center">
                {/* Blank space for evaluator marks */}
              </div>
              <div className="p-1 text-center border-t border-slate-200 bg-white">
                <span className="text-[8px] font-bold text-[#a83232] italic font-serif">
                  (Results not officially certified)
                </span>
              </div>
            </div>

            {/* Right: Gen. Instructions Box */}
            <div className="border border-[#0c2d58] p-2 rounded-xs flex flex-col justify-between bg-white">
              <div>
                <h3 className="text-[10px] sm:text-[10.5px] font-black text-[#0c2d58] uppercase tracking-wide border-b border-slate-200 pb-0.5 font-sans">
                  GEN. INSTRUCTIONS
                </h3>
                <ol className="list-decimal list-inside text-[8.5px] sm:text-[9.5px] text-slate-800 font-medium space-y-0.5 mt-1 leading-snug" style={NUMBER_FONT_STYLE}>
                  <li>Rule points must be observed strictly during several exam sections.</li>
                  <li>Answers must be written clearly on the provided paper.</li>
                  <li>Do not overwrite or make double markings on test sums.</li>
                  <li>Complete each section within the allotted 10 minutes duration.</li>
                  <li>Submit this question paper and booklet back to the invigilator before leaving hall.</li>
                </ol>
              </div>
              <div className="mt-1 pt-1 border-t border-slate-200 text-center">
                <p className="text-[7.5px] font-black text-slate-800 tracking-wider uppercase font-sans">
                  REGISTERED UNDER MINISTRY OF MSME, GOVT. OF INDIA
                </p>
              </div>
            </div>
          </div>

          {/* =========================================================================
              9. FOOTER: SEALS, REGISTRATION ACCREDITATIONS & SIGNATURES
              ========================================================================= */}
          <div className="mt-2 pt-2 border-t border-slate-300 flex items-end justify-between text-xs px-1">
            {/* Left: Center Director / Principal with manual signature upload */}
            <div className="flex flex-col items-center text-center w-[30%]">
              <input
                ref={signInputRef}
                type="file"
                accept="image/*"
                onChange={handleSignUpload}
                className="hidden"
              />

              <div
                className="h-16 sm:h-20 w-full flex items-end justify-center mb-1 relative group cursor-pointer"
                onClick={() => setIsFormModalOpen(true)}
                title="Click to customize Principal Signature & School details"
              >
                {directorSign ? (
                  <div className="relative flex items-end justify-center h-full w-full">
                    <img
                      src={directorSign}
                      alt="Center Director / Principal Signature"
                      className="max-h-full max-w-[150px] sm:max-w-[170px] object-contain object-bottom select-none mix-blend-multiply drop-shadow-xs"
                    />
                    {/* Hover controls in browser preview to replace or delete */}
                    <div className="no-print absolute -top-1 -right-1 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 bg-white/95 border border-slate-300 rounded-md shadow-xs p-0.5">
                      <button
                        type="button"
                        onClick={() => signInputRef.current?.click()}
                        className="p-1 hover:bg-sky-50 text-sky-700 rounded transition cursor-pointer"
                        title="Change Principal Signature"
                      >
                        <Upload className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={handleRemoveSign}
                        className="p-1 hover:bg-rose-50 text-rose-700 rounded transition cursor-pointer"
                        title="Remove Signature"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => signInputRef.current?.click()}
                    className="no-print cursor-pointer border border-dashed border-sky-400 bg-sky-50/80 hover:bg-sky-100 text-sky-800 rounded px-2.5 py-1.5 flex flex-col items-center justify-center gap-0.5 transition shadow-2xs group"
                    title="Click to manually upload Center Director / Principal Signature image"
                  >
                    <Upload className="w-3.5 h-3.5 text-sky-600 group-hover:scale-110 transition-transform" />
                    <span className="text-[8px] sm:text-[8.5px] font-black uppercase tracking-wider">
                      Upload Sign
                    </span>
                  </button>
                )}
              </div>

              <div className="w-full border-b border-slate-700 pb-0.5 mb-1" />
              <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-900 leading-tight">
                Center Director / Principal
              </span>
            </div>

            {/* Center: MSME, IAF, ISO Logos + Tamil Nadu Trust Accreditation */}
            <div className="flex flex-col items-center justify-center text-center w-[34%] pb-0.5">
              <div className="flex items-center justify-center gap-2 mb-1">
                <img src={msmeLogo} alt="MSME" className="h-5 sm:h-6 object-contain" />
                <img src={iafLogo} alt="IAF" className="h-6 sm:h-7 object-contain" />
                <img src={isoLogo} alt="ISO 9001" className="h-6 sm:h-7 object-contain" />
              </div>
              <p className="text-[7.5px] sm:text-[8px] font-black uppercase tracking-tight text-[#0c2d58] font-sans">
                REGISTERED UNDER GOVT. OF TAMIL NADU (REGS. TRUST)
              </p>
            </div>

            {/* Right: Official Board Seal & Authorized Signature (Enlarged) */}
            <div className="flex flex-col items-center text-center w-[38%]">
              <div className="h-20 sm:h-24 w-full flex items-end justify-center mb-1">
                <img
                  src="/bsel_authorized_seal_signature.jpg"
                  alt="Board of Skills and Educational Learning Official Seal & Authorized Signature"
                  className="max-h-full max-w-[220px] sm:max-w-[250px] object-contain object-bottom select-none mix-blend-multiply drop-shadow-xs"
                  onError={(e) => {
                    e.currentTarget.src = officialSealSignSrc;
                  }}
                />
              </div>
              <div className="w-full border-b border-slate-700 pb-0.5 mb-1" />
              <span className="text-[10px] sm:text-[10.5px] font-black text-slate-900 uppercase tracking-wide font-sans leading-tight">
                AUTHORIZED SIGNATURE
              </span>
            </div>
          </div>

        </div>
      </div>
      {/* =========================================================================
          CUSTOMIZATION FORM MODAL (MATCHING MARKSHEET & CERTIFICATE)
          ========================================================================= */}
      {isFormModalOpen && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-[999999] flex items-center justify-center bg-black/80 backdrop-blur-md p-3 sm:p-4 print:hidden"
          style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0 }}
          onClick={() => setIsFormModalOpen(false)}
        >
          <div
            className="bg-slate-900 border border-slate-700 rounded-2xl p-4 sm:p-6 max-w-xl w-full shadow-2xl text-white flex flex-col gap-4 max-h-[92vh] overflow-y-auto overscroll-contain my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-700/80 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center">
                  <Building2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-white">
                    Cover Page Customization Form
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Update school/branch details, logo &amp; principal signature
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsFormModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-3.5">
              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-semibold text-slate-300 flex justify-between">
                  <span>Line 1: School / Branch Name <span className="text-amber-400 font-bold">(Max 12)</span></span>
                  <span className="text-amber-400 font-bold">{modalName.length}/12</span>
                </label>
                <input
                  type="text"
                  value={modalName}
                  maxLength={12}
                  placeholder="e.g. RISING STARS"
                  onChange={(e) => {
                    const v = e.target.value.slice(0, 12).toUpperCase();
                    setModalName(v);
                  }}
                  className="px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-white font-serif uppercase tracking-wider text-base sm:text-sm font-black focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-semibold text-slate-300 flex justify-between">
                  <span>Line 2: Subtitle / Division <span className="text-amber-400 font-bold">(Max 22)</span></span>
                  <span className="text-amber-400 font-bold">{modalSubtitle.length}/22</span>
                </label>
                <input
                  type="text"
                  value={modalSubtitle}
                  maxLength={22}
                  placeholder="e.g. VISION FOUNDATION"
                  onChange={(e) => {
                    const v = e.target.value.slice(0, 22).toUpperCase();
                    setModalSubtitle(v);
                  }}
                  className="px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-white font-sans uppercase tracking-widest text-base sm:text-xs font-bold focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-semibold text-slate-300 flex justify-between">
                  <span>Line 3: Motto / Tagline <span className="text-amber-400 font-bold">(Max 45)</span></span>
                  <span className="text-amber-400 font-bold">{modalTagline.length}/45</span>
                </label>
                <input
                  type="text"
                  value={modalTagline}
                  maxLength={45}
                  placeholder="e.g. EDUCATION • EMPOWERMENT • EXCELLENCE"
                  onChange={(e) => {
                    const v = e.target.value.slice(0, 45).toUpperCase();
                    setModalTagline(v);
                  }}
                  className="px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-white font-sans uppercase tracking-wider text-base sm:text-xs focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-800">
                {/* Logo Section */}
                <div className="bg-slate-950/70 border border-slate-800 p-3 rounded-xl flex flex-col gap-2">
                  <span className="text-[11px] font-bold text-slate-300 flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-amber-400" />
                    School Logo (PNG, JPG)
                  </span>
                  <div className="flex items-center gap-3">
                    {customBranchLogo ? (
                      <div className="w-12 h-12 bg-white/10 rounded-lg p-1 border border-slate-700 shrink-0 flex items-center justify-center">
                        <img src={customBranchLogo} alt="Logo" className="max-h-full max-w-full object-contain" />
                      </div>
                    ) : (
                      <div className="w-12 h-12 border border-dashed border-slate-700 rounded-lg flex items-center justify-center shrink-0 text-slate-500">
                        <ImageIcon className="w-5 h-5" />
                      </div>
                    )}
                    <div className="flex flex-col gap-1 flex-1">
                      <input
                        ref={modalLogoInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleBranchLogoUpload}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => (modalLogoInputRef.current || branchLogoInputRef.current)?.click()}
                        className="px-2.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg text-xs transition cursor-pointer text-center"
                      >
                        {customBranchLogo ? 'Change Logo' : 'Upload Logo'}
                      </button>
                      {customBranchLogo && (
                        <button
                          type="button"
                          onClick={handleRemoveBranchLogo}
                          className="text-[10px] text-red-400 hover:underline cursor-pointer text-left"
                        >
                          Remove Logo
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Signature Section */}
                <div className="bg-slate-950/70 border border-slate-800 p-3 rounded-xl flex flex-col gap-2">
                  <span className="text-[11px] font-bold text-slate-300 flex items-center gap-1.5">
                    <PenTool className="w-3.5 h-3.5 text-sky-400" />
                    Principal Signature (PNG, JPG)
                  </span>
                  <div className="flex items-center gap-3">
                    {directorSign ? (
                      <div className="w-12 h-12 bg-white/10 rounded-lg p-1 border border-slate-700 shrink-0 flex items-center justify-center">
                        <img src={directorSign} alt="Signature" className="max-h-full max-w-full object-contain" />
                      </div>
                    ) : (
                      <div className="w-12 h-12 border border-dashed border-slate-700 rounded-lg flex items-center justify-center shrink-0 text-slate-500">
                        <PenTool className="w-5 h-5" />
                      </div>
                    )}
                    <div className="flex flex-col gap-1 flex-1">
                      <input
                        ref={modalSignInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleSignUpload}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => (modalSignInputRef.current || signInputRef.current)?.click()}
                        className="px-2.5 py-1.5 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-lg text-xs transition cursor-pointer text-center"
                      >
                        {directorSign ? 'Change Signature' : 'Upload Signature'}
                      </button>
                      {directorSign && (
                        <button
                          type="button"
                          onClick={handleRemoveSign}
                          className="text-[10px] text-red-400 hover:underline cursor-pointer text-left"
                        >
                          Remove Signature
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={handleSaveAndDone}
                className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs sm:text-sm transition cursor-pointer shadow-md"
              >
                Save &amp; Done
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
