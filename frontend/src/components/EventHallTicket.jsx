import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { QRCodeSVG } from 'qrcode.react';

/*
  Hall ticket drawn at a fixed design size (1536 x 1024 px) and scaled with a transform.
  - Screen: the ticket fits the modal width (and height on large screens).
  - Print: each ticket is forced to exactly 135mm x 90mm, 3 per A4 page.
*/

const DESIGN_W = 1536;
const DESIGN_H = 1024;
const PRINT_W_MM = 135;
const PRINT_H_MM = 90;
const PRINT_SCALE = (PRINT_W_MM / 25.4 * 96) / DESIGN_W;

const c = (v) => `${v}px`;

const NAVY = '#0b2350';
const GOLD = '#c9a227';
const GOLD_LIGHT = '#f7d24a';
const CREAM = '#fffdf5';
const PAGE = '#fffdf7';
const SERIF = 'Cambria, Georgia, "Times New Roman", serif';
const SANS = '"Arial Black", Arial, Helvetica, sans-serif';

const TROPHY_SRC = '/hallTicketCupLOgo.png';
const R_BOX = c(10);

const STAR_POINTS =
  '0,-1 0.294,-0.405 0.951,-0.309 0.476,0.155 0.588,0.809 0,0.5 -0.588,0.809 -0.476,0.155 -0.951,-0.309 -0.294,-0.405';

export const EVENT_SLIP_PRINT_CSS = `
.bsel-print-area { display: none; }

@media print {
  @page { size: A4 portrait; margin: 8mm; }
  html, body { background: #fff !important; margin: 0 !important; padding: 0 !important; }

  /* Hide the whole app (including its layout space) while printing */
  body > *:not(.bsel-print-area) { display: none !important; }

  .bsel-print-area {
    display: block !important;
    position: static !important;
    width: 194mm !important;
    margin: 0 !important;
    padding: 0 !important;
  }
  .bsel-print-area, .bsel-print-area * {
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }

  /* One A4 sheet: 3 hall tickets stacked */
  .bsel-print-page {
    display: flex !important;
    flex-direction: column;
    justify-content: flex-start;
    align-items: center;
    gap: 5mm;
    width: 194mm;
    height: 280mm;
    overflow: hidden;
    break-after: page;
    page-break-after: always;
  }
  .bsel-print-page:last-child {
    break-after: auto;
    page-break-after: auto;
  }

  .bsel-print-page .bsel-scale-wrap { width: auto !important; flex: 0 0 auto; }
  .bsel-print-page .bsel-scale-box {
    width: ${PRINT_W_MM}mm !important;
    height: ${PRINT_H_MM}mm !important;
    flex: 0 0 auto;
  }
  .bsel-print-page .bsel-scale-inner {
    transform: scale(${PRINT_SCALE}) !important;
  }
}
`;

/* ---------- scaling ---------- */

// Measures the available width (and height on large screens) and returns a scale for the ticket.
const useFitScale = (maxWidth = 900) => {
  const ref = useRef(null);
  const [scale, setScale] = useState(0.5);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    const update = () => {
      const availW = Math.min(el.clientWidth || maxWidth, maxWidth);
      const availH = window.innerHeight * 0.92 - 190;
      const byWidth = availW / DESIGN_W;
      const byHeight = availH > 0 ? availH / DESIGN_H : byWidth;
      setScale(Math.max(0.15, Math.min(byWidth, byHeight)));
    };

    update();
    window.addEventListener('resize', update);
    let ro;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(update);
      ro.observe(el);
    }
    return () => {
      window.removeEventListener('resize', update);
      if (ro) ro.disconnect();
    };
  }, [maxWidth]);

  return [ref, scale];
};

/* ---------- helpers ---------- */

// Shrinks text slightly when it is longer than its box, so the full text stays visible.
const fitFont = (text, base, boxWidth) => {
  const len = String(text ?? '').length || 1;
  const capacity = Math.max(4, Math.floor(boxWidth / (base * 0.5)));
  return len <= capacity ? base : base * Math.max(0.55, capacity / len);
};

const Box = ({ x, y, w, h, style, children }) => (
  <div
    style={{
      position: 'absolute',
      left: c(x),
      top: c(y),
      width: c(w),
      height: c(h),
      boxSizing: 'border-box',
      ...style,
    }}
  >
    {children}
  </div>
);

// Navy label on the left, cream value on the right. Values are never cut off.
const Cell = ({ x, y, w, h, labelW, label, value, labelSize = 28, valueSize = 34 }) => {
  const text = value || '—';
  const size = fitFont(text, valueSize, w - labelW - 24);
  return (
    <Box
      x={x}
      y={y}
      w={w}
      h={h}
      style={{
        display: 'flex',
        border: `2px solid ${GOLD}`,
        borderRadius: R_BOX,
        background: CREAM,
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          width: c(labelW),
          flexShrink: 0,
          background: NAVY,
          color: '#fff',
          fontFamily: SERIF,
          fontWeight: 700,
          fontSize: c(labelSize),
          display: 'flex',
          alignItems: 'center',
          paddingLeft: c(10),
          whiteSpace: 'nowrap',
          overflow: 'hidden',
        }}
      >
        {label}
      </div>
      <div
        style={{
          flex: 1,
          minWidth: 0,
          display: 'flex',
          alignItems: 'center',
          padding: `0 ${c(12)}`,
          fontFamily: SERIF,
          fontWeight: 700,
          fontSize: c(size),
          lineHeight: 1.05,
          color: NAVY,
          overflow: 'hidden',
          wordBreak: 'break-word',
        }}
      >
        {text}
      </div>
    </Box>
  );
};

const Star = ({ x, y, size, color = GOLD_LIGHT }) => (
  <Box x={x} y={y} w={size} h={size}>
    <svg viewBox="-1 -1 2 2" style={{ width: '100%', height: '100%', display: 'block' }}>
      <polygon fill={color} points={STAR_POINTS} />
    </svg>
  </Box>
);

/* ---------- background: header, swooshes, bottom waves, square border ---------- */

const Background = () => (
  <>
    <Box x={0} y={0} w={DESIGN_W} h={DESIGN_H} style={{ background: PAGE }} />

    <svg
      viewBox="0 0 1536 300"
      preserveAspectRatio="none"
      style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: c(300), display: 'block' }}
    >
      <path d="M0 0 H1536 V226 C1180 282 360 282 0 226 Z" fill={NAVY} />
      <path d="M0 236 C360 292 1180 292 1536 236" fill="none" stroke={GOLD_LIGHT} strokeWidth="9" />
      <path d="M0 250 C360 306 1180 306 1536 250" fill="none" stroke={GOLD} strokeWidth="4" />
    </svg>

    <svg
      viewBox="0 0 1536 70"
      preserveAspectRatio="none"
      style={{ position: 'absolute', left: 0, top: c(954), width: '100%', height: c(70), display: 'block' }}
    >
      <path d="M0 10 C380 50 1120 0 1536 26 V70 H0 Z" fill={GOLD_LIGHT} />
      <path d="M0 34 C380 70 1120 26 1536 50 V70 H0 Z" fill={NAVY} />
    </svg>

    <div
      style={{
        position: 'absolute',
        inset: 0,
        border: `6px solid ${GOLD}`,
        boxSizing: 'border-box',
        pointerEvents: 'none',
      }}
    />
  </>
);

/* ---------- ticket ---------- */

export default function EventHallTicket({
  registration,
  competition,
  event = {},
  championshipName = 'Grand Skill Championship',
  hallTicketNo,
  signatureText = '',
  organiser = 'RISING STARS VISION FOUNDATION',
}) {
  const [wrapRef, scale] = useFitScale(900);

  const reg = registration || {};
  const comp = competition || {};
  const photo = comp.photo || reg.studentPhoto;
  const appNo = comp.applicationNumber || '—';
  const ticketNo = hallTicketNo || appNo;
  const eventName = comp.competitionName || event.name;
  const category = event.category || comp.category || 'Individual';
  const schoolText = reg.schoolName || '—';
  const footerLine = 'In Association with B★SEL – Board of Skills and Educational Learning';

  return (
    <div ref={wrapRef} className="bsel-scale-wrap" style={{ width: '100%' }}>
      <div
        className="bsel-scale-box"
        style={{
          position: 'relative',
          width: `${DESIGN_W * scale}px`,
          height: `${DESIGN_H * scale}px`,
          margin: '0 auto',
          overflow: 'hidden',
        }}
      >
        <div
          className="bsel-scale-inner"
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: c(DESIGN_W),
            height: c(DESIGN_H),
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
            overflow: 'hidden',
            background: PAGE,
            fontFamily: SERIF,
            WebkitPrintColorAdjust: 'exact',
            printColorAdjust: 'exact',
          }}
        >
          <Background />

          {/* ---------- Logo ---------- */}
          <Box
            x={80}
            y={50}
            w={350}
            h={110}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              fontFamily: SANS,
              fontWeight: 900,
              fontSize: c(104),
              letterSpacing: c(-2),
              whiteSpace: 'nowrap',
            }}
          >
            B
            <span style={{ display: 'inline-block', width: c(80), height: c(80), margin: `0 ${c(4)}` }}>
              <svg viewBox="-1 -1 2 2" style={{ width: '100%', height: '100%', overflow: 'visible', display: 'block' }}>
                <polygon fill={GOLD_LIGHT} points={STAR_POINTS} />
              </svg>
            </span>
            SEL
          </Box>
          <Box
            x={92}
            y={160}
            w={330}
            h={50}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              fontFamily: SANS,
              fontWeight: 700,
              fontSize: c(20),
              lineHeight: 1.25,
              textAlign: 'center',
              whiteSpace: 'nowrap',
            }}
          >
            <div>BOARD OF SKILLS AND</div>
            <div>EDUCATIONAL LEARNING</div>
          </Box>

          <Box x={448} y={30} w={3} h={180} style={{ background: GOLD }} />

          {/* ---------- Title ---------- */}
          <Box
            x={560}
            y={22}
            w={520}
            h={62}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              fontWeight: 700,
              fontSize: c(60),
              letterSpacing: c(1),
              whiteSpace: 'nowrap',
            }}
          >
            GRAND SKILL
          </Box>
          <Box
            x={500}
            y={86}
            w={640}
            h={80}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: GOLD_LIGHT,
              fontWeight: 900,
              fontSize: c(80),
              lineHeight: 1,
              whiteSpace: 'nowrap',
            }}
          >
            CHAMPIONSHIP
          </Box>
          <Box
            x={560}
            y={166}
            w={520}
            h={40}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              fontStyle: 'italic',
              fontSize: c(34),
              whiteSpace: 'nowrap',
            }}
          >
            Learn • Compete • Excel
          </Box>
          <Box x={480} y={180} w={80} h={3} style={{ background: GOLD }} />
          <Box x={1085} y={180} w={80} h={3} style={{ background: GOLD }} />

          {/* ---------- Trophy ---------- */}
          <Box x={1195} y={18} w={258} h={215} style={{ mixBlendMode: 'screen' }}>
            <img
              src={TROPHY_SRC}
              alt="Trophy"
              style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
            />
          </Box>

          {/* ---------- HALL TICKET banner ---------- */}
          <Box x={340} y={228} w={856} h={112} style={{ background: GOLD, borderRadius: c(30) }}>
            <div
              style={{
                position: 'absolute',
                inset: c(9),
                background: NAVY,
                borderRadius: c(22),
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                fontWeight: 700,
                fontSize: c(78),
                letterSpacing: c(2),
                whiteSpace: 'nowrap',
              }}
            >
              HALL TICKET
            </div>
          </Box>
          <Star x={372} y={260} size={52} />
          <Star x={1092} y={260} size={52} />

          {/* ---------- Hall ticket number ---------- */}
          <Box
            x={1212}
            y={250}
            w={300}
            h={90}
            style={{
              background: CREAM,
              border: `3px solid ${GOLD}`,
              borderRadius: c(16),
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              color: NAVY,
              padding: `0 ${c(6)}`,
              textAlign: 'center',
            }}
          >
            <div style={{ fontWeight: 700, fontSize: c(24) }}>Hall Ticket No.</div>
            <div
              style={{
                fontWeight: 700,
                fontSize: c(fitFont(ticketNo, 20, 300 - 24)),
                lineHeight: 1.1,
                wordBreak: 'break-all',
              }}
            >
              {ticketNo}
            </div>
          </Box>

          {/* ---------- Championship / Event ---------- */}
          <Cell
            x={30}
            y={352}
            w={912}
            h={70}
            labelW={310}
            label="CHAMPIONSHIP:"
            value={championshipName}
            labelSize={30}
            valueSize={36}
          />
          <Cell
            x={942}
            y={352}
            w={572}
            h={70}
            labelW={190}
            label="EVENT:"
            value={eventName}
            labelSize={30}
            valueSize={36}
          />

          {/* ---------- Student photo ---------- */}
          <Box
            x={20}
            y={437}
            w={246}
            h={298}
            style={{
              border: `5px solid ${GOLD}`,
              borderRadius: c(14),
              overflow: 'hidden',
              background: '#3d9fe8',
            }}
          >
            {photo ? (
              <img
                src={photo}
                alt={reg.studentName || 'Student'}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  objectPosition: 'top',
                  display: 'block',
                }}
              />
            ) : (
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: '#dbeafe',
                  color: NAVY,
                  fontWeight: 900,
                  fontSize: c(140),
                }}
              >
                {String(reg.studentName || 'S').charAt(0).toUpperCase()}
              </div>
            )}
          </Box>

          {/* ---------- Detail grid ---------- */}
          <Cell x={283} y={437} w={592} h={74} labelW={195} label="VENUE:" value={event.place} />
          <Cell x={878} y={437} w={332} h={74} labelW={127} label="DATE:" value={event.date} />
          <Cell x={1213} y={437} w={298} h={74} labelW={132} label="TIME:" value={event.time} />

          <Cell x={283} y={512} w={592} h={70} labelW={195} label="STUDENT:" value={reg.studentName} />
          <Cell x={878} y={512} w={332} h={70} labelW={127} label="LEVEL:" value={event.level} />
          <Cell
            x={1213}
            y={512}
            w={298}
            h={70}
            labelW={132}
            label="DURATION:"
            value={event.duration}
            labelSize={22}
          />

          <Cell x={283} y={583} w={592} h={64} labelW={195} label="REG.NO:" value={appNo} valueSize={28} />
          <Cell x={878} y={583} w={633} h={64} labelW={127} label="CAT:" value={category} />

          {/* ---------- QR code ---------- */}
          <Box
            x={22}
            y={752}
            w={198}
            h={193}
            style={{
              background: '#fff',
              border: `3px solid ${GOLD}`,
              borderRadius: c(14),
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <QRCodeSVG value={ticketNo} size={170} level="M" />
          </Box>

          {/* ---------- School name ---------- */}
          <Box
            x={283}
            y={660}
            w={602}
            h={116}
            style={{
              background: NAVY,
              border: `2px solid ${GOLD}`,
              borderRadius: R_BOX,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: `0 ${c(10)}`,
              overflow: 'hidden',
              textAlign: 'center',
            }}
          >
            <div style={{ color: GOLD_LIGHT, fontWeight: 900, fontSize: c(32), letterSpacing: c(1) }}>
              SCHOOL NAME:
            </div>
            <div
              style={{
                color: '#fff',
                fontWeight: 700,
                fontSize: c(fitFont(schoolText, 36, 602 - 30)),
                lineHeight: 1.05,
                wordBreak: 'break-word',
              }}
            >
              {schoolText}
            </div>
          </Box>

          {/* ---------- Verification boxes ---------- */}
          <Box
            x={887}
            y={660}
            w={244}
            h={56}
            style={{
              display: 'flex',
              alignItems: 'center',
              background: CREAM,
              border: `2px solid ${GOLD}`,
              borderRadius: R_BOX,
              paddingLeft: c(12),
              fontSize: c(26),
              color: NAVY,
              fontWeight: 700,
            }}
          >
            Verified by 1
          </Box>
          <Box
            x={887}
            y={716}
            w={244}
            h={60}
            style={{
              display: 'flex',
              alignItems: 'center',
              background: CREAM,
              border: `2px solid ${GOLD}`,
              borderRadius: R_BOX,
              paddingLeft: c(12),
              fontSize: c(26),
              color: NAVY,
              fontWeight: 700,
            }}
          >
            Verified by 2
          </Box>
          <Box
            x={1131}
            y={660}
            w={380}
            h={56}
            style={{ background: CREAM, border: `2px solid ${GOLD}`, borderRadius: R_BOX }}
          />
          <Box
            x={1131}
            y={716}
            w={380}
            h={60}
            style={{ background: CREAM, border: `2px solid ${GOLD}`, borderRadius: R_BOX }}
          />

          {/* ---------- Footer ---------- */}
          <Box x={266} y={800} w={4} h={140} style={{ background: GOLD }} />
          <Box
            x={300}
            y={800}
            w={940}
            h={46}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: NAVY,
              fontStyle: 'italic',
              fontWeight: 700,
              fontSize: c(38),
              whiteSpace: 'nowrap',
            }}
          >
            Organised by
          </Box>
          <Box x={330} y={822} w={225} h={3} style={{ background: GOLD }} />
          <Box x={981} y={822} w={229} h={3} style={{ background: GOLD }} />
          <Star x={560} y={806} size={36} color={GOLD} />
          <Star x={920} y={806} size={36} color={GOLD} />

          <Box
            x={280}
            y={846}
            w={980}
            h={66}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: NAVY,
              fontWeight: 900,
              fontSize: c(fitFont(organiser, 48, 980)),
              whiteSpace: 'nowrap',
            }}
          >
            {organiser}
          </Box>
          <Box
            x={300}
            y={914}
            w={940}
            h={30}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: NAVY,
              fontStyle: 'italic',
              fontSize: c(fitFont(footerLine, 24, 940)),
              whiteSpace: 'nowrap',
            }}
          >
            {footerLine}
          </Box>

          {/* ---------- Signatory ---------- */}
          <Box
            x={1290}
            y={800}
            w={230}
            h={110}
            style={{
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'center',
              color: NAVY,
              fontStyle: 'italic',
              fontWeight: 700,
              fontSize: c(44),
              whiteSpace: 'nowrap',
              overflow: 'hidden',
            }}
          >
            {signatureText}
          </Box>
          <Box
            x={1290}
            y={916}
            w={230}
            h={34}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: NAVY,
              fontWeight: 700,
              fontSize: c(22),
              whiteSpace: 'nowrap',
            }}
          >
            Authorised Signatory
          </Box>
        </div>
      </div>
    </div>
  );
}

/** Hidden on screen. When printing, it places 3 hall tickets on each A4 page. */
/**
 * Hidden on screen. Rendered into document.body so that, when printing,
 * only these pages are shown. Each sheet holds 3 hall tickets.
 */
export function EventSlipPrintArea({ items = [] }) {
  if (typeof document === 'undefined') return null;

  const pages = [];
  for (let i = 0; i < items.length; i += 3) {
    pages.push(items.slice(i, i + 3));
  }

  return createPortal(
    <div className="bsel-print-area">
      {pages.map((group, p) => (
        <div className="bsel-print-page" key={`page-${p}`}>
          {group.map((item, i) => (
            <EventHallTicket
              key={`${item.registration?.id}-${item.competition?.applicationNumber}-${i}`}
              {...item}
            />
          ))}
        </div>
      ))}
    </div>,
    document.body
  );
}