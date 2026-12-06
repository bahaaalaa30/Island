/* ألعاب الصناعة: تركيب، توازن، حرارة، طرق، توصيل.
   كل لعبة بتستقبل طور الصناعة وترجّع onDone لما تخلص أو onMiss برسالة. */
import React, { useEffect, useRef, useState } from 'react';
import { FileButton } from '@instinct/files';
import type { Phase } from '../levels';

type FB = { text: string; ok: boolean };
type Common = { onDone: (why?: string) => void; onMiss: (fb: FB) => void };

export function isMiniGame(p: Phase | null): boolean {
    if (!p) return false;
    return p.t === 'assemble' || p.t === 'balance' || p.t === 'heat' || p.t === 'rhythm' || p.t === 'wire';
}

export function MiniGame({ phase, onDone, onMiss }: { phase: Phase } & Common) {
    if (phase.t === 'assemble') return <Assemble p={phase} onDone={onDone} onMiss={onMiss} />;
    if (phase.t === 'balance') return <Balance p={phase} onDone={onDone} onMiss={onMiss} />;
    if (phase.t === 'heat') return <Heat p={phase} onDone={onDone} onMiss={onMiss} />;
    if (phase.t === 'rhythm') return <Rhythm p={phase} onDone={onDone} onMiss={onMiss} />;
    if (phase.t === 'wire') return <Wire p={phase} onDone={onDone} onMiss={onMiss} />;
    return null;
}

/* ---------- تركيب: دوس على القطع بترتيبها الصح ---------- */

function Assemble({ p, onDone, onMiss }: { p: Extract<Phase, { t: 'assemble' }> } & Common) {
    const [placed, setPlaced] = useState<string[]>([]);
    const next = p.order[placed.length];

    const tap = (label: string) => {
        if (label === next) {
            const n = [...placed, label];
            setPlaced(n);
            if (n.length >= p.order.length) onDone(p.done || 'ركّبت القطع كلها بالترتيب الصح.');
            else onMiss({ text: `صح: ${label}. اللي بعده؟`, ok: true });
        } else {
            onMiss({ text: `لأ، "${label}" مش الخطوة اللي بعدها. فكّر في الترتيب.`, ok: false });
        }
    };

    return (
        <>
            <p>{p.text}</p>
            <div className="isl-rack">
                {placed.length === 0 ? <span className="isl-rack-empty">لسه فاضي</span> : null}
                {placed.map((x, i) => (
                    <span className="isl-rack-item" key={x}>{`${i + 1}. ${x}`}</span>
                ))}
            </div>
            <div className="isl-pieces">
                {p.pieces.map((x) => (
                    <button
                        key={x}
                        type="button"
                        className={`isl-piece${placed.includes(x) ? ' is-done' : ''}`}
                        disabled={placed.includes(x)}
                        onClick={() => tap(x)}
                    >
                        {x}
                    </button>
                ))}
            </div>
        </>
    );
}

/* ---------- توازن: ظبّط القيمة لحد ما تبقى في النص ---------- */

function Balance({ p, onDone, onMiss }: { p: Extract<Phase, { t: 'balance' }> } & Common) {
    const step = p.step || Math.max(1, Math.round(p.max / 12));
    const [v, setV] = useState(0);
    const pct = Math.round((v / p.max) * 100);
    const tilt = Math.max(-14, Math.min(14, ((v - p.target) / p.max) * 90));

    const move = (d: number) => setV((x) => Math.max(0, Math.min(p.max, x + d * step)));

    const test = () => {
        if (Math.abs(v - p.target) <= p.tol) onDone(p.done || 'ظبطتها صح.');
        else if (v < p.target) onMiss({ text: p.low || 'لسه ناقص. زوّد شوية.', ok: false });
        else onMiss({ text: p.high || 'بقت زيادة. قلّل شوية.', ok: false });
    };

    return (
        <>
            <p>{p.text}</p>
            {p.mix ? <Crucible pct={pct} /> : (
                <div className="isl-beam-wrap">
                    <div className="isl-beam" style={{ transform: `rotate(${tilt}deg)` }}>
                        <span className="isl-beam-arm" />
                        <span className="isl-beam-weight" />
                    </div>
                    <div className="isl-beam-base" />
                </div>
            )}
            {/* مؤشر صغير جوه الكارت: شريط رفيع ومكان الهدف عليه */}
            <div className="isl-meter">
                <span className="isl-meter-fill" style={{ width: `${pct}%` }} />
                <span
                    className="isl-meter-mark"
                    style={{ insetInlineStart: `${Math.round((p.target / p.max) * 100)}%` }}
                />
            </div>
            <div className="isl-tags">
                <span className="isl-tag">{`${v}${p.unit || ''}`}</span>
            </div>
            <div className="isl-row">
                <FileButton variant="secondary" onClick={() => move(-1)}>
                    {p.decLabel || 'قلّل'}
                </FileButton>
                <FileButton variant="secondary" onClick={() => move(1)}>
                    {p.incLabel || 'زوّد'}
                </FileButton>
            </div>
            <FileButton variant="primary" onClick={test}>
                {p.label}
            </FileButton>
        </>
    );
}


/* ---------- بوتقة الصهر: المعدن السايح والقصدير بيتضاف ---------- */

function Crucible({ pct }: { pct: number }) {
    const metal = 10 + Math.round(pct * 0.34);
    const col = pct < 5 ? '#c9834a' : pct > 20 ? '#9d9187' : '#b8863f';
    const hi = pct < 5 ? '#e6a869' : pct > 20 ? '#b9b0a6' : '#d8a45c';
    const bits = Math.min(4, Math.max(0, Math.round(pct / 8)));
    return (
        <svg className="isl-crucible" viewBox="0 0 220 112" role="img" aria-label="بوتقة فيها معدن سايح وقصدير">
            <path d="M96 104 q-10 -14 0 -22 q6 8 10 0 q8 12 -2 22 z" fill="#e8853a" opacity="0.9" />
            <path d="M118 106 q-8 -12 0 -18 q5 6 9 0 q6 10 -2 18 z" fill="#f2b04a" opacity="0.9" />
            <path d="M54 30 H166 L150 92 H70 Z" fill="#6b5335" />
            <path d="M60 36 H160 L147 86 H73 Z" fill="#3a2b1c" />
            <rect x="73" y={86 - metal} width="74" height={metal} rx="3" fill={col} />
            <rect x="73" y={86 - metal} width="74" height="4" rx="2" fill={hi} />
            <circle cx="92" cy={80 - Math.round(metal * 0.35)} r="2.6" fill={hi} opacity="0.85" />
            <circle cx="118" cy={82 - Math.round(metal * 0.55)} r="2" fill={hi} opacity="0.7" />
            <circle cx="132" cy={78 - Math.round(metal * 0.25)} r="2.4" fill={hi} opacity="0.8" />
            {Array.from({ length: bits }).map((_, i) => (
                <g key={i}>
                    <rect x={150 + (i % 2) * 12} y={6 + Math.floor(i / 2) * 9} width="14" height="7" rx="1.5" fill="#cfd6d8" />
                    <rect x={150 + (i % 2) * 12} y={6 + Math.floor(i / 2) * 9} width="14" height="2.5" rx="1" fill="#eef2f3" />
                </g>
            ))}
            {bits > 0 ? (
                <g>
                    <rect x="126" y={30 + (pct % 9)} width="12" height="6" rx="1.5" fill="#d7dee0" />
                    <path d={`M132 ${36 + (pct % 9)} v6`} stroke="#9aa3a6" strokeWidth="1.6" strokeDasharray="2 3" />
                </g>
            ) : null}
            <path d="M54 30 H166" stroke="#8a6a45" strokeWidth="4" strokeLinecap="round" />
        </svg>
    );
}

/* ---------- حرارة: دوس على المنفاخ ترفع الحرارة، وسيبها تنزل لوحدها ---------- */

function Heat({ p, onDone, onMiss }: { p: Extract<Phase, { t: 'heat' }> } & Common) {
    const start = p.start || 10;
    const [temp, setTemp] = useState(start);
    const [band, setBand] = useState(0);
    const tempRef = useRef(start);
    const bandRef = useRef(0);
    const lastRef = useRef(Date.now());
    const doneRef = useRef(false);
    const overRef = useRef(false);

    useEffect(() => {
        const id = setInterval(() => {
            const now = Date.now();
            const dt = Math.min(0.3, (now - lastRef.current) / 1000);
            lastRef.current = now;
            /* الفرن بيبرد لوحده، والنفخ هو اللي بيرفع الحرارة */
            const t = Math.max(0, Math.min(100, tempRef.current - 3 * dt));
            tempRef.current = t;
            const inside = t >= p.lo && t <= p.hi;
            if (inside) {
                bandRef.current = Math.min(p.hold, bandRef.current + dt);
                overRef.current = false;
            } else {
                bandRef.current = Math.max(0, bandRef.current - dt * 0.6);
                if (t > p.hi && !overRef.current) {
                    overRef.current = true;
                    onMiss({ text: 'الحرارة زادت عن اللازم. سيب الفرن يبرد شوية.', ok: false });
                }
            }
            setTemp(t);
            setBand(bandRef.current);
            if (!doneRef.current && bandRef.current >= p.hold) {
                doneRef.current = true;
                onDone(p.done || 'ثبّتت الحرارة في المدى الصح.');
            }
        }, 100);
        return () => clearInterval(id);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [p]);

    const blow = () => {
        tempRef.current = Math.min(100, tempRef.current + 7);
        setTemp(tempRef.current);
        if (tempRef.current > p.hi) onMiss({ text: 'زوّدت النفخ. سيبها تنزل لحد المدى.', ok: false });
    };

    return (
        <>
            <p>{p.text}</p>
            <div className="isl-heat">
                <span className="isl-heat-band" style={{ insetInlineStart: `${p.lo}%`, width: `${p.hi - p.lo}%` }} />
                <span className="isl-heat-fill" style={{ height: `${temp}%` }} />
                <span className="isl-heat-mark" style={{ bottom: `${temp}%` }} />
            </div>
            <div className="isl-tags">
                <span className={`isl-tag${temp >= p.lo && temp <= p.hi ? ' is-on' : ''}`}>{`الحرارة ${Math.round(temp)}`}</span>
                <span className="isl-tag">{`ثبّت ${Math.round(band)} من ${p.hold} ث`}</span>
            </div>
            <FileButton variant="primary" onClick={blow}>
                {p.label}
            </FileButton>
        </>
    );
}

/* ---------- طرق: اطرق على العلامة وهي تحت المطرقة ---------- */

function Rhythm({ p, onDone, onMiss }: { p: Extract<Phase, { t: 'rhythm' }> } & Common) {
    const spots = p.spots || [15, 50, 85];
    const [pos, setPos] = useState(0);
    const [hit, setHit] = useState(0);
    const posRef = useRef(0);
    const dirRef = useRef(1);
    const hitRef = useRef(0);
    const speed = p.speed || 2.1;

    useEffect(() => {
        const id = setInterval(() => {
            posRef.current += dirRef.current * speed;
            if (posRef.current >= 100) {
                posRef.current = 100;
                dirRef.current = -1;
            } else if (posRef.current <= 0) {
                posRef.current = 0;
                dirRef.current = 1;
            }
            setPos(posRef.current);
        }, 24);
        return () => clearInterval(id);
    }, [speed]);

    const strike = () => {
        const target = spots[hitRef.current];
        if (Math.abs(posRef.current - target) <= (p.tol || 10)) {
            hitRef.current += 1;
            setHit(hitRef.current);
            if (hitRef.current >= spots.length) onDone(p.done || 'طرقت على العلامات كلها.');
            else onMiss({ text: `ضربة مضبوطة. العلامة اللي بعدها.`, ok: true });
        } else {
            onMiss({ text: 'طرقت بعيد عن العلامة. استنى المؤشر يعدي عليها.', ok: false });
        }
    };

    return (
        <>
            <p>{p.text}</p>
            <div className="isl-forge">
                {spots.map((s, i) => (
                    <span
                        key={s}
                        className={`isl-forge-spot${i === hit ? ' is-next' : ''}${i < hit ? ' is-done' : ''}`}
                        style={{ insetInlineStart: `calc(${s}% - 9px)` }}
                    />
                ))}
                <span className="isl-forge-hammer" style={{ insetInlineStart: `calc(${pos}% - 10px)` }} />
            </div>
            <div className="isl-tags">
                <span className={`isl-tag${hit >= spots.length ? ' is-on' : ''}`}>{`${hit} من ${spots.length}`}</span>
            </div>
            <FileButton variant="primary" onClick={strike}>
                {p.label}
            </FileButton>
        </>
    );
}

/* ---------- توصيل: وصّل كل طرف بطرفه ---------- */

function Wire({ p, onDone, onMiss }: { p: Extract<Phase, { t: 'wire' }> } & Common) {
    const left = p.pairs.map((x) => x.a);
    const right = p.right || [...p.pairs.map((x) => x.b)].reverse();
    const [sel, setSel] = useState<string | null>(null);
    const [done, setDone] = useState<string[]>([]);

    const tapRight = (b: string) => {
        if (!sel) {
            onMiss({ text: 'اختار طرف من الشمال الأول.', ok: false });
            return;
        }
        const pair = p.pairs.find((x) => x.a === sel);
        if (pair && pair.b === b) {
            const n = [...done, sel];
            setDone(n);
            setSel(null);
            if (n.length >= p.pairs.length) onDone(p.done || 'كل التوصيلات صح.');
            else onMiss({ text: `صح: ${sel} مع ${b}. كمّل الباقي.`, ok: true });
        } else {
            onMiss({ text: 'التوصيل ده غلط. راجع الطرفين.', ok: false });
        }
    };

    return (
        <>
            <p>{p.text}</p>
            <div className="isl-wire-cols">
                <div className="isl-wire-col">
                    {left.map((a) => (
                        <button
                            key={a}
                            type="button"
                            className={`isl-end${sel === a ? ' is-sel' : ''}${done.includes(a) ? ' is-done' : ''}`}
                            disabled={done.includes(a)}
                            onClick={() => setSel(a)}
                        >
                            {a}
                        </button>
                    ))}
                </div>
                <div className="isl-wire-col">
                    {right.map((b) => (
                        <button
                            key={b}
                            type="button"
                            className={`isl-end is-right${p.pairs.some((x) => x.b === b && done.includes(x.a)) ? ' is-done' : ''}`}
                            onClick={() => tapRight(b)}
                        >
                            {b}
                        </button>
                    ))}
                </div>
            </div>
            <div className="isl-tags">
                <span className={`isl-tag${done.length >= p.pairs.length ? ' is-on' : ''}`}>{`${done.length} من ${p.pairs.length}`}</span>
            </div>
        </>
    );
}
