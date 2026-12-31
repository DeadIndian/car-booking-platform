'use client'
import { useEffect, useState } from 'react'
import { Mark } from './Logo'
import './splash.css'

const KEY = 'raj-drives-splash'

/* Side profile drawn at 1 unit = 5 mm: 2850 mm wheelbase, 680 mm wheels, front faces right. */
const REAR = 230
const FRONT = 800
const AXLE = 332
const SHELL =
  'M64 364C47 361 40 348 37 326C33 300 35 274 40 250C42 234 42 219 47 209C62 203 82 203 106 201C142 197 170 188 202 175C264 148 332 123 420 120C500 117 558 133 608 162C638 180 658 197 682 208C768 209 862 218 920 238C946 248 961 266 966 290C971 316 969 344 958 357C950 365 930 366 912 366H870A78 78 0 1 0 730 366H300A78 78 0 1 0 160 366Z'
const WINDOWS =
  'M226 193C288 159 348 141 420 138C496 135 546 147 586 169C610 182 628 196 641 208C500 207 360 205 254 202C240 201 230 198 226 193Z'
const HOOD = 'M682 208C768 209 862 218 920 238L938 250C868 232 776 224 672 224L660 200Z'
const CUTS = [
  'M318 204C324 244 336 274 318 306C310 322 306 344 304 366',
  'M463 206C466 250 467 310 465 366',
  'M648 209C655 258 654 318 644 366',
]
const BODY_SIDE = {
  rear: 'M0 201H252L318 204C324 244 336 274 318 306C310 322 306 344 304 400H0Z',
  doorRear: 'M318 204L463 206C466 250 467 310 465 400H304C306 344 310 322 318 306C336 274 324 244 318 204Z',
  doorFront: 'M463 206L648 209C655 258 654 318 644 400H465C467 310 466 250 463 206Z',
  front: 'M648 209L664 200L672 224C776 224 868 232 938 250L1000 226V400H644C654 318 655 258 648 209Z',
  roof: 'M100 90H720V200L664 200L648 209C500 207 360 205 252 201H100Z',
}

/** Trapezoid-toothed gear outline, centred on 0,0. */
function gear(teeth: number, r: number, depth: number, phase = 0) {
  const step = (Math.PI * 2) / teeth
  let d = ''
  for (let i = 0; i < teeth; i++) {
    for (const [at, rad] of [[-0.3, r - depth], [-0.17, r], [0.17, r], [0.3, r - depth]]) {
      const a = (i + at + phase) * step
      d += `${d ? 'L' : 'M'}${(Math.cos(a) * rad).toFixed(1)} ${(Math.sin(a) * rad).toFixed(1)}`
    }
  }
  return d + 'Z'
}
const GEAR_L = gear(16, 47, 11)
const GEAR_S = gear(10, 32, 11, 0.5)

const SPOKES = [0, 72, 144, 216, 288]

const Wheel = ({ x, side }: { x: number; side: 'rear' | 'front' }) => (
  <g className={`rd-roll rd-roll-${side}`}>
    <g transform={`translate(${x} ${AXLE})`}>
      <circle r="68" fill="#111215" />
      <circle r="66.5" fill="none" stroke="#3b3d44" strokeWidth="1.6" />
      <circle r="54" fill="#08080a" stroke="#6d717a" strokeWidth="2" />
      <circle r="37" fill="url(#rd-disc)" />
      <path d="M-31 -21A37.5 37.5 0 0 0 -31 21L-20 14A24 24 0 0 1 -20 -14Z" fill="#ffb400" />
      <g className="rd-turn">
        {SPOKES.map((a) => (
          <g key={a} transform={`rotate(${a})`}>
            <path d="M-8 -7L-15.5 -51L-7.5 -53L-1.5 -13ZM8 -7L15.5 -51L7.5 -53L1.5 -13Z" fill="url(#rd-alloy)" />
          </g>
        ))}
        <circle r="13" fill="#c9ccd2" />
        <circle r="7" fill="#17181b" />
      </g>
      <circle r="52.5" fill="none" stroke="url(#rd-lip)" strokeWidth="3.5" />
    </g>
  </g>
)

const Panel = ({ part }: { part: keyof typeof BODY_SIDE }) => (
  <g className={`rd-panel rd-${part}`}>
    <g clipPath={`url(#rd-c-${part})`}><g clipPath="url(#rd-c-shell)">
      <path d={SHELL + WINDOWS} fillRule="evenodd" fill="url(#rd-metal)" stroke="#b9bdc6" strokeWidth="4" />
      <path d="M36 250C250 232 640 230 962 262L964 274C640 246 260 250 36 268Z" fill="#fff" opacity=".13" />
      <path d={BODY_SIDE[part]} fill="none" stroke="#0b0b0c" strokeWidth="4" />
    </g></g>
  </g>
)

function Car() {
  return (
    <svg className="rd-stage" viewBox="0 60 1000 400" aria-hidden>
      <defs>
        <linearGradient id="rd-metal" gradientUnits="userSpaceOnUse" x1="0" y1="110" x2="0" y2="368">
          <stop offset="0" stopColor="#9a9ea8" /><stop offset=".4" stopColor="#6a6e77" />
          <stop offset=".62" stopColor="#3b3e45" /><stop offset="1" stopColor="#1b1c20" />
        </linearGradient>
        <linearGradient id="rd-paint" gradientUnits="userSpaceOnUse" x1="0" y1="118" x2="0" y2="368">
          <stop offset="0" stopColor="#ffd35c" /><stop offset=".2" stopColor="#ffb91a" />
          <stop offset=".34" stopColor="#f5a300" /><stop offset=".5" stopColor="#ffb400" />
          <stop offset=".56" stopColor="#b87200" /><stop offset=".72" stopColor="#7c4800" />
          <stop offset=".86" stopColor="#8f5600" /><stop offset="1" stopColor="#2e1800" />
        </linearGradient>
        <linearGradient id="rd-ends" gradientUnits="userSpaceOnUse" x1="30" y1="0" x2="970" y2="0">
          <stop offset="0" stopColor="#1a0c00" stopOpacity=".75" /><stop offset=".13" stopColor="#1a0c00" stopOpacity="0" />
          <stop offset=".86" stopColor="#1a0c00" stopOpacity="0" /><stop offset="1" stopColor="#1a0c00" stopOpacity=".6" />
        </linearGradient>
        <linearGradient id="rd-glass" gradientUnits="userSpaceOnUse" x1="0" y1="130" x2="0" y2="208">
          <stop offset="0" stopColor="#3a4048" /><stop offset=".5" stopColor="#15181c" /><stop offset="1" stopColor="#08090b" />
        </linearGradient>
        <linearGradient id="rd-shine" x1="0" x2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".25" stopColor="#fff4d0" stopOpacity=".95" />
          <stop offset=".8" stopColor="#fff4d0" stopOpacity=".7" /><stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="rd-edge" x1="0" x2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".85" stopColor="#fff1c4" stopOpacity=".55" />
          <stop offset="1" stopColor="#fff" />
        </linearGradient>
        <linearGradient id="rd-bar" gradientUnits="userSpaceOnUse" x1="0" y1="70" x2="0" y2="430"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".3" stopColor="#fff8e2" /><stop offset=".75" stopColor="#fff8e2" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <linearGradient id="rd-alloy" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f3f4f6" /><stop offset="1" stopColor="#80848d" />
        </linearGradient>
        <linearGradient id="rd-lip" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f3f4f6" /><stop offset=".5" stopColor="#6d717a" /><stop offset="1" stopColor="#b9bdc5" />
        </linearGradient>
        <radialGradient id="rd-disc"><stop offset=".3" stopColor="#24262a" /><stop offset="1" stopColor="#4c4f57" /></radialGradient>
        <radialGradient id="rd-pool"><stop offset="0" stopColor="#fff3cf" stopOpacity=".55" /><stop offset="1" stopColor="#fff3cf" stopOpacity="0" /></radialGradient>
        <radialGradient id="rd-flare"><stop offset="0" stopColor="#fff" /><stop offset=".14" stopColor="#fff3cf" stopOpacity=".6" /><stop offset=".45" stopColor="#ffe6a8" stopOpacity=".16" /><stop offset="1" stopColor="#ffd97a" stopOpacity="0" /></radialGradient>
        <radialGradient id="rd-tail"><stop offset="0" stopColor="#ff3b2f" stopOpacity=".75" /><stop offset="1" stopColor="#ff3b2f" stopOpacity="0" /></radialGradient>
        <radialGradient id="rd-floor"><stop offset="0" stopColor="#ffb400" stopOpacity=".34" /><stop offset="1" stopColor="#ffb400" stopOpacity="0" /></radialGradient>
        <radialGradient id="rd-shadow"><stop offset=".5" stopColor="#000" stopOpacity=".95" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
        <clipPath id="rd-c-shell"><path d={SHELL} /></clipPath>
        <clipPath id="rd-c-windows"><path d={WINDOWS} /></clipPath>
        <clipPath id="rd-c-hood"><path d={HOOD} /></clipPath>
        <clipPath id="rd-c-wipe"><path d="M-200 40H1073L1010 460H-200Z" /></clipPath>
        {Object.entries(BODY_SIDE).map(([k, d]) => <clipPath key={k} id={`rd-c-${k}`}><path d={d} /></clipPath>)}
      </defs>

      <ellipse className="rd-floor" cx="500" cy="408" rx="560" ry="46" fill="url(#rd-floor)" />
      <ellipse className="rd-shadow" cx="500" cy="401" rx="490" ry="13" fill="url(#rd-shadow)" />

      {/* 1. Drawing sheet */}
      <g className="rd-guides">
        <path pathLength="1" d="M-300 400H1300" />
        <path pathLength="1" d={`M${REAR} 236V446`} /><path pathLength="1" d={`M${FRONT} 236V446`} />
        <path pathLength="1" d={`M${REAR} 436H${FRONT}`} />
        <path pathLength="1" d="M420 84V113M360 98H480" />
      </g>

      {/* 2. Rolling chassis and drivetrain */}
      <g className="rd-under">
        <g className="rd-frame">
          <path d="M70 300H140L172 252H288L322 344H708L742 252H858L884 300H944" fill="none" stroke="#83878f" strokeWidth="11" strokeLinejoin="round" />
          <path d="M70 300H140L172 252H288L322 344H708L742 252H858L884 300H944" fill="none" stroke="#d5d8de" strokeWidth="2.5" strokeLinejoin="round" transform="translate(0 -3.5)" />
          <path d="M412 336L398 296Q396 290 402 290H452Q462 290 460 300L456 336M404 290L376 214Q374 204 384 205Q392 206 396 216L420 286M576 336L562 296Q560 290 566 290H616Q626 290 624 300L620 336M568 290L540 214Q538 204 548 205Q556 206 560 216L584 286" fill="none" stroke="#5b5f68" strokeWidth="5" strokeLinejoin="round" />
          <path d="M700 268L652 234M644 254L662 214" stroke="#83878f" strokeWidth="6" strokeLinecap="round" />
        </g>
        {[REAR, FRONT].map((x) => (
          <path key={x} className="rd-spring" d={`M${x - 11} 262L${x + 11} 270L${x - 11} 278L${x + 11} 286L${x - 11} 294L${x + 11} 302L${x} 308V326`} fill="none" stroke="#ffb400" strokeWidth="4.5" strokeLinejoin="round" />
        ))}
        <path className="rd-shaft" pathLength="1" d="M678 312H268" fill="none" stroke="#c9ccd2" strokeWidth="9" />
        <g transform="translate(748 266)"><g className="rd-gear rd-gear-a"><path d={GEAR_L} fill="#ffb400" /><circle r="22" fill="#0b0b0c" /><circle r="8" fill="#ffb400" /></g></g>
        <g transform="translate(690 298)"><g className="rd-gear rd-gear-b"><path d={GEAR_S} fill="#c9ccd2" /><circle r="9" fill="#0b0b0c" /></g></g>
        <g transform="translate(258 312)"><g className="rd-gear rd-gear-c"><path d={GEAR_S} fill="#c9ccd2" /><circle r="9" fill="#0b0b0c" /></g></g>
      </g>
      <path className="rd-arch" d={`M${REAR} 330m-80 0a80 80 0 0 1 160 0v36h-160ZM${FRONT} 330m-80 0a80 80 0 0 1 160 0v36h-160Z`} fill="#050506" />

      <Wheel x={REAR} side="rear" />
      <Wheel x={FRONT} side="front" />

      {/* 3. Body in white, then paint */}
      <g className="rd-body">
        <g className="rd-panel rd-roof"><path d={WINDOWS} fill="url(#rd-glass)" /></g>
        <Panel part="rear" /><Panel part="front" /><Panel part="doorRear" /><Panel part="doorFront" /><Panel part="roof" />
        <g className="rd-panel rd-hood">
          <g clipPath="url(#rd-c-hood)"><path d={SHELL} fill="url(#rd-metal)" stroke="#d5d8de" strokeWidth="4" /></g>
        </g>

        <g className="rd-wipe" clipPath="url(#rd-c-wipe)">
          <g className="rd-wipe-in">
            <path d={SHELL} fill="url(#rd-paint)" />
            <g clipPath="url(#rd-c-shell)">
              {/* light on the shoulder, bounce off the floor on the doors, black lower trim */}
              <path d="M30 222C240 212 660 214 970 246L972 262C660 232 250 236 30 252Z" fill="#ffd874" opacity=".5" />
              <path d="M316 344C420 316 560 312 650 326L724 352V360H306Z" fill="#ffc24a" opacity=".22" />
              <path d="M0 353H1000V380H0Z" fill="#0d0d0f" />
              <path d="M884 322C920 320 950 314 980 304V348C944 352 908 352 886 348Z" fill="#0d0d0f" />
              <path d="M28 328C64 336 110 337 146 333L150 356H28Z" fill="#0d0d0f" />
              <path d={SHELL} fill="url(#rd-ends)" />
              <path d="M206 181C266 154 334 130 420 127C500 124 554 139 602 166" fill="none" stroke="url(#rd-shine)" strokeWidth="4" strokeLinecap="round" />
            </g>
            <path d="M690 211C772 213 860 221 914 239" fill="none" stroke="url(#rd-shine)" strokeWidth="4" strokeLinecap="round" />
            <path d="M46 254C250 236 660 234 936 262" fill="none" stroke="url(#rd-shine)" strokeWidth="2.6" />
            <path d={WINDOWS} fill="url(#rd-glass)" stroke="#0b0b0c" strokeWidth="5" />
            <g clipPath="url(#rd-c-windows)">
              <path d="M392 120H436L372 212H328ZM540 120H556L494 212H478Z" fill="#fff" opacity=".1" />
              <path d="M452 120H470L474 212H456ZM300 120H308L322 212H312Z" fill="#050506" />
            </g>
            <path d="M682 208C658 197 638 180 608 162L601 165C632 185 650 201 666 209Z" fill="#0f1114" />
            <path d={`${CUTS.join('')}M672 224C776 224 868 232 938 250`} fill="none" stroke="#3d2100" strokeWidth="2.6" />
            <path d="M340 252h34M486 253h34" stroke="#3d2100" strokeWidth="7" strokeLinecap="round" />
            <path d="M340 250h34M486 251h34" stroke="#ffe08a" strokeWidth="3" strokeLinecap="round" />
            <path d="M604 211C600 196 610 189 628 190C640 191 645 200 643 212C632 216 614 216 604 211Z" fill="#ffc02a" stroke="#3d2100" strokeWidth="2" />
            <path d="M872 247C904 247 936 253 958 268C961 274 962 278 962 282C928 282 892 272 872 247Z" fill="#131417" />
            <path d="M41 236C68 229 100 227 128 228C116 241 78 248 38 251Z" fill="#6d0f0a" />
            <g clipPath="url(#rd-c-shell)"><g className="rd-wipe">
              <path className="rd-edge" d="M970 100H1064L1022 380H928Z" fill="url(#rd-edge)" />
            </g></g>
          </g>
          <path className="rd-edge" d="M1068.5 70L1014.5 430" fill="none" stroke="url(#rd-bar)" strokeWidth="7" strokeLinecap="round" />
        </g>

        <g className="rd-lights">
          <ellipse className="rd-beam" cx="1110" cy="401" rx="230" ry="13" fill="url(#rd-pool)" />
          <ellipse cx="985" cy="263" rx="200" ry="3.5" fill="url(#rd-flare)" />
          <circle cx="940" cy="262" r="44" fill="url(#rd-flare)" opacity=".8" />
          <path d="M880 250C908 251 936 256 956 268" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
          <ellipse cx="60" cy="238" rx="64" ry="26" fill="url(#rd-tail)" />
          <path d="M43 241C68 235 94 233 118 233" fill="none" stroke="#ff5a4a" strokeWidth="4.5" strokeLinecap="round" />
        </g>
      </g>

      {/* CAD linework sits on top until the panels cover it */}
      <g className="rd-lines">
        <path pathLength="1" d={SHELL} />
        <path pathLength="1" d={WINDOWS} />
        {CUTS.map((d) => <path key={d} pathLength="1" d={d} />)}
        {[REAR, FRONT].map((x) => (
          <g key={x}>
            <path pathLength="1" d={`M${x} 264a68 68 0 1 1 -.1 0`} /><path pathLength="1" d={`M${x} 280a52 52 0 1 0 .1 0`} />
          </g>
        ))}
      </g>
    </svg>
  )
}

export function Splash() {
  const [state, setState] = useState<'play' | 'skip' | 'gone'>('play')
  const finish = () => {
    try { sessionStorage.setItem(KEY, '1') } catch {}
    setState('gone')
  }
  useEffect(() => {
    let seen = false
    try { seen = !!sessionStorage.getItem(KEY) } catch {}
    if (seen) return setState('gone')
    // The CSS timeline hides the overlay by itself; this only covers a missed animationend.
    const t = setTimeout(finish, 3200)
    return () => clearTimeout(t)
  }, [])
  if (state === 'gone') return null
  return (
    <div
      className={`splash rd-splash${state === 'skip' ? ' rd-skip' : ''}`}
      role="status"
      aria-label="Loading Raj Drives"
      onClick={() => setState('skip')}
      onAnimationEnd={(e) => e.target === e.currentTarget && finish()}
    >
      <Car />
      <div className="rd-lockup" aria-hidden>
        <span className="rd-mark"><Mark size={40} /></span>
        <span className="rd-word"><span>Raj Drives</span></span>
      </div>
    </div>
  )
}
