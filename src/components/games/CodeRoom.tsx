'use client';

/**
 * Code Room — four timed codebreaking rooms through history: Caesar's shift, frequency analysis of a
 * substitution cipher, the Vigenère "indecipherable cipher", and Enigma crib-dragging. Built from
 * ordinary DOM (not a canvas) so every letter is readable by screen readers and keyboard-first.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { GameShell, Result, type Review } from './GameShell';
import type { GameProps } from './types';
import { useExperience } from '@/lib/experience/Experience';
import { cls } from '@/lib/format';
import { Gauge } from './engine/Stage';
import { A, caesar, vigenere, frequencies, clashes, makePuzzles, ENGLISH_ORDER } from './cipher';

const ROOM_TIME = 150;
const ROOMS = [
  { id: 'caesar', title: 'Caesar’s shift', era: 'Rome, 1st century BC', teach: 'Julius Caesar, according to the historian Suetonius, shifted each letter three places along the alphabet. With only 25 possible shifts, trying them all breaks it in minutes.', link: 'https://en.wikipedia.org/wiki/Caesar_cipher' },
  { id: 'sub', title: 'Frequency analysis', era: '9th century', teach: 'The first known description of frequency analysis was written by Al-Kindi in the 9th century: in a simple substitution the most common cipher symbols stand for the most common letters (in English: E, T, A, O…).', link: 'https://en.wikipedia.org/wiki/Frequency_analysis' },
  { id: 'vig', title: 'The indecipherable cipher', era: '1553 – 1863', teach: 'First described by Giovan Battista Bellaso in 1553 and later attributed to Vigenère, it resisted attack for three centuries. Once the keyword length is known, each column is just a Caesar shift — Friedrich Kasiski published a general method to find that length in 1863.', link: 'https://en.wikipedia.org/wiki/Vigen%C3%A8re_cipher' },
  { id: 'crib', title: 'Enigma: placing a crib', era: '1930s – 1940s', teach: 'Because of its reflector, Enigma never enciphered a letter as itself. Codebreakers slid a guessed word — a crib — along the ciphertext; any position where a crib letter matched the ciphertext letter beneath it was impossible.', link: 'https://en.wikipedia.org/wiki/Cryptanalysis_of_the_Enigma' },
] as const;

export default function CodeRoom({ seed, daily, onExit, onAgain }: GameProps) {
  const { play } = useExperience();
  const P = useMemo(() => makePuzzles(seed), [seed]);
  const [room, setRoom] = useState(0);
  const [phase, setPhase] = useState<'brief' | 'play' | 'solved' | 'failed' | 'done'>('brief');
  const [left, setLeft] = useState(ROOM_TIME);
  const [results, setResults] = useState<{ room: number; ok: boolean; time: number }[]>([]);

  // room-local state
  const [shift, setShift] = useState(0);
  const [map, setMap] = useState<Record<string, string>>({});
  const [selC, setSelC] = useState<string | null>(null);
  const [key, setKey] = useState<string[]>([]);
  const [pos, setPos] = useState(0);
  const startRef = useRef(0);

  // timer
  useEffect(() => {
    if (phase !== 'play') return;
    const id = window.setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000);
    return () => window.clearInterval(id);
  }, [phase, room]);
  useEffect(() => {
    if (phase === 'play' && left === 0) finish(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fires once when the clock reaches zero
  }, [left, phase]);

  const begin = () => {
    setLeft(ROOM_TIME);
    setShift(0);
    setSelC(null);
    setPos(0);
    setKey(Array(P.vig.key.length).fill('A'));
    // substitution: start with the given letters
    setMap(Object.fromEntries(P.sub.given.map((p) => [P.sub.sub[p], p])));
    startRef.current = performance.now();
    setPhase('play');
    play('open');
  };

  function finish(ok: boolean) {
    const time = Math.round((performance.now() - startRef.current) / 1000);
    setResults((r) => (r.some((x) => x.room === room) ? r : [...r, { room, ok, time }]));
    play(ok ? 'achievement' : 'wrong');
    setPhase(room + 1 >= ROOMS.length ? 'done' : ok ? 'solved' : 'failed');
  }
  const penalty = (s: number) => setLeft((l) => Math.max(1, l - s));

  // ── room checks ──
  const caesarOut = caesar(P.caesar.cipher, -shift);
  const subOut = [...P.sub.cipher].map((c) => (c >= 'A' && c <= 'Z' ? (map[c] ?? '·') : c)).join('');
  const vigOut = vigenere(P.vig.cipher, key.join('') || 'A', -1);
  const cribClash = clashes(P.crib.cipher, P.crib.crib, pos);

  useEffect(() => {
    if (phase !== 'play') return;
    if (room === 1 && subOut === P.sub.plain) finish(true);
    if (room === 2 && vigOut === P.vig.plain) finish(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- checks run when the decrypt changes
  }, [subOut, vigOut, phase, room]);

  // keyboard
  useEffect(() => {
    if (phase !== 'play') return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (room === 0) {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          setShift((s) => (s + (e.key === 'ArrowRight' ? 1 : 25)) % 26);
          play('tick');
        } else if (e.key === 'Enter') lockCaesar();
      } else if (room === 1 && selC && /^[a-z]$/i.test(e.key)) {
        e.preventDefault();
        assignSub(selC, e.key.toUpperCase());
      } else if (room === 1 && selC && (e.key === 'Backspace' || e.key === 'Delete')) {
        setMap((m) => {
          const n = { ...m };
          if (!P.sub.given.includes(n[selC])) delete n[selC];
          return n;
        });
      } else if (room === 3) {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          setPos((p) => Math.max(0, Math.min(P.crib.cipher.length - P.crib.crib.length, p + (e.key === 'ArrowRight' ? 1 : -1))));
          play('tick');
        } else if (e.key === 'Enter') lockCrib();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  function lockCaesar() {
    if (caesarOut === P.caesar.plain) finish(true);
    else {
      play('wrong');
      penalty(10);
    }
  }
  function lockCrib() {
    if (pos === P.crib.answer) finish(true);
    else {
      play('wrong');
      penalty(15);
    }
  }
  function assignSub(c: string, p: string) {
    setMap((m) => {
      const n = { ...m };
      if (P.sub.given.includes(n[c] ?? '')) return m;
      for (const k of Object.keys(n)) if (n[k] === p && !P.sub.given.includes(p)) delete n[k];
      n[c] = p;
      return n;
    });
    play('tick');
  }
  function hintSub() {
    const wrong = Object.keys(frequencies(P.sub.cipher))
      .sort((a, b) => frequencies(P.sub.cipher)[b] - frequencies(P.sub.cipher)[a])
      .find((c) => map[c] !== Object.entries(P.sub.sub).find(([, v]) => v === c)?.[0]);
    if (!wrong) return;
    const plain = Object.entries(P.sub.sub).find(([, v]) => v === wrong)![0];
    assignSub(wrong, plain);
    penalty(12);
  }

  const next = () => {
    setRoom((r) => r + 1);
    setPhase('brief');
  };

  const R = ROOMS[room];
  if (phase === 'done') {
    const reviews: Review[] = results.map((r) => ({ label: `${ROOMS[r.room].title} — ${r.ok ? `broken in ${r.time} s` : 'time ran out'}`, ok: r.ok, explain: ROOMS[r.room].teach, link: { href: ROOMS[r.room].link, label: 'Wikipedia' } }));
    return (
      <GameShell n="13" title="Code Room" onExit={onExit}>
        <Result id="cipher" score={results.filter((r) => r.ok).length} of={ROOMS.length} reviews={reviews} onAgain={onAgain} onExit={onExit} daily={daily} note="Messages are invented; the techniques are the historical ones." />
      </GameShell>
    );
  }

  const freq = frequencies(P.sub.cipher);
  const freqOrder = Object.keys(freq).sort((a, b) => freq[b] - freq[a]);
  const maxF = freq[freqOrder[0]] ?? 1;

  return (
    <GameShell n="13" title="Code Room" onExit={onExit} status={`Room ${room + 1} / ${ROOMS.length}`}>
      <div className="grid grid-cols-3 gap-4 border-b border-[var(--line)] pb-4">
        <Gauge label="Room" value={R.title} />
        <Gauge label="Era" value={R.era} />
        <Gauge label="Time" value={phase === 'play' ? `${left} s` : '—'} warn={phase === 'play' && left < 25} />
      </div>

      {phase === 'brief' || phase === 'solved' || phase === 'failed' ? (
        <div className="py-10">
          {phase !== 'brief' && <p className={cls('mono-sm', phase === 'solved' ? 'text-[#8fbf7a]' : 'text-signal')}>{phase === 'solved' ? 'Broken.' : 'Time ran out.'}</p>}
          <p className="mono-sm mt-2 text-signal">{phase === 'brief' ? `Room ${room + 1} · ${R.era}` : `Next: room ${room + 2}`}</p>
          <p className="mt-1 font-display text-[clamp(30px,3.4vw,48px)] leading-none">{phase === 'brief' ? R.title : ROOMS[room + 1].title}</p>
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-sand">{phase === 'brief' ? R.teach : ROOMS[room + 1].teach}</p>
          <button type="button" onClick={phase === 'brief' ? begin : next} autoFocus className="btn mt-6 text-paper">
            {phase === 'brief' ? 'Enter the room' : 'Next room'}
          </button>
        </div>
      ) : room === 0 ? (
        <div className="py-6">
          <p className="mono-sm text-steel">Intercepted</p>
          <p className="mt-1 break-words font-mono text-[clamp(18px,2.4vw,30px)] tracking-[0.12em] text-sand">{P.caesar.cipher}</p>
          <p className="mono-sm mt-6 text-steel">Shift back by {shift}</p>
          <p className="mt-1 break-words font-mono text-[clamp(18px,2.4vw,30px)] tracking-[0.12em] text-paper" aria-live="polite">
            {caesarOut}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <button type="button" className="mono-sm h-12 w-12 border border-[var(--line)]" onClick={() => setShift((s) => (s + 25) % 26)} aria-label="Shift back one less">
              ◀
            </button>
            <div className="mono-sm flex overflow-hidden border border-[var(--line)]" aria-hidden="true">
              {[...A].map((c, i) => (
                <span key={c} className={cls('w-5 py-2 text-center sm:w-6', i === shift ? 'bg-paper text-ink-0' : 'text-steel')}>
                  {c}
                </span>
              ))}
            </div>
            <button type="button" className="mono-sm h-12 w-12 border border-[var(--line)]" onClick={() => setShift((s) => (s + 1) % 26)} aria-label="Shift back one more">
              ▶
            </button>
            <button type="button" className="btn ml-2 text-paper" onClick={lockCaesar}>
              Lock in (Enter)
            </button>
          </div>
          <p className="mono-sm mt-3 text-steel">← → turn the wheel · Enter locks in · a wrong lock costs 10 s</p>
        </div>
      ) : room === 1 ? (
        <div className="grid gap-8 py-6 lg:grid-cols-[1fr_18rem]">
          <div>
            <p className="mono-sm text-steel">Click a cipher letter, then type the plain letter you think it stands for. Three letters are given.</p>
            <p className="mt-4 flex flex-wrap gap-x-1 gap-y-3 font-mono text-[18px]">
              {P.sub.cipher.split(' ').map((word, wi) => (
                <span key={wi} className="mr-3 inline-flex">
                  {[...word].map((c, i) => (
                    <button key={i} type="button" onClick={() => setSelC(c)} className={cls('flex w-[1.35em] flex-col items-center leading-tight', selC === c && 'bg-ink-2')} aria-label={`Cipher ${c}${map[c] ? `, decoded as ${map[c]}` : ''}`}>
                      <span className={cls(map[c] ? (P.sub.given.includes(map[c]) ? 'text-sand' : 'text-paper') : 'text-steel')}>{map[c] ?? '·'}</span>
                      <span className="text-[12px] text-signal">{c}</span>
                    </button>
                  ))}
                </span>
              ))}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button type="button" onClick={hintSub} className="mono-sm link-u text-sand hover:text-paper">
                Reveal the next most common letter (−12 s)
              </button>
              {selC && <span className="mono-sm text-steel">Selected: {selC} — type a letter (Backspace clears)</span>}
            </div>
          </div>
          <div>
            <p className="mono-sm text-steel">Cipher letter counts</p>
            <ul className="mt-2 space-y-[3px]">
              {freqOrder.map((c, i) => (
                <li key={c}>
                  <button type="button" onClick={() => setSelC(c)} className={cls('grid w-full grid-cols-[1.4rem_1fr_1.6rem_2.4rem] items-center gap-2 text-left', selC === c && 'bg-ink-2')}>
                    <span className="mono-sm text-signal">{c}</span>
                    <span className="block h-[8px] rounded-r-[3px] bg-[#c98500]" style={{ width: `${(freq[c] / maxF) * 100}%` }} />
                    <span className="mono-sm text-steel tabular-nums">{freq[c]}</span>
                    <span className="mono-sm text-paper">{map[c] ? `= ${map[c]}` : <span className="text-steel">{ENGLISH_ORDER[i]}?</span>}</span>
                  </button>
                </li>
              ))}
            </ul>
            <p className="mono-sm mt-3 leading-relaxed text-steel">Grey letters are English’s order of frequency — a starting guess, not an answer.</p>
          </div>
        </div>
      ) : room === 2 ? (
        <div className="py-6">
          <p className="mono-sm text-steel">The keyword has {P.vig.key.length} letters. Each column is a Caesar shift — set each key letter until the text reads.</p>
          <p className="mt-4 break-words font-mono text-[17px] leading-[2] tracking-[0.08em]">
            {(() => {
              let li = 0;
              return [...P.vig.cipher].map((c, i) => {
                if (c === ' ') return <span key={i}> </span>;
                const col = li++ % P.vig.key.length;
                return (
                  <span key={i} className="inline-flex flex-col items-center">
                    <span className="text-paper">{vigOut[i]}</span>
                    <span className="text-[11px]" style={{ color: ['#3987e5', '#d95926', '#199e70', '#c98500', '#a77fd6'][col] }}>
                      {c}
                    </span>
                  </span>
                );
              });
            })()}
          </p>
          <div className="mt-6 flex flex-wrap gap-4">
            {key.map((k, i) => {
              const letters = [...P.vig.cipher.replace(/ /g, '')].filter((_, j) => j % P.vig.key.length === i);
              const f = frequencies(letters.join(''));
              const top = Object.keys(f).sort((a, b) => f[b] - f[a])[0];
              const guess = A[(A.indexOf(top) - 4 + 26) % 26];
              return (
                <div key={i} className="border border-[var(--line)] p-3">
                  <p className="mono-sm" style={{ color: ['#3987e5', '#d95926', '#199e70', '#c98500', '#a77fd6'][i] }}>
                    Key letter {i + 1}
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    <button type="button" className="h-10 w-10 border border-[var(--line)]" aria-label={`Key letter ${i + 1} previous`} onClick={() => setKey((kk) => kk.map((x, j) => (j === i ? A[(A.indexOf(x) + 25) % 26] : x)))}>
                      ▼
                    </button>
                    <span className="w-8 text-center font-display text-[30px]">{k}</span>
                    <button type="button" className="h-10 w-10 border border-[var(--line)]" aria-label={`Key letter ${i + 1} next`} onClick={() => setKey((kk) => kk.map((x, j) => (j === i ? A[(A.indexOf(x) + 1) % 26] : x)))}>
                      ▲
                    </button>
                  </div>
                  <p className="mono-sm mt-2 max-w-[13rem] leading-relaxed text-steel">
                    Most common here: <span className="text-paper">{top}</span>. If that is plain E, the key letter is {guess}.
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="py-6">
          <p className="mono-sm text-steel">
            You expect the word <span className="text-paper">{P.crib.crib}</span> somewhere in this message. Slide it along: red marks a letter enciphered as itself — impossible on Enigma. Find the only position with no red.
          </p>
          <div className="mt-6 overflow-x-auto pb-2">
            <div className="font-mono text-[18px]" style={{ width: `${P.crib.cipher.length * 1.6}em` }}>
              <div className="flex">
                {[...P.crib.cipher].map((c, i) => (
                  <span key={i} className="w-[1.6em] border border-[var(--line)] py-1 text-center text-sand">
                    {c}
                  </span>
                ))}
              </div>
              <div className="flex" style={{ paddingLeft: `${pos * 1.6}em` }}>
                {[...P.crib.crib].map((c, i) => (
                  <span key={i} className={cls('w-[1.6em] py-1 text-center', cribClash.includes(i) ? 'bg-[var(--alert)] text-paper' : 'text-paper')}>
                    {c}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button type="button" className="mono-sm h-12 w-12 border border-[var(--line)]" aria-label="Slide crib left" onClick={() => setPos((p) => Math.max(0, p - 1))}>
              ◀
            </button>
            <button type="button" className="mono-sm h-12 w-12 border border-[var(--line)]" aria-label="Slide crib right" onClick={() => setPos((p) => Math.min(P.crib.cipher.length - P.crib.crib.length, p + 1))}>
              ▶
            </button>
            <span className="mono-sm ml-2 text-steel" aria-live="polite">
              Position {pos + 1}: {cribClash.length ? `${cribClash.length} clash${cribClash.length > 1 ? 'es' : ''} — impossible` : 'no clashes — possible'}
            </span>
            <button type="button" className="btn ml-auto text-paper" onClick={lockCrib}>
              Lock position (Enter)
            </button>
          </div>
          <p className="mono-sm mt-3 text-steel">← → slide · Enter locks in · a wrong lock costs 15 s</p>
        </div>
      )}
    </GameShell>
  );
}
