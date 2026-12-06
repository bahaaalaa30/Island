import { useState } from 'react';
import { INV_REF, REF_ERAS, yearText, type RefEra } from '../game/ref';
import { LAB_RECIPES, type LabRecipe } from '../game/lab';
import { NOTES } from '../game/notes';
import { THINGS } from '../game/things';
import { ThingArt } from '../game/thingart';
import type { LevelDef } from '../levels';
import { placeOf } from '../game/sources';

/* كل الشاشات الزيادة: مرجع الاختراعات، المعمل، الخطوات، الإعدادات، الجديد، المقدمة */

function Head({ title, onClose }: { title: string; onClose: () => void }) {
    return (
        <div className="isl-sheet-head">
            <h3>{title}</h3>
            <button type="button" className="isl-x" onClick={onClose}>
                ×
            </button>
        </div>
    );
}

export function MoreSheet({ onOpen, onClose }: { onOpen: (k: string) => void; onClose: () => void }) {
    const items: [string, string, string][] = [
        ['tech', 'التقنية', 'شجرة الاختراعات'],
        ['build', 'البناء', 'طوّر مبانيك'],
        ['bag', 'الحقيبة', 'اللي معاك'],
        ['ref', 'مرجع الاختراعات', 'كل الاختراعات بتواريخها ومين عملها'],
        ['museum', 'متحف الحاجات', 'كل حاجة يومية اكتشفتها في العصور'],
        ['lab', 'المعمل', 'تفاعلات بتشوفها بعينك'],
        ['steps', 'خطوات المستوى', 'انت فين في المستوى'],
        ['rewards', 'المتجر', 'اصرف النقط'],
        ['news', 'الجديد', 'كل اللي اتغير في اللعبة'],
        ['settings', 'الإعدادات', 'الصوت والخط وتصفير التقدم'],
    ];
    return (
        <div className="isl-sheet-back">
            <div className="isl-sheet">
                <Head title="كل حاجة" onClose={onClose} />
                <div className="isl-menu">
                    {items.map(([k, name, sub]) => (
                        <button key={k} type="button" className="isl-menu-btn" onClick={() => onOpen(k)}>
                            <b>{name}</b>
                            <span>{sub}</span>
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}

/* ترقيم الصفحات: كل حاجة تبان في صفحة واحدة من غير سكرول */
export function Pager({ page, pages, onPage }: { page: number; pages: number; onPage: (n: number) => void }) {
    if (pages <= 1) return null;
    return (
        <div className="isl-pager">
            <button type="button" className="isl-pill is-btn" disabled={page <= 0} onClick={() => onPage(page - 1)}>
                اللي قبله
            </button>
            <span className="isl-pager-n">{`${page + 1} من ${pages}`}</span>
            <button type="button" className="isl-pill is-btn" disabled={page >= pages - 1} onClick={() => onPage(page + 1)}>
                اللي بعده
            </button>
        </div>
    );
}

export function RefSheet({ onClose }: { onClose: () => void }) {
    const [era, setEra] = useState<RefEra | 'all'>('all');
    const [page, setPage] = useState(0);
    const list = INV_REF.filter((r) => era === 'all' || r.tag === era).slice().sort((a, b) => a.y - b.y);
    const PER = 4;
    const pages = Math.max(1, Math.ceil(list.length / PER));
    const shown = list.slice(page * PER, page * PER + PER);
    return (
        <div className="isl-sheet-back">
            <div className="isl-sheet">
                <Head title={`مرجع الاختراعات (${INV_REF.length})`} onClose={onClose} />
                <div className="isl-ref-tabs">
                    <button type="button" className={`isl-pill is-btn${era === 'all' ? ' is-on' : ''}`} onClick={() => { setEra('all'); setPage(0); }}>
                        الكل
                    </button>
                    {REF_ERAS.map((e) => (
                        <button
                            key={e.id}
                            type="button"
                            className={`isl-pill is-btn${era === e.id ? ' is-on' : ''}`}
                            onClick={() => setEra(e.id)}
                        >
                            {e.name}
                        </button>
                    ))}
                </div>
                {era !== 'all' ? (
                    <p className="isl-ref-era-note">
                        {REF_ERAS.find((e) => e.id === era)?.note} · {yearText(REF_ERAS.find((e) => e.id === era)!.from)} لحد{' '}
                        {yearText(REF_ERAS.find((e) => e.id === era)!.to)}
                    </p>
                ) : null}
                <div className="isl-ref-list">
                    {shown.map((r) => (
                        <div key={`${r.y}-${r.n}`} className="isl-ref-row">
                            <span className="isl-ref-year">{yearText(r.y)}</span>
                            <div className="isl-ref-txt">
                                <b>{r.n}</b>
                                <span>{`${r.w} · ${r.p}`}</span>
                                <span>{r.i}</span>
                            </div>
                        </div>
                    ))}
                </div>
                <Pager page={page} pages={pages} onPage={setPage} />
            </div>
        </div>
    );
}

export function LabSheet({ onClose }: { onClose: () => void }) {
    const [pick, setPick] = useState<LabRecipe | null>(null);
    const [run, setRun] = useState(0);
    const [page, setPage] = useState(0);
    const PER = 4;
    const labPages = Math.max(1, Math.ceil(LAB_RECIPES.length / PER));
    const labShown = LAB_RECIPES.slice(page * PER, page * PER + PER);
    return (
        <div className="isl-sheet-back">
            <div className="isl-sheet">
                <Head title="المعمل" onClose={onClose} />
                {pick ? (
                    <>
                        <div className="isl-lab-stage" style={{ background: `linear-gradient(180deg,#20272b,${pick.color}55)` }}>
                            <div key={run} className={`isl-lab-beaker${pick.heat ? ' is-hot' : ''}`}>
                                <span className="isl-lab-bub b1" />
                                <span className="isl-lab-bub b2" />
                                <span className="isl-lab-bub b3" />
                                <span className="isl-lab-liquid" style={{ background: pick.color }} />
                            </div>
                        </div>
                        <div className="isl-lab-eq">{pick.eq}</div>
                        <div className="isl-lab-row">
                            <b>{`${pick.a} + ${pick.b}`}</b>
                            <span>{`→ ${pick.out}`}</span>
                        </div>
                        <p className="isl-lab-see">{pick.see}</p>
                        <p className="isl-lab-why">{pick.why}</p>
                        <div className="isl-lab-actions">
                            <button type="button" className="isl-pill is-btn" onClick={() => setRun((v) => v + 1)}>
                                جرّبها تاني
                            </button>
                            <button type="button" className="isl-pill is-btn" onClick={() => setPick(null)}>
                                تفاعل تاني
                            </button>
                        </div>
                    </>
                ) : (
                    <>
                        <p>اختار تفاعل وشوفه بيحصل قدامك.</p>
                        <div className="isl-lab-list">
                            {labShown.map((r) => (
                                <button key={r.id} type="button" className="isl-lab-item" onClick={() => { setPick(r); setRun((v) => v + 1); }}>
                                    <span className="isl-lab-dot" style={{ background: r.color }} />
                                    <div>
                                        <b>{`${r.a} + ${r.b}`}</b>
                                        <span>{`→ ${r.out}`}</span>
                                    </div>
                                </button>
                            ))}
                        </div>
                        <Pager page={page} pages={labPages} onPage={setPage} />
                    </>
                )}
            </div>
        </div>
    );
}

export function StepsSheet({ level, sidx, onClose }: { level: LevelDef | null; sidx: number; onClose: () => void }) {
    if (!level) {
        return (
            <div className="isl-sheet-back">
                <div className="isl-sheet">
                    <Head title="خطوات المستوى" onClose={onClose} />
                    <p>مفيش مستوى شغّال دلوقتي. ابدأ عصر من شجرة الاختراعات.</p>
                </div>
            </div>
        );
    }
    return (
        <div className="isl-sheet-back">
            <div className="isl-sheet">
                <Head title={`خطوات: ${level.title}`} onClose={onClose} />
                <div className="isl-steps">
                    {level.steps.map((st, i) => {
                        const state = i < sidx ? 'done' : i === sidx ? 'now' : 'next';
                        return (
                            <div key={st.name} className={`isl-step is-${state}`}>
                                <span className="isl-step-n">{state === 'done' ? '✓' : i + 1}</span>
                                <div className="isl-step-txt">
                                    <b>{st.name}</b>
                                    <span>{st.task}</span>
                                    {st.craft ? <span className="isl-step-place">{`مكان الشغل: ${placeOf(level.n)}`}</span> : null}
                                </div>
                                <i>{state === 'done' ? 'خلص' : state === 'now' ? 'دلوقتي' : 'بعدين'}</i>
                            </div>
                        );
                    })}
                </div>
                <p>الخطوات بترتيبها. اضغط على "دلوقتي" في الشريط عشان تشوف المطلوب منك.</p>
            </div>
        </div>
    );
}

export function NewsSheet({ onClose }: { onClose: () => void }) {
    const [page, setPage] = useState(0);
    const pages = Math.max(1, NOTES.length);
    const shown = NOTES.slice(page, page + 1);
    return (
        <div className="isl-sheet-back">
            <div className="isl-sheet">
                <Head title="الجديد في اللعبة" onClose={onClose} />
                <div className="isl-news">
                    {shown.map((n) => (
                        <div key={n.v} className="isl-news-block">
                            <div className="isl-news-head">
                                <b>{`نسخة ${n.v}`}</b>
                                <span>{n.title}</span>
                            </div>
                            {n.items.add?.length ? (
                                <div className="isl-news-grp">
                                    <i>اتزود</i>
                                    <ul>
                                        {n.items.add.map((t) => (
                                            <li key={t}>{t}</li>
                                        ))}
                                    </ul>
                                </div>
                            ) : null}
                            {n.items.fix?.length ? (
                                <div className="isl-news-grp">
                                    <i>اتظبط</i>
                                    <ul>
                                        {n.items.fix.map((t) => (
                                            <li key={t}>{t}</li>
                                        ))}
                                    </ul>
                                </div>
                            ) : null}
                        </div>
                    ))}
                </div>
                <Pager page={page} pages={pages} onPage={setPage} />
            </div>
        </div>
    );
}

export function SettingsSheet({
    muted,
    onMute,
    big,
    onBig,
    calm,
    onCalm,
    onReset,
    onNews,
    onClose,
}: {
    muted: boolean;
    onMute: (v: boolean) => void;
    big: boolean;
    onBig: (v: boolean) => void;
    calm: boolean;
    onCalm: (v: boolean) => void;
    onReset: () => void;
    onNews: () => void;
    onClose: () => void;
}) {
    const [sure, setSure] = useState(false);
    return (
        <div className="isl-sheet-back">
            <div className="isl-sheet">
                <Head title="الإعدادات" onClose={onClose} />
                <div className="isl-set">
                    <button type="button" className="isl-set-row" onClick={() => onMute(!muted)}>
                        <b>الصوت</b>
                        <span className={`isl-sw${muted ? '' : ' is-on'}`}>{muted ? 'مقفول' : 'شغّال'}</span>
                    </button>
                    <button type="button" className="isl-set-row" onClick={() => onBig(!big)}>
                        <b>خط أكبر</b>
                        <span className={`isl-sw${big ? ' is-on' : ''}`}>{big ? 'مكبّر' : 'عادي'}</span>
                    </button>
                    <button type="button" className="isl-set-row" onClick={() => onCalm(!calm)}>
                        <b>حركة أهدى</b>
                        <span className={`isl-sw${calm ? ' is-on' : ''}`}>{calm ? 'مقفول' : 'شغّال'}</span>
                    </button>
                    <button type="button" className="isl-set-row" onClick={onNews}>
                        <b>الجديد في اللعبة</b>
                        <span>افتح</span>
                    </button>
                </div>
                <p>التحكم: عصا على الشمال للحركة، وزر الشغل بيظهر لما تقرب من حاجة.</p>
                <div className="isl-set-danger">
                    {sure ? (
                        <>
                            <p>هتمسح كل التقدم وترجع من الأول. متأكد؟</p>
                            <div className="isl-lab-actions">
                                <button type="button" className="isl-pill is-btn is-bad" onClick={onReset}>
                                    امسح وابدأ من الأول
                                </button>
                                <button type="button" className="isl-pill is-btn" onClick={() => setSure(false)}>
                                    لأ
                                </button>
                            </div>
                        </>
                    ) : (
                        <button type="button" className="isl-pill is-btn" onClick={() => setSure(true)}>
                            ابدأ من الأول
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}

const STORY = [
    { t: 'انت على جزيرة لوحدك', b: 'مفيش أدوات، مفيش نار، والليل بيبرّد. أول حاجة محتاجها هي نار.' },
    { t: 'كل حاجة بتبدأ بمشكلة', b: 'كل عصر في اللعبة بيبدأ بمشكلة حقيقية، والحل هو اختراع. البطاقة اللي بتفتحها بتقولك ليه الحل شغّال.' },
    { t: 'المدينة بتكبر معاك', b: 'كل اختراع بتعمله بيقف في مكانه في الجزيرة. اخلص عصور أكتر، والمكان بيتحول من خيام لمدينة فيها لمبات وناس.' },
];

export function IntroSheet({ onDone }: { onDone: () => void }) {
    const [i, setI] = useState(0);
    const s = STORY[i];
    return (
        <div className="isl-sheet-back is-intro">
            <div className="isl-sheet isl-intro">
                <div className="isl-intro-top">{`${i + 1} من ${STORY.length}`}</div>
                <h3>{s.t}</h3>
                <p>{s.b}</p>
                <div className="isl-lab-actions">
                    <button
                        type="button"
                        className="isl-pill is-btn is-cta"
                        onClick={() => (i + 1 < STORY.length ? setI(i + 1) : onDone())}
                    >
                        {i + 1 < STORY.length ? 'كمّل' : 'يلا نبدأ'}
                    </button>
                    <button type="button" className="isl-pill is-btn" onClick={onDone}>
                        تخطي
                    </button>
                </div>
            </div>
        </div>
    );
}


export function MuseumSheet({ found, startEra, onClose }: { found: string[]; startEra?: number; onClose: () => void }) {
    const [era, setEra] = useState<number | 'all'>(startEra || 'all');
    const [page, setPage] = useState(0);
    const list = THINGS.filter((t) => era === 'all' || t.era === era);
    const PER = 4;
    const pages = Math.max(1, Math.ceil(list.length / PER));
    const shown = list.slice(page * PER, page * PER + PER);
    const got = (id: string) => found.includes(id);
    const totalGot = THINGS.filter((t) => got(t.id)).length;
    const eras = Array.from(new Set(THINGS.map((t) => t.era))).sort((a, b) => a - b);
    return (
        <div className="isl-sheet-back">
            <div className="isl-sheet">
                <Head title={`متحف الحاجات (${totalGot} من ${THINGS.length})`} onClose={onClose} />
                <div className="isl-ref-tabs">
                    <button type="button" className={`isl-pill is-btn${era === 'all' ? ' is-on' : ''}`} onClick={() => { setEra('all'); setPage(0); }}>
                        الكل
                    </button>
                    {eras.map((e) => (
                        <button key={e} type="button" className={`isl-pill is-btn${era === e ? ' is-on' : ''}`} onClick={() => { setEra(e); setPage(0); }}>
                            {`عصر ${e}`}
                        </button>
                    ))}
                </div>
                <div className="isl-mus-list">
                    {shown.map((t) => (
                        <div key={t.id} className={`isl-mus-row${got(t.id) ? '' : ' is-locked'}`}>
                            <span className="isl-mus-art">
                                <ThingArt thing={t} size={46} />
                            </span>
                            <div className="isl-mus-txt">
                                <b>{got(t.id) ? t.n : '؟؟؟'}</b>
                                <span>{got(t.id) ? `${t.y} · ${t.c}` : `لسه ما اكتشفتهاش · ${t.c}`}</span>
                                {got(t.id) ? <span>{t.w}</span> : null}
                            </div>
                        </div>
                    ))}
                </div>
                <Pager page={page} pages={pages} onPage={setPage} />
                <p>علامة الاستفهام = حاجة لسه ما عملتهاش بإيدك. الحاجات بتتفتح لما تخلص صنعتها، والمشي جنب المنصّة بيدّي نقط بس.</p>
            </div>
        </div>
    );
}
