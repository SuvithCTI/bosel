import React, { useState, useEffect } from 'react';
import { sanitizePhotoUrl, getProxiedUploadUrl } from '../utils/studentDataHelpers';
import bselLogo from '../assets/bsel_logo.png';
import centerSeal from '../assets/cert_center_gold_emblem.png';
import msmeLogo from '../assets/msme-logo.png';
import iafLogo from '../assets/iaf-logo.png';
import isoLogo from '../assets/iso-9001-logo.png';
import signImage from '../assets/Sign.png';

// Vector version of the B★SEL marksheet template.
// Drawn on a 724 x 1024 grid, the same grid the data overlays use,
// so the percentage positions in OfficialMarksheetView still line up.

const NAVY = '#0b2a55';
const GOLD = '#b8892f';
const SERIF = "'Times New Roman', Times, serif";
const HEADER_FONT = "'Cinzel', 'Outfit', 'Plus Jakarta Sans', Georgia, 'Times New Roman', serif";
const TABLE_HEADER_BLUE = '#d4eefa';

const PAGE_CENTER_X = 362;

// Header blocks
const RIGHT_HEADER_RIGHT_X = 607; // right edge of the right-hand header block (text is right-aligned)
const RIGHT_HEADER_MAX_WIDTH = 180;

// Watermark strip colours
const STRIP_BG = NAVY;
const STRIP_BORDER = GOLD;
const STRIP_TEXT = '#fde68a';

// ---------- Shared table geometry (single source of truth) ----------
const TABLE_LEFT = 37;
const TABLE_RIGHT = 687;
const TABLE_TOP = 467;
const TABLE_HEADER_TOP = 504;
const TABLE_HEADER_H = 37;
const TABLE_BODY_BOTTOM = 722; // bottom border, directly under the last subject row
const TABLE_BOTTOM = TABLE_BODY_BOTTOM;
const TABLE_WIDTH = TABLE_RIGHT - TABLE_LEFT; // 650

// Bottom blocks snap to the table's own column lines
const LEFT_BLOCK_X = TABLE_LEFT;        // 37
const LEFT_BLOCK_RIGHT = 504;           // Max column line
const RIGHT_BLOCK_X = 565;              // Assessment/Marks column line
const RIGHT_BLOCK_RIGHT = TABLE_RIGHT;  // 687
const LEFT_BLOCK_W = LEFT_BLOCK_RIGHT - LEFT_BLOCK_X;   // 467
const RIGHT_BLOCK_W = RIGHT_BLOCK_RIGHT - RIGHT_BLOCK_X; // 122

const DEFAULT_RIGHT_HEADING = {
  title: 'TENKASI',
  subtitle: 'VISION FOUNDATION',
  tagline: 'EDUCATION • EMPOWERMENT • EXCELLENCE',
};

const LABELS = [
  'Registration No.',
  'Certificate No.',
  'Student Name',
  'Parent / Guardian',
  'Date of Birth',
  'Course',
  'Level',
  'Duration',
  'Exam Centre',
  'Address',
];

// Every student label and value uses the same fixed size, except Course which auto-fits its space.
const DETAIL_FONT_SIZE = 15;
const COURSE_VALUE_MAX_WIDTH = 204; // fits between value x=214 and QR frame x=428 with padding
const COURSE_MIN_FONT_SIZE = 7.5;

const TABLE_COLS = [37, 88, 443, 504, 565, 626, 687];
const TABLE_HEADERS = [
  ['S.', 'No.'],
  ['Subject '],
  ['Max', 'Marks [60]'],
  ['Assessment', '[40]'],
  ['Marks', 'Obtained '],
  ['Percentage', '%'],
];

// Five subject rows. Row lines separate the header and the five rows,
// and the last table line (TABLE_BODY_BOTTOM) closes the table.
const SUBJECT_ROW_COUNT = 5;
const ROW_LINES = [541, 577, 613, 650, 686];
const ROW_CENTERS = [559, 595, 631, 668, 704];

const TABLE_OUTER_STROKE = 4;
const TABLE_INNER_STROKE = 2.5;

const BAND_INSET = 4;
const BAND_INNER_STROKE = 1.2;

// Remarks box geometry (left block)
const REMARK_BOX = { x: LEFT_BLOCK_X, y: 852, w: LEFT_BLOCK_W, h: 48 };
const REMARK_TAB = { x: 42, y: 852, w: 86, h: 18 };
const REMARK_STAR = { cx: 65, cy: 884, r: 9 };
const REMARK_TEXT_X = 82;
const REMARK_TEXT_Y = 889;

// Usable width for the remark quote: from the text start to the box's right edge, minus padding
const REMARK_TEXT_MAX_WIDTH = REMARK_BOX.x + REMARK_BOX.w - REMARK_TEXT_X - 10;
const REMARK_BASE_SIZE = 16;
const REMARK_MIN_SIZE = 11;

// Date of issue box (right block)
const DATE_BOX = { x: RIGHT_BLOCK_X, y: 852, w: RIGHT_BLOCK_W, h: 48 };
const DATE_TAB = { x: RIGHT_BLOCK_X + 5, y: 852, w: RIGHT_BLOCK_W - 10, h: 18 };

// Border geometry
const FRAME_OUTER = { x: 10, y: 10, w: 704, h: 1007 };
const FRAME_GOLD = { x: 22, y: 22, w: 680, h: 980 };

// Title bars
const SUBJECT_BAND = { x: TABLE_LEFT, y: TABLE_TOP, w: TABLE_WIDTH, h: 37 };
const TOTALS_BAND = { x: LEFT_BLOCK_X, y: 766, w: LEFT_BLOCK_W, h: 30 };
const GRADE_BAND = { x: RIGHT_BLOCK_X, y: 763, w: RIGHT_BLOCK_W, h: 35 };

let remarkMeasureCtx = null;

// Shrinks the remark font only when the quote would run past the Remarks box
const fitRemarkSize = (text) => {
  if (typeof document === 'undefined') return REMARK_BASE_SIZE;
  const str = `\u201C${String(text || '')}\u201D`;
  if (!remarkMeasureCtx) remarkMeasureCtx = document.createElement('canvas').getContext('2d');
  remarkMeasureCtx.font = `italic bold 100px ${SERIF}`;
  const widthAt100 = remarkMeasureCtx.measureText(str).width;
  const widthAtBase = (widthAt100 / 100) * REMARK_BASE_SIZE;
  if (widthAtBase <= REMARK_TEXT_MAX_WIDTH) return REMARK_BASE_SIZE;
  const fitted = (REMARK_TEXT_MAX_WIDTH / widthAt100) * 100;
  return Math.max(REMARK_MIN_SIZE, Math.floor(fitted * 10) / 10);
};

// Auto-fits the Course value between x=214 and the QR frame without character truncation
const fitCourseValueSize = (text) => {
  const str = String(text || '').trim();
  if (!str) return DETAIL_FONT_SIZE;
  if (typeof document === 'undefined') {
    const estWidth = str.length * DETAIL_FONT_SIZE * 0.62;
    if (estWidth <= COURSE_VALUE_MAX_WIDTH) return DETAIL_FONT_SIZE;
    return Math.max(COURSE_MIN_FONT_SIZE, Math.floor((COURSE_VALUE_MAX_WIDTH / (str.length * 0.62)) * 10) / 10);
  }
  if (!remarkMeasureCtx) remarkMeasureCtx = document.createElement('canvas').getContext('2d');
  remarkMeasureCtx.font = `bold 100px ${SERIF}`;
  const widthAt100 = remarkMeasureCtx.measureText(str).width;
  if (!widthAt100) return DETAIL_FONT_SIZE;
  const widthAtBase = (widthAt100 / 100) * DETAIL_FONT_SIZE;
  if (widthAtBase <= COURSE_VALUE_MAX_WIDTH) return DETAIL_FONT_SIZE;
  const fitted = (COURSE_VALUE_MAX_WIDTH / widthAt100) * 100;
  return Math.max(COURSE_MIN_FONT_SIZE, Math.floor(fitted * 10) / 10);
};

// Measures real text width in the browser so the fit is accurate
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
  if (!str) return 25;
  const widthAt25 = (measureAt100px(str) / 100) * 25 + str.length * 1.8;
  if (widthAt25 <= RIGHT_HEADER_MAX_WIDTH) return 25;
  return Math.max(16, Math.round((RIGHT_HEADER_MAX_WIDTH / (measureAt100px(str) / 100 + str.length * 0.018)) * 10) / 10);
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

// Gold diamond on the gold rule at a corner
const CornerDiamond = ({ x, y }) => {
  const d = 7;
  return (
    <polygon
      points={`${x},${y - d} ${x + d},${y} ${x},${y + d} ${x - d},${y}`}
      fill={GOLD}
      stroke="none"
    />
  );
};

// Navy header band with a thin white inset outline
const NavyBand = ({ x, y, w, h, inset = BAND_INSET }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} fill={NAVY} stroke={NAVY} strokeWidth="2" />
    <rect
      x={x + inset}
      y={y + inset}
      width={w - inset * 2}
      height={h - inset * 2}
      fill="none"
      stroke="#ffffff"
      strokeWidth={BAND_INNER_STROKE}
    />
  </g>
);

const SectionTitle = ({ x, y, w, h, fill, text }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} fill={fill} />
    <text
      x={x + w / 2}
      y={y + h / 2 + 6}
      textAnchor="middle"
      fill="#ffffff"
      fontFamily={SERIF}
      fontWeight="bold"
      fontSize="16"
      letterSpacing="0.6"
    >
      {text}
    </text>
  </g>
);

const Star = ({ cx, cy, r }) => {
  const X = Number(cx);
  const Y = Number(cy);
  const R = Number(r);

  const pts = [];
  for (let i = 0; i < 10; i++) {
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    const radius = i % 2 === 0 ? R : R * 0.45;
    const px = X + radius * Math.cos(angle);
    const py = Y + radius * Math.sin(angle);
    pts.push(`${px.toFixed(2)},${py.toFixed(2)}`);
  }

  return <polygon points={pts.join(' ')} fill={GOLD} />;
};

export default function MarksheetTemplate({
  remark = null,
  rightHeading = null,
  qrCodeDataUrl = null,
  studentData = null,
  subjects = [],
  summary = null,
  photoUrl = null,
  schoolLogo = null,
  directorSign = null,
  paperType = null,
  issueDate = null,
  showMarks = true,
  hasSavedMarks = false,
}) {
  const isMarksEntered = Boolean(
    hasSavedMarks ||
    summary?.hasSavedMarks ||
    (subjects && subjects.some((s) => s.hasEnteredMarks || (s.marks !== null && s.marks !== undefined && s.marks !== '' && Number(s.marks) > 0)))
  );

  const normalizedPhotoUrl = sanitizePhotoUrl(photoUrl);
  const [photoLoadStage, setPhotoLoadStage] = useState('direct');
  useEffect(() => {
    setPhotoLoadStage('direct');
  }, [normalizedPhotoUrl]);

  const activePhotoUrl = normalizedPhotoUrl
    ? photoLoadStage === 'direct'
      ? normalizedPhotoUrl
      : photoLoadStage === 'proxy'
        ? getProxiedUploadUrl(normalizedPhotoUrl)
        : null
    : null;

  const colCenters = TABLE_COLS.slice(0, -1).map((x, i) => (x + TABLE_COLS[i + 1]) / 2);

  const goldLeft = FRAME_GOLD.x;
  const goldRight = FRAME_GOLD.x + FRAME_GOLD.w;
  const goldTop = FRAME_GOLD.y;
  const goldBottom = FRAME_GOLD.y + FRAME_GOLD.h;

  const heading = {
    title: rightHeading?.title || DEFAULT_RIGHT_HEADING.title,
    subtitle: rightHeading?.subtitle || DEFAULT_RIGHT_HEADING.subtitle,
    tagline: rightHeading?.tagline || DEFAULT_RIGHT_HEADING.tagline,
  };

  const cellW = 724 / 16;
  const cellH = 1024 / 48;
  const watermarkTiles = [];
  for (let r = 0; r < 48; r++) {
    for (let c = 0; c < 16; c++) {
      watermarkTiles.push({
        key: `${r}-${c}`,
        x: c * cellW + cellW / 2,
        y: r * cellH + cellH / 2,
      });
    }
  }
  const EMBLEM_SIZE = 362;
  const EMBLEM_X = 724 / 2 - EMBLEM_SIZE / 2;
  const EMBLEM_Y = 1024 / 2 - EMBLEM_SIZE / 2;

  const formatTitleCase = (str) => {
    if (!str) return '';
    return String(str)
      .trim()
      .split(/\s+/)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  };

  const studentValues = studentData
    ? [
        studentData.registrationNo || '',
        studentData.certificateNo || '',
        (studentData.studentName || '').toUpperCase(),
        formatTitleCase(studentData.parentName || ''),
        studentData.dob || '',
        (studentData.displayCourse || studentData.courseName || '').toUpperCase(),
        studentData.level || '',
        studentData.duration || '',
        formatTitleCase(studentData.school || studentData.centreName || ''),
        formatTitleCase(studentData.address || studentData.centreAddress || ''),
      ]
    : null;

  // Totals row: three equal cells across the left block
  const totalsCellW = LEFT_BLOCK_W / 3;
  const totalsCenters = [0, 1, 2].map((i) => LEFT_BLOCK_X + totalsCellW * i + totalsCellW / 2);
  const totalsDividers = [1, 2].map((i) => LEFT_BLOCK_X + totalsCellW * i);
  const totalsMidY = TOTALS_BAND.y + TOTALS_BAND.h / 2;

  return (
    <svg
      id="printable-marksheet-svg"
      viewBox="0 0 724 1024"
      preserveAspectRatio="xMidYMid meet"
      className="absolute inset-0 w-full h-full"
      style={{ zIndex: 1 }}
      aria-hidden="true"
    >
      <defs>
        <clipPath id="strip-clip">
          <rect x="28" y="0" width="668" height="200" />
        </clipPath>
        <clipPath id="bsel-watermark-clip">
          <rect x="24" y="24" width="676" height="976" />
        </clipPath>
        <radialGradient id="bsel-emblem-fade" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="black" />
          <stop offset="72%" stopColor="black" />
          <stop offset="100%" stopColor="white" />
        </radialGradient>
        <mask id="bsel-watermark-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="724" height="1024">
          <rect x="0" y="0" width="724" height="1024" fill="white" />
          <rect
            x={EMBLEM_X}
            y={EMBLEM_Y}
            width={EMBLEM_SIZE}
            height={EMBLEM_SIZE}
            fill="url(#bsel-emblem-fade)"
          />
        </mask>
      </defs>

      {/* ---------- Border ---------- */}
      <rect
        x={FRAME_OUTER.x}
        y={FRAME_OUTER.y}
        width={FRAME_OUTER.w}
        height={FRAME_OUTER.h}
        fill="none"
        stroke={NAVY}
        strokeWidth="8"
      />
      <rect
        x={FRAME_GOLD.x}
        y={FRAME_GOLD.y}
        width={FRAME_GOLD.w}
        height={FRAME_GOLD.h}
        fill="none"
        stroke={GOLD}
        strokeWidth="2"
      />

      {/* Background Watermark Tiles */}
      <g clipPath="url(#bsel-watermark-clip)">
        <g mask="url(#bsel-watermark-mask)">
          {watermarkTiles.map((t) => (
            <text
              key={t.key}
              x={t.x}
              y={t.y}
              textAnchor="middle"
              dominantBaseline="middle"
              fontFamily="'Times New Roman', Times, serif"
              fontWeight="700"
              fontSize="11"
              fill="#0b2a55"
              fillOpacity="0.08"
            >
              B★SEL
            </text>
          ))}
        </g>
      </g>

      {/* Centre emblem: watermark logo */}
      <image
        href={bselLogo}
        xlinkHref={bselLogo}
        x={EMBLEM_X}
        y={EMBLEM_Y}
        width={EMBLEM_SIZE}
        height={EMBLEM_SIZE}
        opacity="0.09"
        preserveAspectRatio="xMidYMid meet"
      />

      {/* Corner diamonds on the gold rule */}
      <CornerDiamond x={goldLeft} y={goldTop} />
      <CornerDiamond x={goldRight} y={goldTop} />
      <CornerDiamond x={goldLeft} y={goldBottom} />
      <CornerDiamond x={goldRight} y={goldBottom} />

      {/* ---------- Header ---------- */}
      <image
        href={bselLogo}
        xlinkHref={bselLogo}
        x="44"
        y="34"
        width="74"
        height="74"
        preserveAspectRatio="xMidYMid meet"
      />

      <text
        x="126"
        y="62"
        textAnchor="start"
        fontFamily={HEADER_FONT}
        fontWeight="900"
        fontSize="25"
        letterSpacing="1.8"
        fill={NAVY}
      >
        B <tspan fill={GOLD}>★</tspan> SEL
      </text>
      <text
        x="126"
        y="82"
        textAnchor="start"
        fontFamily={HEADER_FONT}
        fontWeight="800"
        fontSize="10.5"
        letterSpacing="1.2"
        fill={NAVY}
      >
        LEARN • GROW • ACHIEVE
      </text>
      <text
        x="126"
        y="100"
        textAnchor="start"
        fontFamily={HEADER_FONT}
        fontWeight="700"
        fontSize="7"
        letterSpacing="0.3"
        fill={NAVY}
      >
        BOARD OF SKILLS AND EDUCATIONAL LEARNING
      </text>

      <image
        href={centerSeal}
        xlinkHref={centerSeal}
        x={PAGE_CENTER_X - 45}
        y="25"
        width="90"
        height="90"
        preserveAspectRatio="xMidYMid meet"
      />

      {/* Right block: right-aligned institution heading */}
      <text
        x={RIGHT_HEADER_RIGHT_X}
        y="62"
        textAnchor="end"
        fontFamily={HEADER_FONT}
        fontWeight="900"
        fontSize={fitRightTitleSize(heading.title)}
        letterSpacing="1.8"
        fill={NAVY}
      >
        {String(heading.title || '').toUpperCase()}
      </text>
      <text
        x={RIGHT_HEADER_RIGHT_X}
        y="82"
        textAnchor="end"
        fontFamily={HEADER_FONT}
        fontWeight="800"
        fontSize={fitRightSubtitleSize(heading.subtitle)}
        letterSpacing="1.2"
        fill={NAVY}
      >
        {String(heading.subtitle || '').toUpperCase()}
      </text>
      <text
        x={RIGHT_HEADER_RIGHT_X}
        y="100"
        textAnchor="end"
        fontFamily={HEADER_FONT}
        fontWeight="700"
        fontSize={fitRightMottoSize(heading.tagline)}
        letterSpacing="0.35"
        fill={NAVY}
      >
        {String(heading.tagline || '').toUpperCase()}
      </text>

      {schoolLogo && (
        <image
          href={schoolLogo}
          xlinkHref={schoolLogo}
          x="615"
          y="40"
          width="58"
          height="62"
          preserveAspectRatio="xMidYMid meet"
        />
      )}

      {/* Thin repeating watermark strip */}
      <rect
        x="24"
        y="120"
        width="676"
        height="14"
        fill={STRIP_BG}
        stroke={STRIP_BORDER}
        strokeWidth="1"
      />
      {(() => {
        const count = 16;
        const spacing = 42;
        const centerX = 362;

        return Array.from({ length: count }, (_, i) => (
          <text
            key={`strip-${i}`}
            x={centerX + (i - (count - 1) / 2) * spacing}
            y="131"
            textAnchor="middle"
            fontFamily="Georgia, serif"
            fontWeight="bold"
            fontSize="9"
            fill={STRIP_TEXT}
            opacity="0.85"
          >
            B★SEL
          </text>
        ));
      })()}

      {/* ---------- Student & Course Details ---------- */}
      <SectionTitle x={197} y={142} w={331} h={22} fill={GOLD} text="STUDENT & COURSE DETAILS" />

      {LABELS.map((label, i) => {
        const cy = 181.4 + i * 26.2;
        const val = studentValues ? studentValues[i] : null;
        const valueFontSize = label === 'Course' && val ? fitCourseValueSize(val) : DETAIL_FONT_SIZE;
        return (
          <g key={label} fontFamily={SERIF} fontWeight="bold" fontSize={DETAIL_FONT_SIZE} fill={NAVY}>
            <text x="57" y={cy} dominantBaseline="middle">
              {label}
            </text>
            <text x="202" y={cy} dominantBaseline="middle">:</text>
            {val && (
              <text
                x="214"
                y={cy}
                dominantBaseline="middle"
                fill="#000000"
                fontFamily={SERIF}
                fontWeight="bold"
                fontSize={valueFontSize}
              >
                {val}
              </text>
            )}
          </g>
        );
      })}

      {/* QR Code frame */}
      <rect x="428" y="228" width="113" height="130" fill="#ffffff" stroke={GOLD} strokeWidth="3" />
      <rect x="433" y="233" width="103" height="120" fill="#ffffff" stroke={NAVY} strokeWidth="2" />
      {qrCodeDataUrl ? (
        <image
          href={qrCodeDataUrl}
          xlinkHref={qrCodeDataUrl}
          x="438"
          y="238"
          width="93"
          height="93"
          preserveAspectRatio="xMidYMid meet"
        />
      ) : null}
      <text
        x="484.5"
        y="346"
        textAnchor="middle"
        fontFamily="Arial, sans-serif"
        fontWeight="bold"
        fontSize="7.5"
        letterSpacing="0.4"
        fill={NAVY}
      >
        SCAN TO VERIFY
      </text>

      {/* Photo frame */}
      <rect x="551" y="228" width="113" height="130" fill="#ffffff" stroke={GOLD} strokeWidth="3" />
      <rect x="556" y="233" width="103" height="120" fill="#ffffff" stroke={NAVY} strokeWidth="2" />
      {activePhotoUrl ? (
        <image
          href={activePhotoUrl}
          xlinkHref={activePhotoUrl}
          x="557"
          y="234"
          width="101"
          height="118"
          preserveAspectRatio="xMidYMid slice"
          onError={() => {
            setPhotoLoadStage((prev) => {
              if (prev === 'direct' && getProxiedUploadUrl(normalizedPhotoUrl)) return 'proxy';
              return 'none';
            });
          }}
        />
      ) : (
        <g>
          <circle cx="607.5" cy="285" r="32" fill="#081d3d" />
          <path d="M607.5 275 L611 286 L622.5 286 L613.3 292.8 L616.8 303.8 L607.5 297 L598.2 303.8 L601.7 292.8 L592.5 286 L604 286 Z" fill={GOLD} />
          <text x="607.5" y="325" textAnchor="middle" fontFamily={SERIF} fontWeight="bold" fontSize="8" fill={NAVY}>OFFICIAL</text>
        </g>
      )}

      {paperType && (
        <g>
          <rect x="612" y="132" width="60" height="44" fill="#fde047" stroke={NAVY} strokeWidth="2" rx="3" />
          <text x="642" y="145" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="7" fill={NAVY}>TYPE</text>
          <text x="642" y="167" textAnchor="middle" fontFamily={SERIF} fontWeight="900" fontSize="16" fill={NAVY}>{paperType}</text>
        </g>
      )}

      {/* ---------- Grade Card heading ---------- */}
      <SectionTitle x={197} y={440} w={331} h={22} fill={NAVY} text="GRADE CARD & RESULT" />

      {/* ---------- Subjects & Marks table ---------- */}
      {/* Transparent body: the background watermark shows through the grid */}
      <rect
        x={TABLE_LEFT}
        y={TABLE_TOP}
        width={TABLE_WIDTH}
        height={TABLE_BOTTOM - TABLE_TOP}
        fill="none"
        stroke={NAVY}
        strokeWidth={TABLE_OUTER_STROKE}
      />

      {/* Title bar */}
      <NavyBand {...SUBJECT_BAND} />
      <text
        x={SUBJECT_BAND.x + SUBJECT_BAND.w / 2}
        y={SUBJECT_BAND.y + SUBJECT_BAND.h / 2}
        dominantBaseline="central"
        textAnchor="middle"
        fontFamily="Georgia, serif"
        fontSize="16"
        letterSpacing="0.8"
        fill="#ffffff"
      >
        SUBJECTS &amp; MARKS OBTAINED
      </text>

      {/* Column header row */}
      <rect
        x={TABLE_LEFT}
        y={TABLE_HEADER_TOP}
        width={TABLE_WIDTH}
        height={TABLE_HEADER_H}
        fill={TABLE_HEADER_BLUE}
        stroke={NAVY}
        strokeWidth={TABLE_INNER_STROKE}
      />
      {TABLE_HEADERS.map((lines, i) => {
        const cx = colCenters[i];
        return (
          <text
            key={lines.join(' ')}
            x={cx}
            y={519}
            textAnchor="middle"
            fontFamily="Arial, sans-serif"
            fontWeight="bold"
            fontSize="9.5"
            fill={NAVY}
          >
            {lines.map((line, j) => (
              <tspan key={j} x={cx} dy={j === 0 ? 0 : 12}>
                {line}
              </tspan>
            ))}
          </text>
        );
      })}

      {/* Vertical column dividers (inner columns only) */}
      {TABLE_COLS.slice(1, -1).map((x) => (
        <line
          key={`v${x}`}
          x1={x}
          y1={TABLE_HEADER_TOP}
          x2={x}
          y2={TABLE_BODY_BOTTOM}
          stroke={NAVY}
          strokeWidth={TABLE_INNER_STROKE}
        />
      ))}

      {/* Horizontal row lines: full table width so they meet the outer frame */}
      {ROW_LINES.map((y) => (
        <line
          key={`h${y}`}
          x1={TABLE_LEFT}
          y1={y}
          x2={TABLE_RIGHT}
          y2={y}
          stroke={NAVY}
          strokeWidth={TABLE_INNER_STROKE}
        />
      ))}

      {/* Row numbers 1–5, centred in the S.No column */}
      {ROW_CENTERS.map((cy, i) => (
        <text
          key={`n${i}`}
          x={colCenters[0]}
          y={cy + 4}
          textAnchor="middle"
          fontFamily={SERIF}
          fontSize="12"
          fill={NAVY}
        >
          {i + 1}
        </text>
      ))}

      {showMarks && subjects && subjects.slice(0, SUBJECT_ROW_COUNT).map((sub, i) => {
        const cy = ROW_CENTERS[i];
        const isEntered = isMarksEntered && sub.hasEnteredMarks !== false && sub.marks !== null && sub.marks !== undefined;
        const asm = isEntered && sub.assessment !== null && sub.assessment !== undefined ? Math.round(Number(sub.assessment)) : '-';
        const exam = isEntered && sub.exam !== null && sub.exam !== undefined ? Math.round(Number(sub.exam)) : '-';
        const total = isEntered && sub.marks !== null && sub.marks !== undefined ? `${Math.round(Number(sub.marks))}%` : '-';
        return (
          <g key={sub.id || i} fontFamily={SERIF} fontWeight="bold" fill={NAVY}>
           <text x={TABLE_COLS[1] + 10} y={cy + 4} textAnchor="start" fontSize="12" fill={NAVY}>
  {sub.name}
</text>
            <text x={colCenters[2]} y={cy + 4} textAnchor="middle" fontSize="12" fill={NAVY}>
              60
            </text>
            <text x={colCenters[3]} y={cy + 4} textAnchor="middle" fontSize="12" fill={NAVY}>
              {asm}
            </text>
            <text x={colCenters[4]} y={cy + 4} textAnchor="middle" fontSize="12.5" fontWeight="900" fill={NAVY}>
              {exam}
            </text>
            <text x={colCenters[5]} y={cy + 4} textAnchor="middle" fontSize="12" fill={NAVY}>
              {total}
            </text>
          </g>
        );
      })}

      {/* Table bottom border */}
      <line x1={TABLE_LEFT} y1={TABLE_BODY_BOTTOM} x2={TABLE_RIGHT} y2={TABLE_BODY_BOTTOM} stroke={NAVY} strokeWidth={TABLE_OUTER_STROKE} />

      {/* ---------- Totals / Grade ---------- */}
      <rect x={LEFT_BLOCK_X} y="766" width={LEFT_BLOCK_W} height="72" fill="none" stroke={NAVY} strokeWidth="2" />
      <NavyBand {...TOTALS_BAND} />
      <line x1={LEFT_BLOCK_X} y1="796" x2={LEFT_BLOCK_RIGHT} y2="796" stroke={NAVY} strokeWidth="1.5" />
      {totalsDividers.map((x) => (
        <line key={`td${x}`} x1={x} y1="796" x2={x} y2="838" stroke={NAVY} strokeWidth="1.2" />
      ))}
      <g fontFamily="Arial, sans-serif" fontSize="15" letterSpacing="0.5" fill="#ffffff" textAnchor="middle" dominantBaseline="central">
        <text x={totalsCenters[0]} y={totalsMidY}>Total Marks</text>
        <text x={totalsCenters[1]} y={totalsMidY}>Marks Obtained</text>
        <text x={totalsCenters[2]} y={totalsMidY}>Percentage</text>
      </g>

      {showMarks && summary && (
        <g fontFamily={SERIF} fontWeight="900" fill={NAVY} textAnchor="middle" dominantBaseline="central">
          <text x={totalsCenters[0]} y="817" fontSize="15">{summary.totalMax || 500}</text>
          <text x={totalsCenters[1]} y="817" fontSize="15">{isMarksEntered && summary.totalObtained !== null && summary.totalObtained !== undefined && summary.totalObtained !== '-' ? summary.totalObtained : '-'}</text>
          <text x={totalsCenters[2]} y="817" fontSize="15">{isMarksEntered && summary.percentage && summary.percentage !== '-' ? `${summary.percentage}%` : '-'}</text>
        </g>
      )}

      {/* Grade box, aligned to the table's right edge */}
      <rect x={RIGHT_BLOCK_X} y="763" width={RIGHT_BLOCK_W} height="75" fill="none" stroke={NAVY} strokeWidth="2" />
      <NavyBand {...GRADE_BAND} />
      <rect x={RIGHT_BLOCK_X + 2} y="798" width={RIGHT_BLOCK_W - 4} height="38" fill={TABLE_HEADER_BLUE} />
      <line x1={RIGHT_BLOCK_X} y1="798" x2={RIGHT_BLOCK_RIGHT} y2="798" stroke={NAVY} strokeWidth="1.5" />
      <text
        x={GRADE_BAND.x + GRADE_BAND.w / 2}
        y={GRADE_BAND.y + GRADE_BAND.h / 2}
        dominantBaseline="central"
        textAnchor="middle"
        fontFamily="Arial, sans-serif"
        fontSize="16"
        letterSpacing="0.5"
        fill="#ffffff"
      >
        Grade
      </text>

      {showMarks && summary && (
        <text
          x={RIGHT_BLOCK_X + RIGHT_BLOCK_W / 2}
          y="817"
          dominantBaseline="central"
          textAnchor="middle"
          fontFamily={SERIF}
          fontWeight="900"
          fontSize="22"
          fill="#b45309"
        >
          {isMarksEntered && summary.overallGrade && summary.overallGrade !== '-' ? summary.overallGrade : '-'}
        </text>
      )}

      {/* ---------- Remarks & Date of Issue ---------- */}
      <rect
        x={REMARK_BOX.x}
        y={REMARK_BOX.y}
        width={REMARK_BOX.w}
        height={REMARK_BOX.h}
        fill="none"
        stroke={NAVY}
        strokeWidth="2"
      />
      <rect x={REMARK_TAB.x} y={REMARK_TAB.y} width={REMARK_TAB.w} height={REMARK_TAB.h} fill={NAVY} />
      <text
        x={REMARK_TAB.x + REMARK_TAB.w / 2}
        y={REMARK_TAB.y + 13}
        textAnchor="middle"
        fontFamily="Arial, sans-serif"
        fontWeight="bold"
        fontSize="12"
        fill="#ffffff"
      >
        Remarks
      </text>
      <Star cx={REMARK_STAR.cx} cy={REMARK_STAR.cy} r={REMARK_STAR.r} />

      {isMarksEntered && remark && (
        <text
          x={REMARK_TEXT_X}
          y={REMARK_TEXT_Y + 1}
          textAnchor="start"
          fontFamily={SERIF}
          fontStyle="italic"
          fontWeight="bold"
          fontSize={fitRemarkSize(remark)}
          fill={NAVY}
        >
          {`\u201C${remark}\u201D`}
        </text>
      )}

      <rect
        x={DATE_BOX.x}
        y={DATE_BOX.y}
        width={DATE_BOX.w}
        height={DATE_BOX.h}
        fill="none"
        stroke={NAVY}
        strokeWidth="2"
      />
      <rect x={DATE_TAB.x} y={DATE_TAB.y} width={DATE_TAB.w} height={DATE_TAB.h} fill={NAVY} />
      <text
        x={DATE_BOX.x + DATE_BOX.w / 2}
        y={DATE_TAB.y + 13}
        textAnchor="middle"
        fontFamily="Arial, sans-serif"
        fontWeight="bold"
        fontSize="12"
        fill="#ffffff"
      >
        Date of Issue
      </text>

      {showMarks && issueDate && (
        <text
          x={DATE_BOX.x + DATE_BOX.w / 2}
          y="889"
          textAnchor="middle"
          fontFamily={SERIF}
          fontSize="13"
          fontWeight="bold"
          fill={NAVY}
        >
          {issueDate}
        </text>
      )}

      {/* ---------- Footer ---------- */}
      {/* Footer row 1: three logos centred on the page axis (x=362) */}
      <image
        href={msmeLogo}
        xlinkHref={msmeLogo}
        x="262"
        y="924"
        width="60"
        height="32"
        preserveAspectRatio="xMidYMid meet"
      />
      <image
        href={iafLogo}
        xlinkHref={iafLogo}
        x="336"
        y="924"
        width="62"
        height="38"
        preserveAspectRatio="xMidYMid meet"
      />
      <image
        href={isoLogo}
        xlinkHref={isoLogo}
        x="412"
        y="924"
        width="46"
        height="42"
        preserveAspectRatio="xMidYMid meet"
      />

      <text x={PAGE_CENTER_X} y="975" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="bold" fontSize="9" fill={NAVY}>
        REGISTERED UNDER MINISTRY OF MSME, GOVT. OF INDIA
      </text>

      <Star cx={PAGE_CENTER_X} cy="983" r="3.5" />

      <text x={PAGE_CENTER_X} y="994" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="bold" fontSize="9" fill={NAVY}>
        REGISTERED UNDER GOVT. OF TAMIL NADU (REGD. TRUST)
      </text>

      {/* Principal / signature area */}
      <text x={TABLE_LEFT + 10} y="989" fontFamily={SERIF} fontWeight="bold" fontSize="12" fill={NAVY}>
        Center Director / Principal
      </text>

      {directorSign && (
        <image
          href={directorSign}
          xlinkHref={directorSign}
          x={TABLE_LEFT+10}
          y="910"
          width="120"
          height="55"
          preserveAspectRatio="xMidYMid meet"
        />
      )}

      {/* Authorized signature, centred under the Date of Issue box */}
      <image
        href={signImage}
        xlinkHref={signImage}
        x={DATE_BOX.x + DATE_BOX.w / 2 - 115}
        y="880"
        width="230"
        height="130"
        preserveAspectRatio="xMidYMid meet"
      />
      <text
        x={DATE_BOX.x + DATE_BOX.w / 2}
        y="989"
        textAnchor="middle"
        fontFamily={SERIF}
        fontStyle="italic"
        fontWeight="bold"
        fontSize="12"
        fill={NAVY}
      >
        Authorized Signature
      </text>
    </svg>
  );
}