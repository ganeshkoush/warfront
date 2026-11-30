'use client';

/**
 * Strategy Scenario: the Battle of Britain radar chain (July–October 1940).
 * Four decisions faced by RAF Fighter Command. After each, the dated historical record is shown,
 * with interpretation clearly separated where historians disagree. Scored only on whether a choice
 * matches what was actually decided — this is about how the warning-and-control system worked.
 */
import { useState } from 'react';
import { GameShell, Result, type Review } from './GameShell';
import type { GameProps } from './types';
import { useExperience } from '@/lib/experience/Experience';
import { cls } from '@/lib/format';

interface Turn {
  date: string;
  title: string;
  situation: string;
  choices: { id: string; text: string }[];
  /** ids that match the historical decision (both, where history used both) */
  historical: string[];
  record: string;
  interpretation?: string;
  focus: 'radar' | 'stations' | 'airfields' | 'london';
}

const TURNS: Turn[] = [
  {
    date: 'July 1940',
    title: 'Using the warning',
    situation: 'Chain Home stations along the coast can detect formations assembling over France before they cross the Channel. Fighter Command has fewer fighters than the Luftwaffe has aircraft. How should squadrons be used?',
    choices: [
      { id: 'patrol', text: 'Keep fighters on standing patrols over the coast, ready for anything.' },
      { id: 'scramble', text: 'Keep fighters on the ground until radar shows a raid, then scramble them to meet it.' },
    ],
    historical: ['scramble'],
    record: 'Fighter Command scrambled squadrons on radar warnings passed through the filter room at Bentley Priory to group and sector operations rooms — the “Dowding system”. Standing patrols would have worn out aircraft, fuel and pilots.',
    focus: 'radar',
  },
  {
    date: '12 August 1940',
    title: 'The radar stations are hit',
    situation: 'German aircraft attack radar stations on the south coast. The station at Ventnor on the Isle of Wight is badly damaged; others are hit too.',
    choices: [
      { id: 'repair', text: 'Repair the stations where they stand and keep them transmitting, even with gaps.' },
      { id: 'withdraw', text: 'Move the stations inland, where they are safer, and accept shorter warning.' },
    ],
    historical: ['repair'],
    record: 'The damaged stations were repaired where they stood and most were transmitting again within hours; Ventnor took longer. The Luftwaffe did not sustain its attacks on the radar chain.',
    interpretation: 'Many historians argue that German commanders underestimated how much Fighter Command depended on radar — had the attacks continued, the warning system could have been seriously weakened.',
    focus: 'stations',
  },
  {
    date: 'Late August – early September 1940',
    title: 'Airfields under attack',
    situation: 'Raids now target fighter airfields and sector stations in the south-east. Squadrons there are flying several times a day and losing pilots faster than they can be replaced.',
    choices: [
      { id: 'all-in', text: 'Move every squadron in the country to the south-east to meet the raids.' },
      { id: 'rotate', text: 'Rotate exhausted squadrons to quieter areas and keep reserves in the north.' },
    ],
    historical: ['rotate'],
    record: 'Dowding rotated worn-out squadrons out of the south-east and kept reserves in the north, so Fighter Command never committed everything at once.',
    focus: 'airfields',
  },
  {
    date: '7–15 September 1940',
    title: 'London, and the “Big Wing”',
    situation: 'On 7 September the Luftwaffe turns to bombing London. How should the raids be met?',
    choices: [
      { id: 'pairs', text: 'Meet each raid quickly with squadrons in pairs, as soon as they can be in position (11 Group’s method).' },
      { id: 'wing', text: 'Form “Big Wings” of several squadrons that attack together, though they take longer to assemble (12 Group’s approach).' },
    ],
    historical: ['pairs', 'wing'],
    record: 'Both were used. On 15 September — now marked as Battle of Britain Day — large raids were met by 11 Group’s squadrons and by a 12 Group wing. On 17 September the planned invasion, Operation Sea Lion, was postponed indefinitely. The battle’s official end date is 31 October 1940.',
    interpretation: 'The Big Wing remains debated. Supporters argued that massed fighters inflicted heavier losses; critics argued the wings were often too slow to assemble and arrived after the bombers had struck.',
    focus: 'london',
  },
];

const SOURCES = [
  { href: 'https://en.wikipedia.org/wiki/Battle_of_Britain', label: 'Battle of Britain (Wikipedia)' },
  { href: 'https://en.wikipedia.org/wiki/Chain_Home', label: 'Chain Home (Wikipedia)' },
  { href: 'https://en.wikipedia.org/wiki/Dowding_system', label: 'Dowding system (Wikipedia)' },
];

/** Schematic map of the Channel: coastlines simplified, positions approximate. */
function ChannelMap({ focus }: { focus: Turn['focus'] }) {
  const stations = [
    { name: 'Ventnor', x: 190, y: 228 },
    { name: 'Poling', x: 290, y: 205 },
    { name: 'Pevensey', x: 395, y: 200 },
    { name: 'Rye', x: 470, y: 182 },
    { name: 'Dunkirk (Kent)', x: 540, y: 140 },
    { name: 'Dover', x: 568, y: 168 },
  ];
  const hit = ['Ventnor', 'Pevensey', 'Rye', 'Dunkirk (Kent)', 'Dover'];
  return (
    <svg viewBox="0 0 680 360" className="h-auto w-full" role="img" aria-label="Schematic map of the English Channel showing south-coast radar stations, the direction of raids from France and London.">
      <rect width="680" height="360" fill="#0b1310" />
      {/* England (top) and France (bottom), simplified */}
      <path d="M0 0 H680 V120 L600 150 L570 175 L500 185 L420 205 L330 210 L240 222 L200 240 L150 232 L90 238 L0 250 Z" fill="#1f2620" stroke="#c8bfa8" strokeOpacity=".5" />
      <path d="M0 330 L120 318 L260 300 L400 300 L520 270 L600 250 L680 246 V360 H0 Z" fill="#1a201b" stroke="#c8bfa8" strokeOpacity=".4" />
      <text x={40} y={60} fontSize="13" fill="#8b8e86" fontFamily="var(--font-mono)">
        ENGLAND
      </text>
      <text x={40} y={345} fontSize="13" fill="#8b8e86" fontFamily="var(--font-mono)">
        FRANCE
      </text>
      {/* London */}
      <circle cx={455} cy={75} r={focus === 'london' ? 9 : 5} fill={focus === 'london' ? '#d55d51' : '#c8bfa8'} />
      <text x={470} y={79} fontSize="12" fill="#e9e8e0" fontFamily="var(--font-mono)">
        London
      </text>
      {/* Radar coverage arcs */}
      {stations.map((s) => (
        <g key={s.name}>
          {(focus === 'radar' || focus === 'stations') && <path d={`M${s.x - 70} ${s.y + 70} A 100 100 0 0 0 ${s.x + 70} ${s.y + 70}`} fill="none" stroke="#8fbf7a" strokeOpacity=".35" />}
          <rect x={s.x - 4} y={s.y - 4} width={8} height={8} fill={focus === 'stations' && hit.includes(s.name) ? '#d55d51' : '#8fbf7a'} />
          <text x={s.x + 7} y={s.y - 6} fontSize="10" fill="#c8bfa8" fontFamily="var(--font-mono)">
            {s.name}
          </text>
        </g>
      ))}
      {/* Sector airfields (generic markers) */}
      {focus === 'airfields' &&
        [
          [360, 110],
          [420, 130],
          [500, 110],
          [300, 140],
          [540, 90],
        ].map(([x, y], i) => <path key={i} d={`M${x - 6} ${y} L${x} ${y - 7} L${x + 6} ${y} L${x} ${y + 7} Z`} fill="#d55d51" />)}
      {/* Raids approaching from France */}
      {[
        [300, 300, 360, 215],
        [430, 290, 470, 200],
        [560, 255, 560, 185],
      ].map(([x1, y1, x2, y2], i) => (
        <g key={i} stroke="#d55d51" strokeOpacity=".7">
          <line x1={x1} y1={y1} x2={x2} y2={y2} strokeDasharray="6 6" />
          <path d={`M${x2} ${y2} l-6 10 l12 0 z`} fill="#d55d51" stroke="none" transform={`rotate(${(Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI + 90} ${x2} ${y2})`} />
        </g>
      ))}
      <text x={670} y={352} textAnchor="end" fontSize="9" fill="#6f7269" fontFamily="var(--font-mono)">
        schematic — positions approximate
      </text>
    </svg>
  );
}

export default function BritainScenario({ daily, onExit, onAgain }: GameProps) {
  const { play } = useExperience();
  const [i, setI] = useState(-1); // -1 = briefing
  const [choice, setChoice] = useState<string | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const turn = TURNS[i];

  if (i >= TURNS.length) {
    const reviews: Review[] = TURNS.map((t, k) => ({
      label: `${t.date} — ${t.title}: you chose “${t.choices.find((c) => c.id === log[k])?.text}”`,
      ok: t.historical.includes(log[k]),
      explain: t.record + (t.interpretation ? ` Interpretation: ${t.interpretation}` : ''),
      link: SOURCES[k % SOURCES.length],
    }));
    return (
      <GameShell n="07" title="Battle of Britain: the radar chain" onExit={onExit}>
        <Result
          id="britain"
          daily={daily}
          score={reviews.filter((r) => r.ok).length}
          of={TURNS.length}
          reviews={reviews}
          onAgain={onAgain}
          onExit={onExit}
          note="Score = decisions that match the historical record. Read more in WARFRONT’s explainer on radar, and the sources linked above."
        />
      </GameShell>
    );
  }

  return (
    <GameShell n="07" title="Battle of Britain: the radar chain" status={i < 0 ? 'Briefing' : `Decision ${i + 1} / ${TURNS.length}`} onExit={onExit}>
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <ChannelMap focus={turn?.focus ?? 'radar'} />
        </div>
        <div className="lg:col-span-6">
          {i < 0 ? (
            <>
              <p className="mono-sm text-signal">Summer 1940</p>
              <p className="mt-2 text-[15px] leading-relaxed text-sand">
                Germany’s air force sets out to win control of the air over southern England — a precondition for a planned invasion. RAF Fighter Command, led by Air Chief Marshal Sir Hugh Dowding, has a system no one else has yet: Chain Home radar on the coast, the Royal Observer Corps watching inland, and operations rooms that turn reports into orders.
              </p>
              <p className="mt-3 text-[15px] leading-relaxed text-sand">You will face four decisions. After each, see what was actually decided.</p>
              <button type="button" onClick={() => setI(0)} className="btn mt-5 text-paper">
                Begin →
              </button>
            </>
          ) : (
            <>
              <p className="mono-sm text-signal">{turn.date}</p>
              <h3 className="mt-1 font-display text-[30px] leading-none">{turn.title}</h3>
              <p className="mt-3 text-[15px] leading-relaxed text-sand">{turn.situation}</p>
              <div className="mt-4 grid gap-2">
                {turn.choices.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    disabled={!!choice}
                    onClick={() => {
                      setChoice(c.id);
                      setLog((l) => [...l, c.id]);
                      play(turn.historical.includes(c.id) ? 'correct' : 'tick');
                    }}
                    className={cls('border px-3 py-2.5 text-left text-[14px]', choice === c.id ? (turn.historical.includes(c.id) ? 'border-[#8fbf7a]' : 'border-signal') : 'border-[var(--line)] hover:border-paper/60')}
                  >
                    {c.text}
                  </button>
                ))}
              </div>
              {choice && (
                <div className="mt-5 space-y-3" aria-live="polite">
                  <div className="border-l-2 border-[#8fbf7a] pl-3">
                    <p className="mono-sm text-steel">What happened</p>
                    <p className="mt-1 text-[14px] leading-relaxed text-paper">{turn.record}</p>
                  </div>
                  {turn.interpretation && (
                    <div className="border-l-2 border-[var(--alert)] pl-3">
                      <p className="mono-sm text-steel">Interpretation</p>
                      <p className="mt-1 text-[14px] leading-relaxed text-sand">{turn.interpretation}</p>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setChoice(null);
                      setI((n) => n + 1);
                    }}
                    className="btn text-paper"
                    autoFocus
                  >
                    {i + 1 < TURNS.length ? 'Next decision →' : 'See the outcome →'}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </GameShell>
  );
}
