'use client';

/**
 * Carrier Deck Control — the rhythm of launch and recovery on a generic flight deck (top view).
 * Each of four cycles has two parts:
 *   Launch:  put the catapult sequence in order.
 *   Recover: keep the landing area clear, then drop the hook at the right moment to catch a wire.
 * Procedures are simplified to their general, publicly described outline.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { mulberry32, shuffle } from './rng';
import { GameShell, Result, type Review } from './GameShell';
import type { GameProps } from './types';
import { useExperience } from '@/lib/experience/Experience';
import { motionLevel } from '@/lib/gsap';
import { cls } from '@/lib/format';

const STEPS = ['Taxi onto the catapult', 'Raise the jet-blast deflector behind the aircraft', 'Attach the launch bar to the catapult shuttle', 'Engines to full power, final checks', 'Catapult fires'];
const CYCLES = 4;
const WIRES = 4;
const TARGET = 3;

type Phase = 'launch' | 'recover' | 'between';

function Deck({ step, foul, approach, caught }: { step: number; foul: boolean; approach: number | null; caught: number | null }) {
  // Aircraft position on the bow catapult moves forward as launch steps complete.
  const launchX = step >= 5 ? 1100 : step >= 1 ? 690 : 560;
  const wireX = (w: number) => 300 + w * 34;
  return (
    <svg viewBox="0 0 960 360" className="h-auto w-full" role="img" aria-label={`Flight deck, top view. ${foul ? 'An aircraft is parked in the landing area.' : 'Landing area clear.'}`}>
      {/* deck outline with angled landing area */}
      <path d="M60 220 L120 140 L700 120 L900 150 L940 200 L880 250 L520 270 L160 300 Z" fill="#1f2620" stroke="#c8bfa8" strokeOpacity=".5" />
      <path d="M150 280 L620 150" stroke="#c8bfa8" strokeOpacity=".35" strokeDasharray="10 8" />
      <text x={380} y={262} fontSize="12" fill="#8b8e86" fontFamily="var(--font-mono)" transform="rotate(-15 380 262)">
        landing area
      </text>
      {/* wires */}
      {Array.from({ length: WIRES }, (_, i) => (
        <line key={i} x1={wireX(i + 1) - 18} y1={240 - (i + 1) * 9} x2={wireX(i + 1) + 22} y2={262 - (i + 1) * 9} stroke={caught === i + 1 ? '#d55d51' : i + 1 === TARGET ? '#e9e8e0' : '#8b8e86'} strokeWidth={caught === i + 1 ? 3 : 1.5} />
      ))}
      {/* catapult track */}
      <line x1={560} y1={160} x2={880} y2={168} stroke="#8b8e86" strokeDasharray="6 6" />
      <text x={600} y={150} fontSize="12" fill="#8b8e86" fontFamily="var(--font-mono)">
        catapult
      </text>
      {/* jet-blast deflector */}
      {step >= 2 && step < 5 && <rect x={640} y={150} width={6} height={26} fill="#d55d51" />}
      {/* launching aircraft */}
      <g style={{ transform: `translate(${launchX}px,163px)`, transition: 'transform .8s cubic-bezier(.5,0,.2,1)' }}>
        <path d="M18 0 L-14 -12 L-10 0 L-14 12 Z" fill="#e9e8e0" />
      </g>
      {/* parked aircraft fouling the landing area */}
      {foul && (
        <g transform="translate(470,205) rotate(-15)">
          <path d="M18 0 L-14 -12 L-10 0 L-14 12 Z" fill="#c4622b" />
        </g>
      )}
      {/* recovering aircraft on approach (from the stern, lower left) */}
      {approach != null && (
        // Path chosen so that touchdown (progress 0.78 → 0.98) runs across wires 1 → 4 (x ≈ 320 → 452).
        <g style={{ transform: `translate(${320 + (approach - 0.78) * 660}px, ${242 - (approach - 0.78) * 660 * 0.2}px) rotate(-11deg)` }}>
          <path d="M18 0 L-14 -12 L-10 0 L-14 12 Z" fill="#8fbf7a" />
        </g>
      )}
    </svg>
  );
}

export default function CarrierDeck({ seed, daily, onExit, onAgain }: GameProps) {
  const { play } = useExperience();
  const plan = useMemo(() => {
    const r = mulberry32(seed);
    return Array.from({ length: CYCLES }, () => ({ order: shuffle(r, STEPS), foul: r() > 0.45 }));
  }, [seed]);
  const [cycle, setCycle] = useState(0);
  const [phase, setPhase] = useState<Phase>('launch');
  const [step, setStep] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [msg, setMsg] = useState('');
  const [foul, setFoul] = useState(plan[0].foul);
  const [approach, setApproach] = useState<number | null>(null);
  const [caught, setCaught] = useState<number | null>(null);
  const [log, setLog] = useState<{ launch: number; recover: number; note: string }[]>([]);
  const launchPts = useRef(0);
  const hookAt = useRef<number | null>(null);

  // ---- Launch: tap the steps in order
  const tapStep = (s: string) => {
    if (s === STEPS[step]) {
      play('tick');
      const n = step + 1;
      setStep(n);
      setMsg('');
      if (n === STEPS.length) {
        launchPts.current = mistakes === 0 ? 2 : mistakes === 1 ? 1 : 0;
        window.setTimeout(() => setPhase('recover'), 900);
      }
    } else {
      play('wrong');
      setMistakes((m) => m + 1);
      setMsg(`Not yet — first: ${STEPS[step].toLowerCase()}.`);
    }
  };

  // ---- Recover: approach runs ~4.5 s; touchdown window is the last stretch
  useEffect(() => {
    if (phase !== 'recover' || approach !== null) return;
    hookAt.current = null;
    const slow = motionLevel() === 'full' ? 1 : 1.6;
    const total = 4500 * slow;
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / total);
      setApproach(p);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // approach is the animation's own output; restarting on it would loop
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, cycle]);

  // Which wire is under the hook at approach progress p (touchdown spans 0.78 → 1).
  const wireAt = (p: number) => (p < 0.78 ? 0 : Math.min(WIRES + 1, 1 + Math.floor(((p - 0.78) / 0.2) * WIRES)));

  const finishRecovery = (pts: number, note: string) => {
    setLog((l) => [...l, { launch: launchPts.current, recover: pts, note }]);
    setPhase('between');
  };

  // Resolve the approach once it reaches the end (or the deck was foul at the ramp).
  useEffect(() => {
    if (phase !== 'recover' || approach == null) return;
    if (foul && approach >= 0.55) {
      play('wrong');
      finishRecovery(0, 'Wave-off: the landing area was not clear, so the aircraft was sent round again.');
      return;
    }
    if (approach >= 1 && (hookAt.current == null || hookAt.current > WIRES)) {
      play('wrong');
      finishRecovery(0, 'Bolter: the hook caught no wire. Pilots go to full power as they touch down for exactly this reason — the aircraft flies off and comes round again.');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [approach, phase, foul]);

  const dropHook = () => {
    if (phase !== 'recover' || approach == null || hookAt.current != null) return;
    const w = wireAt(approach);
    if (w === 0) {
      setMsg('Too early — the aircraft has not reached the deck yet.');
      return;
    }
    hookAt.current = w;
    if (w > WIRES) return; // too late: will bolter
    setCaught(w);
    const pts = w === TARGET ? 2 : 1;
    play(w === TARGET ? 'correct' : 'tick');
    finishRecovery(pts, w === TARGET ? `Wire ${w} — the target wire on this four-wire deck.` : `Wire ${w} — a safe trap, but the third wire is the usual target on a four-wire deck.`);
  };

  // Space bar drops the hook.
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.code === 'Space' && phase === 'recover') {
        e.preventDefault();
        dropHook();
      }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });

  const nextCycle = () => {
    const n = cycle + 1;
    setCycle(n);
    setPhase('launch');
    setStep(0);
    setMistakes(0);
    setMsg('');
    setApproach(null);
    setCaught(null);
    if (plan[n]) setFoul(plan[n].foul);
  };

  if (cycle >= CYCLES) {
    const reviews: Review[] = log.map((l, i) => ({
      label: `Cycle ${i + 1}: launch ${l.launch}/2 · recovery ${l.recover}/2`,
      ok: l.launch + l.recover >= 3,
      explain: l.note,
      link: { href: '/technology/naval/gerald-r-ford-class', label: 'Aircraft carriers in the library' },
    }));
    return (
      <GameShell n="04" title="Carrier Deck Control" onExit={onExit}>
        <Result id="deck" daily={daily} score={log.reduce((s, l) => s + l.launch + l.recover, 0)} of={CYCLES * 4} reviews={reviews} onAgain={onAgain} onExit={onExit} note={`Launch order: ${STEPS.join(' → ')}. Real deck crews follow far more detailed procedures and hand signals.`} />
      </GameShell>
    );
  }

  return (
    <GameShell n="04" title="Carrier Deck Control" status={`Cycle ${cycle + 1} / ${CYCLES} · ${phase === 'launch' ? 'launch' : 'recovery'}`} onExit={onExit}>
      <Deck step={step} foul={foul} approach={phase === 'recover' || phase === 'between' ? approach : null} caught={caught} />
      <div className="mt-4 grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          {phase === 'launch' && (
            <>
              <p className="text-[15px] text-sand">Launch: tap the steps in order ({step} / {STEPS.length}).</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {plan[cycle].order.map((s) => {
                  const done = STEPS.indexOf(s) < step;
                  return (
                    <button key={s} type="button" disabled={done} onClick={() => tapStep(s)} className={cls('border px-3 py-2 text-left text-[14px]', done ? 'border-[#8fbf7a]/50 text-[#8fbf7a]' : 'border-[var(--line)] hover:border-paper/60')}>
                      {done ? `${STEPS.indexOf(s) + 1}. ` : ''}
                      {s}
                    </button>
                  );
                })}
              </div>
            </>
          )}
          {phase === 'recover' && (
            <>
              <p className="text-[15px] text-sand">Recovery: {foul ? 'an aircraft is parked in the landing area — clear it before the approach gets close, then' : 'the landing area is clear —'} drop the hook (button or space bar) as the aircraft reaches wire {TARGET}.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {foul && (
                  <button type="button" onClick={() => setFoul(false)} className="btn text-paper">
                    Clear the landing area
                  </button>
                )}
                <button type="button" onClick={dropHook} className="btn text-paper">
                  Drop hook
                </button>
              </div>
            </>
          )}
          {phase === 'between' && (
            <div aria-live="polite">
              <p className="text-[15px] text-paper">{log[log.length - 1]?.note}</p>
              <button type="button" onClick={nextCycle} className="btn mt-3 text-paper" autoFocus>
                {cycle + 1 < CYCLES ? 'Next cycle →' : 'See results →'}
              </button>
            </div>
          )}
          {msg && <p className="mono-sm mt-3 text-signal">{msg}</p>}
        </div>
        <div className="lg:col-span-5">
          <p className="mono-sm text-steel">Why it works this way</p>
          <ul className="mt-2 space-y-2 text-[14px] leading-relaxed text-sand">
            <li>The jet-blast deflector rises behind the aircraft to protect the deck crew and the next aircraft from engine exhaust.</li>
            <li>Arrestor wires stretch across the landing area; the tailhook catches one and stops the aircraft in a very short distance.</li>
            <li>The landing area is angled away from the bow so aircraft can launch and land at the same time.</li>
          </ul>
        </div>
      </div>
    </GameShell>
  );
}
