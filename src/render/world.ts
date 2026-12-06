/* كل رسم الجزيرة على الكانفس: أرض، ميّة، شجر، عناصر، مباني، لاعب.
   الدوال هنا بتاخد ctx وإحداثياتها بس، عشان App.tsx يفضل للعبة والحالة. */
import type { WorldNode, Landmark } from '../game/types';

export const WORLD = { w: 2400, h: 3200 };
export const CENTER = { x: 1200, y: 1600 };
/* الجزيرة الكبيرة: كل الإحداثيات القديمة (1000×1300) بتتحوّل بالمعامل ده */
export const SC = 2.4;
export const S2 = (x: number, y: number) => ({ x: Math.round(CENTER.x + (x - 500) * SC), y: Math.round(CENTER.y + (y - 650) * SC) });
export const POND = { x: S2(790, 800).x, y: S2(790, 800).y, rx: 230, ry: 163 };
/* تضاريس الجزيرة الجديدة */
export const MOUNTAIN = { x: S2(250, 300).x, y: S2(250, 300).y, rx: 430, ry: 330 };
export const RIVER: [number, number][] = [S2(330, 430), S2(430, 620), S2(600, 800), S2(790, 800)].map((v) => [v.x, v.y] as [number, number]);
export const FARM = { x: S2(230, 900).x, y: S2(230, 900).y, w: 460, h: 300 };
export const CAVE = { x: S2(380, 210).x, y: S2(380, 210).y };
export const CAMP = { x: S2(500, 660).x, y: S2(500, 660).y };
export const NO_SPAWN_R = 250;

export function wobble(a: number) {
    return 1 + 0.055 * Math.sin(a * 3 + 1.1) + 0.035 * Math.sin(a * 5 - 2.2) + 0.025 * Math.sin(a * 7 + 0.4);
}

export function blobPath(rx: number, ry: number): Path2D {
    const p = new Path2D();
    const n = 88;
    const pts: [number, number][] = [];
    for (let i = 0; i < n; i += 1) {
        const a = (i / n) * Math.PI * 2;
        const r = wobble(a);
        pts.push([CENTER.x + Math.cos(a) * rx * r, CENTER.y + Math.sin(a) * ry * r]);
    }
    const mid = (a: [number, number], b: [number, number]): [number, number] => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const first = mid(pts[n - 1], pts[0]);
    p.moveTo(first[0], first[1]);
    for (let i = 0; i < n; i += 1) {
        const cur = pts[i];
        const nxt = pts[(i + 1) % n];
        const m = mid(cur, nxt);
        p.quadraticCurveTo(cur[0], cur[1], m[0], m[1]);
    }
    p.closePath();
    return p;
}

export function drawWater(ctx: CanvasRenderingContext2D, camX: number, camY: number, w: number, h: number, t: number) {
    /* ميّة حقيقية: لون غامق في العمق، فيروز فاتح عند الشط، وموج بيتحرك */
    const g = ctx.createLinearGradient(0, camY, 0, camY + h);
    g.addColorStop(0, '#15505f');
    g.addColorStop(0.45, '#1e6b78');
    g.addColorStop(1, '#144a58');
    ctx.fillStyle = g;
    ctx.fillRect(camX, camY, w, h);

    /* عمق: دايرة فاتحة حوالين الجزيرة (الميّة الضحلة) وغامقة بعيد */
    const depth = ctx.createRadialGradient(CENTER.x, CENTER.y, 380, CENTER.x, CENTER.y, 1150);
    depth.addColorStop(0, 'rgba(120,205,210,0.55)');
    depth.addColorStop(0.35, 'rgba(70,165,180,0.30)');
    depth.addColorStop(0.7, 'rgba(12,62,78,0.35)');
    depth.addColorStop(1, 'rgba(8,44,60,0.55)');
    ctx.fillStyle = depth;
    ctx.fillRect(camX, camY, w, h);

    /* موج: صفوف متموّجة، كل صف سرعته وشفافيته مختلفة */
    const rows = Math.ceil(h / 34) + 3;
    const baseRow = Math.floor(camY / 34);
    for (let r = 0; r < rows; r += 1) {
        const y = (baseRow + r) * 34;
        const speed = 16 + ((r * 7) % 14);
        const amp = 2.4 + ((r * 3) % 3);
        const alpha = 0.06 + ((r * 5) % 7) * 0.018;
        ctx.strokeStyle = `rgba(220,248,252,${alpha.toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let x = camX - 24; x < camX + w + 24; x += 22) {
            const yy = y + Math.sin((x + t * speed) / 58 + r * 0.9) * amp;
            if (x === camX - 24) ctx.moveTo(x, yy);
            else ctx.lineTo(x, yy);
        }
        ctx.stroke();
    }

    /* لمعة الشمس على وش الميّة */
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 26; i += 1) {
        const px = CENTER.x - 900 + ((i * 173 + t * 26) % 1800);
        const py = CENTER.y - 900 + ((i * 271 + Math.sin(t * 0.7 + i) * 40 + 900) % 1800);
        const len = 6 + ((i * 5) % 9);
        const a = 0.10 + 0.16 * (0.5 + 0.5 * Math.sin(t * 1.6 + i * 1.7));
        ctx.strokeStyle = `rgba(255,255,255,${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + len, py);
        ctx.stroke();
    }
}

export function drawIsland(ctx: CanvasRenderingContext2D, sand: Path2D, grass: Path2D, t: number) {
    // الشاطئ
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.22)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = '#e8d8b2';
    ctx.fill(sand);
    ctx.restore();

    // رغوة الموج على الشط: دايرة فاتحة + خط متقطّع بيتحرك
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 10;
    ctx.stroke(sand);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 3;
    ctx.setLineDash([18, 26]);
    ctx.lineDashOffset = -t * 26;
    ctx.stroke(sand);
    ctx.setLineDash([]);
    ctx.restore();
    // حافة الميّة على الرمل
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    ctx.stroke(sand);

    // العشب
    ctx.fillStyle = '#7ea267';
    ctx.fill(grass);
    ctx.strokeStyle = 'rgba(63,94,58,0.35)';
    ctx.lineWidth = 6;
    ctx.stroke(grass);

    // بقع عشب أغمق وأفتح
    const spots = [
        [420, 560, 60, 34],
        [560, 880, 70, 40],
        [330, 720, 52, 30],
        [640, 640, 48, 26],
        [470, 1000, 64, 34],
        [700, 980, 46, 26],
        [380, 400, 44, 24],
    ];
    for (let i = 0; i < spots.length; i += 1) {
        const [x, y, rx, ry] = spots[i];
        ctx.fillStyle = i % 2 === 0 ? 'rgba(109,143,92,0.55)' : 'rgba(146,176,120,0.5)';
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    // البركة
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(POND.x, POND.y, POND.rx, POND.ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#6fb0b3';
    ctx.fill();
    ctx.strokeStyle = '#d8cba8';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(POND.x, POND.y, POND.rx * 0.7, POND.ry * 0.6, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    /* الجزيرة كلها أرض واحدة: مفيش تقسيم لمناطق ولا خطوط فاصلة */

    // شمس خفيفة
    const sun = ctx.createRadialGradient(180, 140, 20, 180, 140, 320);
    sun.addColorStop(0, 'rgba(255,246,214,0.20)');
    sun.addColorStop(1, 'rgba(255,246,214,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, WORLD.w, WORLD.h);
}

/* هالة متدرّجة جاهزة: بنرسمها مرة واحدة على كانفس صغير وبعدها بنعمل drawImage،
   بدل ما نعمل createRadialGradient كل فريم لكل عنصر (ده اللي كان بياكل وقت الرسم) */
const glowCache = new Map<string, HTMLCanvasElement>();
export function glowSprite(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: string) {
    const key = `${rgb}|${r}`;
    let c = glowCache.get(key);
    if (!c) {
        c = document.createElement('canvas');
        c.width = Math.ceil(r * 2);
        c.height = Math.ceil(r * 2);
        const g2 = c.getContext('2d');
        if (g2) {
            const grad = g2.createRadialGradient(r, r, r * 0.04, r, r, r);
            grad.addColorStop(0, `rgba(${rgb},1)`);
            grad.addColorStop(0.55, `rgba(${rgb},0.35)`);
            grad.addColorStop(1, `rgba(${rgb},0)`);
            g2.fillStyle = grad;
            g2.fillRect(0, 0, r * 2, r * 2);
        }
        glowCache.set(key, c);
    }
    ctx.drawImage(c, x - r, y - r);
}

/* أماكن مميزة في الجزيرة: بتتكتشف لما تمشي جنبها، وكل واحدة بتديك حاجة مرة واحدة */
export function drawLandmark(ctx: CanvasRenderingContext2D, lm: Landmark, t: number, found: boolean) {
    const { x, y } = lm;
    ctx.save();
    if (lm.kind === 'spring') {
        ctx.fillStyle = '#d9cba6';
        ctx.beginPath();
        ctx.ellipse(x, y, 34, 22, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#4f9fc4';
        ctx.beginPath();
        ctx.ellipse(x, y - 1, 26, 15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.55)';
        ctx.lineWidth = 1.6;
        const rr = 8 + ((t * 0.02) % 14);
        ctx.beginPath();
        ctx.ellipse(x, y - 1, rr, rr * 0.55, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#9a9a90';
        ctx.beginPath();
        ctx.arc(x - 26, y + 10, 5, 0, Math.PI * 2);
        ctx.arc(x + 24, y + 8, 4, 0, Math.PI * 2);
        ctx.fill();
    } else if (lm.kind === 'bigtree') {
        drawTree(ctx, x, y, 1.75);
        ctx.fillStyle = '#5d4530';
        ctx.beginPath();
        ctx.ellipse(x, y + 2, 16, 6, 0, 0, Math.PI * 2);
        ctx.fill();
    } else if (lm.kind === 'cave') {
        /* صخرة كبيرة والفتحة في قاعدتها، فاللاعب بيقف قصاد باب الكهف */
        ctx.fillStyle = 'rgba(0,0,0,0.12)';
        ctx.beginPath();
        ctx.ellipse(x, y + 8, 54, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#8e9498';
        ctx.beginPath();
        ctx.ellipse(x, y - 20, 52, 30, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#a7adb0';
        ctx.beginPath();
        ctx.ellipse(x - 18, y - 34, 18, 9, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#2f3336';
        ctx.beginPath();
        ctx.ellipse(x, y + 8, 14, 19, 0, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#a7adb0';
        ctx.beginPath();
        ctx.arc(x - 40, y + 2, 6, 0, Math.PI * 2);
        ctx.arc(x + 36, y + 4, 5, 0, Math.PI * 2);
        ctx.fill();
    } else if (lm.kind === 'wreck') {
        ctx.fillStyle = '#8a6a4a';
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(-0.18);
        ctx.fillRect(-34, -4, 68, 9);
        ctx.rotate(0.42);
        ctx.fillRect(-26, -2, 52, 8);
        ctx.restore();
        ctx.fillStyle = '#6d5138';
        ctx.fillRect(x + 6, y - 34, 6, 32);
        ctx.fillStyle = '#c8b48a';
        ctx.beginPath();
        ctx.moveTo(x + 12, y - 32);
        ctx.lineTo(x + 30, y - 22);
        ctx.lineTo(x + 12, y - 14);
        ctx.closePath();
        ctx.fill();
    } else if (lm.kind === 'reeds') {
        for (let i = 0; i < 6; i += 1) {
            const sx = x - 26 + i * 10;
            const h = 30 + ((i * 7) % 12);
            const sway = Math.sin(t / 700 + i) * 3;
            ctx.strokeStyle = '#8fae63';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(sx, y);
            ctx.quadraticCurveTo(sx + sway, y - h * 0.6, sx + sway * 1.6, y - h);
            ctx.stroke();
            ctx.fillStyle = '#c8a95e';
            ctx.beginPath();
            ctx.ellipse(sx + sway * 1.6, y - h - 3, 2.6, 6, 0, 0, Math.PI * 2);
            ctx.fill();
        }
    } else {
        ctx.fillStyle = '#7f8b7a';
        ctx.beginPath();
        ctx.ellipse(x, y, 26, 18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#3f9b7a';
        ctx.beginPath();
        ctx.arc(x - 8, y - 4, 4, 0, Math.PI * 2);
        ctx.arc(x + 6, y + 2, 3.4, 0, Math.PI * 2);
        ctx.arc(x + 1, y - 8, 2.6, 0, Math.PI * 2);
        ctx.fill();
    }
    if (found) {
        ctx.strokeStyle = 'rgba(255,246,214,0.55)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 6]);
        ctx.beginPath();
        ctx.ellipse(x, y + 4, 42, 26, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
    }
    ctx.restore();
}

export function drawTree(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
    castShadow(ctx, x + 2, y + 2, 24 * s, 9 * s, 0.24);

    ctx.fillStyle = '#6b4f36';
    ctx.beginPath();
    ctx.moveTo(x - 4 * s, y);
    ctx.lineTo(x - 2.5 * s, y - 26 * s);
    ctx.lineTo(x + 2.5 * s, y - 26 * s);
    ctx.lineTo(x + 4 * s, y);
    ctx.closePath();
    ctx.fill();

    const blobs: [number, number, number, string][] = [
        [0, -46, 20, '#3f6b48'],
        [-14, -34, 14, '#457450'],
        [15, -36, 15, '#39603f'],
        [-4, -58, 13, '#4d7d55'],
    ];
    for (const [bx, by, r, color] of blobs) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x + bx * s, y + by * s, r * s, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.beginPath();
    ctx.arc(x - 6 * s, y - 54 * s, 8 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(12,28,18,0.16)';
    ctx.beginPath();
    ctx.ellipse(x + 6 * s, y - 26 * s, 16 * s, 6 * s, 0, 0, Math.PI * 2);
    ctx.fill();
}

export function drawBush(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
    castShadow(ctx, x, y + 1, 16 * s, 6 * s, 0.2);
    const blobs: [number, number, number][] = [
        [0, -8, 11],
        [-9, -5, 8],
        [9, -6, 8],
    ];
    for (const [bx, by, r] of blobs) {
        ctx.fillStyle = '#5d8a5f';
        ctx.beginPath();
        ctx.arc(x + bx * s, y + by * s, r * s, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.fillStyle = 'rgba(220,240,210,0.25)';
    ctx.beginPath();
    ctx.arc(x - 4 * s, y - 12 * s, 5 * s, 0, Math.PI * 2);
    ctx.fill();
}

export function drawNode(ctx: CanvasRenderingContext2D, node: WorldNode, t: number, glow: boolean) {
    const { x, y } = node;
    if (glow) {
        const pulse = 0.5 + 0.5 * Math.sin(t * 3);
        ctx.strokeStyle = `rgba(115,168,154,${0.35 + pulse * 0.45})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(x, y - 4, 21 + pulse * 3, 0, Math.PI * 2);
        ctx.stroke();
    }

    if (node.taken) {
        ctx.globalAlpha = 0.18;
    }

    castShadow(ctx, x, y + 1, 17, 6, 0.2);

    switch (node.kind) {
        case 'flint':
        case 'core': {
            const big = node.kind === 'core';
            const w = big ? 30 : 17;
            const h = big ? 24 : 14;
            ctx.fillStyle = '#9aa1a4';
            ctx.beginPath();
            ctx.moveTo(x - w, y);
            ctx.lineTo(x - w * 0.5, y - h);
            ctx.lineTo(x + w * 0.4, y - h * 0.8);
            ctx.lineTo(x + w, y + 1);
            ctx.lineTo(x, y + 4);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#b9bfc1';
            ctx.beginPath();
            ctx.moveTo(x - w * 0.5, y - h);
            ctx.lineTo(x + w * 0.4, y - h * 0.8);
            ctx.lineTo(x + w * 0.1, y - h * 0.2);
            ctx.closePath();
            ctx.fill();
            break;
        }
        case 'pyrite': {
            ctx.fillStyle = '#b08a3c';
            ctx.beginPath();
            ctx.moveTo(x - 12, y - 4);
            ctx.lineTo(x - 2, y - 14);
            ctx.lineTo(x + 12, y - 6);
            ctx.lineTo(x + 12, y + 3);
            ctx.lineTo(x - 1, y + 6);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#d4ae5f';
            ctx.beginPath();
            ctx.moveTo(x - 2, y - 14);
            ctx.lineTo(x + 12, y - 6);
            ctx.lineTo(x + 2, y - 3);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = 'rgba(255,240,190,0.85)';
            ctx.beginPath();
            ctx.arc(x + 1, y - 7, 1.8, 0, Math.PI * 2);
            ctx.fill();
            break;
        }
        case 'limestone': {
            ctx.fillStyle = '#d8d3c6';
            ctx.beginPath();
            ctx.ellipse(x, y - 4, 15, 10, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#e7e3d8';
            ctx.beginPath();
            ctx.ellipse(x - 4, y - 7, 6, 4, 0, 0, Math.PI * 2);
            ctx.fill();
            break;
        }
        case 'clay': {
            ctx.fillStyle = '#a97a52';
            ctx.beginPath();
            ctx.ellipse(x, y - 2, 15, 8, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#bd8b60';
            ctx.beginPath();
            ctx.ellipse(x - 3, y - 4, 8, 4, 0, 0, Math.PI * 2);
            ctx.fill();
            break;
        }
        case 'pebble': {
            ctx.fillStyle = '#b6b2ac';
            ctx.beginPath();
            ctx.ellipse(x, y - 3, 9, 7, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#c9c5bf';
            ctx.beginPath();
            ctx.ellipse(x - 2, y - 5, 4, 3, 0, 0, Math.PI * 2);
            ctx.fill();
            break;
        }
        case 'grass-dry': {
            ctx.strokeStyle = '#c2a86a';
            ctx.lineWidth = 2.4;
            ctx.lineCap = 'round';
            const sway = Math.sin(t * 1.6 + x) * 1.6;
            const lines: [number, number, number, number][] = [
                [0, 0, -9 + sway, -22],
                [0, 0, -2 + sway, -26],
                [0, 0, 6 + sway, -21],
                [0, 0, 12 + sway, -14],
            ];
            for (const [x1, y1, x2, y2] of lines) {
                ctx.beginPath();
                ctx.moveTo(x + x1, y + y1);
                ctx.quadraticCurveTo(x + x2 * 0.6, y - 12, x + x2, y + y2);
                ctx.stroke();
            }
            break;
        }
        case 'grass-wet': {
            ctx.strokeStyle = '#6f9a5f';
            ctx.lineWidth = 2.6;
            ctx.lineCap = 'round';
            const sway = Math.sin(t * 1.6 + x) * 1.4;
            for (const [x2, y2] of [
                [-9, -20],
                [-1, -25],
                [8, -19],
            ]) {
                ctx.beginPath();
                ctx.moveTo(x, y);
                ctx.quadraticCurveTo(x + x2 * 0.6, y - 11, x + x2 + sway, y + y2);
                ctx.stroke();
            }
            ctx.fillStyle = 'rgba(150,205,225,0.9)';
            ctx.beginPath();
            ctx.arc(x + 7, y - 15, 2.4, 0, Math.PI * 2);
            ctx.fill();
            break;
        }
        case 'leaves-dry': {
            ctx.fillStyle = '#b08a52';
            ctx.beginPath();
            ctx.ellipse(x - 5, y - 4, 9, 5, -0.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#c39b60';
            ctx.beginPath();
            ctx.ellipse(x + 6, y - 3, 8, 4.5, 0.5, 0, Math.PI * 2);
            ctx.fill();
            break;
        }
        case 'leaves-wet': {
            ctx.fillStyle = '#6f8a55';
            ctx.beginPath();
            ctx.ellipse(x - 5, y - 4, 9, 5, -0.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#7f9a62';
            ctx.beginPath();
            ctx.ellipse(x + 6, y - 3, 8, 4.5, 0.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(150,205,225,0.9)';
            ctx.beginPath();
            ctx.arc(x + 9, y - 6, 2.2, 0, Math.PI * 2);
            ctx.fill();
            break;
        }
        case 'herb': {
            const sway = Math.sin(t * 1.3 + x) * 1.6;
            ctx.strokeStyle = '#4f7a45';
            ctx.lineWidth = 2;
            ctx.lineCap = 'round';
            for (const [dx, dy] of [
                [-6, -14],
                [0, -18],
                [6, -13],
            ]) {
                ctx.beginPath();
                ctx.moveTo(x, y);
                ctx.quadraticCurveTo(x + dx * 0.5, y - 8, x + dx + sway, y + dy);
                ctx.stroke();
            }
            ctx.fillStyle = '#e9f0dd';
            for (const [dx, dy] of [
                [-6, -15],
                [0, -19],
                [6, -14],
            ]) {
                ctx.beginPath();
                ctx.arc(x + dx + sway, y + dy, 2.6, 0, Math.PI * 2);
                ctx.fill();
            }
            break;
        }
        case 'wood': {
            ctx.save();
            ctx.translate(x, y - 3);
            ctx.rotate(-0.3);
            ctx.fillStyle = '#7d9a5c';
            ctx.beginPath();
            ctx.roundRect(-14, -3, 28, 6, 3);
            ctx.fill();
            ctx.fillStyle = '#94ac6d';
            ctx.beginPath();
            ctx.roundRect(-12, -2, 22, 2, 1);
            ctx.fill();
            ctx.restore();
            break;
        }
        case 'water': {
            ctx.strokeStyle = 'rgba(255,255,255,0.6)';
            ctx.lineWidth = 2;
            for (let i = 0; i < 3; i += 1) {
                const p = ((t * 0.6 + i * 0.33) % 1);
                ctx.globalAlpha = 0.7 * (1 - p);
                ctx.beginPath();
                ctx.ellipse(x, y - 2, 6 + p * 18, 3 + p * 8, 0, 0, Math.PI * 2);
                ctx.stroke();
            }
            ctx.globalAlpha = 1;
            break;
        }
        case 'fire': {
            ctx.strokeStyle = '#8d9497';
            ctx.lineWidth = 3;
            for (let i = 0; i < 8; i += 1) {
                const a = (i / 8) * Math.PI * 2;
                ctx.fillStyle = i % 2 === 0 ? '#a7aeb0' : '#8d9497';
                ctx.beginPath();
                ctx.ellipse(x + Math.cos(a) * 17, y + Math.sin(a) * 8, 5, 4, 0, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.fillStyle = '#6b4f36';
            ctx.beginPath();
            ctx.roundRect(x - 11, y - 6, 22, 5, 2);
            ctx.fill();
            ctx.beginPath();
            ctx.roundRect(x - 11, y - 1, 22, 5, 2);
            ctx.fill();
            break;
        }
        case 'gen': {
            const c = node.gen?.color || '#999';
            const sh = node.gen?.shape || 'rock';
            ctx.fillStyle = c;
            if (sh === 'rock') {
                ctx.beginPath();
                ctx.moveTo(x - 15, y);
                ctx.lineTo(x - 8, y - 14);
                ctx.lineTo(x + 7, y - 12);
                ctx.lineTo(x + 15, y + 1);
                ctx.lineTo(x, y + 4);
                ctx.closePath();
                ctx.fill();
                ctx.fillStyle = 'rgba(255,255,255,0.28)';
                ctx.beginPath();
                ctx.moveTo(x - 8, y - 14);
                ctx.lineTo(x + 7, y - 12);
                ctx.lineTo(x + 2, y - 4);
                ctx.closePath();
                ctx.fill();
            } else if (sh === 'gem') {
                ctx.beginPath();
                ctx.moveTo(x, y - 17);
                ctx.lineTo(x + 11, y - 6);
                ctx.lineTo(x, y + 4);
                ctx.lineTo(x - 11, y - 6);
                ctx.closePath();
                ctx.fill();
                ctx.fillStyle = 'rgba(255,255,255,0.4)';
                ctx.beginPath();
                ctx.moveTo(x, y - 17);
                ctx.lineTo(x + 11, y - 6);
                ctx.lineTo(x, y - 7);
                ctx.closePath();
                ctx.fill();
            } else if (sh === 'leaf') {
                ctx.strokeStyle = c;
                ctx.lineWidth = 2.6;
                ctx.lineCap = 'round';
                const sway = Math.sin(t * 1.6 + x) * 1.6;
                for (const [x2, y2] of [[-10, -22], [-2, -27], [7, -23], [13, -15]]) {
                    ctx.beginPath();
                    ctx.moveTo(x, y);
                    ctx.quadraticCurveTo(x + x2 * 0.6, y - 12, x + x2 + sway, y + y2);
                    ctx.stroke();
                }
            } else if (sh === 'stick') {
                ctx.save();
                ctx.translate(x, y - 3);
                ctx.rotate(-0.3);
                ctx.beginPath();
                ctx.roundRect(-14, -3, 28, 6, 3);
                ctx.fill();
                ctx.restore();
            } else if (sh === 'drop') {
                ctx.beginPath();
                ctx.moveTo(x, y - 20);
                ctx.quadraticCurveTo(x + 13, y - 4, x, y + 1);
                ctx.quadraticCurveTo(x - 13, y - 4, x, y - 20);
                ctx.fill();
                ctx.fillStyle = 'rgba(255,255,255,0.5)';
                ctx.beginPath();
                ctx.arc(x - 3, y - 8, 2.4, 0, Math.PI * 2);
                ctx.fill();
            } else {
                ctx.beginPath();
                ctx.ellipse(x, y - 3, 15, 8, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = 'rgba(255,255,255,0.28)';
                ctx.beginPath();
                ctx.ellipse(x - 3, y - 5, 8, 4, 0, 0, Math.PI * 2);
                ctx.fill();
            }
            break;
        }
        case 'climb': {
            /* ممر تسلّق: حيطة صخر بحرفين وسلّم */
            ctx.fillStyle = '#8d8b83';
            ctx.beginPath();
            ctx.moveTo(x - 46, y + 6);
            ctx.lineTo(x - 30, y - 46);
            ctx.lineTo(x + 6, y - 62);
            ctx.lineTo(x + 40, y - 34);
            ctx.lineTo(x + 46, y + 6);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#a5a29a';
            ctx.beginPath();
            ctx.moveTo(x - 30, y - 46);
            ctx.lineTo(x + 6, y - 62);
            ctx.lineTo(x + 4, y - 40);
            ctx.lineTo(x - 24, y - 28);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#7a5a34';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(x - 12, y + 2);
            ctx.lineTo(x - 4, y - 52);
            ctx.moveTo(x + 10, y + 2);
            ctx.lineTo(x + 18, y - 52);
            ctx.stroke();
            ctx.lineWidth = 3;
            for (let i = 0; i < 6; i += 1) {
                const ly = y - 2 - i * 9;
                ctx.beginPath();
                ctx.moveTo(x - 12 + i * 1.4, ly);
                ctx.lineTo(x + 10 + i * 1.4, ly);
                ctx.stroke();
            }
            break;
        }
        case 'farm': {
            /* أرض الزرع: تراب محروث وخطوط وشوي نبات */
            ctx.fillStyle = '#8a6a44';
            ctx.beginPath();
            ctx.moveTo(x - 44, y + 8);
            ctx.lineTo(x - 38, y - 20);
            ctx.lineTo(x + 38, y - 20);
            ctx.lineTo(x + 44, y + 8);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = 'rgba(60,42,26,0.55)';
            ctx.lineWidth = 2.5;
            for (let i = 0; i < 4; i += 1) {
                const fy = y - 14 + i * 6;
                ctx.beginPath();
                ctx.moveTo(x - 36 + i, fy);
                ctx.lineTo(x + 36 - i, fy);
                ctx.stroke();
            }
            ctx.strokeStyle = '#4f7d3a';
            ctx.lineWidth = 2;
            for (let i = 0; i < 5; i += 1) {
                const gx = x - 28 + i * 14;
                ctx.beginPath();
                ctx.moveTo(gx, y - 16);
                ctx.lineTo(gx - 3, y - 26);
                ctx.moveTo(gx, y - 16);
                ctx.lineTo(gx + 4, y - 25);
                ctx.stroke();
            }
            break;
        }
        case 'cavemouth': {
            /* فم الكهف: صخر غامق وفتحة */
            ctx.fillStyle = '#7c7a72';
            ctx.beginPath();
            ctx.moveTo(x - 50, y + 6);
            ctx.lineTo(x - 40, y - 40);
            ctx.lineTo(x - 8, y - 58);
            ctx.lineTo(x + 26, y - 50);
            ctx.lineTo(x + 50, y - 8);
            ctx.lineTo(x + 46, y + 6);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#171b1e';
            ctx.beginPath();
            ctx.moveTo(x - 26, y + 4);
            ctx.quadraticCurveTo(x - 22, y - 34, x + 2, y - 36);
            ctx.quadraticCurveTo(x + 26, y - 32, x + 26, y + 4);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#2a3034';
            ctx.beginPath();
            ctx.ellipse(x, y - 4, 20, 9, 0, 0, Math.PI * 2);
            ctx.fill();
            break;
        }
        case 'orevein': {
            /* عرق معدن في صخر الكهف */
            const col = node.item === 'iron' ? '#b9b3ab' : node.item === 'copper' ? '#3f9d74' : '#26292c';
            const hi = node.item === 'iron' ? '#e0dbd3' : node.item === 'copper' ? '#63c79a' : '#3d4246';
            ctx.fillStyle = '#5c5f63';
            ctx.beginPath();
            ctx.moveTo(x - 30, y + 6);
            ctx.lineTo(x - 22, y - 26);
            ctx.lineTo(x + 4, y - 34);
            ctx.lineTo(x + 30, y - 16);
            ctx.lineTo(x + 28, y + 6);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = col;
            for (let i = 0; i < 5; i += 1) {
                const ox = -20 + i * 10;
                const oy = -18 + (i % 3) * 7;
                ctx.beginPath();
                ctx.ellipse(x + ox, y + oy, 5, 3.4, 0.4, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.fillStyle = hi;
            for (let i = 0; i < 3; i += 1) {
                const ox = -14 + i * 12;
                ctx.beginPath();
                ctx.ellipse(x + ox, y - 20 + i * 4, 2.2, 1.6, 0.4, 0, Math.PI * 2);
                ctx.fill();
            }
            break;
        }
        default:
            break;
    }
    ctx.globalAlpha = 1;
}

/* ---------- الجزيرة اللي بتكبر مع التقدّم ---------- */

export function drawPath(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(203,176,128,0.9)';
    ctx.lineWidth = 26;
    ctx.beginPath();
    ctx.moveTo(500, 690);
    ctx.quadraticCurveTo(370, 630, 262, 520);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(520, 712);
    ctx.quadraticCurveTo(640, 820, 712, 898);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(176,146,96,0.45)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(500, 690);
    ctx.quadraticCurveTo(370, 630, 262, 520);
    ctx.stroke();
    ctx.restore();
}

export function drawHut(ctx: CanvasRenderingContext2D, x: number, y: number) {
    castShadow(ctx, x, y, 30, 10, 0.2);
    ctx.save();
    ctx.fillStyle = '#d9c39a';
    ctx.fillRect(x - 46, y - 40, 92, 58);
    ctx.fillStyle = '#8a5f3a';
    ctx.beginPath();
    ctx.moveTo(x - 60, y - 36);
    ctx.lineTo(x, y - 94);
    ctx.lineTo(x + 60, y - 36);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#6b4a2c';
    ctx.fillRect(x - 12, y - 18, 24, 36);
    ctx.fillStyle = '#f3e2b0';
    ctx.fillRect(x + 20, y - 26, 16, 14);
    ctx.restore();
}

export function drawFarm(ctx: CanvasRenderingContext2D, x: number, y: number, t: number) {
    ctx.save();
    for (let i = 0; i < 3; i += 1) {
        const ry = y + i * 26;
        ctx.fillStyle = '#7a5a3a';
        ctx.fillRect(x - 72, ry - 8, 144, 16);
        for (let j = 0; j < 6; j += 1) {
            const gx = x - 60 + j * 24;
            const sway = Math.sin(t / 600 + j + i) * 2;
            ctx.strokeStyle = '#3f7a45';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(gx, ry);
            ctx.lineTo(gx + sway, ry - 14);
            ctx.stroke();
            ctx.fillStyle = '#6cae5a';
            ctx.beginPath();
            ctx.arc(gx + sway, ry - 15, 2.6, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    ctx.restore();
}

export function drawFactory(ctx: CanvasRenderingContext2D, x: number, y: number, t: number) {
    ctx.save();
    ctx.fillStyle = '#9aa3a8';
    ctx.fillRect(x - 50, y - 60, 100, 60);
    ctx.fillStyle = '#7d868b';
    ctx.fillRect(x + 10, y - 112, 22, 52);
    ctx.fillStyle = '#c9d0d4';
    ctx.fillRect(x - 52, y - 70, 104, 10);
    ctx.fillStyle = '#5d666a';
    ctx.fillRect(x - 30, y - 44, 26, 20);
    for (let i = 0; i < 4; i += 1) {
        const k = (t / 1600 + i / 4) % 1;
        const sy = y - 112 - k * 96;
        const r = 7 + k * 16;
        ctx.fillStyle = `rgba(214,218,220,${0.45 * (1 - k)})`;
        ctx.beginPath();
        ctx.arc(x + 21 + Math.sin(k * 6) * 9, sy, r, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
}

/* ظل بيتحدف ناحية واحدة، وده اللي بيدي إحساس إن فيه شمس */
export function castShadow(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, a = 0.16) {
    const g = ctx.createRadialGradient(x + rx * 0.25, y, 1, x + rx * 0.25, y, rx);
    g.addColorStop(0, `rgba(30,44,36,${a})`);
    g.addColorStop(1, 'rgba(30,44,36,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x + rx * 0.25, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
}

type PlayerPose = { x: number; y: number; dir: number; moving: boolean; anim: number; work?: boolean; carry?: boolean };

/* الشخصية: دراعات ورجلين بمفاصل، مشاية، ووقفة شغل */
export function drawPlayer(ctx: CanvasRenderingContext2D, p: PlayerPose, t: number, shirt = '#e6d8b6') {
    const skin = '#e8b98d';
    const skinDark = '#cf9a6d';
    const pants = '#3f4a52';
    const walk = p.moving && !p.work;
    const ph = p.anim * 9;
    const swing = walk ? Math.sin(ph) : 0;
    const bob = walk ? Math.abs(Math.sin(ph)) * 2.2 : Math.sin(t * 1.8) * 0.6;
    const lean = walk ? 0.04 : 0;
    const y = p.y - bob;
    const dir = p.dir >= 0 ? 1 : -1;

    ctx.save();
    ctx.translate(p.x, y);

    /* ظل */
    const sh = ctx.createRadialGradient(3, 2, 1, 3, 2, 15);
    sh.addColorStop(0, 'rgba(24,38,30,0.34)');
    sh.addColorStop(1, 'rgba(24,38,30,0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(3, 2, 15, 5.6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(lean * dir);

    const hipY = -23;
    const shoY = -41;

    /* ---------- الرجلين ---------- */
    const leg = (side: number, phase: number) => {
        const s = walk ? Math.sin(phase) : 0;
        const bend = walk ? Math.max(0, -Math.cos(phase)) * 0.7 : 0.06;
        const hx = side * 3.6;
        const kneeX = hx + s * 4.2;
        const kneeY = hipY + 11 - Math.abs(s) * 0.8;
        const footX = kneeX + s * 4.4 + (walk ? 0 : side * 0.6);
        const footY = -1 - Math.max(0, s) * 3.2 + bend * 0.6;
        ctx.strokeStyle = pants;
        ctx.lineWidth = 5.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(hx, hipY);
        ctx.lineTo(kneeX, kneeY);
        ctx.stroke();
        ctx.strokeStyle = '#33404a';
        ctx.lineWidth = 4.4;
        ctx.beginPath();
        ctx.moveTo(kneeX, kneeY);
        ctx.lineTo(footX, footY);
        ctx.stroke();
        /* فردة الحزام */
        ctx.fillStyle = '#2b343b';
        ctx.beginPath();
        ctx.ellipse(footX + dir * 1.4, footY + 0.6, 3.8, 2.1, 0, 0, Math.PI * 2);
        ctx.fill();
    };
    leg(-1, ph + Math.PI);
    leg(1, ph);

    /* ---------- الجسم ---------- */
    const torso = ctx.createLinearGradient(-8, shoY, 9, hipY);
    torso.addColorStop(0, shirt);
    torso.addColorStop(0.55, shirt);
    torso.addColorStop(1, 'rgba(0,0,0,0.16)');
    ctx.fillStyle = torso;
    ctx.beginPath();
    ctx.moveTo(-7.4, shoY + 1);
    ctx.quadraticCurveTo(-8.6, hipY - 6, -6.6, hipY + 1.5);
    ctx.lineTo(6.6, hipY + 1.5);
    ctx.quadraticCurveTo(8.6, hipY - 6, 7.4, shoY + 1);
    ctx.quadraticCurveTo(0, shoY - 2.6, -7.4, shoY + 1);
    ctx.closePath();
    ctx.fill();
    /* حزام */
    ctx.fillStyle = '#8a6a3e';
    ctx.beginPath();
    ctx.roundRect(-7, hipY - 4.4, 14, 3.6, 1.6);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.roundRect(-5.6, shoY + 2, 2.2, 11, 1);
    ctx.fill();

    /* ---------- الدراعات ---------- */
    const arm = (side: number, phase: number) => {
        const s = walk ? Math.sin(phase) : 0;
        const sx = side * 6.6;
        const sy = shoY + 2.5;
        let ex: number;
        let ey: number;
        let hx2: number;
        let hy2: number;
        if (p.carry) {
            ex = side * 8.2;
            ey = sy + 8;
            hx2 = side * 3.4;
            hy2 = sy + 4.6;
        } else if (p.work) {
            const beat = Math.sin(t * 7) * 3.2;
            ex = side * 7.6;
            ey = sy + 7.5;
            hx2 = side * 4.4 + dir * (6 + beat);
            hy2 = sy + 6.5 + Math.cos(t * 7) * 2;
        } else {
            ex = sx + s * 2.2;
            ey = sy + 8.4;
            hx2 = sx + s * 4.4;
            hy2 = sy + 15.4;
        }
        ctx.strokeStyle = shirt;
        ctx.lineWidth = 4.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.strokeStyle = skin;
        ctx.lineWidth = 3.8;
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(hx2, hy2);
        ctx.stroke();
        ctx.fillStyle = skinDark;
        ctx.beginPath();
        ctx.arc(hx2, hy2, 2.2, 0, Math.PI * 2);
        ctx.fill();
    };
    arm(-1, ph);
    arm(1, ph + Math.PI);

    /* لو شايل حاجة */
    if (p.carry) {
        ctx.fillStyle = '#b98a55';
        ctx.beginPath();
        ctx.roundRect(-6, shoY + 2, 12, 8, 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.beginPath();
        ctx.roundRect(-4.6, shoY + 3, 3, 5.6, 1);
        ctx.fill();
    }

    /* ---------- الرقبة والراس ---------- */
    ctx.fillStyle = skinDark;
    ctx.fillRect(-2.4, shoY - 3.4, 4.8, 4.4);
    const headY = shoY - 10.4;
    const headX = dir * 0.8;
    const head = ctx.createRadialGradient(headX - 2.4, headY - 2.6, 1, headX, headY, 9);
    head.addColorStop(0, '#f4cda4');
    head.addColorStop(1, skin);
    ctx.fillStyle = head;
    ctx.beginPath();
    ctx.ellipse(headX, headY, 7.6, 8.1, 0, 0, Math.PI * 2);
    ctx.fill();
    /* ودن */
    ctx.fillStyle = skinDark;
    ctx.beginPath();
    ctx.ellipse(headX - dir * 7.1, headY + 0.4, 1.9, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
    /* شعر */
    ctx.fillStyle = '#2f2822';
    ctx.beginPath();
    ctx.ellipse(headX, headY - 2.6, 7.9, 6.2, 0, Math.PI * 0.98, Math.PI * 2.02);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(headX - 7.6, headY - 2.4);
    ctx.quadraticCurveTo(headX - 4, headY - 9.4, headX + 1.2, headY - 8.2);
    ctx.quadraticCurveTo(headX - 2.6, headY - 5.4, headX - 1.2, headY - 1.8);
    ctx.closePath();
    ctx.fill();
    /* عين وشفة */
    ctx.fillStyle = '#2b241f';
    const ex2 = headX + dir * 2.2;
    ctx.beginPath();
    ctx.ellipse(ex2, headY + 0.2, 1.25, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(43,36,31,0.55)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(ex2 - 1.6, headY - 2.4);
    ctx.lineTo(ex2 + 1.8, headY - 2.8);
    ctx.stroke();
    ctx.fillStyle = 'rgba(207,154,109,0.85)';
    ctx.beginPath();
    ctx.ellipse(headX + dir * 5.6, headY + 2.6, 1.4, 1, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

/* ---------------- the page ---------------- */


/* ================= المدينة اللي بتكبر مع العصور =================
   كل حاجة ليها مكان ثابت في المدينة، والمرحلة اللي وصلها اللاعب هي اللي
   بتحدد إيه اللي ظهر: خيام، أكواخ، سور وبير، مداخن وطرق، ونور كهربا. */

export type CityPiece = { kind: 'tent' | 'rack' | 'hut' | 'pots' | 'wall' | 'well' | 'chimney' | 'shed' | 'road' | 'lamp' | 'wires'; x: number; y: number; stage: number; a?: number };

export const CITY_PIECES: CityPiece[] = [
    { kind: 'tent', x: 430, y: 720, stage: 1 },
    { kind: 'tent', x: 570, y: 690, stage: 1 },
    { kind: 'rack', x: 500, y: 780, stage: 1 },
    { kind: 'hut', x: 380, y: 640, stage: 2 },
    { kind: 'hut', x: 620, y: 620, stage: 2 },
    { kind: 'pots', x: 470, y: 700, stage: 2 },
    { kind: 'wall', x: 500, y: 560, stage: 3, a: 300 },
    { kind: 'wall', x: 500, y: 860, stage: 3, a: 260 },
    { kind: 'well', x: 545, y: 745, stage: 3 },
    { kind: 'chimney', x: 690, y: 700, stage: 4 },
    { kind: 'shed', x: 330, y: 780, stage: 4 },
    { kind: 'road', x: 500, y: 660, stage: 4, a: 210 },
    { kind: 'lamp', x: 450, y: 640, stage: 5 },
    { kind: 'lamp', x: 555, y: 640, stage: 5 },
    { kind: 'lamp', x: 500, y: 830, stage: 5 },
    { kind: 'wires', x: 500, y: 640, stage: 5, a: 110 },
];

function drawTent(ctx: CanvasRenderingContext2D, x: number, y: number) {
    castShadow(ctx, x, y, 28, 9, 0.2);
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 30, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b99a6b';
    ctx.beginPath();
    ctx.moveTo(x - 30, y);
    ctx.lineTo(x, y - 46);
    ctx.lineTo(x + 30, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#a3855b';
    ctx.beginPath();
    ctx.moveTo(x - 8, y);
    ctx.lineTo(x, y - 46);
    ctx.lineTo(x + 8, y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#7c6540';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y - 46);
    ctx.lineTo(x, y - 56);
    ctx.stroke();
}

function drawRack(ctx: CanvasRenderingContext2D, x: number, y: number, t: number) {
    ctx.strokeStyle = '#7c6540';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 26, y);
    ctx.lineTo(x - 26, y - 34);
    ctx.moveTo(x + 26, y);
    ctx.lineTo(x + 26, y - 34);
    ctx.moveTo(x - 28, y - 32);
    ctx.lineTo(x + 28, y - 32);
    ctx.stroke();
    for (let i = 0; i < 3; i += 1) {
        const sway = Math.sin(t / 900 + i) * 2;
        ctx.fillStyle = '#c9a06a';
        ctx.beginPath();
        ctx.ellipse(x - 16 + i * 16 + sway, y - 22, 5, 9, 0, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawPots(ctx: CanvasRenderingContext2D, x: number, y: number) {
    for (let i = 0; i < 3; i += 1) {
        ctx.fillStyle = i === 1 ? '#b8724a' : '#a5623d';
        ctx.beginPath();
        ctx.ellipse(x + i * 14 - 14, y - (i === 1 ? 12 : 6), 8, i === 1 ? 11 : 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.beginPath();
        ctx.ellipse(x + i * 14 - 16, y - (i === 1 ? 16 : 9), 3, 4, 0, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawWallRun(ctx: CanvasRenderingContext2D, x: number, y: number, len: number) {
    const bricks = Math.round(len / 22);
    for (let i = 0; i < bricks; i += 1) {
        const bx = x - len / 2 + i * 22;
        ctx.fillStyle = i % 2 ? '#b6a48c' : '#a8957d';
        ctx.fillRect(bx, y - 16, 20, 16);
        ctx.fillStyle = 'rgba(0,0,0,0.12)';
        ctx.fillRect(bx, y - 2, 20, 2);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.10)';
    ctx.fillRect(x - len / 2, y, len, 4);
}

function drawWell(ctx: CanvasRenderingContext2D, x: number, y: number) {
    ctx.fillStyle = '#9a8f7c';
    ctx.beginPath();
    ctx.ellipse(x, y, 22, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6f6656';
    ctx.beginPath();
    ctx.ellipse(x, y - 2, 17, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7c6540';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 18, y - 4);
    ctx.lineTo(x - 18, y - 34);
    ctx.moveTo(x + 18, y - 4);
    ctx.lineTo(x + 18, y - 34);
    ctx.moveTo(x - 22, y - 34);
    ctx.lineTo(x + 22, y - 34);
    ctx.stroke();
    ctx.fillStyle = '#c9a06a';
    ctx.fillRect(x - 3, y - 34, 6, 10);
}

function drawChimney(ctx: CanvasRenderingContext2D, x: number, y: number, t: number) {
    ctx.fillStyle = '#a8957d';
    ctx.fillRect(x - 10, y - 54, 20, 54);
    ctx.fillStyle = '#8e7d68';
    ctx.fillRect(x - 13, y - 58, 26, 8);
    for (let i = 0; i < 3; i += 1) {
        const p = ((t / 1800 + i * 0.33) % 1);
        ctx.globalAlpha = 0.28 * (1 - p);
        ctx.fillStyle = '#cfc9bd';
        ctx.beginPath();
        ctx.arc(x + Math.sin(p * 6 + i) * 8, y - 62 - p * 44, 8 + p * 12, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = 1;
}

function drawShed(ctx: CanvasRenderingContext2D, x: number, y: number) {
    ctx.fillStyle = '#8a6a4a';
    ctx.fillRect(x - 26, y - 30, 52, 30);
    ctx.fillStyle = '#6d5138';
    ctx.beginPath();
    ctx.moveTo(x - 32, y - 30);
    ctx.lineTo(x, y - 46);
    ctx.lineTo(x + 32, y - 30);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3f3a30';
    ctx.fillRect(x - 6, y - 18, 12, 18);
}

function drawRoad(ctx: CanvasRenderingContext2D, x: number, y: number, len: number) {
    ctx.fillStyle = 'rgba(150,132,104,0.5)';
    ctx.fillRect(x - len / 2, y - 14, len, 28);
    ctx.fillStyle = 'rgba(120,104,80,0.35)';
    for (let i = 0; i < 5; i += 1) ctx.fillRect(x - len / 2 + i * 42, y - 12, 30, 4);
}

function drawLamp(ctx: CanvasRenderingContext2D, x: number, y: number, t: number) {
    ctx.strokeStyle = '#4a4a44';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - 52);
    ctx.stroke();
    const on = 0.55 + Math.sin(t / 700) * 0.1;
    ctx.globalAlpha = on;
    glowSprite(ctx, x, y - 54, 26, '255,226,150');
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#fff3c9';
    ctx.beginPath();
    ctx.arc(x, y - 54, 5, 0, Math.PI * 2);
    ctx.fill();
}

function drawWires(ctx: CanvasRenderingContext2D, x: number, y: number, len: number) {
    ctx.strokeStyle = 'rgba(40,44,42,0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x - len / 2, y - 52);
    ctx.quadraticCurveTo(x, y - 40, x + len / 2, y - 52);
    ctx.stroke();
}

export function drawCityPiece(ctx: CanvasRenderingContext2D, p: CityPiece, t: number) {
    if (p.kind === 'tent') drawTent(ctx, p.x, p.y);
    else if (p.kind === 'rack') drawRack(ctx, p.x, p.y, t);
    else if (p.kind === 'hut') drawHut(ctx, p.x, p.y);
    else if (p.kind === 'pots') drawPots(ctx, p.x, p.y);
    else if (p.kind === 'wall') drawWallRun(ctx, p.x, p.y, p.a || 220);
    else if (p.kind === 'well') drawWell(ctx, p.x, p.y);
    else if (p.kind === 'chimney') drawChimney(ctx, p.x, p.y, t);
    else if (p.kind === 'shed') drawShed(ctx, p.x, p.y);
    else if (p.kind === 'road') drawRoad(ctx, p.x, p.y, p.a || 200);
    else if (p.kind === 'lamp') drawLamp(ctx, p.x, p.y, t);
    else if (p.kind === 'wires') drawWires(ctx, p.x, p.y, p.a || 100);
}

/* ================= اختراع كل عصر وله مكانه ================= */

export type InventionKind = 'pottery' | 'furnace' | 'forge' | 'wall' | 'glass' | 'mill' | 'engine' | 'lamp' | 'bench' | 'mast' | 'computer' | 'press' | 'clock' | 'telegraph';

export type Invention = { lvl: number; name: string; kind: InventionKind; x: number; y: number };

export const INVENTIONS: Invention[] = [
    { lvl: 2, name: 'أواني فخارية', kind: 'pottery', x: S2(360, 700).x, y: S2(360, 700).y },
    { lvl: 3, name: 'فرن صهر النحاس', kind: 'furnace', x: S2(645, 705).x, y: S2(645, 705).y },
    { lvl: 4, name: 'ورشة الحدّاد', kind: 'forge', x: S2(705, 770).x, y: S2(705, 770).y },
    { lvl: 5, name: 'سور المدينة والشادوف', kind: 'wall', x: S2(300, 770).x, y: S2(300, 770).y },
    { lvl: 6, name: 'بيت الزجاج والعدسة', kind: 'glass', x: S2(762, 645).x, y: S2(762, 645).y },
    { lvl: 7, name: 'الطاحونة', kind: 'mill', x: S2(228, 575).x, y: S2(228, 575).y },
    { lvl: 8, name: 'المحرك البخاري', kind: 'engine', x: S2(645, 865).x, y: S2(645, 865).y },
    { lvl: 9, name: 'المولّد واللمبة', kind: 'lamp', x: S2(430, 600).x, y: S2(430, 600).y },
    { lvl: 10, name: 'ورشة الإلكترونيات', kind: 'bench', x: S2(565, 590).x, y: S2(565, 590).y },
    { lvl: 11, name: 'برج الراديو', kind: 'mast', x: S2(790, 545).x, y: S2(790, 545).y },
    { lvl: 12, name: 'الحاسبة', kind: 'computer', x: S2(365, 870).x, y: S2(365, 870).y },
    { lvl: 13, name: 'المطبعة', kind: 'press', x: S2(430, 1010).x, y: S2(430, 1010).y },
    { lvl: 14, name: 'برج الساعة', kind: 'clock', x: S2(700, 560).x, y: S2(700, 560).y },
    { lvl: 15, name: 'محطة التلغراف', kind: 'telegraph', x: S2(300, 640).x, y: S2(300, 640).y },
];

export function drawInvention(ctx: CanvasRenderingContext2D, inv: Invention, t: number, hot: boolean) {
    const { x, y } = inv;
    if (hot) {
        ctx.strokeStyle = `rgba(255,206,120,${0.45 + Math.sin(t / 260) * 0.25})`;
        ctx.lineWidth = 2.4;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.ellipse(x, y + 4, 40, 22, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
    }
    if (inv.kind === 'pottery') {
        ctx.fillStyle = '#8a6a4a';
        ctx.fillRect(x - 22, y - 10, 44, 8);
        ctx.fillStyle = '#a5623d';
        ctx.beginPath();
        ctx.ellipse(x, y - 18, 11, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        drawPots(ctx, x + 26, y);
    } else if (inv.kind === 'furnace') {
        ctx.fillStyle = '#a08058';
        ctx.beginPath();
        ctx.moveTo(x - 24, y);
        ctx.lineTo(x - 14, y - 40);
        ctx.lineTo(x + 14, y - 40);
        ctx.lineTo(x + 24, y);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#e8853a';
        ctx.beginPath();
        ctx.ellipse(x, y - 6, 8, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.5;
        glowSprite(ctx, x, y - 8, 26, '255,150,70');
        ctx.globalAlpha = 1;
    } else if (inv.kind === 'forge') {
        ctx.fillStyle = '#6e7479';
        ctx.fillRect(x - 18, y - 12, 36, 12);
        ctx.fillStyle = '#4d5256';
        ctx.fillRect(x - 6, y - 22, 14, 10);
        ctx.fillStyle = '#8a6a4a';
        ctx.fillRect(x + 16, y - 26, 6, 26);
        ctx.globalAlpha = 0.4;
        glowSprite(ctx, x - 20, y - 10, 22, '255,140,60');
        ctx.globalAlpha = 1;
    } else if (inv.kind === 'wall') {
        drawWallRun(ctx, x, y, 120);
        ctx.strokeStyle = '#7c6540';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x + 40, y);
        ctx.lineTo(x + 40, y - 44);
        ctx.lineTo(x + 70, y - 52);
        ctx.stroke();
        ctx.fillStyle = '#8a6a4a';
        ctx.fillRect(x + 66, y - 56, 10, 8);
    } else if (inv.kind === 'glass') {
        ctx.fillStyle = '#9aa1a4';
        ctx.fillRect(x - 20, y - 34, 40, 34);
        ctx.fillStyle = '#cfe6ea';
        ctx.fillRect(x - 12, y - 28, 10, 12);
        ctx.fillRect(x + 2, y - 26, 8, 10);
        ctx.strokeStyle = '#6d5138';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x + 22, y);
        ctx.lineTo(x + 22, y - 20);
        ctx.stroke();
        ctx.fillStyle = 'rgba(190,225,235,0.85)';
        ctx.beginPath();
        ctx.ellipse(x + 22, y - 26, 9, 12, 0, 0, Math.PI * 2);
        ctx.fill();
    } else if (inv.kind === 'mill') {
        ctx.fillStyle = '#8a6a4a';
        ctx.fillRect(x - 26, y - 40, 40, 40);
        ctx.fillStyle = '#6d5138';
        ctx.beginPath();
        ctx.moveTo(x - 30, y - 40);
        ctx.lineTo(x - 6, y - 56);
        ctx.lineTo(x + 18, y - 40);
        ctx.closePath();
        ctx.fill();
        const a = t / 900;
        ctx.save();
        ctx.translate(x + 26, y - 26);
        ctx.rotate(a);
        for (let i = 0; i < 6; i += 1) {
            ctx.rotate(Math.PI / 3);
            ctx.fillStyle = '#a3855b';
            ctx.fillRect(-2.5, -20, 5, 20);
        }
        ctx.restore();
        ctx.fillStyle = '#5d4530';
        ctx.beginPath();
        ctx.arc(x + 26, y - 26, 4, 0, Math.PI * 2);
        ctx.fill();
    } else if (inv.kind === 'engine') {
        ctx.fillStyle = '#6e7479';
        ctx.fillRect(x - 24, y - 26, 48, 26);
        const a = t / 320;
        ctx.save();
        ctx.translate(x + 30, y - 22);
        ctx.rotate(a);
        ctx.strokeStyle = '#4d5256';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.moveTo(-12, 0);
        ctx.lineTo(12, 0);
        ctx.moveTo(0, -12);
        ctx.lineTo(0, 12);
        ctx.stroke();
        ctx.restore();
        const p = (t / 1400) % 1;
        ctx.globalAlpha = 0.3 * (1 - p);
        ctx.fillStyle = '#d8d8d2';
        ctx.beginPath();
        ctx.arc(x - 18, y - 34 - p * 24, 6 + p * 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
    } else if (inv.kind === 'lamp') {
        ctx.fillStyle = '#4a4a44';
        ctx.fillRect(x - 16, y - 12, 32, 12);
        ctx.strokeStyle = '#4a4a44';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x, y - 12);
        ctx.lineTo(x, y - 56);
        ctx.stroke();
        const on = 0.6 + Math.sin(t / 640) * 0.12;
        ctx.globalAlpha = on;
        glowSprite(ctx, x, y - 58, 30, '255,232,160');
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#fff6d0';
        ctx.beginPath();
        ctx.arc(x, y - 58, 5.5, 0, Math.PI * 2);
        ctx.fill();
    } else if (inv.kind === 'bench') {
        ctx.fillStyle = '#8a6a4a';
        ctx.fillRect(x - 26, y - 24, 52, 8);
        ctx.fillRect(x - 22, y - 16, 5, 16);
        ctx.fillRect(x + 17, y - 16, 5, 16);
        ctx.fillStyle = '#2f6b4f';
        ctx.fillRect(x - 14, y - 32, 20, 10);
        ctx.fillStyle = `rgba(160,255,200,${0.5 + Math.sin(t / 400) * 0.3})`;
        ctx.fillRect(x - 12, y - 30, 4, 3);
        ctx.fillRect(x - 5, y - 30, 4, 3);
    } else if (inv.kind === 'mast') {
        ctx.strokeStyle = '#5c6166';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y - 84);
        ctx.moveTo(x - 14, y);
        ctx.lineTo(x, y - 60);
        ctx.moveTo(x + 14, y);
        ctx.lineTo(x, y - 60);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(120,200,255,0.5)';
        ctx.lineWidth = 2;
        for (let i = 1; i <= 3; i += 1) {
            const r = 10 + i * 9 + Math.sin(t / 500 + i) * 2;
            ctx.beginPath();
            ctx.arc(x, y - 84, r, -Math.PI * 0.75, -Math.PI * 0.25);
            ctx.stroke();
        }
        ctx.fillStyle = '#ff6b5a';
        ctx.beginPath();
        ctx.arc(x, y - 88, 3, 0, Math.PI * 2);
        ctx.fill();
    } else if (inv.kind === 'press') {
        ctx.fillStyle = '#8a6a4a';
        ctx.fillRect(x - 26, y - 34, 8, 34);
        ctx.fillRect(x + 18, y - 34, 8, 34);
        ctx.fillRect(x - 26, y - 38, 52, 7);
        ctx.fillStyle = '#9aa1a4';
        ctx.fillRect(x - 18, y - 22, 36, 8);
        ctx.fillStyle = '#f2efe6';
        ctx.fillRect(x - 20, y - 12, 40, 3);
        ctx.strokeStyle = '#6d5138';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x + 26, y - 34);
        ctx.lineTo(x + 44, y - 46);
        ctx.stroke();
    } else if (inv.kind === 'clock') {
        ctx.fillStyle = '#b7ad9a';
        ctx.fillRect(x - 16, y - 54, 32, 54);
        ctx.fillStyle = '#8f8677';
        ctx.beginPath();
        ctx.moveTo(x - 22, y - 54);
        ctx.lineTo(x, y - 74);
        ctx.lineTo(x + 22, y - 54);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fdf6e2';
        ctx.beginPath();
        ctx.arc(x, y - 36, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#22332f';
        ctx.lineWidth = 1.6;
        const ca = t / 1400;
        ctx.beginPath();
        ctx.moveTo(x, y - 36);
        ctx.lineTo(x + Math.cos(ca) * 6, y - 36 + Math.sin(ca) * 6);
        ctx.moveTo(x, y - 36);
        ctx.lineTo(x + Math.cos(ca * 12) * 4, y - 36 + Math.sin(ca * 12) * 4);
        ctx.stroke();
    } else if (inv.kind === 'telegraph') {
        ctx.fillStyle = '#6d5138';
        ctx.fillRect(x - 2, y - 46, 4, 46);
        ctx.fillStyle = '#8a6a4a';
        ctx.fillRect(x - 22, y - 44, 44, 4);
        ctx.strokeStyle = '#b87333';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x - 22, y - 40);
        ctx.quadraticCurveTo(x, y - 30, x + 22, y - 40);
        ctx.stroke();
        ctx.fillStyle = '#4a5257';
        ctx.fillRect(x + 12, y - 14, 22, 6);
        ctx.fillStyle = '#b87333';
        ctx.fillRect(x + 26, y - 20, 4, 8);
    } else {
        ctx.fillStyle = '#8a6a4a';
        ctx.fillRect(x - 26, y - 26, 52, 10);
        ctx.fillRect(x - 22, y - 16, 5, 16);
        ctx.fillRect(x + 17, y - 16, 5, 16);
        ctx.fillStyle = '#2b3238';
        ctx.fillRect(x - 18, y - 44, 30, 18);
        ctx.fillStyle = `rgba(120,220,180,${0.45 + Math.sin(t / 300) * 0.25})`;
        ctx.fillRect(x - 14, y - 40, 22, 10);
    }
}

/* المخترع: شخصية واقفة في المدينة بتدي تلميح */
export const GURU = { x: S2(588, 748).x, y: S2(588, 748).y };

export function drawInventor(ctx: CanvasRenderingContext2D, t: number, near: boolean) {
    const { x, y } = GURU;
    const bob = Math.sin(t / 900) * 1.4;
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    /* الجسم */
    ctx.fillStyle = '#5d6a63';
    ctx.beginPath();
    ctx.roundRect(x - 9, y - 22 + bob, 18, 24, 5);
    ctx.fill();
    /* الراس */
    ctx.fillStyle = '#e8c9a0';
    ctx.beginPath();
    ctx.arc(x, y - 29 + bob, 7.5, 0, Math.PI * 2);
    ctx.fill();
    /* قبعة */
    ctx.fillStyle = '#8a5a12';
    ctx.beginPath();
    ctx.roundRect(x - 12, y - 35 + bob, 24, 4, 2);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(x - 7, y - 43 + bob, 14, 9, 3);
    ctx.fill();
    /* شنب */
    ctx.fillStyle = '#4a3a2a';
    ctx.beginPath();
    ctx.roundRect(x - 5, y - 26 + bob, 10, 2.4, 1.2);
    ctx.fill();
    /* علامة فوقه لما تقرب */
    if (near) {
        ctx.fillStyle = '#22332f';
        ctx.beginPath();
        ctx.roundRect(x - 9, y - 58 + bob, 18, 14, 4);
        ctx.fill();
        ctx.fillStyle = '#fdf6e2';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('؟', x, y - 47 + bob);
        ctx.textAlign = 'left';
    }
}

/* حاجات العصر: منصّة صغيرة في الجزيرة، عليها حاجة لسه ما اكتشفتهاش */
export type Prop = { id: string; x: number; y: number; color: string; found: boolean };

const PROP_COLORS = ['#b87333', '#8a5a12', '#5d7a4a', '#4a6fa8', '#8f5a7a', '#7a6a4a'];

export function drawProp(ctx: CanvasRenderingContext2D, p: Prop, t: number) {
    const { x, y } = p;
    castShadow(ctx, x, y + 2, 20, 7, 0.22);
    /* المنصّة */
    const base = ctx.createLinearGradient(x - 12, y - 12, x + 12, y);
    base.addColorStop(0, '#c3b498');
    base.addColorStop(1, '#8d8069');
    ctx.fillStyle = base;
    ctx.beginPath();
    ctx.roundRect(x - 12, y - 10, 24, 10, 3);
    ctx.fill();
    ctx.fillStyle = '#cfc2a8';
    ctx.beginPath();
    ctx.roundRect(x - 13, y - 13, 26, 4, 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(x - 11, y - 3.5, 22, 1.6);
    if (!p.found) {
        /* لسه مستخبية: علامة صغيرة وهاديّة */
        const bob = Math.sin(t / 900 + x) * 1.1;
        ctx.fillStyle = 'rgba(46,66,58,0.34)';
        ctx.beginPath();
        ctx.arc(x, y - 17 + bob, 5.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(253,246,226,0.82)';
        ctx.font = 'bold 8px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('؟', x, y - 14.2 + bob);
        ctx.textAlign = 'left';
    } else {
        /* الحاجة ظاهرة */
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.roundRect(x - 7, y - 27, 14, 15, 3);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.beginPath();
        ctx.roundRect(x - 5, y - 25, 4, 10, 2);
        ctx.fill();
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(x, y - 31, 4, 0, Math.PI * 2);
        ctx.fill();
    }
    /* لمعة خفيفة */
    ctx.globalAlpha = p.found ? 0.16 + Math.sin(t / 900 + x) * 0.06 : 0.06;
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(x, y - 20, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
}

export function propColor(i: number): string {
    return PROP_COLORS[i % PROP_COLORS.length];
}

/* المنصّة القديمة: مكان واحد بيلمّ حاجات العصور اللي فاتت اللي ما اتكشفتش */
export function drawOldStand(ctx: CanvasRenderingContext2D, x: number, y: number, n: number, t: number) {
    castShadow(ctx, x, y + 2, 38, 13, 0.26);
    const base = ctx.createLinearGradient(x - 30, y - 16, x + 30, y);
    base.addColorStop(0, '#c8bda6');
    base.addColorStop(1, '#8b8069');
    ctx.fillStyle = base;
    ctx.beginPath();
    ctx.roundRect(x - 30, y - 14, 60, 14, 4);
    ctx.fill();
    ctx.fillStyle = '#d8cfba';
    ctx.beginPath();
    ctx.roundRect(x - 31, y - 18, 62, 5, 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.10)';
    ctx.fillRect(x - 28, y - 6, 56, 2);
    /* علامات صغيرة مكدّسة */
    const show = Math.min(n, 6);
    for (let i = 0; i < show; i += 1) {
        const bx = x - ((show - 1) * 7) / 2 + i * 7;
        const bob = Math.sin(t / 900 + i) * 1.1;
        ctx.fillStyle = 'rgba(46,66,58,0.34)';
        ctx.beginPath();
        ctx.arc(bx, y - 24 + bob, 4.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(253,246,226,0.85)';
        ctx.font = 'bold 7px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('؟', bx, y - 21.6 + bob);
        ctx.textAlign = 'left';
    }
    /* عدّاد */
    if (n > 0) {
        ctx.fillStyle = 'rgba(34,51,47,0.72)';
        ctx.beginPath();
        ctx.roundRect(x - 11, y - 44, 22, 13, 6);
        ctx.fill();
        ctx.fillStyle = '#fdf6e2';
        ctx.font = 'bold 9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(String(n), x, y - 34.5);
        ctx.textAlign = 'left';
    }
}
