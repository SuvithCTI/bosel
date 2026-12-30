import React, { useRef, useState, useEffect } from 'react';
import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';
import { X, Download, Printer, Award } from 'lucide-react';
import portraitImg from '../assets/event-cert-portrait-clean.png';
import cornerGoldImg from '../assets/event-cert-corner-gold.png';
import bselShieldLogo from '../assets/bsel-shield-logo.png';
import isoLogo from '../assets/iso-9001-logo.png';
import msmeLogo from '../assets/msme-logo.png';
import iafLogo from '../assets/iaf-logo.png';
import signatureSeal from '../assets/authorized-signature-seal.png';
import { triggerDirectPdfDownload } from '../utils/pdfExport';

const DEFAULT_ISSUE_DATE = new Date().toLocaleDateString('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

/** Exact embossed 3D metallic gold baroque corner ornament (naturally top-right oriented). */
const BaroqueCorner = ({ className = '' }) => (
  <div
    className={`w-[56px] h-[56px] sm:w-[78px] sm:h-[78px] pointer-events-none select-none ${className}`}
    aria-hidden="true"
  >
    {/* Subtle cream corner mask so inner border lines tuck cleanly behind scrollwork */}
    <svg
      viewBox="0 0 100 100"
      className="absolute inset-0 w-full h-full pointer-events-none"
      aria-hidden="true"
    >
      <path d="M100 0 H6 C32 6, 48 16, 62 30 C76 44, 92 66, 100 94 Z" fill="#fffef8" />
    </svg>
    <img
      src={cornerGoldImg}
      alt=""
      className="relative z-10 w-full h-full object-contain"
    />
  </div>
);

/** Crisp 10-facet beveled 3D gold star matching the reference metallic shading. */
const GoldStar = ({ size = 14, className = '', idSuffix = 's', bright = false }) => {
  // 5 outer tips + 5 inner valley points around (12, 12)
  const cx = 12;
  const cy = 12;
  const outer = [
    [12, 1.4],
    [22.1, 8.7],
    [18.2, 20.6],
    [5.8, 20.6],
    [1.9, 8.7],
  ];
  const inner = [
    [15.1, 7.8],
    [17.0, 13.6],
    [12.0, 17.2],
    [7.0, 13.6],
    [8.9, 7.8],
  ];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`ecStarHi-${idSuffix}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff9cf" />
          <stop offset="100%" stopColor={bright ? '#ffd54a' : '#f5c028'} />
        </linearGradient>
        <linearGradient id={`ecStarSh-${idSuffix}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={bright ? '#f3bd28' : '#c4860b'} />
          <stop offset="100%" stopColor={bright ? '#d49408' : '#7a4900'} />
        </linearGradient>
      </defs>
      {outer.map((tip, i) => {
        const nextInner = inner[i];
        const prevInner = inner[(i + 4) % 5];
        return (
          <g key={i}>
            <polygon
              points={`${cx},${cy} ${tip[0]},${tip[1]} ${prevInner[0]},${prevInner[1]}`}
              fill={`url(#ecStarHi-${idSuffix})`}
            />
            <polygon
              points={`${cx},${cy} ${tip[0]},${tip[1]} ${nextInner[0]},${nextInner[1]}`}
              fill={`url(#ecStarSh-${idSuffix})`}
            />
          </g>
        );
      })}
      <path
        d="M12 1.4L15.1 7.8L22.1 8.7L17.0 13.6L18.2 20.6L12 17.2L5.8 20.6L7.0 13.6L1.9 8.7L8.9 7.8Z"
        fill="none"
        stroke={bright ? '#c99310' : '#633c00'}
        strokeWidth={bright ? '0.45' : '0.9'}
        strokeLinejoin="round"
      />
    </svg>
  );
};

/** Wide horizontal beveled gold cartouche bar with pointed/notched ends. */
const NotchedGoldBar = ({ children, idPrefix = 'ecBar' }) => (
  <div className="relative w-full h-[29px] sm:h-[33px] flex items-center justify-center">
    <svg
      viewBox="0 0 460 40"
      preserveAspectRatio="none"
      className="absolute inset-0 w-full h-full pointer-events-none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${idPrefix}-fill`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fffef7" />
          <stop offset="55%" stopColor="#fff5cc" />
          <stop offset="100%" stopColor="#f8db84" />
        </linearGradient>
      </defs>
      <path
        d="M12 3H448C451 3 452 6 454 10C455 14 457 17 458 20C457 23 455 26 454 30C452 34 451 37 448 37H12C9 37 8 34 6 30C5 26 3 23 2 20C3 17 5 14 6 10C8 6 9 3 12 3Z"
        fill={`url(#${idPrefix}-fill)`}
        stroke="#a87506"
        strokeWidth="2.3"
      />
      <path
        d="M14 6.5H446C448.5 6.5 449.5 9 451 12.5C452 15 453.5 17.5 454.5 20C453.5 22.5 452 25 451 27.5C449.5 31 448.5 33.5 446 33.5H14C11.5 33.5 10.5 31 9 27.5C8 25 6.5 22.5 5.5 20C6.5 17.5 8 15 9 12.5C10.5 9 11.5 6.5 14 6.5Z"
        fill="none"
        stroke="#f3cf5a"
        strokeWidth="1"
      />
    </svg>
    <div className="relative z-10 w-full px-4 text-center flex items-center justify-center">
      {children}
    </div>
  </div>
);

/** Chamfered octagonal maroon-header & gold-bordered box for Official Record & Verification Data. */
const ChamferedRecordCard = ({ title, idPrefix = 'ecCard', children }) => (
  <div className="relative flex flex-col overflow-hidden">
    <svg
      viewBox="0 0 320 110"
      preserveAspectRatio="none"
      className="absolute inset-0 w-full h-full pointer-events-none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${idPrefix}-body`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fffef8" />
          <stop offset="100%" stopColor="#fff6de" />
        </linearGradient>
        <linearGradient id={`${idPrefix}-hdr`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7c0000" />
          <stop offset="55%" stopColor="#5c0000" />
          <stop offset="100%" stopColor="#420000" />
        </linearGradient>
      </defs>
      {/* Chamfered Cream Card Base */}
      <polygon
        points="11,2 309,2 318,11 318,99 309,108 11,108 2,99 2,11"
        fill={`url(#${idPrefix}-body)`}
        stroke="#b8840a"
        strokeWidth="2.8"
      />
      {/* Inner Hairline */}
      <polygon
        points="13,5 307,5 315,13 315,97 307,105 13,105 5,97 5,13"
        fill="none"
        stroke="#edd067"
        strokeWidth="1"
      />
      {/* Maroon Top Header Band matching chamfer corners */}
      <polygon
        points="11,2 309,2 318,11 318,33 2,33 2,11"
        fill={`url(#${idPrefix}-hdr)`}
      />
      {/* Gold divider under header */}
      <line x1="2" y1="33" x2="318" y2="33" stroke="#d49e1f" strokeWidth="2.2" />
    </svg>

    <div
      className="relative z-10 py-1 sm:py-1.5 px-2 text-center text-white font-black tracking-[0.12em] uppercase"
      style={{
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: 'clamp(7.5px, 1.35vw, 10.5px)',
      }}
    >
      {title}
    </div>
    <div
      className="relative z-10 px-2.5 sm:px-3 py-1.5 sm:py-2 text-[#1e293b] space-y-0.5 leading-[1.4]"
      style={{
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: 'clamp(7px, 1.2vw, 9.5px)',
        fontVariantNumeric: 'lining-nums tabular-nums',
      }}
    >
      {children}
    </div>
  </div>
);

/**
 * 100% Pure HTML/CSS/SVG Code Event / Competition Certificate Modal.
 * Razor-sharp vector lines, typography, and high-res brand crests matching the
 * Rising Stars / B★SEL Event Certificate of Achievement outer design at any DPI.
 */
export default function EventCertificateModal({ isOpen, onClose, data }) {
  const certRef = useRef(null);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !data) return null;

  const {
    studentName = 'Student Name',
    schoolName = 'Partner School',
    applicationNumber = 'EVT-0001',
    photo = '',
    className = '',
    competitionName = 'Competition',
    category = '',
    awardName = 'Participation Star',
    hasMarks = false,
    obtainedMarks = '',
    totalMarks = '',
    percentage = '',
    issueDate = DEFAULT_ISSUE_DATE,
  } = data;

  const categoryText = [className, category].filter(Boolean).join(' • ') || 'Open Category';
  const scoreText = hasMarks ? `${obtainedMarks} / ${totalMarks} (${percentage}%)` : 'Participated';
  const rawSchoolName = String(schoolName || 'Partner School').trim();
  const displaySchoolName =
    rawSchoolName.length > 30 ? rawSchoolName.slice(0, 30).trimEnd() : rawSchoolName;
  const schoolInitials = rawSchoolName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join('');

  const handleDownloadPdf = async () => {
    if (!certRef.current || isExporting) return;
    setIsExporting(true);
    try {
      const canvas = await html2canvas(certRef.current, {
        scale: 4,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#fffdf5',
        onclone: (clonedDoc) => {
          const clonedEl = clonedDoc.querySelector('.event-cert-a4-print');
          if (clonedEl) {
            clonedEl.style.width = '595px';
            clonedEl.style.height = '842px';
            clonedEl.style.maxWidth = 'none';
          }
        },
      });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const imgRatio = canvas.width / canvas.height;
      const pageRatio = pageWidth / pageHeight;
      let drawW = pageWidth;
      let drawH = pageHeight;
      let offsetX = 0;
      let offsetY = 0;
      if (imgRatio > pageRatio) {
        drawH = pageWidth / imgRatio;
        offsetY = (pageHeight - drawH) / 2;
      } else {
        drawW = pageHeight * imgRatio;
        offsetX = (pageWidth - drawW) / 2;
      }
      pdf.addImage(imgData, 'PNG', offsetX, offsetY, drawW, drawH);

      const safeName = String(studentName || 'Student')
        .trim()
        .replace(/[^a-zA-Z0-9_-]+/g, '_');
      triggerDirectPdfDownload(pdf, `${safeName}_Event_Certificate.pdf`);
    } catch (err) {
      console.error('Error generating Event Certificate PDF:', err);
      alert('Failed to generate PDF. Please try Print instead.');
    } finally {
      setIsExporting(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-[9999] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 print:static print:bg-white print:p-0 print:block"
      onClick={onClose}
    >
      <style>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 0;
          }
          body * {
            visibility: hidden;
          }
          .event-cert-a4-print,
          .event-cert-a4-print * {
            visibility: visible;
          }
          .event-cert-a4-print {
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            width: 210mm !important;
            height: 297mm !important;
            max-width: none !important;
            margin: 0 !important;
            box-shadow: none !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      `}</style>
      <div
        className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl overflow-hidden flex flex-col max-h-[92vh] print:max-h-none print:border-0 print:shadow-none print:rounded-none print:w-auto print:overflow-visible"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-4 py-3 bg-[#0c234b] text-white flex items-center justify-between gap-3 shrink-0 print:hidden">
          <div className="flex items-center gap-2 min-w-0">
            <Award className="w-5 h-5 text-amber-400 shrink-0" />
            <div className="min-w-0">
              <h3 className="text-sm font-black !text-white truncate" style={{ color: '#ffffff' }}>
                Event Certificate — {studentName}
              </h3>
              <p className="text-[11px] text-blue-200 truncate">
                {competitionName} • {awardName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePrint}
              className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-black transition flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Print</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isExporting}
              className="px-3.5 py-1.5 bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-[#0c234b] rounded-xl text-xs font-black transition flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isExporting ? 'Generating...' : 'Download PDF'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Pure-Code A4 Certificate Canvas */}
        <div className="flex-1 min-h-0 p-3 sm:p-5 bg-slate-100 overflow-y-auto flex items-start justify-center print:p-0 print:bg-white print:overflow-visible">
          <div
            ref={certRef}
            className="event-cert-a4-print relative shrink-0 w-full max-w-[595px] aspect-[210/297] shadow-2xl overflow-hidden select-none p-1.5 sm:p-2 flex flex-col my-1"
            style={{
              background: 'linear-gradient(180deg, #fffef8 0%, #fffaf0 55%, #fff6e0 100%)',
              fontFamily: 'Georgia, "Times New Roman", serif',
            }}
          >
            {/* Outer Beveled Gold Border Frame (matches reference exact corner + rails) */}
            <div
              className="relative flex-1 min-h-0 flex flex-col justify-between px-4 sm:px-5 pt-4 pb-3"
              style={{
                border: '2.5px solid #ecc659',
                boxShadow: 'inset 0 0 0 0.75px #a8700a, 0 0 0 0.75px #b98216',
              }}
            >
              {/* Crisp Inner Bronze-Gold Border Rail */}
              <div
                className="pointer-events-none absolute inset-[4px] z-[5]"
                style={{
                  border: '1.25px solid #96600b',
                }}
                aria-hidden="true"
              />
              {/* Delicate Inner Hairline Accent (symmetric gap below Line 2 center for spear wings) */}
              <div
                className="pointer-events-none absolute inset-[8.5px] z-[5]"
                style={{
                  border: '0.75px solid #d5a63a',
                }}
                aria-hidden="true"
              />

              {/* Exact 3D Embossed Baroque Gold Corner Flourishes (image is top-right oriented) */}
              <BaroqueCorner className="absolute top-[1px] right-[1px] z-20" />
              <BaroqueCorner className="absolute top-[1px] left-[1px] -scale-x-100 z-20" />
              <BaroqueCorner className="absolute bottom-[1px] right-[1px] -scale-y-100 z-20" />
              <BaroqueCorner className="absolute bottom-[1px] left-[1px] -scale-x-100 -scale-y-100 z-20" />

              {/* Clean Cream Break strictly behind the top center 3D star */}
              <div
                className="pointer-events-none absolute -top-[4px] left-1/2 -translate-x-1/2 w-[44px] h-[14px] bg-[#fffef8] z-20"
                aria-hidden="true"
              />

              {/* Top Center 10-Facet 3D Gold Star with Spear Wings locked on Line 2 center (y=4.625px) */}
              <div className="pointer-events-none absolute top-[4.625px] left-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center z-30">
                {/* Left Beveled Tapered Spear Wing (exact 1:1 6px height, centered on Line 2) */}
                <div className="relative flex items-center w-[92px] sm:w-[152px] h-[6px] mr-[2px]">
                  <div
                    className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[2.5px] bg-[#fffef8]"
                    aria-hidden="true"
                  />
                  <svg
                    viewBox="0 0 152 6"
                    preserveAspectRatio="none"
                    className="relative z-10 w-full h-full"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id="ecWingHiL" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#d49c1a" stopOpacity="0.2" />
                        <stop offset="30%" stopColor="#e8b32d" />
                        <stop offset="100%" stopColor="#fff1a3" />
                      </linearGradient>
                      <linearGradient id="ecWingShL" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#7a4600" stopOpacity="0.2" />
                        <stop offset="35%" stopColor="#9c5d00" />
                        <stop offset="100%" stopColor="#5e3300" />
                      </linearGradient>
                    </defs>
                    <polygon points="0,3 146,0.4 152,3" fill="url(#ecWingHiL)" />
                    <polygon points="0,3 146,5.6 152,3" fill="url(#ecWingShL)" />
                    <path
                      d="M0 3L146 0.4L152 3L146 5.6Z"
                      fill="none"
                      stroke="#633800"
                      strokeWidth="0.45"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>

                {/* Central 10-Facet 3D Star (arms shifted onto spear centerline via translate-y-[5.87px]) */}
                <svg
                  viewBox="0 0 40 40"
                  className="w-[40px] h-[40px] shrink-0 translate-y-[5.87px]"
                  aria-hidden="true"
                >
                  {[
                    [
                      [20.0, 1.0],
                      [24.47, 13.85],
                      [15.53, 13.85],
                    ],
                    [
                      [38.07, 14.13],
                      [27.23, 22.35],
                      [24.47, 13.85],
                    ],
                    [
                      [31.17, 35.37],
                      [20.0, 27.6],
                      [27.23, 22.35],
                    ],
                    [
                      [8.83, 35.37],
                      [12.77, 22.35],
                      [20.0, 27.6],
                    ],
                    [
                      [1.93, 14.13],
                      [15.53, 13.85],
                      [12.77, 22.35],
                    ],
                  ].map(([tip, nextV, prevV], i) => (
                    <g key={i}>
                      <polygon
                        points={`20,20 ${tip[0]},${tip[1]} ${prevV[0]},${prevV[1]}`}
                        fill="#ffec8a"
                      />
                      <polygon
                        points={`20,20 ${tip[0]},${tip[1]} ${nextV[0]},${nextV[1]}`}
                        fill="#9f6200"
                      />
                    </g>
                  ))}
                  <path
                    d="M20 1L24.47 13.85L38.07 14.13L27.23 22.35L31.17 35.37L20 27.6L8.83 35.37L12.77 22.35L1.93 14.13L15.53 13.85Z"
                    fill="none"
                    stroke="#5e3400"
                    strokeWidth="0.95"
                    strokeLinejoin="round"
                  />
                </svg>

                {/* Right Beveled Tapered Spear Wing (exact 1:1 6px height, centered on Line 2) */}
                <div className="relative flex items-center w-[92px] sm:w-[152px] h-[6px] ml-[2px]">
                  <div
                    className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[2.5px] bg-[#fffef8]"
                    aria-hidden="true"
                  />
                  <svg
                    viewBox="0 0 152 6"
                    preserveAspectRatio="none"
                    className="relative z-10 w-full h-full"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id="ecWingHiR" x1="1" y1="0" x2="0" y2="0">
                        <stop offset="0%" stopColor="#d49c1a" stopOpacity="0.2" />
                        <stop offset="30%" stopColor="#e8b32d" />
                        <stop offset="100%" stopColor="#fff1a3" />
                      </linearGradient>
                      <linearGradient id="ecWingShR" x1="1" y1="0" x2="0" y2="0">
                        <stop offset="0%" stopColor="#7a4600" stopOpacity="0.2" />
                        <stop offset="35%" stopColor="#9c5d00" />
                        <stop offset="100%" stopColor="#5e3300" />
                      </linearGradient>
                    </defs>
                    <polygon points="152,3 6,0.4 0,3" fill="url(#ecWingHiR)" />
                    <polygon points="152,3 6,5.6 0,3" fill="url(#ecWingShR)" />
                    <path
                      d="M152 3L6 0.4L0 3L6 5.6Z"
                      fill="none"
                      stroke="#633800"
                      strokeWidth="0.45"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
              </div>

              {/* 1. HEADER */}
              <div className="relative z-10 flex items-end justify-between gap-1.5 sm:gap-2 px-0 sm:px-0.5 pt-4 sm:pt-5">
                <img
                  src={portraitImg}
                  alt="Dr. Sarvepalli Radhakrishnan"
                  className="w-[70px] h-[84px] sm:w-[96px] sm:h-[112px] object-contain shrink-0 -ml-1 sm:-ml-1.5"
                  style={{
                    WebkitMaskImage: 'linear-gradient(to bottom, black 85%, transparent 100%)',
                    maskImage: 'linear-gradient(to bottom, black 85%, transparent 100%)',
                  }}
                />

                <div className="flex-1 flex flex-col items-center justify-end text-center min-w-0 pb-1.5 sm:pb-2">
                  <div
                    className="font-black text-[#0a0a0a] tracking-[0.015em] whitespace-nowrap"
                    style={{
                      fontFamily: '"Montserrat", "Plus Jakarta Sans", system-ui, sans-serif',
                      fontSize: 'clamp(19px, 5.1vw, 39px)',
                      lineHeight: 0.96,
                    }}
                  >
                    RISING STARS
                  </div>
                  <div
                    className="font-normal text-[#141414] tracking-[0.04em] whitespace-nowrap mt-0.5"
                    style={{
                      fontFamily: '"Montserrat", "Plus Jakarta Sans", system-ui, sans-serif',
                      fontSize: 'clamp(12px, 3.3vw, 25px)',
                      lineHeight: 1.12,
                    }}
                  >
                    VISION FOUNDATION
                  </div>
                  <div
                    className="text-[#262626] font-normal mt-1 flex items-center justify-center whitespace-nowrap"
                    style={{
                      fontFamily: 'Georgia, "Times New Roman", serif',
                      fontSize: 'clamp(7px, 1.8vw, 13.5px)',
                    }}
                  >
                    <span className="font-bold tracking-tight">B</span>
                    <GoldStar size={12} idSuffix="hdr" bright={true} className="mx-[0.5px]" />
                    <span className="font-bold tracking-tight">SEL</span>
                    <span className="ml-1" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>
                      - (An ISO 9001:2015 Certified Organization)
                    </span>
                  </div>
                </div>

                <img
                  src={isoLogo}
                  alt="ISO 9001:2015 Certified"
                  className="w-[58px] h-[58px] sm:w-[86px] sm:h-[86px] object-contain shrink-0 mix-blend-multiply mb-1 sm:mb-1.5 mr-0 sm:mr-0.5"
                />
              </div>

              {/* 2. ORNATE POINTED MAROON & GOLD RIBBON */}
              <div className="relative z-10 mt-1">
                <div className="relative mx-auto w-[98%] h-[66px] sm:h-[80px] flex flex-col items-center justify-center">
                  <svg
                    viewBox="0 0 600 96"
                    preserveAspectRatio="none"
                    className="absolute inset-0 w-full h-full drop-shadow-md pointer-events-none"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id="ecRibbonBg" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#850000" />
                        <stop offset="50%" stopColor="#5e0000" />
                        <stop offset="100%" stopColor="#420000" />
                      </linearGradient>
                      <linearGradient id="ecRibbonGold" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#a87506" />
                        <stop offset="50%" stopColor="#ffec99" />
                        <stop offset="100%" stopColor="#a87506" />
                      </linearGradient>
                    </defs>
                    {/* Outer pointed gold shape */}
                    <path
                      d="M52 6H548C558 6 566 13 568 23C572 34 584 42 596 48C584 54 572 62 568 73C566 83 558 90 548 90H52C42 90 34 83 32 73C28 62 16 54 4 48C16 42 28 34 32 23C34 13 42 6 52 6Z"
                      fill="url(#ecRibbonGold)"
                      stroke="#6d4300"
                      strokeWidth="2"
                    />
                    {/* Inner maroon ribbon fill */}
                    <path
                      d="M56 12H544C552 12 559 18 561 26C564 35 574 43 585 48C574 53 564 61 561 70C559 78 552 84 544 84H56C48 84 41 78 39 70C36 61 26 53 15 48C26 43 36 35 39 26C41 18 48 12 56 12Z"
                      fill="url(#ecRibbonBg)"
                      stroke="#fae07d"
                      strokeWidth="1.5"
                    />
                  </svg>

                  <div className="relative z-10 flex items-center justify-center gap-2 sm:gap-3.5 px-6">
                    <GoldStar size={23} idSuffix="rbL" />
                    <span
                      className="font-black tracking-[0.06em] leading-none"
                      style={{
                        background:
                          'linear-gradient(180deg, #fff5b8 0%, #f5c33b 48%, #c98f0b 100%)',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        fontSize: 'clamp(20px, 4.1vw, 31px)',
                      }}
                    >
                      CERTIFICATE
                    </span>
                    <GoldStar size={23} idSuffix="rbR" />
                  </div>
                  <div
                    className="relative z-10 text-white font-bold tracking-[0.22em] mt-1 leading-none"
                    style={{ fontSize: 'clamp(9.5px, 1.9vw, 14px)' }}
                  >
                    OF ACHIEVEMENT
                  </div>
                </div>
              </div>

              {/* 3. PRESENTED TO + ORNATE POINTED NAME SCROLL */}
              <div className="relative z-10 text-center mt-1 space-y-1.5">
                <div
                  className="italic text-slate-900"
                  style={{ fontSize: 'clamp(10.5px, 1.85vw, 14px)' }}
                >
                  This is Proudly Presented to
                </div>
                <div className="relative mx-auto w-[96%] h-[38px] sm:h-[44px] flex items-center justify-center">
                  <svg
                    viewBox="0 0 580 50"
                    preserveAspectRatio="none"
                    className="absolute inset-0 w-full h-full pointer-events-none"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id="ecNameFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#fffef5" />
                        <stop offset="65%" stopColor="#fff6cf" />
                        <stop offset="100%" stopColor="#fce496" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M24 5H556C560 5 562 9 564 13C566 18 571 22 577 25C571 28 566 32 564 37C562 41 560 45 556 45H24C20 45 18 41 16 37C14 32 9 28 3 25C9 22 14 18 16 13C18 9 20 5 24 5Z"
                      fill="url(#ecNameFill)"
                      stroke="#a87506"
                      strokeWidth="2.4"
                    />
                    <path
                      d="M27 8.5H553C556 8.5 558 11.5 560 15C562 19 566 22.5 571 25C566 27.5 562 31 560 35C558 38.5 556 41.5 553 41.5H27C24 41.5 22 38.5 20 35C18 31 14 27.5 9 25C14 22.5 18 19 20 15C22 11.5 24 8.5 27 8.5Z"
                      fill="none"
                      stroke="#f0cb54"
                      strokeWidth="1"
                    />
                  </svg>
                  <span
                    className="relative z-10 font-black uppercase tracking-wider text-[#0c234b] leading-none text-center px-8 truncate max-w-full"
                    style={{ fontSize: 'clamp(13px, 2.5vw, 19px)' }}
                  >
                    {studentName}
                  </span>
                </div>
              </div>

              {/* 4. ORGANIZED IN PROUD COLLABORATION WITH */}
              <div className="relative z-10 mt-1 space-y-1.5">
                <div
                  className="text-center font-black text-black tracking-tight"
                  style={{
                    fontFamily: 'system-ui, -apple-system, sans-serif',
                    fontSize: 'clamp(9.5px, 1.7vw, 12.5px)',
                  }}
                >
                  Organized in Proud Collaboration with
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {/* Left: BSEL Box */}
                  <div
                    className="rounded-xl p-1.5 sm:p-2 flex items-center gap-1.5 bg-[#fffdf7]"
                    style={{
                      border: '2.5px solid #750000',
                      boxShadow: 'inset 0 0 0 1.5px #dca82f',
                    }}
                  >
                    <img
                      src={bselShieldLogo}
                      alt="BSEL Shield"
                      className="w-10 h-11 sm:w-12 sm:h-13 object-contain shrink-0"
                    />
                    <div
                      className="w-[2.5px] self-stretch my-1 shrink-0"
                      style={{ background: 'linear-gradient(180deg, #ad7908, #f7d972, #ad7908)' }}
                    />
                    <div className="flex-1 text-center min-w-0 leading-tight">
                      <div
                        className="italic text-slate-700 whitespace-nowrap"
                        style={{ fontSize: 'clamp(6px, 1vw, 8px)' }}
                      >
                        Presents through its educational initiative
                      </div>
                      <div
                        className="font-black text-[#0c234b] flex items-center justify-center gap-0.5 my-0.5 leading-none"
                        style={{ fontSize: 'clamp(16px, 2.9vw, 22px)' }}
                      >
                        <span>B</span>
                        <GoldStar size={15} idSuffix="bsl" />
                        <span>SEL</span>
                      </div>
                      <div
                        className="font-bold text-slate-900 uppercase tracking-tight whitespace-nowrap"
                        style={{
                          fontFamily: 'system-ui, -apple-system, sans-serif',
                          fontSize: 'clamp(5px, 0.85vw, 6.5px)',
                        }}
                      >
                        BOARD OF SKILLS AND EDUCATIONAL LEARNING
                      </div>
                    </div>
                  </div>

                  {/* Right: Partner / School Box */}
                  <div
                    className="rounded-xl p-1.5 sm:p-2 flex items-center gap-1.5 bg-[#fffdf7]"
                    style={{
                      border: '2.5px solid #750000',
                      boxShadow: 'inset 0 0 0 1.5px #dca82f',
                    }}
                  >
                    <div className="flex-1 text-center px-1 min-w-0">
                      <span
                        className="font-bold text-[#0c234b] leading-snug line-clamp-3 block"
                        style={{
                          fontFamily: 'system-ui, -apple-system, sans-serif',
                          fontSize: 'clamp(7.5px, 1.3vw, 10px)',
                        }}
                      >
                        {schoolName}
                      </span>
                    </div>
                    <div
                      className="w-[2.5px] self-stretch my-1 shrink-0"
                      style={{ background: 'linear-gradient(180deg, #ad7908, #f7d972, #ad7908)' }}
                    />
                    <div className="w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center shrink-0">
                      <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-[#0c234b]/8 border border-[#b8860b]/60 flex items-center justify-center text-[#0c234b] font-black text-[10px] sm:text-xs">
                        {schoolInitials}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 5. STUDENT PHOTO + 3 NOTCHED GOLD ACHIEVEMENT BARS */}
              <div className="relative z-10 mt-2 grid grid-cols-12 gap-2.5 sm:gap-3.5 items-stretch">
                {/* Left: Photo Card */}
                <div className="col-span-4 flex flex-col">
                  <div
                    className="flex-1 flex flex-col overflow-hidden bg-white"
                    style={{
                      border: '2.8px solid #c59116',
                      boxShadow: 'inset 0 0 0 1.2px #ffe68a, 0 2px 6px rgba(0,0,0,0.08)',
                      clipPath:
                        'polygon(0 0, 100% 0, 100% calc(100% - 7px), calc(100% - 7px) 100%, 7px 100%, 0 calc(100% - 7px))',
                    }}
                  >
                    <div className="flex-1 flex items-center justify-center overflow-hidden bg-slate-50 min-h-[100px] sm:min-h-[120px]">
                      {photo ? (
                        <img
                          src={photo}
                          alt={studentName}
                          crossOrigin="anonymous"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-[#0c234b] font-black text-3xl sm:text-4xl opacity-80">
                          {String(studentName || 'S').charAt(0).toUpperCase()}
                        </span>
                      )}
                    </div>
                    <div
                      className="py-1.5 px-1 text-center flex items-center justify-center"
                      style={{
                        background: 'linear-gradient(180deg, #ffe785 0%, #f4b70a 100%)',
                        borderTop: '1.8px solid #b07d07',
                      }}
                    >
                      <span
                        className="font-black text-[#0c234b] tracking-tight leading-none whitespace-nowrap"
                        style={{
                          fontFamily: 'monospace',
                          fontSize: 'clamp(5.2px, 0.85vw, 6.8px)',
                        }}
                      >
                        {applicationNumber}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right: 3 Notched Gold Bars */}
                <div className="col-span-8 flex flex-col justify-between gap-2">
                  <div className="space-y-1">
                    <div
                      className="flex items-center gap-1 font-bold text-slate-900"
                      style={{ fontSize: 'clamp(8px, 1.35vw, 10.5px)' }}
                    >
                      <GoldStar size={11} idSuffix="p1" />
                      <span>For outstanding performance in</span>
                    </div>
                    <NotchedGoldBar idPrefix="ecBar1">
                      <span
                        className="font-black text-[#0c234b] truncate leading-none"
                        style={{
                          fontFamily: 'system-ui, -apple-system, sans-serif',
                          fontSize: 'clamp(9px, 1.55vw, 12px)',
                        }}
                      >
                        {competitionName}
                      </span>
                    </NotchedGoldBar>
                  </div>

                  <div className="space-y-1">
                    <div
                      className="flex items-center gap-1 font-bold text-slate-900"
                      style={{ fontSize: 'clamp(8px, 1.35vw, 10.5px)' }}
                    >
                      <GoldStar size={11} idSuffix="p2" />
                      <span>Conducted for the category</span>
                    </div>
                    <NotchedGoldBar idPrefix="ecBar2">
                      <span
                        className="font-bold text-[#0c234b] truncate leading-none"
                        style={{
                          fontFamily: 'system-ui, -apple-system, sans-serif',
                          fontSize: 'clamp(9px, 1.5vw, 11.5px)',
                        }}
                      >
                        {categoryText}
                      </span>
                    </NotchedGoldBar>
                  </div>

                  <div className="space-y-1">
                    <div
                      className="flex items-center gap-1 font-bold text-slate-900"
                      style={{ fontSize: 'clamp(8px, 1.35vw, 10.5px)' }}
                    >
                      <GoldStar size={11} idSuffix="p3" />
                      <span>Awarded the title of</span>
                    </div>
                    <NotchedGoldBar idPrefix="ecBar3">
                      <span
                        className="font-black uppercase tracking-wide text-[#7c2d12] truncate leading-none"
                        style={{
                          fontFamily: 'system-ui, -apple-system, sans-serif',
                          fontSize: 'clamp(9px, 1.55vw, 12px)',
                        }}
                      >
                        {awardName}
                      </span>
                    </NotchedGoldBar>
                  </div>
                </div>
              </div>

              {/* 6. OFFICIAL RECORD & VERIFICATION DATA (Chamfered Octagonal Cards) */}
              <div className="relative z-10 mt-2 grid grid-cols-2 gap-3">
                <ChamferedRecordCard title="OFFICIAL RECORD" idPrefix="ecRec">
                  <div className="truncate">
                    <strong>App No:</strong> {applicationNumber}
                  </div>
                  <div className="truncate">
                    <strong>Score:</strong> {scoreText}
                  </div>
                  <div className="truncate">
                    <strong>Date:</strong> {issueDate}
                  </div>
                </ChamferedRecordCard>

                <ChamferedRecordCard title="VERIFICATION DATA" idPrefix="ecVer">
                  <div className="truncate" title={rawSchoolName}>
                    <strong>School:</strong> {displaySchoolName}
                  </div>
                  <div className="truncate">
                    <strong>Award:</strong> {awardName}
                  </div>
                  <div className="truncate">
                    <strong>Status:</strong> Verified Official Record
                  </div>
                </ChamferedRecordCard>
              </div>

              {/* 7. FOOTER SIGNATURES & ACCREDITATIONS */}
              <div className="relative z-10 mt-2 pt-1 px-1.5 sm:px-2 grid grid-cols-12 gap-2 items-end">
                {/* Left: Event Associate */}
                <div className="col-span-3 text-center pb-0.5">
                  <div className="w-full h-px bg-slate-700 mb-1" />
                  <div
                    className="font-bold text-slate-900"
                    style={{
                      fontFamily: 'system-ui, -apple-system, sans-serif',
                      fontSize: 'clamp(7px, 1.25vw, 9.5px)',
                    }}
                  >
                    Event Associate
                  </div>
                </div>

                {/* Center: Accreditations */}
                <div className="col-span-6 text-center px-1 border-x border-[#7c0000]/80">
                  <div
                    className="font-bold text-slate-900 uppercase tracking-tight leading-tight"
                    style={{ fontSize: 'clamp(4.5px, 0.72vw, 5.8px)' }}
                  >
                    Registered Under Ministry of MSME, Govt. of India
                  </div>
                  <div className="flex items-center justify-center gap-2 my-1">
                    <img
                      src={msmeLogo}
                      alt="MSME"
                      className="h-6 sm:h-7 w-auto object-contain mix-blend-multiply"
                    />
                    <img
                      src={iafLogo}
                      alt="IAF"
                      className="h-6 sm:h-7 w-auto object-contain mix-blend-multiply"
                    />
                    <img
                      src={isoLogo}
                      alt="ISO 9001:2015"
                      className="h-6 sm:h-7 w-auto object-contain mix-blend-multiply"
                    />
                  </div>
                  <div
                    className="font-bold text-slate-900 uppercase tracking-tight leading-tight"
                    style={{ fontSize: 'clamp(4.5px, 0.7vw, 5.6px)' }}
                  >
                    Registered Under Govt. of Tamil Nadu (Regd. Trust)
                  </div>
                </div>

                {/* Right: Founder & Chairman */}
                <div className="col-span-3 text-center pb-0.5 flex flex-col items-center">
                  <img
                    src={signatureSeal}
                    alt="Authorized Signature & Seal"
                    className="h-9 sm:h-11 w-auto object-contain -mb-1.5 mix-blend-multiply"
                  />
                  <div className="w-full h-px bg-slate-700 mb-1" />
                  <div
                    className="font-bold text-slate-900 whitespace-nowrap"
                    style={{
                      fontFamily: 'system-ui, -apple-system, sans-serif',
                      fontSize: 'clamp(6.8px, 1.2vw, 9px)',
                    }}
                  >
                    Founder & Chairman
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
