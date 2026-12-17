import { useEffect, useMemo, useRef, useState } from 'react';
import { useAtom, useAtomValue, useSetAtom } from 'jotai';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Plus,
  RefreshCw,
  AlertTriangle,
  ScanLine,
  PackageCheck,
  QrCode,
  LayoutDashboard,
  Truck,
  Activity,
  Map as MapIcon,
  SlidersHorizontal,
  CheckCheck,
  MapPin,
  X,
  Download,
  ChevronDown,
} from 'lucide-react';
import toast from 'react-hot-toast';

import { SummaryCards } from '@/components/SummaryCards';
import { ShipmentMap } from '@/components/ShipmentMap';
import { ShipmentTable } from '@/components/ShipmentTable';
import { ActivityFeed } from '@/components/ActivityFeed';
import { ShipmentDrawer } from '@/components/ShipmentDrawer';
import { CreateShipmentModal } from '@/components/CreateShipmentModal';
import { ConnectionBadge } from '@/components/ConnectionBadge';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/StatusBadge';

import { useShipmentStream } from '@/hooks/useShipmentStream';
import { api } from '@/lib/api';
import {
  shipmentsAtom,
  shipmentFilterAtom,
  activeSidebarTabAtom,
  activityFeedAtom,
  qrScanConfigAtom,
} from '@/atoms/app.atom';


const STATUS_OPTIONS = [
  'ALL', 'CREATED', 'PACKED', 'DISPATCHED',
  'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED', 'DELAYED', 'LOST',
];

const STATUS_DOT = {
  CREATED: 'bg-slate-400',
  PACKED: 'bg-violet-500',
  DISPATCHED: 'bg-indigo-500',
  IN_TRANSIT: 'bg-blue-500',
  OUT_FOR_DELIVERY: 'bg-cyan-500',
  DELIVERED: 'bg-emerald-500',
  DELAYED: 'bg-amber-500',
  LOST: 'bg-rose-500',
};

const TAB_META = {
  overview:  { title: 'Shipment Overview', icon: LayoutDashboard },
  shipments: { title: 'All Shipments',     icon: Truck },
  activity:  { title: 'Activity Feed',     icon: Activity },
};

const prettyStatus = (s) =>
  s === 'ALL'
    ? 'All'
    : s.replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase());

/* ------------------------------------------------------------------ */
/* Motion + paper-texture styles (kept in this file on purpose)        */
/* ------------------------------------------------------------------ */

const MOTION_CSS = `
/* ------------------------------------------------------------------
   PaperTrack motion system
   Used by: PaperShipHero.jsx and Dashboard.jsx
   Everything is pure CSS (no extra libraries) and is switched off
   automatically for people who prefer reduced motion.
------------------------------------------------------------------- */

/* ---------- Paper shipping scene ---------- */

/* Truck drives left -> right across the road */
@keyframes pp-drive {
  0%   { transform: translateX(-150px); }
  100% { transform: translateX(660px); }
}

/* Tiny suspension bounce while driving */
@keyframes pp-bounce-truck {
  0%, 100% { transform: translateY(0); }
  50%      { transform: translateY(-1.5px); }
}

/* Wheels */
@keyframes pp-spin {
  to { transform: rotate(360deg); }
}

/* Road dashes slide backwards so the truck feels like it is moving */
@keyframes pp-road {
  to { stroke-dashoffset: -52; }
}

/* Route arc "marching ants" */
@keyframes pp-route {
  to { stroke-dashoffset: -40; }
}

/* A loose sheet flutters up and away from the load */
@keyframes pp-flutter {
  0%   { opacity: 0;   transform: translate(0, 0) rotate(0deg) scale(0.8); }
  15%  { opacity: 1; }
  100% { opacity: 0;   transform: translate(-34px, -46px) rotate(140deg) scale(1.1); }
}

/* Background sheets drift slowly */
@keyframes pp-drift {
  0%   { transform: translate(0, 0) rotate(0deg); }
  100% { transform: translate(26px, 18px) rotate(28deg); }
}

/* Station pulse rings */
@keyframes pp-pulse {
  0%   { transform: scale(0.6); opacity: 0.55; }
  100% { transform: scale(2.4); opacity: 0; }
}

/* Delivery pin hop */
@keyframes pp-hop {
  0%, 100% { transform: translateY(0); }
  50%      { transform: translateY(-5px); }
}

/* Office windows flicker on */
@keyframes pp-window {
  0%, 100% { opacity: 0.25; }
  50%      { opacity: 0.95; }
}

.pp-truck-drive {
  animation: pp-drive 11s linear infinite;
}
.pp-truck-bounce {
  animation: pp-bounce-truck 0.55s ease-in-out infinite;
}
.pp-wheel {
  transform-box: fill-box;
  transform-origin: center;
  animation: pp-spin 0.7s linear infinite;
}
.pp-road-dash {
  animation: pp-road 1.1s linear infinite;
}
.pp-route-dash {
  animation: pp-route 2.2s linear infinite;
}
.pp-sheet-fly {
  transform-box: fill-box;
  transform-origin: center;
  opacity: 0;
  animation: pp-flutter 2.8s ease-out infinite;
}
.pp-sheet-drift {
  transform-box: fill-box;
  transform-origin: center;
  animation: pp-drift 9s ease-in-out infinite alternate;
}
.pp-pulse-ring {
  transform-box: fill-box;
  transform-origin: center;
  animation: pp-pulse 2.6s ease-out infinite;
}
.pp-pin-hop {
  animation: pp-hop 1.4s ease-in-out infinite;
}
.pp-window-on {
  animation: pp-window 3.6s ease-in-out infinite;
}

/* ---------- Page-level motion ---------- */

@keyframes pp-reveal-up {
  from { opacity: 0; transform: translateY(14px); }
  to   { opacity: 1; transform: translateY(0); }
}
/* "backwards" fill: hidden during the stagger delay, then leaves no
   leftover transform/opacity once finished (keeps maps & modals safe). */
.pp-reveal {
  animation: pp-reveal-up 0.55s cubic-bezier(0.22, 1, 0.36, 1) backwards;
}

@keyframes pp-shimmer {
  0%   { background-position: -400px 0; }
  100% { background-position: 400px 0; }
}
.pp-shimmer {
  background-image: linear-gradient(
    90deg,
    rgba(226, 232, 240, 0.7) 0%,
    rgba(248, 250, 252, 1) 40%,
    rgba(226, 232, 240, 0.7) 80%
  );
  background-size: 800px 100%;
  animation: pp-shimmer 1.4s linear infinite;
}

@keyframes pp-live-dot {
  0%   { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.55); }
  100% { box-shadow: 0 0 0 8px rgba(16, 185, 129, 0); }
}
.pp-live-dot {
  animation: pp-live-dot 1.6s ease-out infinite;
}

/* Paper-grain background for the scrolling content area */
.pp-paper-bg {
  background-color: #f5f6fa;
  background-image:
    radial-gradient(rgba(100, 116, 139, 0.16) 1px, transparent 1px),
    radial-gradient(1200px 400px at 80% -10%, rgba(59, 130, 246, 0.08), transparent 60%),
    radial-gradient(900px 400px at -10% 0%, rgba(245, 158, 11, 0.07), transparent 60%);
  background-size: 22px 22px, 100% 100%, 100% 100%;
}

/* Hide the scrollbar on the horizontally scrolling filter strip */
.pp-no-scrollbar {
  scrollbar-width: none;
}
.pp-no-scrollbar::-webkit-scrollbar {
  display: none;
}

/* ---------- Respect reduced motion ---------- */
@media (prefers-reduced-motion: reduce) {
  .pp-truck-drive,
  .pp-truck-bounce,
  .pp-wheel,
  .pp-road-dash,
  .pp-route-dash,
  .pp-sheet-fly,
  .pp-sheet-drift,
  .pp-pulse-ring,
  .pp-pin-hop,
  .pp-window-on,
  .pp-shimmer,
  .pp-live-dot {
    animation: none !important;
  }
  .pp-truck-drive { transform: translateX(240px); }
  .pp-reveal { animation: none; }
  .pp-plane { display: none; }
}

`;

/* ------------------------------------------------------------------ */
/* Paper shipping hero (animated SVG scene)                            */
/* ------------------------------------------------------------------ */

const MOVING = ['DISPATCHED', 'IN_TRANSIT', 'OUT_FOR_DELIVERY'];
const ATTENTION = ['DELAYED', 'LOST'];

/**
 * Hero banner with a looping "paper shipping" scene:
 *  - a flatbed truck carrying reams of paper drives from the warehouse to the office
 *  - loose sheets flutter off the load
 *  - a paper plane follows the route arc overhead
 *  - live counters are read from the shipments you pass in
 *
 * Pure SVG + CSS, no animation library needed.
 */
function PaperShipHero({ shipments }) {
  const stats = useMemo(() => {
    const list = Array.isArray(shipments) ? shipments : [];
    const st = (s) => String(s?.status ?? '').toUpperCase();
    const total = list.length;
    const delivered = list.filter((s) => st(s) === 'DELIVERED').length;
    const moving = list.filter((s) => MOVING.includes(st(s))).length;
    const attention = list.filter((s) => ATTENTION.includes(st(s))).length;
    const pct = total ? Math.round((delivered / total) * 100) : 0;
    return { total, delivered, moving, attention, pct };
  }, [shipments]);

  return (
    <section className="relative overflow-hidden rounded-3xl border border-slate-800/70 bg-slate-950 shadow-xl shadow-slate-900/10">
      {/* ambient glows + dot grid */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute -left-24 -top-28 h-72 w-72 rounded-full bg-blue-600/30 blur-3xl" />
        <div className="absolute -bottom-32 right-0 h-72 w-72 rounded-full bg-amber-500/20 blur-3xl" />
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage: 'radial-gradient(#ffffff 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        />
      </div>

      <div className="relative grid items-center lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
        {/* ---------- Copy + live stats ---------- */}
        <div className="p-5 sm:p-7 lg:p-8">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-300">
            <span className="pp-live-dot h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Live network · Dunder Mifflin
          </span>

          <h2 className="mt-4 text-2xl font-bold leading-tight tracking-tight text-white sm:text-3xl">
            Every ream, tracked from{' '}
            <span className="bg-gradient-to-r from-amber-300 via-orange-400 to-rose-400 bg-clip-text text-transparent">
              dock to desk.
            </span>
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-400">
            Real-time status for every shipment, from the moment a picker packs it to the
            second it lands on the customer&apos;s desk.
          </p>

          <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
            <HeroStat icon={Truck} label="In transit" value={stats.moving} tone="blue" />
            <HeroStat icon={CheckCheck} label="Delivered" value={stats.delivered} tone="emerald" />
            <HeroStat icon={AlertTriangle} label="Attention" value={stats.attention} tone="amber" />
          </div>

          <div className="mt-4">
            <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-slate-400">
              <span>Delivery completion</span>
              <span className="tabular-nums text-slate-300">
                {stats.delivered}/{stats.total} · {stats.pct}%
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-300 transition-all duration-700"
                style={{ width: `${stats.pct}%` }}
              />
            </div>
          </div>
        </div>

        {/* ---------- Animated paper shipping scene ---------- */}
        <div className="relative aspect-[600/330] w-full self-end">
          <svg
            viewBox="0 0 600 330"
            className="absolute inset-0 h-full w-full"
            role="img"
            aria-label="Animated illustration: a truck carries reams of paper from the warehouse to the office while a paper plane flies overhead"
          >
            <defs>
              {/* one ream of paper: white block, amber wrapper band */}
              <g id="pp-ream">
                <rect width="18" height="10" rx="1.5" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="0.8" />
                <rect x="6" width="6" height="10" fill="#f59e0b" />
                <line x1="1.5" y1="2.2" x2="16.5" y2="2.2" stroke="#e2e8f0" strokeWidth="0.6" />
              </g>
              <linearGradient id="pp-road-grad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#1e293b" />
                <stop offset="1" stopColor="#0f172a" />
              </linearGradient>
            </defs>

            {/* night sky: moon + twinkling stars */}
            <circle cx="410" cy="52" r="38" fill="#fde68a" opacity="0.07" />
            <circle cx="410" cy="52" r="13" fill="#fef9c3" opacity="0.92" />
            {[
              [40, 30, 1.2], [96, 74, 0.9], [150, 22, 1.1], [214, 60, 0.8], [262, 18, 1.3],
              [318, 70, 0.9], [356, 28, 1.1], [468, 20, 0.9], [506, 66, 1.2], [560, 34, 1],
              [580, 92, 0.8], [30, 108, 0.9], [190, 104, 0.8], [540, 118, 0.9],
            ].map(([x, y, r], i) => (
              <circle
                key={i}
                className="pp-window-on"
                cx={x}
                cy={y}
                r={r}
                fill="#ffffff"
                style={{ animationDelay: `${(i % 7) * 0.5}s`, animationDuration: `${3 + (i % 4)}s` }}
              />
            ))}

            {/* drifting background sheets */}
            {[
              { x: 70, y: 60, r: -18, d: 9, o: 0.12 },
              { x: 150, y: 120, r: 22, d: 11, o: 0.09 },
              { x: 250, y: 46, r: 8, d: 13, o: 0.14 },
              { x: 340, y: 110, r: -30, d: 10, o: 0.1 },
              { x: 470, y: 96, r: 15, d: 12, o: 0.13 },
              { x: 530, y: 150, r: -10, d: 9.5, o: 0.1 },
            ].map((s, i) => (
              <g key={i} transform={`translate(${s.x} ${s.y}) rotate(${s.r})`}>
                <rect
                  className="pp-sheet-drift"
                  width="14"
                  height="18"
                  rx="1.5"
                  fill="#ffffff"
                  opacity={s.o}
                  style={{ animationDuration: `${s.d}s`, animationDelay: `-${i * 1.7}s` }}
                />
              </g>
            ))}

            {/* ground-level scene, shifted down to leave room for the sky */}
            <g transform="translate(0 100)">

            {/* flight route arc */}
            <path
              className="pp-route-dash"
              d="M59 100 C170 0 430 0 544 70"
              fill="none"
              stroke="#ffffff"
              strokeOpacity="0.3"
              strokeWidth="1.4"
              strokeDasharray="4 8"
              strokeLinecap="round"
            />

            {/* ---------- Warehouse ---------- */}
            <g>
              <polygon points="16,128 59,102 102,128" fill="#334155" />
              <rect x="22" y="128" width="74" height="48" fill="#1e293b" stroke="#334155" />
              <rect x="46" y="146" width="26" height="30" fill="#0f172a" />
              {[152, 158, 164, 170].map((y) => (
                <line key={y} x1="46" y1={y} x2="72" y2={y} stroke="#334155" strokeWidth="1" />
              ))}
              <use href="#pp-ream" x="75" y="166" />
              <use href="#pp-ream" x="75" y="156" />
              <circle className="pp-pulse-ring" cx="59" cy="112" r="6" fill="none" stroke="#f59e0b" strokeWidth="1.5" />
              <circle cx="59" cy="112" r="3" fill="#f59e0b" />
            </g>

            {/* ---------- Office / destination ---------- */}
            <g>
              <rect x="506" y="102" width="76" height="6" rx="1" fill="#334155" />
              <rect x="510" y="108" width="68" height="68" fill="#1e293b" stroke="#334155" />
              {[0, 1, 2].flatMap((c) =>
                [0, 1].map((r) => (
                  <rect
                    key={`${c}-${r}`}
                    className="pp-window-on"
                    x={518 + c * 19}
                    y={118 + r * 17}
                    width="11"
                    height="9"
                    rx="1"
                    fill="#fbbf24"
                    style={{ animationDelay: `${(c * 2 + r) * 0.45}s` }}
                  />
                ))
              )}
              <rect x="535" y="154" width="14" height="22" fill="#0f172a" />
              <circle className="pp-pulse-ring" cx="544" cy="96" r="6" fill="none" stroke="#10b981" strokeWidth="1.5" />
              <g transform="translate(544 96)">
                <g className="pp-pin-hop">
                  <path
                    d="M0 0 C-8 -9 -10 -14 -10 -18 A10 10 0 1 1 10 -18 C10 -14 8 -9 0 0 Z"
                    fill="#10b981"
                  />
                  <circle cy="-18" r="4" fill="#ecfdf5" />
                </g>
              </g>
            </g>

            {/* ---------- Road ---------- */}
            <rect x="0" y="176" width="600" height="30" fill="url(#pp-road-grad)" />
            <line x1="0" y1="176.5" x2="600" y2="176.5" stroke="#475569" strokeWidth="1" />
            <line
              className="pp-road-dash"
              x1="0"
              y1="192"
              x2="600"
              y2="192"
              stroke="#64748b"
              strokeWidth="2"
              strokeDasharray="14 12"
            />

            {/* ---------- Truck carrying paper ---------- */}
            <g transform="translate(0 186)">
              <g className="pp-truck-drive">
                <g className="pp-truck-bounce">
                  {/* chassis + flatbed */}
                  <rect x="0" y="-15" width="92" height="7" rx="2" fill="#334155" />
                  <rect x="0" y="-20" width="66" height="5" rx="1" fill="#475569" />

                  {/* cab */}
                  <path d="M66 -15 V-38 H82 L92 -27 V-15 Z" fill="#3b82f6" />
                  <path d="M70 -34 H80 L87 -27 H70 Z" fill="#bae6fd" />
                  <circle cx="90.5" cy="-20" r="2" fill="#fde68a" />

                  {/* reams: 3 + 2 + 1 pyramid */}
                  <use href="#pp-ream" x="3" y="-30" />
                  <use href="#pp-ream" x="23" y="-30" />
                  <use href="#pp-ream" x="43" y="-30" />
                  <use href="#pp-ream" x="13" y="-40" />
                  <use href="#pp-ream" x="33" y="-40" />
                  <use href="#pp-ream" x="23" y="-50" />

                  {/* sheets fluttering off the load */}
                  {[
                    { x: 8, y: -52, d: 0 },
                    { x: 30, y: -44, d: 0.6 },
                    { x: 50, y: -36, d: 1.2 },
                    { x: 20, y: -58, d: 1.8 },
                    { x: 40, y: -50, d: 2.3 },
                  ].map((s, i) => (
                    <rect
                      key={i}
                      className="pp-sheet-fly"
                      x={s.x}
                      y={s.y}
                      width="7"
                      height="9"
                      rx="1"
                      fill="#ffffff"
                      style={{ animationDelay: `${s.d}s` }}
                    />
                  ))}

                  {/* wheels */}
                  {[14, 44, 78].map((cx) => (
                    <g key={cx} className="pp-wheel">
                      <circle cx={cx} cy="-7" r="7" fill="#0f172a" stroke="#94a3b8" strokeWidth="2" />
                      <line x1={cx - 4} y1="-7" x2={cx + 4} y2="-7" stroke="#94a3b8" strokeWidth="1.5" />
                      <line x1={cx} y1="-11" x2={cx} y2="-3" stroke="#94a3b8" strokeWidth="1.5" />
                    </g>
                  ))}
                </g>
              </g>
            </g>

            {/* ---------- Paper plane following the route ---------- */}
            <g className="pp-plane">
              <g>
                <polygon points="10,0 -10,-7 -5,0 -10,7" fill="#ffffff" />
                <polygon points="10,0 -5,0 -10,7" fill="#cbd5e1" />
                <animateMotion
                  dur="6s"
                  repeatCount="indefinite"
                  rotate="auto"
                  path="M59 100 C170 0 430 0 544 70"
                  calcMode="spline"
                  keyTimes="0;1"
                  keySplines="0.45 0 0.55 1"
                />
              </g>
            </g>

            {/* station labels */}
            <g fontSize="9" fontWeight="600" letterSpacing="1.6" fill="#94a3b8" textAnchor="middle">
              <text x="59" y="222">WAREHOUSE</text>
              <text x="544" y="222">DELIVERED</text>
            </g>
            </g>
          </svg>
        </div>
      </div>
    </section>
  );
}

const TONES = {
  blue: 'text-blue-300 bg-blue-500/15 ring-blue-400/20',
  emerald: 'text-emerald-300 bg-emerald-500/15 ring-emerald-400/20',
  amber: 'text-amber-300 bg-amber-500/15 ring-amber-400/20',
};

function HeroStat({ icon: Icon, label, value, tone }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2.5 backdrop-blur">
      <div className="flex items-center gap-2">
        <span className={`flex h-6 w-6 items-center justify-center rounded-lg ring-1 ${TONES[tone]}`}>
          <Icon size={13} />
        </span>
        <span className="text-xl font-bold tabular-nums text-white">{value}</span>
      </div>
      <p className="mt-1 text-[11px] font-medium text-slate-400">{label}</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Small presentational helpers                                        */
/* ------------------------------------------------------------------ */

function Reveal({ delay = 0, children }) {
  return (
    <div className="pp-reveal" style={{ animationDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

function SectionTitle({ icon: Icon, title, hint, live }) {
  return (
    <div className="mb-3 flex items-center gap-2.5 px-1">
      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900 text-white shadow-sm">
        <Icon size={14} />
      </span>
      <h2 className="text-sm font-semibold tracking-tight text-slate-800">{title}</h2>
      {hint && <span className="text-xs text-slate-400">{hint}</span>}
      {live && (
        <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-100">
          <span className="pp-live-dot h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Live
        </span>
      )}
    </div>
  );
}

function FilterBar({ value, onChange, counts }) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white/80 p-1.5 shadow-sm backdrop-blur">
      <div className="pp-no-scrollbar flex items-center gap-1.5 overflow-x-auto sm:flex-wrap sm:overflow-visible">
        <span className="hidden shrink-0 items-center gap-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 md:flex">
          <SlidersHorizontal size={12} /> Status
        </span>
        {STATUS_OPTIONS.map((s) => {
          const active = value === s;
          return (
            <button
              key={s}
              onClick={() => onChange(s)}
              className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-medium transition-all ${
                active
                  ? 'bg-slate-900 text-white shadow-md shadow-slate-900/20'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {s !== 'ALL' && <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[s]}`} />}
              {prettyStatus(s)}
              <span
                className={`rounded-full px-1.5 text-[10px] font-semibold tabular-nums ${
                  active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                }`}
              >
                {counts[s] ?? 0}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function TableSkeleton({ rows = 5 }) {
  return (
    <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
      {[...Array(rows)].map((_, i) => (
        <div key={i} className="pp-shimmer h-11 rounded-xl" style={{ animationDelay: `${i * 90}ms` }} />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Dispatched shipments: "Map" button + popup map                      */
/* ------------------------------------------------------------------ */

const pick = (obj, keys) => {
  for (const k of keys) {
    const v = k.split('.').reduce((a, p) => (a == null ? a : a[p]), obj);
    if (v !== undefined && v !== null && v !== '') return v;
  }
  return undefined;
};

const asText = (v) =>
  v == null ? '' : typeof v === 'string' ? v : v.name || v.address || v.city || '';

const shipmentId = (s) => String(pick(s, ['id', 'shipmentId', 'trackingId', '_id']) ?? '—');
const shipmentFrom = (s) => asText(pick(s, ['origin', 'from', 'source', 'pickupAddress'])) || 'Warehouse';
const shipmentTo = (s) => asText(pick(s, ['destination', 'to', 'deliveryAddress', 'address'])) || 'Customer';

// Looks for GPS coordinates in the shapes shipments commonly use.
function getCoords(s) {
  const lat = Number(pick(s, [
    'currentLocation.lat', 'currentLocation.latitude', 'location.lat', 'location.latitude',
    'lastLocation.lat', 'lastLocation.latitude', 'lat', 'latitude',
  ]));
  const lng = Number(pick(s, [
    'currentLocation.lng', 'currentLocation.lon', 'currentLocation.longitude',
    'location.lng', 'location.lon', 'location.longitude',
    'lastLocation.lng', 'lastLocation.longitude', 'lng', 'lon', 'longitude',
  ]));
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) return null;
  return { lat, lng };
}

const clip = (t, n = 20) => (t.length > n ? `${t.slice(0, n - 1)}…` : t);

function RouteMapDemo({ from, to }) {
  const route = 'M70 240 C160 120 260 280 340 170 S500 70 530 90';
  return (
    <svg viewBox="0 0 600 320" className="h-full w-full" preserveAspectRatio="xMidYMid slice" role="img"
      aria-label="Demo route map showing a dispatched shipment travelling to its destination">
      <defs>
        <pattern id="pp-map-grid" width="30" height="30" patternUnits="userSpaceOnUse">
          <path d="M30 0H0V30" fill="none" stroke="#e2e8f0" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="600" height="320" fill="#eef2f7" />
      <rect width="600" height="320" fill="url(#pp-map-grid)" />
      <rect x="40" y="36" width="120" height="64" rx="10" fill="#dcfce7" />
      <rect x="470" y="210" width="100" height="70" rx="10" fill="#dcfce7" />
      <path d="M360 250 q70 -34 170 8 v62 h-170z" fill="#dbeafe" />
      <path d="M0 200 C120 180 220 260 340 200 S520 140 600 150" stroke="#ffffff" strokeWidth="14" fill="none" />
      <path d="M120 0 C140 100 120 200 180 320" stroke="#ffffff" strokeWidth="10" fill="none" />
      <path d="M430 0 C410 90 470 190 450 320" stroke="#ffffff" strokeWidth="10" fill="none" />

      <path d={route} stroke="#4f46e5" strokeOpacity="0.22" strokeWidth="9" fill="none" strokeLinecap="round" />
      <path className="pp-route-dash" d={route} stroke="#4f46e5" strokeWidth="3" strokeDasharray="4 8"
        fill="none" strokeLinecap="round" />

      {/* origin */}
      <circle className="pp-pulse-ring" cx="70" cy="240" r="9" fill="none" stroke="#f59e0b" strokeWidth="2" />
      <circle cx="70" cy="240" r="7" fill="#f59e0b" stroke="#fff" strokeWidth="3" />
      <rect x="10" y="254" width="120" height="20" rx="10" fill="#0f172a" />
      <text x="70" y="268" textAnchor="middle" fontSize="10" fontWeight="600" fill="#fff">{clip(from)}</text>

      {/* destination */}
      <circle className="pp-pulse-ring" cx="530" cy="90" r="9" fill="none" stroke="#10b981" strokeWidth="2" />
      <circle cx="530" cy="90" r="7" fill="#10b981" stroke="#fff" strokeWidth="3" />
      <rect x="470" y="104" width="120" height="20" rx="10" fill="#0f172a" />
      <text x="530" y="118" textAnchor="middle" fontSize="10" fontWeight="600" fill="#fff">{clip(to)}</text>

      {/* moving shipment */}
      <g>
        <circle r="14" fill="#4f46e5" opacity="0.2" />
        <circle r="8" fill="#4f46e5" stroke="#fff" strokeWidth="3" />
        <animateMotion dur="8s" repeatCount="indefinite" path={route} rotate="auto" />
      </g>
    </svg>
  );
}

function MapModal({ shipment, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const coords = getCoords(shipment);
  const d = 0.02;
  const osmSrc = coords
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${coords.lng - d}%2C${coords.lat - d}%2C${coords.lng + d}%2C${coords.lat + d}&layer=mapnik&marker=${coords.lat}%2C${coords.lng}`
    : null;

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={onClose} role="dialog" aria-modal="true">
      <div className="pp-reveal w-full max-w-3xl overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-blue-600 text-white shadow-md shadow-indigo-600/25">
            <MapPin size={16} />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-slate-900 px-1.5 py-0.5 font-mono text-xs font-semibold text-white">
                {shipmentId(shipment)}
              </span>
              <StatusBadge status="DISPATCHED" />
            </div>
            <p className="mt-1 truncate text-xs text-slate-500">
              {shipmentFrom(shipment)} <span className="text-slate-300">→</span> {shipmentTo(shipment)}
            </p>
          </div>
          <button onClick={onClose} aria-label="Close map"
            className="ml-auto flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700">
            <X size={16} />
          </button>
        </div>

        <div className="relative h-[320px] bg-slate-100 sm:h-[420px]">
          {osmSrc ? (
            <iframe title={`Live location of shipment ${shipmentId(shipment)}`} src={osmSrc}
              className="h-full w-full border-0" loading="lazy" />
          ) : (
            <RouteMapDemo from={shipmentFrom(shipment)} to={shipmentTo(shipment)} />
          )}
          <span className={`absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold shadow-sm ring-1 ${
            osmSrc ? 'bg-emerald-50 text-emerald-700 ring-emerald-100' : 'bg-amber-50 text-amber-700 ring-amber-100'
          }`}>
            <span className={`h-1.5 w-1.5 rounded-full ${osmSrc ? 'pp-live-dot bg-emerald-500' : 'bg-amber-500'}`} />
            {osmSrc ? 'Live location' : 'Demo route · GPS not available yet'}
          </span>
        </div>
      </div>
    </div>
  );
}

function DispatchedPanel({ list, onMap }) {
  const shown = list.slice(0, 6);
  return (
    <section>
      <SectionTitle icon={Truck} title="Dispatched · on the road" hint={`${list.length} shipment${list.length === 1 ? '' : 's'}`} live />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {shown.map((s) => (
          <div key={shipmentId(s)}
            className="group flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
              <Truck size={18} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-mono text-xs font-semibold text-slate-800">{shipmentId(s)}</p>
              <p className="mt-0.5 truncate text-xs text-slate-500">
                {shipmentFrom(s)} <span className="text-slate-300">→</span> {shipmentTo(s)}
              </p>
            </div>
            <button onClick={() => onMap(s)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-3 py-1.5 text-xs font-semibold text-white shadow-md shadow-indigo-600/20 transition hover:from-indigo-700 hover:to-blue-700">
              <MapPin size={12} /> Map
            </button>
          </div>
        ))}
      </div>
      {list.length > shown.length && (
        <p className="mt-2 px-1 text-xs text-slate-400">
          Showing {shown.length} of {list.length} · pick the “Dispatched” filter below to see them all
        </p>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* QR labels: select shipments -> download one PDF of their QR codes   */
/* (needs:  npm i qrcode jspdf)                                        */
/* ------------------------------------------------------------------ */

// What gets encoded in each QR. Uses the shipment's own QR field if it has one,
// otherwise its ID. Change this one function if your scanner expects another format.
const qrPayload = (s) => {
  const own = pick(s, ['qrCode', 'qrData', 'qrValue']);
  return typeof own === 'string' && own ? own : shipmentId(s);
};

// A4, 2 columns x 3 rows = 6 labels per page
async function buildQrPdf(list) {
  const [qrMod, pdfMod] = await Promise.all([import('qrcode'), import('jspdf')]);
  const QRCode = qrMod.default ?? qrMod;
  const JsPDF = pdfMod.jsPDF ?? pdfMod.default;

  const images = await Promise.all(
    list.map((s) => QRCode.toDataURL(qrPayload(s), { margin: 1, width: 480, errorCorrectionLevel: 'M' }))
  );

  const doc = new JsPDF({ unit: 'mm', format: 'a4' });
  const W = 92, H = 90, GX = 6, GY = 5, M = 10, QR = 60;

  list.forEach((s, i) => {
    const slot = i % 6;
    if (i > 0 && slot === 0) doc.addPage();
    const x = M + (slot % 2) * (W + GX);
    const y = M + Math.floor(slot / 2) * (H + GY);
    const cx = x + W / 2;
    const id = shipmentId(s);

    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.3);
    doc.setLineDashPattern([1.5, 1.5], 0);
    doc.roundedRect(x, y, W, H, 3, 3);
    doc.setLineDashPattern([], 0);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text('PAPERTRACK  ·  DUNDER MIFFLIN', cx, y + 6, { align: 'center' });

    doc.addImage(images[i], 'PNG', cx - QR / 2, y + 9, QR, QR);

    doc.setFont('courier', 'bold');
    doc.setFontSize(id.length > 18 ? 10 : 13);
    doc.setTextColor(15, 23, 42);
    doc.text(id, cx, y + 9 + QR + 8, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`${clip(shipmentFrom(s), 22)}  >  ${clip(shipmentTo(s), 22)}`, cx, y + H - 4, { align: 'center' });
  });

  return doc;
}

async function downloadQrPdf(list) {
  const doc = await buildQrPdf(list);
  doc.save(`PaperTrack-QR-Labels-${list.length}.pdf`);
}

function QrDownloadPanel({ visible, all, selected, setSelected, defaultOpen }) {
  const [open, setOpen] = useState(defaultOpen);
  const [busy, setBusy] = useState(false);

  const visibleIds = visible.map(shipmentId);
  const visibleSel = visibleIds.filter((id) => selected.has(id)).length;
  const allVisible = visibleIds.length > 0 && visibleSel === visibleIds.length;
  const totalSel = all.filter((s) => selected.has(shipmentId(s))).length;

  const toggle = (id) =>
    setSelected((prev) => {
      const n = new Set(prev);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });

  const toggleAll = () =>
    setSelected((prev) => {
      const n = new Set(prev);
      visibleIds.forEach((id) => (allVisible ? n.delete(id) : n.add(id)));
      return n;
    });

  const handleDownload = async () => {
    const chosen = all.filter((s) => selected.has(shipmentId(s)));
    if (!chosen.length) return;
    setBusy(true);
    const t = toast.loading(`Creating PDF for ${chosen.length} QR code${chosen.length === 1 ? '' : 's'}…`);
    try {
      await downloadQrPdf(chosen);
      toast.success('QR PDF downloaded', { id: t });
    } catch (err) {
      console.error(err);
      toast.error('Could not create the PDF (is "qrcode" and "jspdf" installed?)', { id: t });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
      <div className="flex flex-wrap items-center gap-3 px-4 py-3">
        <button onClick={() => setOpen((o) => !o)} className="flex items-center gap-2.5 text-left">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/20">
            <QrCode size={15} />
          </span>
          <span>
            <span className="block text-sm font-semibold text-slate-800">QR labels</span>
            <span className="block text-[11px] text-slate-400">Select shipments, then download their QR codes as one PDF</span>
          </span>
          <ChevronDown size={16} className={`text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>

        <div className="ml-auto flex items-center gap-2">
          {totalSel > 0 && (
            <button onClick={() => setSelected(new Set())} className="text-xs font-medium text-slate-400 hover:text-slate-600">
              Clear
            </button>
          )}
          <button
            onClick={handleDownload}
            disabled={totalSel === 0 || busy}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:from-blue-700 hover:to-indigo-700 disabled:cursor-not-allowed disabled:from-slate-300 disabled:to-slate-300 disabled:shadow-none"
          >
            {busy ? <RefreshCw size={13} className="animate-spin" /> : <Download size={13} />}
            Download PDF{totalSel > 0 ? ` (${totalSel})` : ''}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-slate-100">
          <label className="flex cursor-pointer items-center gap-3 bg-slate-50/70 px-4 py-2.5 text-xs font-semibold text-slate-600">
            <input
              type="checkbox"
              className="h-4 w-4 cursor-pointer accent-indigo-600"
              checked={allVisible}
              ref={(el) => { if (el) el.indeterminate = visibleSel > 0 && !allVisible; }}
              onChange={toggleAll}
            />
            Select all ({visibleIds.length})
            <span className="ml-auto font-medium text-slate-400">{totalSel} selected</span>
          </label>

          <div className="max-h-80 divide-y divide-slate-50 overflow-y-auto">
            {visible.length === 0 && (
              <p className="px-4 py-8 text-center text-xs text-slate-400">No shipments match the current filter.</p>
            )}
            {visible.map((s) => {
              const id = shipmentId(s);
              const on = selected.has(id);
              return (
                <label key={id}
                  className={`flex cursor-pointer items-center gap-3 px-4 py-2.5 transition ${on ? 'bg-indigo-50/60' : 'hover:bg-slate-50'}`}>
                  <input type="checkbox" className="h-4 w-4 cursor-pointer accent-indigo-600" checked={on} onChange={() => toggle(id)} />
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                    <QrCode size={14} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-mono text-xs font-semibold text-slate-800">{id}</span>
                    <span className="block truncate text-[11px] text-slate-400">
                      {shipmentFrom(s)} <span className="text-slate-300">→</span> {shipmentTo(s)}
                    </span>
                  </span>
                  {s.status && <StatusBadge status={s.status} />}
                </label>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function Dashboard() {
  useShipmentStream();
  const navigate = useNavigate();

  const [shipments, setShipments] = useAtom(shipmentsAtom);
  const [filter, setFilter]       = useAtom(shipmentFilterAtom);
  const feed      = useAtomValue(activityFeedAtom);
  const activeTab = useAtomValue(activeSidebarTabAtom);
  const setQRConfig = useSetAtom(qrScanConfigAtom);

  const [loading,   setLoading]   = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [mapShipment, setMapShipment] = useState(null);
  const [selectedIds, setSelectedIds] = useState(() => new Set());

  const searchRef = useRef(null);

  useEffect(() => {
    setLoading(true);
    api.getShipments()
      .then((res) => { setShipments(res.data); setLoadError(null); })
      .catch((err) => { setLoadError(err.message || 'Failed to load shipments'); toast.error('Could not load shipments'); })
      .finally(() => setLoading(false));
  }, []);

  // Press "/" anywhere to jump to the search box
  useEffect(() => {
    const onKey = (e) => {
      const tag = e.target?.tagName;
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA' && !e.target?.isContentEditable) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleRetry = () => {
    setLoading(true); setLoadError(null);
    api.getShipments()
      .then((res) => { setShipments(res.data); })
      .catch((err) => { setLoadError(err.message); toast.error('Retry failed'); })
      .finally(() => setLoading(false));
  };

  const counts = useMemo(() => {
    const list = Array.isArray(shipments) ? shipments : [];
    const c = { ALL: list.length };
    list.forEach((s) => {
      const k = String(s?.status ?? '').toUpperCase();
      c[k] = (c[k] || 0) + 1;
    });
    return c;
  }, [shipments]);

  // Shipments matching the current status / search filter (used by the QR labels list)
  const visibleShipments = useMemo(() => {
    const list = Array.isArray(shipments) ? shipments : [];
    const q = String(filter?.query ?? '').trim().toLowerCase();
    return list.filter((s) => {
      if (filter?.status && filter.status !== 'ALL' && String(s?.status ?? '').toUpperCase() !== filter.status) return false;
      if (!q) return true;
      return `${shipmentId(s)} ${shipmentFrom(s)} ${shipmentTo(s)} ${s?.status ?? ''}`.toLowerCase().includes(q);
    });
  }, [shipments, filter]);

  const renderQrPanel = (defaultOpen) =>
    !loading && !loadError && counts.ALL > 0 ? (
      <QrDownloadPanel
        visible={visibleShipments}
        all={Array.isArray(shipments) ? shipments : []}
        selected={selectedIds}
        setSelected={setSelectedIds}
        defaultOpen={defaultOpen}
      />
    ) : null;

  const dispatched = useMemo(
    () => (Array.isArray(shipments) ? shipments : []).filter((s) => String(s?.status ?? '').toUpperCase() === 'DISPATCHED'),
    [shipments]
  );

  const setStatusFilter = (status) => setFilter((p) => ({ ...p, status }));

  const openDashboardScanner = () => {
    setQRConfig({
      shipment: null,
      role: 'verify',
      label: 'Dashboard',
      expectedStatus: null,
      nextStatus: null,
      onSuccess: () => {},
    });
  };

  const meta = TAB_META[activeTab] ?? TAB_META.overview;
  const HeaderIcon = meta.icon;

  const errorCard = loadError && (
    <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-gradient-to-br from-rose-50 to-white p-4 shadow-sm">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
        <AlertTriangle size={16} />
      </span>
      <div className="flex-1">
        <p className="text-sm font-semibold text-rose-700">Could not load shipments</p>
        <p className="mt-0.5 text-xs text-rose-600/90">{loadError}</p>
      </div>
      <Button variant="outline" onClick={handleRetry} className="shrink-0 gap-2 rounded-xl border-rose-200 bg-white text-xs text-rose-700 hover:bg-rose-50">
        <RefreshCw size={12} /> Retry
      </Button>
    </div>
  );

  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
      <style>{MOTION_CSS}</style>

      {/* ------------------------------ Header ------------------------------ */}
      <header className="relative z-10 shrink-0 border-b border-slate-200/80 bg-white/80 px-4 py-3 backdrop-blur-xl md:px-6 md:py-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-600/25">
                <HeaderIcon size={18} />
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Path 04 · Dunder Mifflin Supply Chain
                </p>
                <h1 className="text-base font-bold tracking-tight text-slate-900 md:text-lg">
                  {meta.title}
                </h1>
              </div>
            </div>
            <div className="lg:hidden">
              <ConnectionBadge />
            </div>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
            <div className="relative w-full sm:w-64">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                ref={searchRef}
                value={filter.query}
                onChange={(e) => setFilter((p) => ({ ...p, query: e.target.value }))}
                placeholder="Search shipments…"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/80 py-2 pl-9 pr-8 text-sm outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
              />
              <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded-md border border-slate-200 bg-white px-1.5 text-[10px] font-medium text-slate-400 sm:block">
                /
              </kbd>
            </div>

            <div className="hidden lg:block">
              <ConnectionBadge />
            </div>

            <Button
              onClick={openDashboardScanner}
              variant="outline"
              size="sm"
              className="shrink-0 gap-1.5 rounded-xl border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50"
            >
              <QrCode size={14} className="text-blue-600" /> Scan QR
            </Button>

            <Button
              onClick={() => navigate('/picker')}
              variant="outline"
              size="sm"
              className="hidden shrink-0 gap-1.5 rounded-xl border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50 md:inline-flex"
            >
              <ScanLine size={14} className="text-cyan-600" /> Picker
            </Button>

            <Button
              onClick={() => navigate('/delivery')}
              variant="outline"
              size="sm"
              className="hidden shrink-0 gap-1.5 rounded-xl border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50 md:inline-flex"
            >
              <PackageCheck size={14} className="text-indigo-600" /> Delivery
            </Button>

            <Button
              onClick={() => setShowCreate(true)}
              size="sm"
              className="ml-auto shrink-0 gap-1.5 rounded-xl border-0 bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-600/25 transition hover:from-blue-700 hover:to-indigo-700 sm:ml-0"
            >
              <Plus size={14} /> Add Shipment
            </Button>
          </div>
        </div>
      </header>

      {/* ------------------------------ Content ------------------------------ */}
      <div className="pp-paper-bg flex-1 overflow-y-auto px-4 py-4 md:px-6 md:py-6">
        <div className="mx-auto w-full max-w-[1400px] space-y-5 md:space-y-6">

          {/* OVERVIEW */}
          {activeTab === 'overview' && (
            <>
              <Reveal>
                <PaperShipHero shipments={shipments} />
              </Reveal>

              <Reveal delay={90}>
                <SummaryCards />
              </Reveal>

              {dispatched.length > 0 && (
                <Reveal delay={130}>
                  <DispatchedPanel list={dispatched} onMap={setMapShipment} />
                </Reveal>
              )}

              <Reveal delay={160}>
                <section>
                  <SectionTitle icon={MapIcon} title="Live route map" hint="Shipments on the move" live />
                  <ShipmentMap />
                </section>
              </Reveal>

              <Reveal delay={230}>
                <section className="space-y-3">
                  <SectionTitle icon={Truck} title="Shipments" hint={`${counts.ALL} total`} />
                  <FilterBar value={filter.status} onChange={setStatusFilter} counts={counts} />
                  {errorCard}
                  {loading && !loadError && <TableSkeleton rows={5} />}
                  {!loading && !loadError && <ShipmentTable />}
                  {renderQrPanel(false)}
                </section>
              </Reveal>

              {!loading && (
                <Reveal delay={300}>
                  <ActivityFeed />
                </Reveal>
              )}
            </>
          )}

          {/* SHIPMENTS */}
          {activeTab === 'shipments' && (
            <>
              <Reveal>
                <SummaryCards />
              </Reveal>
              {dispatched.length > 0 && (
                <Reveal delay={60}>
                  <DispatchedPanel list={dispatched} onMap={setMapShipment} />
                </Reveal>
              )}
              <Reveal delay={90}>
                <section className="space-y-3">
                  <SectionTitle icon={Truck} title="Shipments" hint={`${counts.ALL} total`} />
                  <FilterBar value={filter.status} onChange={setStatusFilter} counts={counts} />
                  {loading ? <TableSkeleton rows={6} /> : <ShipmentTable />}
                  {renderQrPanel(true)}
                </section>
              </Reveal>
            </>
          )}

          {/* ACTIVITY */}
          {activeTab === 'activity' && (
            <Reveal>
              <div className="max-w-3xl overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-800">All Status Changes</h3>
                    <p className="mt-0.5 text-xs text-slate-400">Most recent first · updates in real time</p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-100">
                    <span className="pp-live-dot h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Live
                  </span>
                </div>

                {feed.length === 0 ? (
                  <div className="flex flex-col items-center gap-2 py-16 text-center">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                      <Activity size={20} />
                    </span>
                    <p className="text-sm font-medium text-slate-500">No activity yet</p>
                    <p className="text-xs text-slate-400">Status changes will appear here as they happen.</p>
                  </div>
                ) : (
                  <ol className="relative space-y-5 px-5 py-5 before:absolute before:bottom-8 before:left-[26px] before:top-8 before:w-px before:bg-slate-200">
                    {feed.map((event) => (
                      <li key={event.id} className="relative pl-8">
                        <span
                          className={`absolute left-0 top-1.5 h-3 w-3 rounded-full ring-4 ring-white ${
                            STATUS_DOT[String(event.newStatus).toUpperCase()] || 'bg-slate-400'
                          }`}
                        />
                        <div className="rounded-2xl border border-slate-100 bg-slate-50/60 px-4 py-3 transition hover:border-slate-200 hover:bg-white hover:shadow-sm">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-md bg-slate-900 px-1.5 py-0.5 font-mono text-xs font-semibold text-white">
                              {event.shipmentId}
                            </span>
                            {event.previousStatus && (
                              <>
                                <StatusBadge status={event.previousStatus} />
                                <span className="text-slate-400">→</span>
                              </>
                            )}
                            <StatusBadge status={event.newStatus} />
                          </div>
                          {event.note && <p className="mt-1.5 text-xs text-slate-500">{event.note}</p>}
                          <p className="mt-1.5 text-[11px] tabular-nums text-slate-400">
                            {new Date(event.timestamp).toLocaleString('en-IN')}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </Reveal>
          )}
        </div>
      </div>

      <ShipmentDrawer />
      {showCreate && <CreateShipmentModal onClose={() => setShowCreate(false)} />}
      {mapShipment && <MapModal shipment={mapShipment} onClose={() => setMapShipment(null)} />}
    </div>
  );
}