/* الحفظ: نسخة واحدة مركزية مع ترقية للإصدارات القديمة */

export const SAVE_KEY = 'island-save-v1';
export const SAVE_VERSION = 2;

export type SaveData = {
    v: number;
    lvl: number;
    sidx: number;
    step: number;
    inv: { flint: number; pyrite: number; grass: number; leaves: number };
    cards: number[];
    ecards: string[];
    inv2: Record<string, number>;
    pts: number;
    earned: number;
    owned: string[];
    outfit: string;
    decor: string[];
    muted: boolean;
    fireLit: boolean;
    sparks: number;
    knots: number;
    needs?: { water: number; food: number; warm: number; energy: number };
    doneKeys: string[];
    seenBadges: string[];
    /* v2: كام لعبة صناعة لعبتها من كل نوع، عشان نعرف ننوّع */
    mg?: Record<string, number>;
    /* v2: المباني اللي بناها اللاعب */
    built?: string[];
    /* v2: مستوى كل مبنى (id -> 1..3) */
    bup?: Record<string, number>;
    /* v2: المستويات اللي خلصها (عشان المسارات المتعددة) */
    doneLv?: number[];
    /* v2: الأماكن اللي اكتشفها في الجزيرة */
    found?: string[];
    /* v3: إعدادات الشاشة */
    bigText?: boolean;
    calm?: boolean;
    /* v3: عدد الأعشاب اللي معاه */
    herb?: number;
    /* v3: حاجات العصر اللي اكتشفها */
    things?: string[];
};

let memSave: SaveData | null = null;
let storeOK: boolean | null = null;

export function storageAvailable(): boolean {
    if (storeOK !== null) return storeOK;
    try {
        window.localStorage.setItem('isl-probe', '1');
        window.localStorage.removeItem('isl-probe');
        storeOK = true;
    } catch {
        storeOK = false;
    }
    return storeOK;
}

/* أي حفظ قديم (v1) بيتقرا ويتطلّع منه v2 بدل ما يضيع */
function upgrade(raw: unknown): SaveData | null {
    if (!raw || typeof raw !== 'object') return null;
    const d = raw as SaveData;
    if (typeof d.lvl !== 'number' || typeof d.sidx !== 'number') return null;
    const v = typeof d.v === 'number' ? d.v : 1;
    if (v > SAVE_VERSION) return null;
    const out: SaveData = {
        ...d,
        v: SAVE_VERSION,
        mg: d.mg && typeof d.mg === 'object' ? d.mg : {},
        bup: d.bup && typeof d.bup === 'object' ? d.bup : (Array.isArray(d.built) ? Object.fromEntries(d.built.map((b) => [b, 1])) : {}),
        doneLv: Array.isArray(d.doneLv) ? d.doneLv : Array.from({ length: Math.max(0, (d.lvl || 1) - 1) }, (_, i) => i + 2),
        built: Array.isArray(d.built) ? d.built : d.lvl >= 9 ? ['hut', 'farm', 'kiln'] : d.lvl >= 7 ? ['hut', 'farm'] : d.lvl >= 5 ? ['hut'] : [],
        found: Array.isArray(d.found) ? d.found : [],
        doneKeys: Array.isArray(d.doneKeys) ? d.doneKeys : [],
        seenBadges: Array.isArray(d.seenBadges) ? d.seenBadges : [],
    };
    return out;
}

export function loadSave(): SaveData | null {
    if (!storageAvailable()) return memSave;
    try {
        const raw = window.localStorage.getItem(SAVE_KEY);
        if (!raw) return memSave;
        return upgrade(JSON.parse(raw)) || memSave;
    } catch {
        return memSave;
    }
}

export function writeSave(d: SaveData) {
    memSave = { ...d, v: SAVE_VERSION };
    if (!storageAvailable()) return;
    try {
        window.localStorage.setItem(SAVE_KEY, JSON.stringify(memSave));
    } catch {
        storeOK = false;
    }
}
