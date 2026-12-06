import type { Thing } from './types';

/* رسم الحاجات: كل حاجة ليها صورة.
   - الحاجات المشهورة (أول 5 عصور) ليها رسمة متعمولة.
   - الباقي بيتولّد من الهاش: شكل ثابت لكل حاجة بلون العصر، فمفيش صورتين متشابهين. */

export const ERA_INK: Record<number, { bg: string; fg: string; ac: string }> = {
    1: { bg: '#f3e7cf', fg: '#6b4f36', ac: '#c2703a' },
    2: { bg: '#f1e6d0', fg: '#7a5334', ac: '#b06a3c' },
    3: { bg: '#efe4cc', fg: '#6d5a3a', ac: '#9c7b3c' },
    4: { bg: '#eae6d6', fg: '#4f5a4a', ac: '#8a7c4a' },
    5: { bg: '#e7e9de', fg: '#3f5348', ac: '#2f8b6f' },
    6: { bg: '#e6e9e2', fg: '#3a4f52', ac: '#2f6d7a' },
    7: { bg: '#e6e8ea', fg: '#33465c', ac: '#3a6ea5' },
    8: { bg: '#e8e7ee', fg: '#3b3a56', ac: '#5b5aa0' },
    9: { bg: '#eae6e2', fg: '#453a34', ac: '#a06a3a' },
    10: { bg: '#e9e6df', fg: '#41403a', ac: '#8a8a3a' },
    11: { bg: '#e6e8e4', fg: '#37423c', ac: '#4a8a5a' },
    12: { bg: '#e5e7e8', fg: '#33444a', ac: '#3a7a8a' },
    13: { bg: '#e4e6ea', fg: '#2f3d4a', ac: '#3a5a9a' },
    14: { bg: '#e6e4ea', fg: '#3a3350', ac: '#6a4aa0' },
    15: { bg: '#e3e6e8', fg: '#2c3a44', ac: '#2f8b8b' },
};

const KEYWORDS: [string[], string][] = [
    [['النار', 'نار'], 'fire'],
    [['حجر', 'صوان'], 'stone'],
    [['حبل', 'خيط', 'لِيف'], 'rope'],
    [['إبرة', 'ابر'], 'needle'],
    [['سلة'], 'basket'],
    [['فخار', 'إناء', 'جرة', 'زير'], 'pot'],
    [['مركب', 'قارب', 'سفينة'], 'boat'],
    [['مجداف'], 'oar'],
    [['طحن', 'رحاية'], 'grind'],
    [['فخ', 'شبكة', 'صيد'], 'net'],
    [['رسم', 'نقش'], 'paint'],
    [['مزمار', 'ناي'], 'flute'],
    [['خيمة', 'بيت'], 'hut'],
    [['لمبة', 'فتيل', 'قنديل', 'سراج'], 'lamp'],
    [['قار', 'زفت'], 'tar'],
    [['طوب', 'لبن'], 'brick'],
    [['فرن', 'تنور'], 'oven'],
    [['مخزن', 'صومعة'], 'granary'],
    [['بير', 'بئر'], 'well'],
    [['حصيرة', 'سجادة'], 'mat'],
    [['منجل', 'فأس', 'بلطة'], 'sickle'],
    [['قوس', 'سهم'], 'bow'],
    [['عجلة', 'دولاب'], 'wheel'],
    [['محراث', 'حرث'], 'plough'],
    [['نول', 'نسيج'], 'loom'],
    [['خنجر', 'سكين', 'سيف'], 'blade'],
    [['نحاس', 'حديد', 'معدن'], 'metal'],
    [['مرآة'], 'mirror'],
    [['ميزان'], 'scale'],
    [['شراع'], 'sail'],
    [['زجاج'], 'glass'],
    [['ورق', 'ورقة'], 'paper'],
    [['قلم', 'حبر', 'كتابة'], 'pen'],
    [['عملة', 'نقود', 'فلوس'], 'coin'],
    [['ساعة', 'بندول'], 'clock'],
    [['بوصلة'], 'compass'],
    [['منشار'], 'saw'],
    [['مسمار', 'برغي'], 'nail'],
    [['طاحونة', 'هوا'], 'mill'],
    [['مضخة', 'طلمبة'], 'pump'],
    [['تلسكوب', 'مقراب'], 'telescope'],
    [['نظارة'], 'glasses'],
    [['مصباح', 'كهربا'], 'bulb'],
    [['بطارية'], 'battery'],
    [['تليفون', 'موبايل', 'هاتف'], 'phone'],
    [['راديو'], 'radio'],
    [['طيارة', 'طيران'], 'plane'],
    [['صاروخ'], 'rocket'],
    [['كمبيوتر', 'حاسب'], 'computer'],
    [['شمسية', 'خلية'], 'solar'],
    [['كابل', 'سلك'], 'cable'],
    [['ريلاي', 'ترانزستور'], 'chip'],
    [['قنبلة', 'بارود'], 'bomb'],
    [['محرك', 'موتور', 'بخار'], 'engine'],
    [['تلفزيون', 'شاشة'], 'tv'],
    [['قمر صناعي'], 'satellite'],
];

/* استثناءات: أسماء بتاخد رسمة محددة قبل مطابقة الكلمات العامة */
const EXACT: Record<string, string | null> = {
    'لمبة الزيت الحجري': 'lamp',
    'حجر الطحن': 'grind',
    'المرآة الحجرية': 'mirror',
    'عجلة الفخار': 'wheel',
    'السنارة': null,
    'البيرة': null,
    'القوس المعماري': null,
    'البرونز': 'metal',
    'العملة المعدنية': 'coin',
    'الحديد': 'metal',
    'الشراع': 'sail',
    'المحراث': 'plough',
    'المنجل': 'sickle',
    'المسمار': 'nail',
    'المنشار': 'saw',
};

function glyphOf(name: string): string | null {
    if (name in EXACT) return EXACT[name];
    for (const [keys, id] of KEYWORDS) {
        if (keys.some((k) => name.includes(k))) return id;
    }
    return null;
}

function hash(s: string): number {
    let h = 2166136261;
    for (let i = 0; i < s.length; i += 1) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
}

/* أشكال متولّدة: عيلة شكل + تفاصيل من الهاش، ثابتة لكل حاجة */
function Generated({ id, era }: { id: string; era: number }) {
    const h = hash(id);
    const ink = ERA_INK[era] || ERA_INK[1];
    const fam = h % 5;
    const rot = (h % 7) * 5 - 15;
    const accent = h % 3;
    return (
        <g transform={`rotate(${rot} 50 52)`}>
            {fam === 0 ? <circle cx="50" cy="52" r="26" fill={ink.fg} /> : null}
            {fam === 1 ? <rect x="26" y="28" width="48" height="48" rx="10" fill={ink.fg} /> : null}
            {fam === 2 ? <path d="M50 24 L76 76 H24 Z" fill={ink.fg} /> : null}
            {fam === 3 ? <path d="M28 60 Q50 22 72 60 Q72 78 50 78 Q28 78 28 60 Z" fill={ink.fg} /> : null}
            {fam === 4 ? <path d="M30 34 H70 V52 Q70 78 50 78 Q30 78 30 52 Z" fill={ink.fg} /> : null}
            <circle cx={accent === 0 ? 50 : 40} cy={accent === 0 ? 52 : 46} r="9" fill={ink.ac} />
            {accent !== 1 ? <rect x="44" y="62" width="14" height="8" rx="3" fill={ink.bg} /> : null}
            {accent === 2 ? <circle cx="62" cy="60" r="5" fill={ink.bg} /> : null}
        </g>
    );
}

function Glyph({ g, ink }: { g: string; ink: { bg: string; fg: string; ac: string } }) {
    const { fg, ac } = ink;
    switch (g) {
        case 'fire':
            return (<g><path d="M50 22 Q64 44 58 56 Q70 52 66 68 Q62 80 50 80 Q38 80 34 68 Q30 54 42 50 Q36 36 50 22 Z" fill={ac} /><path d="M50 46 Q58 58 54 68 Q50 76 46 68 Q42 58 50 46 Z" fill={fg} /></g>);
        case 'stone':
            return (<g><path d="M28 62 L38 34 L62 30 L74 54 L64 74 L36 74 Z" fill={fg} /><path d="M38 34 L62 30 L54 48 L40 50 Z" fill={ac} /></g>);
        case 'rope':
            return (<g><path d="M18 34 C38 22 62 22 82 34" stroke={fg} strokeWidth="8" fill="none" strokeLinecap="round" /><path d="M18 46 C38 34 62 34 82 46" stroke={ac} strokeWidth="8" fill="none" strokeLinecap="round" /><path d="M18 58 C38 46 62 46 82 58" stroke={fg} strokeWidth="8" fill="none" strokeLinecap="round" /><path d="M18 70 C38 58 62 58 82 70" stroke={ac} strokeWidth="8" fill="none" strokeLinecap="round" /><path d="M30 28 L26 76" stroke={fg} strokeWidth="2" opacity=".5" /><path d="M52 22 L52 72" stroke={ac} strokeWidth="2" opacity=".5" /><path d="M72 28 L76 76" stroke={fg} strokeWidth="2" opacity=".5" /></g>);
        case 'needle':
            return (<g><path d="M26 74 L66 30" stroke={fg} strokeWidth="6" strokeLinecap="round" /><ellipse cx="70" cy="26" rx="7" ry="4" fill={ac} transform="rotate(-45 70 26)" /><path d="M30 70 L44 56" stroke={ac} strokeWidth="3" /></g>);
        case 'basket':
            return (<g><path d="M26 44 H74 L68 78 H32 Z" fill={fg} /><path d="M34 44 Q50 22 66 44" stroke={ac} strokeWidth="5" fill="none" /><path d="M34 58 H66" stroke={ink.bg} strokeWidth="3" /></g>);
        case 'pot':
            return (<g><path d="M32 40 Q30 78 50 78 Q70 78 68 40 Z" fill={fg} /><rect x="28" y="32" width="44" height="10" rx="5" fill={ac} /></g>);
        case 'boat':
            return (<g><path d="M20 58 H80 L68 78 H32 Z" fill={fg} /><path d="M50 20 V58" stroke={ac} strokeWidth="4" /><path d="M52 24 L74 54 H52 Z" fill={ac} /></g>);
        case 'oar':
            return (<g><path d="M28 78 L64 26" stroke={fg} strokeWidth="6" strokeLinecap="round" /><ellipse cx="70" cy="24" rx="12" ry="8" fill={ac} transform="rotate(-52 70 24)" /></g>);
        case 'grind':
            return (<g><ellipse cx="50" cy="66" rx="28" ry="12" fill={fg} /><rect x="44" y="34" width="12" height="24" rx="6" fill={ac} /><ellipse cx="50" cy="34" rx="14" ry="6" fill={ac} /></g>);
        case 'net':
            return (<g>{[0, 1, 2, 3].map((i) => <path key={i} d={`M${24 + i * 17} 28 L${32 + i * 17} 76`} stroke={fg} strokeWidth="3" />)}{[0, 1, 2].map((i) => <path key={i} d={`M22 ${40 + i * 15} H78`} stroke={ac} strokeWidth="3" />)}</g>);
        case 'paint':
            return (<g><rect x="24" y="30" width="52" height="42" rx="6" fill={ink.bg} stroke={fg} strokeWidth="3" /><circle cx="40" cy="48" r="7" fill={ac} /><path d="M52 62 L68 44" stroke={fg} strokeWidth="5" strokeLinecap="round" /></g>);
        case 'flute':
            return (<g><rect x="20" y="44" width="60" height="12" rx="6" fill={fg} transform="rotate(-14 50 50)" />{[0, 1, 2].map((i) => <circle key={i} cx={38 + i * 14} cy={48 - i * 3} r="3" fill={ink.bg} />)}</g>);
        case 'hut':
            return (<g><path d="M50 22 L80 52 H20 Z" fill={ac} /><rect x="32" y="52" width="36" height="26" fill={fg} /><rect x="45" y="62" width="10" height="16" fill={ink.bg} /></g>);
        case 'lamp':
            return (<g><path d="M34 56 Q34 76 50 76 Q66 76 66 56 Z" fill={fg} /><path d="M50 30 Q60 44 50 56 Q40 44 50 30 Z" fill={ac} /></g>);
        case 'tar':
            return (<g><path d="M24 70 Q40 52 50 58 Q62 46 76 70 Z" fill={fg} /><ellipse cx="50" cy="72" rx="26" ry="6" fill={ac} /></g>);
        case 'brick':
            return (<g><rect x="24" y="34" width="52" height="16" rx="3" fill={fg} /><rect x="30" y="52" width="52" height="16" rx="3" fill={ac} /></g>);
        case 'oven':
            return (<g><path d="M26 74 V50 Q50 26 74 50 V74 Z" fill={fg} /><path d="M40 74 V58 Q50 48 60 58 V74 Z" fill={ac} /></g>);
        case 'granary':
            return (<g><path d="M34 78 V42 Q50 22 66 42 V78 Z" fill={fg} /><path d="M42 78 V50 H58 V78" fill={ac} /></g>);
        case 'well':
            return (<g><rect x="30" y="48" width="40" height="30" fill={fg} /><path d="M24 48 H76" stroke={ac} strokeWidth="6" /><path d="M40 34 H60" stroke={ac} strokeWidth="4" /></g>);
        case 'mat':
            return (<g><rect x="22" y="40" width="56" height="34" rx="4" fill={fg} />{[0, 1, 2, 3].map((i) => <path key={i} d={`M${28 + i * 13} 40 V74`} stroke={ac} strokeWidth="3" />)}</g>);
        case 'sickle':
            return (<g><path d="M30 70 Q26 34 62 28 Q44 42 44 70 Z" fill={fg} /><rect x="26" y="66" width="20" height="8" rx="4" fill={ac} transform="rotate(-20 36 70)" /></g>);
        case 'bow':
            return (<g><path d="M34 24 Q72 50 34 76" stroke={fg} strokeWidth="6" fill="none" /><path d="M34 24 L34 76" stroke={ac} strokeWidth="2" /><path d="M30 50 H72" stroke={ac} strokeWidth="4" /></g>);
        case 'wheel':
            return (<g><circle cx="50" cy="52" r="26" fill="none" stroke={fg} strokeWidth="7" />{[0, 45, 90, 135].map((a) => <path key={a} d={`M50 26 L50 78`} stroke={ac} strokeWidth="3" transform={`rotate(${a} 50 52)`} />)}<circle cx="50" cy="52" r="5" fill={fg} /></g>);
        case 'plough':
            return (<g><path d="M22 62 H56" stroke={fg} strokeWidth="7" strokeLinecap="round" /><path d="M56 62 L74 76" stroke={fg} strokeWidth="7" strokeLinecap="round" /><path d="M40 62 L44 44" stroke={ac} strokeWidth="6" strokeLinecap="round" /></g>);
        case 'loom':
            return (<g><rect x="24" y="26" width="52" height="52" rx="4" fill="none" stroke={fg} strokeWidth="5" />{[0, 1, 2, 3].map((i) => <path key={i} d={`M${32 + i * 13} 26 V78`} stroke={ac} strokeWidth="3" />)}</g>);
        case 'blade':
            return (<g><path d="M28 72 L64 32 L70 38 L34 78 Z" fill={fg} /><rect x="24" y="70" width="16" height="8" rx="4" fill={ac} transform="rotate(-45 32 74)" /></g>);
        case 'metal':
            return (<g><path d="M30 68 L44 34 H58 L72 68 Z" fill={fg} /><path d="M44 34 H58 L52 52 Z" fill={ac} /></g>);
        case 'mirror':
            return (<g><ellipse cx="50" cy="46" rx="22" ry="26" fill={fg} /><ellipse cx="50" cy="46" rx="16" ry="20" fill={ac} opacity="0.6" /><rect x="46" y="72" width="8" height="10" rx="3" fill={ac} /></g>);
        case 'scale':
            return (<g><path d="M50 24 V74" stroke={fg} strokeWidth="5" /><path d="M26 36 H74" stroke={fg} strokeWidth="5" /><path d="M26 36 L18 56 H34 Z" fill={ac} /><path d="M74 36 L66 56 H82 Z" fill={ac} /></g>);
        case 'sail':
            return (<g><path d="M50 22 V74" stroke={fg} strokeWidth="4" /><path d="M52 26 Q78 44 52 70 Z" fill={ac} /><path d="M24 74 H76" stroke={fg} strokeWidth="5" /></g>);
        case 'glass':
            return (<g><path d="M36 26 H64 L58 58 Q50 70 42 58 Z" fill={ac} opacity="0.75" /><path d="M50 70 V80" stroke={fg} strokeWidth="5" /></g>);
        case 'paper':
            return (<g><path d="M30 24 H62 L72 36 V78 H30 Z" fill={fg} /><path d="M62 24 V36 H72" fill={ac} />{[0, 1, 2].map((i) => <path key={i} d={`M38 ${48 + i * 10} H64`} stroke={ink.bg} strokeWidth="3" />)}</g>);
        case 'pen':
            return (<g><path d="M30 74 L38 50 L64 24 L70 30 L44 56 Z" fill={fg} /><path d="M38 50 L44 56" stroke={ac} strokeWidth="3" /><path d="M30 74 L34 62" stroke={ac} strokeWidth="5" /></g>);
        case 'coin':
            return (<g><circle cx="50" cy="52" r="24" fill={ac} /><circle cx="50" cy="52" r="17" fill="none" stroke={fg} strokeWidth="3" /><path d="M50 40 V64" stroke={fg} strokeWidth="4" /></g>);
        case 'clock':
            return (<g><circle cx="50" cy="52" r="26" fill={fg} /><circle cx="50" cy="52" r="20" fill={ink.bg} /><path d="M50 52 V36" stroke={fg} strokeWidth="4" /><path d="M50 52 L62 58" stroke={ac} strokeWidth="4" /></g>);
        case 'compass':
            return (<g><circle cx="50" cy="52" r="26" fill={fg} /><path d="M50 34 L58 62 L50 56 L42 62 Z" fill={ac} /></g>);
        case 'saw':
            return (<g><path d="M24 60 H76 V70 L64 62 L56 70 L48 62 L40 70 L32 62 L24 70 Z" fill={fg} /><rect x="24" y="48" width="52" height="10" rx="4" fill={ac} /></g>);
        case 'nail':
            return (<g><rect x="46" y="24" width="10" height="40" fill={fg} /><circle cx="51" cy="70" r="8" fill={ac} /><rect x="30" y="24" width="42" height="8" rx="4" fill={ac} /></g>);
        case 'mill':
            return (<g><circle cx="50" cy="50" r="10" fill={fg} />{[0, 60, 120].map((a) => <path key={a} d="M50 50 L50 20" stroke={ac} strokeWidth="7" strokeLinecap="round" transform={`rotate(${a} 50 50)`} />)}</g>);
        case 'pump':
            return (<g><rect x="34" y="40" width="32" height="38" rx="6" fill={fg} /><rect x="46" y="24" width="8" height="20" fill={ac} /><path d="M66 54 H78" stroke={ac} strokeWidth="6" /></g>);
        case 'telescope':
            return (<g><rect x="22" y="44" width="56" height="14" rx="7" fill={fg} transform="rotate(-18 50 50)" /><circle cx="76" cy="36" r="8" fill={ac} /></g>);
        case 'glasses':
            return (<g><circle cx="36" cy="52" r="14" fill="none" stroke={fg} strokeWidth="5" /><circle cx="66" cy="52" r="14" fill="none" stroke={fg} strokeWidth="5" /><path d="M50 52 H52" stroke={ac} strokeWidth="5" /></g>);
        case 'bulb':
            return (<g><circle cx="50" cy="46" r="22" fill={ac} opacity="0.85" /><rect x="42" y="66" width="16" height="14" rx="4" fill={fg} /></g>);
        case 'battery':
            return (<g><rect x="28" y="36" width="44" height="40" rx="6" fill={fg} /><rect x="62" y="48" width="8" height="16" rx="3" fill={ac} /><path d="M44 44 L56 58 H48 L54 70" stroke={ink.bg} strokeWidth="4" fill="none" /></g>);
        case 'phone':
            return (<g><rect x="34" y="22" width="32" height="58" rx="8" fill={fg} /><rect x="38" y="30" width="24" height="38" rx="3" fill={ink.bg} /><circle cx="50" cy="74" r="3" fill={ac} /></g>);
        case 'radio':
            return (<g><rect x="24" y="38" width="52" height="36" rx="6" fill={fg} /><circle cx="40" cy="56" r="9" fill={ink.bg} /><path d="M56 46 V66" stroke={ac} strokeWidth="5" /><path d="M50 38 L66 22" stroke={ac} strokeWidth="3" /></g>);
        case 'plane':
            return (<g><path d="M20 54 L80 34 L62 54 L70 74 L56 58 Z" fill={fg} /><path d="M40 50 L52 54" stroke={ac} strokeWidth="4" /></g>);
        case 'rocket':
            return (<g><path d="M50 20 Q66 44 58 70 H42 Q34 44 50 20 Z" fill={fg} /><circle cx="50" cy="44" r="7" fill={ink.bg} /><path d="M42 70 L50 84 L58 70" fill={ac} /></g>);
        case 'computer':
            return (<g><rect x="24" y="30" width="52" height="34" rx="4" fill={fg} /><rect x="30" y="36" width="40" height="22" fill={ink.bg} /><rect x="38" y="68" width="24" height="8" rx="3" fill={ac} /></g>);
        case 'solar':
            return (<g><rect x="24" y="34" width="52" height="30" rx="3" fill={fg} transform="rotate(-12 50 50)" />{[0, 1].map((i) => <path key={i} d={`M${34 + i * 16} 34 L${28 + i * 16} 64`} stroke={ac} strokeWidth="3" transform="rotate(-12 50 50)" />)}</g>);
        case 'cable':
            return (<g><path d="M24 60 Q50 24 76 60" stroke={fg} strokeWidth="8" fill="none" strokeLinecap="round" /><path d="M24 60 Q50 24 76 60" stroke={ac} strokeWidth="3" fill="none" /></g>);
        case 'chip':
            return (<g><rect x="32" y="34" width="36" height="36" rx="4" fill={fg} />{[0, 1, 2].map((i) => <path key={i} d={`M${24} ${44 + i * 10} H32`} stroke={ac} strokeWidth="3" />)}{[0, 1, 2].map((i) => <path key={i} d={`M68 ${44 + i * 10} H76`} stroke={ac} strokeWidth="3" />)}<rect x="42" y="44" width="16" height="16" rx="2" fill={ink.bg} /></g>);
        case 'bomb':
            return (<g><circle cx="48" cy="58" r="20" fill={fg} /><path d="M58 40 L68 28" stroke={ac} strokeWidth="4" /><circle cx="70" cy="26" r="6" fill={ac} /></g>);
        case 'engine':
            return (<g><circle cx="44" cy="56" r="18" fill="none" stroke={fg} strokeWidth="6" /><circle cx="44" cy="56" r="5" fill={fg} /><rect x="62" y="40" width="14" height="26" rx="4" fill={ac} /></g>);
        case 'tv':
            return (<g><rect x="24" y="30" width="52" height="36" rx="5" fill={fg} /><rect x="30" y="36" width="40" height="24" fill={ink.bg} /><path d="M40 74 H60" stroke={ac} strokeWidth="4" /></g>);
        case 'satellite':
            return (<g><rect x="42" y="40" width="16" height="20" rx="3" fill={fg} /><rect x="20" y="44" width="18" height="12" rx="2" fill={ac} /><rect x="62" y="44" width="18" height="12" rx="2" fill={ac} /><path d="M50 40 V26" stroke={ac} strokeWidth="3" /></g>);
        default:
            return null;
    }
}

export function ThingArt({ thing, size = 64 }: { thing: Thing; size?: number }) {
    const ink = ERA_INK[thing.era] || ERA_INK[1];
    const g = glyphOf(thing.n);
    return (
        <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" className="isl-thing-art-svg">
            <rect x="0" y="0" width="100" height="100" rx="16" fill={ink.bg} />
            {g ? <Glyph g={g} ink={ink} /> : <Generated id={thing.id} era={thing.era} />}
        </svg>
    );
}

export function hasGlyph(thing: Thing): boolean {
    return glyphOf(thing.n) !== null;
}
