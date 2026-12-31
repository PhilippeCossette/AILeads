import type { SVGProps } from 'react'
import { motion, useReducedMotion } from 'motion/react'

// Flat illustrations in one style: soft accent blob, white cards with a thin
// border, primary for the key shape, ink for success. Theme colors only,
// so they follow dark mode. Always decorative.

type Props = SVGProps<SVGSVGElement>

const base = {
  'aria-hidden': true,
  focusable: false,
  fill: 'none',
  xmlns: 'http://www.w3.org/2000/svg',
} as const

const P = 'var(--warning)'
const PF = 'var(--warning-foreground)'
const ACC = 'var(--accent)'
const CARD = 'var(--card)'
const LINE = 'var(--border)'
const MUTED = 'var(--muted)'
const MF = 'var(--muted-foreground)'
const OK = 'var(--success)'
const OKF = 'var(--success-foreground)'
const OKS = 'color-mix(in srgb, var(--success) 12%, transparent)'
const RED = 'var(--destructive)'

function Blob() {
  return (
    <>
      <circle cx="160" cy="124" r="96" fill={ACC} />
      <circle cx="252" cy="56" r="14" fill={ACC} />
      <circle cx="62" cy="200" r="9" fill={ACC} />
    </>
  )
}

function Phone({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect
        width="92"
        height="168"
        rx="16"
        fill={CARD}
        stroke={LINE}
        strokeWidth="2"
      />
      <rect x="34" y="9" width="24" height="5" rx="2.5" fill={MUTED} />
    </g>
  )
}

// Missed call → AI text → summary.
export function WelcomeIllustration(props: Props) {
  return (
    <svg viewBox="0 0 320 240" {...base} {...props}>
      <Blob />
      <Phone x={58} y={36} />
      {/* missed call card on the screen */}
      <rect x="68" y="66" width="72" height="44" rx="10" fill={MUTED} />
      <circle cx="84" cy="88" r="9" fill={RED} opacity="0.15" />
      <path
        d="M80 85l8 6m0-6l-8 6"
        stroke={RED}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <rect
        x="98"
        y="80"
        width="34"
        height="5"
        rx="2.5"
        fill={MF}
        opacity="0.6"
      />
      <rect
        x="98"
        y="91"
        width="22"
        height="5"
        rx="2.5"
        fill={MF}
        opacity="0.35"
      />
      <rect x="68" y="120" width="72" height="8" rx="4" fill={MUTED} />
      <rect x="68" y="134" width="52" height="8" rx="4" fill={MUTED} />
      {/* assistant bubbles */}
      <g>
        <rect x="150" y="70" width="118" height="40" rx="14" fill={P} />
        <path d="M156 106l-8 12 18-8z" fill={P} />
        <rect
          x="164"
          y="82"
          width="74"
          height="6"
          rx="3"
          fill={PF}
          opacity="0.9"
        />
        <rect
          x="164"
          y="94"
          width="48"
          height="6"
          rx="3"
          fill={PF}
          opacity="0.6"
        />
      </g>
      <g>
        <rect
          x="176"
          y="124"
          width="104"
          height="54"
          rx="14"
          fill={CARD}
          stroke={LINE}
          strokeWidth="2"
        />
        <rect
          x="190"
          y="138"
          width="30"
          height="5"
          rx="2.5"
          fill={MF}
          opacity="0.5"
        />
        <rect
          x="190"
          y="150"
          width="70"
          height="5"
          rx="2.5"
          fill={MF}
          opacity="0.35"
        />
        <rect
          x="190"
          y="162"
          width="52"
          height="5"
          rx="2.5"
          fill={MF}
          opacity="0.35"
        />
        <circle cx="266" cy="126" r="13" fill={OK} />
        <path
          d="M260 126l4 4 8-8"
          stroke={OKF}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      {/* sparkle */}
      <path d="M276 92l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill={P} opacity="0.5" />
    </svg>
  )
}

// A storefront card with a clock: name + hours.
export function BusinessIllustration(props: Props) {
  return (
    <svg viewBox="0 0 320 240" {...base} {...props}>
      <Blob />
      <rect
        x="72"
        y="72"
        width="150"
        height="120"
        rx="14"
        fill={CARD}
        stroke={LINE}
        strokeWidth="2"
      />
      {/* awning */}
      <path d="M72 86a14 14 0 0114-14h122a14 14 0 0114 14v10H72z" fill={P} />
      {[0, 1, 2, 3, 4].map((i) => (
        <path
          key={i}
          d={`M${72 + i * 30} 96h30v6a15 15 0 01-30 0z`}
          fill={i % 2 === 0 ? P : PF}
          stroke={P}
          strokeWidth="2"
        />
      ))}
      <rect x="90" y="128" width="44" height="64" rx="6" fill={MUTED} />
      <circle cx="126" cy="162" r="3" fill={MF} />
      <rect x="148" y="128" width="56" height="34" rx="6" fill={ACC} />
      <rect
        x="156"
        y="140"
        width="40"
        height="5"
        rx="2.5"
        fill={P}
        opacity="0.5"
      />
      {/* clock */}
      <circle
        cx="236"
        cy="78"
        r="32"
        fill={CARD}
        stroke={LINE}
        strokeWidth="2"
      />
      <circle cx="236" cy="78" r="24" fill={ACC} />
      <path
        d="M236 64v14l10 6"
        stroke={P}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="96" y="206" width="104" height="8" rx="4" fill={MUTED} />
    </svg>
  )
}

// Two routes into the assistant: the cell (forward) or a business number.
export function PhoneChoiceIllustration(props: Props) {
  return (
    <svg viewBox="0 0 320 240" {...base} {...props}>
      <Blob />
      <Phone x={46} y={40} />
      <rect x="58" y="72" width="68" height="10" rx="5" fill={MUTED} />
      <rect x="58" y="90" width="48" height="10" rx="5" fill={MUTED} />
      <circle cx="92" cy="160" r="16" fill={P} />
      <path
        d="M86 156c2 5 5 8 10 10l3-3 5 2v5c-12 0-21-9-21-21h5l2 5z"
        fill={PF}
      />
      {/* arrow to the assistant */}
      <path
        d="M150 120h44"
        stroke={P}
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray="2 8"
      />
      <path
        d="M190 112l10 8-10 8"
        stroke={P}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* truck with number */}
      <g transform="translate(196 132)">
        <rect width="84" height="46" rx="8" fill={P} />
        <rect
          x="10"
          y="12"
          width="52"
          height="6"
          rx="3"
          fill={PF}
          opacity="0.9"
        />
        <rect
          x="10"
          y="24"
          width="34"
          height="6"
          rx="3"
          fill={PF}
          opacity="0.6"
        />
        <path
          d="M84 16h14l12 14v16H84z"
          fill={CARD}
          stroke={LINE}
          strokeWidth="2"
        />
        <circle cx="20" cy="50" r="9" fill={CARD} stroke={MF} strokeWidth="3" />
        <circle cx="94" cy="50" r="9" fill={CARD} stroke={MF} strokeWidth="3" />
      </g>
      {/* assistant badge */}
      <circle
        cx="232"
        cy="78"
        r="28"
        fill={CARD}
        stroke={LINE}
        strokeWidth="2"
      />
      <rect x="216" y="66" width="32" height="24" rx="8" fill={ACC} />
      <circle cx="226" cy="78" r="3" fill={P} />
      <circle cx="238" cy="78" r="3" fill={P} />
      <path d="M232 58v8" stroke={P} strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

// A phone handing calls over to the assistant, with a checklist.
export function ConnectIllustration(props: Props) {
  return (
    <svg viewBox="0 0 320 240" {...base} {...props}>
      <Blob />
      <Phone x={60} y={36} />
      <circle cx="106" cy="100" r="24" fill={P} />
      <path
        d="M97 94c3 7 8 12 15 15l4-4 7 3v7c-17 0-30-13-30-30h7l3 7z"
        fill={PF}
      />
      <rect x="76" y="140" width="60" height="9" rx="4.5" fill={MUTED} />
      <rect x="84" y="156" width="44" height="9" rx="4.5" fill={MUTED} />
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(170 ${62 + i * 46})`}>
          <rect
            width="110"
            height="36"
            rx="10"
            fill={CARD}
            stroke={LINE}
            strokeWidth="2"
          />
          <circle cx="18" cy="18" r="9" fill={i < 2 ? OK : MUTED} />
          {i < 2 && (
            <path
              d="M14 18l3 3 6-6"
              stroke={OKF}
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
          <rect
            x="36"
            y="15"
            width={i === 1 ? 46 : 58}
            height="6"
            rx="3"
            fill={MF}
            opacity="0.45"
          />
        </g>
      ))}
      <path d="M152 100h12" stroke={P} strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

// Big success check with orbiting dots. The check draws itself once.
export function DoneIllustration(props: Props) {
  const reduceMotion = useReducedMotion()
  return (
    <svg viewBox="0 0 320 240" {...base} {...props}>
      <circle cx="160" cy="120" r="96" fill={OKS} />
      <motion.circle
        cx="160"
        cy="120"
        r="62"
        fill={OK}
        initial={reduceMotion ? false : { scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 18 }}
        style={{ transformOrigin: '160px 120px' }}
      />
      <motion.path
        d="M134 121l18 18 36-38"
        stroke={OKF}
        strokeWidth="12"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={reduceMotion ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ delay: 0.2, duration: 0.45, ease: 'easeOut' }}
      />
      <circle cx="250" cy="60" r="10" fill={P} opacity="0.4" />
      <circle cx="72" cy="78" r="7" fill={OK} opacity="0.5" />
      <circle cx="84" cy="190" r="12" fill={ACC} />
      <circle cx="244" cy="184" r="6" fill={P} opacity="0.6" />
      <path d="M262 112l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill={P} opacity="0.5" />
    </svg>
  )
}

// Empty lead list: an inbox waiting for its first call.
export function EmptyLeadsIllustration(props: Props) {
  return (
    <svg viewBox="0 0 320 200" {...base} {...props}>
      <ellipse cx="160" cy="112" rx="120" ry="78" fill={ACC} />
      <rect
        x="92"
        y="54"
        width="136"
        height="96"
        rx="14"
        fill={CARD}
        stroke={LINE}
        strokeWidth="2"
      />
      <path d="M92 112h40l10 16h36l10-16h40" stroke={LINE} strokeWidth="2" />
      <rect x="112" y="72" width="70" height="7" rx="3.5" fill={MUTED} />
      <rect x="112" y="88" width="96" height="7" rx="3.5" fill={MUTED} />
      <circle cx="224" cy="56" r="20" fill={P} />
      <path
        d="M217 52c2 5 6 9 11 11l3-3 5 2v5c-12 0-22-10-22-22h5l2 5z"
        fill={PF}
      />
    </svg>
  )
}
