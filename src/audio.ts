/* صوت الجزيرة: كله متولّد بكود WebAudio، مفيش ملفات صوت. */

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let amb: GainNode | null = null;
let sfx: GainNode | null = null;
let started = false;
let muted = false;
let birdTimer: number | null = null;
let lastNope = 0;
let rainSrc: AudioBufferSourceNode | null = null;
let rainGain: GainNode | null = null;
let thunderTimer: number | null = null;
let hidden = false;

const VOL = 0.5;

function make(): AudioContext | null {
    if (ctx) return ctx;
    if (typeof window === 'undefined') return null;
    const AC = (window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext) as
        | typeof AudioContext
        | undefined;
    if (!AC) return null;
    try {
        ctx = new AC();
    } catch {
        return null;
    }
    master = ctx.createGain();
    master.gain.value = 0.0001;
    master.connect(ctx.destination);
    amb = ctx.createGain();
    amb.gain.value = 0.5;
    amb.connect(master);
    sfx = ctx.createGain();
    sfx.gain.value = 0.85;
    sfx.connect(master);
    return ctx;
}

function noise(c: AudioContext, seconds = 4) {
    const len = Math.max(1, Math.floor(c.sampleRate * seconds));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i += 1) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        d[i] = last * 3.2;
    }
    return buf;
}

function lfo(c: AudioContext, target: AudioParam, rate: number, depth: number) {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'sine';
    o.frequency.value = rate;
    g.gain.value = depth;
    o.connect(g);
    g.connect(target);
    o.start();
}

function chirp(c: AudioContext) {
    if (!amb) return;
    const t = c.currentTime + 0.05;
    const base = 1650 + Math.random() * 950;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(base, t);
    o.frequency.exponentialRampToValueAtTime(base * (1.3 + Math.random() * 0.5), t + 0.06);
    o.frequency.exponentialRampToValueAtTime(base * 0.92, t + 0.14);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.14, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.17);
    o.connect(g);
    if (c.createStereoPanner) {
        const p = c.createStereoPanner();
        p.pan.value = Math.random() * 1.4 - 0.7;
        g.connect(p);
        p.connect(amb);
    } else {
        g.connect(amb);
    }
    o.start(t);
    o.stop(t + 0.2);
}

function birds(c: AudioContext) {
    if (birdTimer !== null) return;
    const loop = () => {
        if (!ctx || ctx.state === 'closed') return;
        const n = 1 + Math.floor(Math.random() * 3);
        for (let i = 0; i < n; i += 1) {
            window.setTimeout(() => {
                if (ctx && !muted) chirp(ctx);
            }, i * (160 + Math.random() * 180));
        }
        birdTimer = window.setTimeout(loop, 2600 + Math.random() * 5200);
    };
    birdTimer = window.setTimeout(loop, 900);
}

function ambience(c: AudioContext) {
    // هوا: نويز منخفض مع فلتر بيتحرك ببطء
    const w = c.createBufferSource();
    w.buffer = noise(c, 5);
    w.loop = true;
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 420;
    lp.Q.value = 0.6;
    const wg = c.createGain();
    wg.gain.value = 0.34;
    w.connect(lp);
    lp.connect(wg);
    wg.connect(amb!);
    lfo(c, lp.frequency, 0.06, 170);
    lfo(c, wg.gain, 0.05, 0.09);
    w.start();

    // ميّة: نويز في نطاق ضيّق
    const s = c.createBufferSource();
    s.buffer = noise(c, 5);
    s.loop = true;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 720;
    bp.Q.value = 0.9;
    const sg = c.createGain();
    sg.gain.value = 0.2;
    s.connect(bp);
    bp.connect(sg);
    sg.connect(amb!);
    lfo(c, sg.gain, 0.08, 0.08);
    s.start();

    birds(c);
}

/* رعد: نويز غليظ بيتلاشى ببطء، بيسمع كل شوية وانت في المطر */
function thunderBoom() {
    const c = ctx;
    if (!c || !amb || muted || hidden) return;
    const s = c.createBufferSource();
    s.buffer = noise(c, 2.4);
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 170;
    const g = c.createGain();
    const t = c.currentTime;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.42, t + 0.09);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.5);
    s.connect(lp);
    lp.connect(g);
    g.connect(amb);
    s.start(t);
    s.stop(t + 2.6);
}

function tone(freq: number, dur: number, type: OscillatorType, vol: number, at = 0) {
    const c = ctx;
    if (!c || !sfx || muted) return;
    const t = c.currentTime + at;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(sfx);
    o.start(t);
    o.stop(t + dur + 0.03);
}

export const snd = {
    start() {
        const c = make();
        if (!c) return;
        if (c.state === 'suspended') void c.resume();
        if (started) return;
        started = true;
        const g = master!.gain;
        g.cancelScheduledValues(c.currentTime);
        g.setValueAtTime(0.0001, c.currentTime);
        g.exponentialRampToValueAtTime(muted ? 0.0001 : VOL, c.currentTime + 1.4);
        ambience(c);
    },
    setMuted(m: boolean) {
        muted = m;
        if (!ctx || !master) return;
        const g = master.gain;
        g.cancelScheduledValues(ctx.currentTime);
        g.linearRampToValueAtTime(m ? 0.0001 : VOL, ctx.currentTime + 0.25);
        if (!m && ctx.state === 'suspended') void ctx.resume();
    },
    state() {
        return { started, muted, ctx: ctx ? ctx.state : 'none' };
    },
    /* المطر: طبقة نويز بتظهر وتختفي بهدوء، ومعاها رعد من وقت للتاني */
    rain(on: boolean) {
        const c = make();
        if (!c || !amb) return;
        if (on) {
            if (!rainSrc) {
                const src = c.createBufferSource();
                src.buffer = noise(c, 6);
                src.loop = true;
                const hp = c.createBiquadFilter();
                hp.type = 'highpass';
                hp.frequency.value = 650;
                const lp = c.createBiquadFilter();
                lp.type = 'lowpass';
                lp.frequency.value = 5200;
                const g = c.createGain();
                g.gain.value = 0.0001;
                src.connect(hp);
                hp.connect(lp);
                lp.connect(g);
                g.connect(amb);
                src.start();
                rainSrc = src;
                rainGain = g;
                const again = () => {
                    thunderBoom();
                    thunderTimer = window.setTimeout(again, 7000 + Math.random() * 11000);
                };
                thunderTimer = window.setTimeout(again, 2600);
            }
            rainGain!.gain.cancelScheduledValues(c.currentTime);
            rainGain!.gain.linearRampToValueAtTime(0.3, c.currentTime + 1.8);
        } else if (rainGain) {
            rainGain.gain.cancelScheduledValues(c.currentTime);
            rainGain.gain.linearRampToValueAtTime(0.0001, c.currentTime + 1.6);
            if (thunderTimer) {
                window.clearTimeout(thunderTimer);
                thunderTimer = null;
            }
        }
    },
    /* لما يخرج من اللعبة: نوقف الصوت كله لحد ما يرجع */
    suspend() {
        hidden = true;
        if (thunderTimer) {
            window.clearTimeout(thunderTimer);
            thunderTimer = null;
        }
        if (ctx && ctx.state === 'running') void ctx.suspend();
    },
    resume() {
        hidden = false;
        if (!ctx) return;
        if (ctx.state === 'suspended' && !muted) void ctx.resume();
    },
    collect() {
        tone(720, 0.1, 'triangle', 0.15);
        tone(1080, 0.1, 'triangle', 0.09, 0.05);
    },
    craft() {
        tone(523, 0.16, 'sine', 0.16);
        tone(784, 0.22, 'sine', 0.12, 0.12);
    },
    step() {
        tone(660, 0.12, 'triangle', 0.1);
    },
    levelUp() {
        [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'sine', 0.13, i * 0.1));
    },
    coin() {
        tone(1320, 0.08, 'square', 0.07);
        tone(1760, 0.12, 'square', 0.05, 0.07);
    },
    nope() {
        const now = Date.now();
        if (now - lastNope < 400) return;
        lastNope = now;
        tone(190, 0.16, 'sine', 0.1);
    },
};
