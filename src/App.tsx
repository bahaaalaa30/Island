import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Island3DPreview } from './render3d/Island3DPreview';
import { Facts, FileButton } from '@instinct/files';
import { sourceOf, placeOf } from './game/sources';
import { RECALL_EXTRA, RECALL_BY_STEP } from './game/recall';
import { MoreSheet, RefSheet, LabSheet, StepsSheet, NewsSheet, SettingsSheet, IntroSheet, MuseumSheet, Pager } from './sheets/extras';
import { THINGS, type Thing } from './game/things';
import { ThingArt } from './game/thingart';
import { stepThing } from './game/stepthings';
import { LEVELS, REGIONS, PREREQ } from './levels';
import type { WorldNode, Landmark } from './game/types';
import {
    WORLD,
    POND,
    CENTER,
    S2,
    MOUNTAIN,
    RIVER,
    FARM,
    CAVE,
    CAMP,
    NO_SPAWN_R,
    wobble,
    blobPath,
    drawWater,
    drawIsland,
    drawTree,
    drawBush,
    drawNode,
    drawPath,
    drawHut,
    drawFarm,
    drawFactory,
    drawPlayer,
    GURU,
    drawInventor,
    drawProp,
    drawOldStand,
    propColor,
    glowSprite,
    drawLandmark,
    CITY_PIECES,
    drawCityPiece,
    INVENTIONS,
    drawInvention,
} from './render/world';
import type { Region } from './levels';
import { snd } from './audio';
import { Icon } from './icons';
import { SAVE_KEY, SAVE_VERSION, loadSave, storageAvailable, writeSave, type SaveData } from './systems/save';
import { MiniGame, isMiniGame } from './minigames/MiniGame';

type Tone = 'ok' | 'bad' | 'note';
// منطقة الضربة في مؤشر التوقيت: من ZONE_LO لـ ZONE_HI (نسبة من الشريط)
const ZONE_LO = 32;
const ZONE_HI = 68;

type Panel = null | 'strike' | 'fire' | 'knife' | 'cards' | 'done' | 'craft' | 'edone' | 'progress' | 'problem' | 'recall' | 'rewards' | 'bag' | 'build' | 'tech' | 'more' | 'ref' | 'lab' | 'steps' | 'settings' | 'news' | 'guru' | 'museum' | 'thing' | 'old';

/* كل مستوى بيبدأ بمشكلة محسوسة، والاختراع هو الحل */
const PROBLEMS: Record<number, string> = {
    1: 'مفيش نار. بليل الجو بيبرّد ومش شايف حاجة. محتاج حاجة تولّع عشان أدفى وأشوف.',
    2: 'عايز أشيل الخشب والطين وأنا ماشي، وإيديا مش كفاية. محتاج حاجة تربطهم ببعض.',
    3: 'الميّة بتسيح من إيدي قبل ما أوصل. محتاج إناء يشيلها من غير ما تروح.',
    4: 'الطين بيلزق في إيدي ومش بيتشكّل. محتاج حاجة تنضّفه وتحلّيه عشان يبقى إناء.',
    5: 'الأدوات الحجرية بتتكسر بسرعة. محتاج معدن أقوى يقطع الخشب من غير ما يبوظ.',
    6: 'المعدن طري وبيسيح بسرعة. محتاج نار أقوى تنضجه عشان يبقى نافع.',
    7: 'الميّة بعيدة والطريق طويل، وأنا مش قادر أشيل كمية كل يوم. محتاج حاجة ترفع الميّة وتوصّلها.',
    8: 'الشغل كتر وأنا بعمل كل حاجة بإيدي. محتاج حاجة تلف بدالي عشان أقدر أكمّل.',
    9: 'الفحم محتاج هوا زيادة، وإلا النار بتبقى ضعيفة والشغل بيقف.',
    10: 'عايز أشيل معلومة وأشغّلها زي ما بشيل حاجة في إيدي. محتاج حاجة تفكر بدالي.',
    11: 'عايز أبعت كلام لمسافة بعيدة من غير سلك ولا مرسال. محتاج حاجة تشيل الصوت في الهوا.',
    12: 'الحساب بقى كتير وبطيء بالإيد. محتاج حاجة تحسب لوحدها من غير ما أغلب.',
    13: 'الكتاب بيتنسخ بإيد واحدة واحدة، والغلطة بتفضل في كل نسخة. محتاج أطبع بدل ما أكتب.',
    14: 'الوقت بيتقاس بالشمس، وكل يوم مختلف. محتاج حاجة تمشي الوقت لوحدها.',
    15: 'الرسالة بتاخد أسابيع توصل. محتاج الخبر يسبق الحصان.',
};

const REWARDS = [
    { id: 'o-white', name: 'هدوم كتان', desc: 'اللبس الأساسي اللي بتبدأ بيه.', cost: 0, kind: 'outfit', value: '#e6d8b6' },
    { id: 'o-blue', name: 'قميص نيلي', desc: 'أزرق النيلة اللي بيطلع من أوراق النبات.', cost: 40, kind: 'outfit', value: '#4d6fa8' },
    { id: 'o-clay', name: 'قميص طيني', desc: 'لون الطين المحروق في الشمس.', cost: 80, kind: 'outfit', value: '#b3593f' },
    { id: 'd-totem', name: 'توتيم الجزيرة', desc: 'عمود خشب منقوش وسط الجزيرة.', cost: 60, kind: 'decor', value: 'totem' },
    { id: 'd-lanterns', name: 'فوانيس', desc: 'أربع فوانيس بتنوّر حوالين الكانون.', cost: 120, kind: 'decor', value: 'lanterns' },
    { id: 'o-green', name: 'قميص أخضر', desc: 'لون ورق الشجر في الصيف.', cost: 140, kind: 'outfit', value: '#5d7d4a' },
    { id: 'd-flag', name: 'علم الجزيرة', desc: 'علم بيتحرك مع الهوا في نص المدينة.', cost: 180, kind: 'decor', value: 'flag' },
    { id: 'd-fountain', name: 'نافورة صغيرة', desc: 'ميّة بتلف في دايرة جنب البير.', cost: 240, kind: 'decor', value: 'fountain' },
];

/* المباني اللي اللاعب بيبنيها بموارده */
/* اسم كل مورد بيتحسب منه تكلفة البناء، مستقل عن مستوى اللاعب الحالي */
const RESNAME: Record<string, string> = {
    clay: 'طين',
    fiber: 'ألياف',
    sand: 'رمل',
    copper: 'خام نحاس',
    lime: 'جير',
    wood: 'ألواح خشب',
    stone: 'حجر',
    straw: 'تبن',
    mud: 'طين النيل',
    rope: 'حبل',
};

const BUILDINGS = ([
    { id: 'hut', name: 'مسكن', note: 'بيت صغير: يخليك تستريح أحسن', minLvl: 2, ra: 'clay', rb: 'fiber', costA: 3, costB: 2, x: 250, y: 470, kind: 'hut' },
    { id: 'store', name: 'مخزن', note: 'مكان تتجمع فيه الموارد', minLvl: 3, ra: 'clay', rb: 'sand', costA: 4, costB: 2, x: 430, y: 700, kind: 'store' },
    { id: 'shop', name: 'ورشة', note: 'مكان الصناعة والأدوات', minLvl: 4, ra: 'copper', rb: 'clay', costA: 5, costB: 3, x: 600, y: 640, kind: 'shop' },
    { id: 'kiln', name: 'فرن', note: 'حرارة عالية للصهر والزجاج', minLvl: 6, ra: 'sand', rb: 'lime', costA: 6, costB: 3, x: 800, y: 600, kind: 'kiln' },
    { id: 'farm', name: 'مزرعة', note: 'أكل دايم على الجزيرة', minLvl: 7, ra: 'wood', rb: 'stone', costA: 4, costB: 4, x: 712, y: 890, kind: 'farm' },
] as { id: string; name: string; note: string; minLvl: number; ra: string; rb: string; costA: number; costB: number; x: number; y: number; kind: string }[]).map((b) => ({ ...b, ...S2(b.x, b.y) }));

const STEPS = [
    { n: 1, name: 'الحجر' },
    { n: 2, name: 'الشرارة' },
    { n: 3, name: 'الحشو' },
    { n: 4, name: 'النار' },
    { n: 5, name: 'الأداة' },
];

const SCIENCE = [
    {
        n: 1,
        title: 'إيه الصوان، وليه موجود في الجزيرة دي',
        body: 'الصوان حجر سيليكا صلب جدًا، أكتر من 90% منه ثاني أكسيد السيليكون. لما يتكسر، الحافة اللي بيطلعها رفيعة وحادة زي الموس، وعشان كده أول أدوات البشر كانت من الصوان. والبيريت حجر فيه كبريت وحديد، ولما يتخبط بالصوان بيتطاير منه شرارة. والصوان موجود هنا لأن الحجر الجيري اللي حواليه بيتآكل بالميّة على ملايين السنين، والصوان الأصعب منه بيفضل مكانه.',
    },
    {
        n: 2,
        title: 'ليه الشرارة بتطلّع نار',
        body: 'الخبط مش بينتج نار على طول، بينتج حرارة: حركة الحجرين بتتحوّل لحرارة في لحظة الخبط. الشرارة اللي بتشوفها حبيبات صغيرة جدًا من الحديد والكبريت سخنت لدرجة إنها بتتوهج. دي حرارة عالية جدًا بس في نقطة صغيرة، فلو مالقيتش حاجة جافة تستقبلها بسرعة، الحرارة بتضيع في الهوا.',
    },
    {
        n: 3,
        title: 'إيه اللي بيحترق فعلًا في العشب',
        body: 'العشب الجاف والورق الناشف فيهم ميّة قليلة جدًا، فلما تسخّنهم بيتحوّلوا لغاز بسرعة، والغاز ده هو اللي بيشتعل. الورق المبلول أول حرارة بتروح على تبخير الميّة، والحرارة اللي بتوصل للورق مش كفاية، فمفيش اشتعال. الحاجة الجافة هي اللي بتحوّل شرارة صغيرة لنار.',
    },
    {
        n: 4,
        title: 'مثلث النار',
        body: 'النار محتاجة تلاتة مع بعض: وقود، وأكسجين، وحرارة. شيل واحد منهم وتبقى مفيش نار. الهوا اللي بتنفخه هو الأكسجين، ونفس قوي بيطيّر الحرارة والوقود بعيد، ونفس ضعيف مش بيوصل أكسجين كفاية للجمرة. الوسط هو اللي بيخلّي النار تكبر.',
    },
    {
        n: 5,
        title: 'ليه شكل الأداة هو اللي بيخليها تنفع',
        body: 'الحرف الحاد بيقطع لأن الضغط كله بيتركز على مساحة صغيرة جدًا، فالضغط العالي ده بيقطع ألياف الخشب بدل ما يهرسها. الشكل هو الوظيفة: الشظية الرفيعة بتطلع حافة رفيعة فبتقطع، والتخينة الضغط بيتوزع على سماكة أكبر فبتكسر بدل ما تقطع. والربط في العصا بيديك مسافة وأمان: بتضرب من بعيد عن الحافة.',
    },
];

const NODES: WorldNode[] = [
    // الصخور، شمال شرق
    { id: 'flint-a', kind: 'flint', x: 640, y: 385, label: 'صوان', good: true, note: 'صوان: سيليكا صلب، حوافه بتطلع حادة زي الموس. خدت قطعة.' },
    { id: 'flint-b', kind: 'flint', x: 742, y: 332, label: 'صوان', good: true, note: 'صوانة تانية. الصوان بيتخبط بالبيريت، مش بالصوان التاني.' },
    { id: 'pyrite', kind: 'pyrite', x: 700, y: 435, label: 'بيريت', good: true, note: 'بيريت: فيه حديد وكبريت، وده اللي بيطلع الشرارة لما الصوان يخبطه.' },
    { id: 'lime-a', kind: 'limestone', x: 596, y: 330, label: 'حجر جيري', good: false, note: 'الحجر الجيري أطرى، بيتفتّت ومش بيطلع حافة حادة ولا شرارة.' },
    { id: 'lime-b', kind: 'limestone', x: 792, y: 402, label: 'حجر جيري', good: false, note: 'ده حجر جيري كمان. شكله زي الصوان بس أطرى بكتير.' },
    { id: 'pebble-rock', kind: 'pebble', x: 762, y: 468, label: 'حصاة', good: false, note: 'حصاة مدوّرة، مفيش فيها حرف ولا شرارة.' },
    { id: 'core', kind: 'core', x: 690, y: 262, label: 'صوانة كبيرة', good: true, note: 'صوانة كبيرة. منها بتطلع شظايا.' },

    // المرج، غرب
    { id: 'grass-dry', kind: 'grass-dry', x: 268, y: 832, label: 'عشب جاف', good: true, note: 'عشب جاف: ميّة قليلة، فبيتحوّل لغاز بسرعة وبيشتعل من شرارة.' },
    { id: 'leaves-dry', kind: 'leaves-dry', x: 362, y: 902, label: 'ورق ناشف', good: true, note: 'ورق ناشف: خفيف، والهوا بيدخل بينه فبيشتعل بسرعة.' },
    { id: 'grass-wet', kind: 'grass-wet', x: 232, y: 932, label: 'عشب مبلول', good: false, note: 'العشب المبلول بياخد حرارة كتير عشان ينشف الأول، والشرارة بتموت.' },
    { id: 'leaves-wet', kind: 'leaves-wet', x: 392, y: 800, label: 'ورق مبلول', good: false, note: 'الورق المبلول أول حرارة بتروح على تبخير الميّة، فمش بيشتعل.' },
    { id: 'wood', kind: 'wood', x: 322, y: 742, label: 'عود أخضر', good: false, note: 'العود الأخضر فيه ميّة كتير، الشرارة مش هتوصله.' },
    { id: 'pebble-meadow', kind: 'pebble', x: 250, y: 762, label: 'حصاة', good: false, note: 'حصاة، مش وقود ومش حاجة تنكسر.' },

    // البركة، شرق
    { id: 'water', kind: 'water', x: 700, y: 800, label: 'ميّة', good: false, note: 'الميّة بتطفي الشرارة، مش بتولّدها.' },
    { id: 'clay', kind: 'clay', x: 818, y: 900, label: 'طين', good: false, note: 'الطين طري، بيتشكّل بالإيد بس مش بيطلع حافة تقطع.' },

    // الكانون، وسط الجزيرة
    { id: 'campfire', kind: 'fire', x: 500, y: 660, label: 'الكانون', good: true, note: '' },
];

/* أماكن مميزة: مش تقسيم للجزيرة، مجرد حاجات بتلاقيها وانت ماشي */
const LANDMARKS: Landmark[] = ([
    { id: 'lm-spring', name: 'عين ميّة', x: 170, y: 1000, kind: 'spring', note: 'عين ميّة صافية بين الصخر. ميّة باردة، والشرب منها بيريّح.' },
    { id: 'lm-tree', name: 'شجرة قديمة', x: 860, y: 980, kind: 'bigtree', note: 'شجرة قديمة عالية، جذعها متين وظلّها واسع. تحتاج راحة؟ ده المكان.' },
    { id: 'lm-cave', name: 'كهف صغير', x: 700, y: 250, kind: 'cave', note: 'كهف صغير في الصخر. جواه حجارة وصوان من غير ما تتعب في التكسير.' },
    { id: 'lm-wreck', name: 'بقايا مركب', x: 200, y: 380, kind: 'wreck', note: 'خشب مركب قديم رمى على الشط. فيه ألواح وحبال لسه تنفع.' },
    { id: 'lm-reeds', name: 'حقل قصب', x: 880, y: 700, kind: 'reeds', note: 'قصب طويل على حرف الميّة. ألياف كتير في مكان واحد.' },
    { id: 'lm-ore', name: 'صخرة خضرا', x: 330, y: 1150, kind: 'ore', note: 'صخرة عليها بقع خضرا: ده خام نحاس قريب من السطح.' },
] as Landmark[]).map((l) => ({ ...l, ...S2(l.x, l.y) }));

/* أعشاب طبية ثابتة في الجزيرة، بترجع تاني لوحدها */
const HERBS: WorldNode[] = [
    { id: 'herb-a', kind: 'herb', x: 420, y: 560, label: 'عشبة', good: true, note: 'عشبة مرة: ورقها بيتجف ويستخدم دوا للتعب.', lvl: 0, respawn: true },
    { id: 'herb-b', kind: 'herb', x: 820, y: 620, label: 'عشبة', good: true, note: 'عشبة تانية. أوراقها صغيرة وريحتها قوية.', lvl: 0, respawn: true },
    { id: 'herb-c', kind: 'herb', x: 300, y: 980, label: 'عشبة', good: true, note: 'عشبة جنب الميّة. بتطلع بسرعة بعد ما تتقطف.', lvl: 0, respawn: true },
    { id: 'herb-d', kind: 'herb', x: 640, y: 1010, label: 'عشبة', good: true, note: 'عشبة على الرمل. أوراقها سميكة بتحفظ الميّة.', lvl: 0, respawn: true },
];

/* كل مادة ليها مصدر: احفر، اقتلع، احصد، اقطع، املأ. وعدد الضربات اللي بتاخدها */
type SourceKind = 'dig' | 'mine' | 'chop' | 'harvest' | 'water' | 'climb';
const SOURCE_OF: Record<string, { kind: SourceKind; taps: number; verb: string }> = {
    clay: { kind: 'dig', taps: 3, verb: 'احفر الطين' },
    mud: { kind: 'dig', taps: 3, verb: 'احفر الطين' },
    sand: { kind: 'dig', taps: 3, verb: 'احفر الرمل' },
    flint: { kind: 'climb', taps: 3, verb: 'اطلع للصوان' },
    stone: { kind: 'climb', taps: 3, verb: 'اطلع للحجر' },
    lime: { kind: 'mine', taps: 3, verb: 'اكسر الجير' },
    natron: { kind: 'dig', taps: 3, verb: 'احفر النطرون' },
    iron: { kind: 'mine', taps: 3, verb: 'اضرب في العرق' },
    copper: { kind: 'mine', taps: 3, verb: 'اضرب في العرق' },
    tin: { kind: 'mine', taps: 3, verb: 'اضرب في العرق' },
    zinc: { kind: 'mine', taps: 3, verb: 'اضرب في العرق' },
    coal: { kind: 'mine', taps: 3, verb: 'اكسر الفحم' },
    charcoal: { kind: 'mine', taps: 3, verb: 'اجمع الفحم' },
    crystal: { kind: 'mine', taps: 3, verb: 'اكسر الكريستال' },
    silicon: { kind: 'mine', taps: 3, verb: 'اكسر الكوارتز' },
    magnet: { kind: 'mine', taps: 3, verb: 'اطلع المغناطيس' },
    wood: { kind: 'chop', taps: 3, verb: 'اقطع الشجرة' },
    trunk: { kind: 'chop', taps: 3, verb: 'اقطع الجذع' },
    fiber: { kind: 'harvest', taps: 3, verb: 'احصد الألياف' },
    grain: { kind: 'harvest', taps: 3, verb: 'احصد القمح' },
    straw: { kind: 'harvest', taps: 3, verb: 'احصد التبن' },
    papyrus: { kind: 'harvest', taps: 3, verb: 'اقطف البردي' },
    water: { kind: 'water', taps: 1, verb: 'املأ ميّة' },
};

const pushOutOfCamp = <T extends { x: number; y: number }>(n: T): T => {
    const dx = n.x - CAMP.x;
    const dy = n.y - CAMP.y;
    const d = Math.hypot(dx, dy);
    if (d >= NO_SPAWN_R || d === 0) return n;
    const k = NO_SPAWN_R / d;
    return { ...n, x: Math.round(CAMP.x + dx * k), y: Math.round(CAMP.y + dy * k) };
};
/* مفتوح بعد بناء السلّم؟ والكهف بيفتح طبقة تحت الأرض */
let CLIMB_OPEN = false;
let CAVE_MODE = false;
const CAVE_ROOM = { x: 2150, y: 2900, r: 420 };

const CLIMB_GATE = { x: MOUNTAIN.x + Math.round(MOUNTAIN.rx * 0.72), y: MOUNTAIN.y + Math.round(MOUNTAIN.ry * 0.72) };
const WORLD_NODES: WorldNode[] = [
    { id: 'climb-gate', kind: 'climb', x: CLIMB_GATE.x, y: CLIMB_GATE.y, label: 'ممر التسلّق', good: true, note: 'ممر ضيق بيطلع للجبل.', lvl: 0 },
    { id: 'farm-plot', kind: 'farm', x: FARM.x, y: FARM.y, label: 'أرض الزرع', good: true, note: 'أرض محروثة جاهزة للزرع.', lvl: 0 },
    { id: 'cave-mouth', kind: 'cavemouth', x: CAVE.x, y: CAVE.y + 40, label: 'فم الكهف', good: true, note: 'فتحة في الصخر بتنزل تحت الأرض.', lvl: 0 },
    { id: 'cave-iron', kind: 'orevein', x: CAVE_ROOM.x - 210, y: CAVE_ROOM.y - 60, label: 'عرق حديد', good: true, note: 'عرق حديد في صخر الكهف.', lvl: 0, item: 'iron' },
    { id: 'cave-copper', kind: 'orevein', x: CAVE_ROOM.x + 40, y: CAVE_ROOM.y - 180, label: 'عرق نحاس', good: true, note: 'عرق نحاس فيه بقع خضرا.', lvl: 0, item: 'copper' },
    { id: 'cave-coal', kind: 'orevein', x: CAVE_ROOM.x + 190, y: CAVE_ROOM.y + 90, label: 'عرق فحم', good: true, note: 'طبقة فحم بين الصخر.', lvl: 0, item: 'coal' },
    { id: 'cave-exit', kind: 'cavemouth', x: CAVE_ROOM.x, y: CAVE_ROOM.y + 330, label: 'اطلع بره', good: true, note: 'سلم بيطلع لفم الكهف.', lvl: 0 },
];

const BASE_NODES: WorldNode[] = [
    ...WORLD_NODES,
    ...NODES.map((n) => pushOutOfCamp({ ...n, ...S2(n.x, n.y), lvl: n.kind === 'fire' ? 0 : 1 })),
    ...HERBS.map((n) => pushOutOfCamp({ ...n, ...S2(n.x, n.y) })),
];

const OLD_SPOT = S2(300, 940);

/* 3 حاجات من كل عصر بتتحط في الجزيرة على منصّات */
const PROP_LIST: { t: Thing; x: number; y: number }[] = (() => {
    const byEra: Record<number, Thing[]> = {};
    for (const t of THINGS) {
        if (!byEra[t.era]) byEra[t.era] = [];
        byEra[t.era].push(t);
    }
    const out: { t: Thing; x: number; y: number }[] = [];
    let i = 0;
    for (const era of Object.keys(byEra).map(Number).sort((a, b) => a - b)) {
        for (const t of byEra[era].slice(0, 3)) {
            const ang = (i * 137.5 * Math.PI) / 180;
            const rad = 140 + ((i * 41) % 200);
            const x0 = Math.round(500 + Math.cos(ang) * rad);
            const y0 = Math.round(760 + Math.sin(ang) * rad * 0.9);
            const q = S2(Math.max(80, Math.min(920, x0)), Math.max(170, Math.min(1170, y0)));
            out.push({ t, x: q.x, y: q.y });
            i += 1;
        }
    }
    return out;
})();
const ERA_NODES: WorldNode[] = LEVELS.flatMap((L) => {
    const used: Record<string, number> = {};
    return L.nodes.map((d, i) => {
        const k = used[d.region] || 0;
        used[d.region] = k + 1;
        const [rx0, ry0] = REGIONS[d.region][k];
        const { x, y } = pushOutOfCamp(S2(rx0, ry0));
        return {
            id: `L${L.n}-${i}`,
            kind: 'gen' as const,
            x,
            y,
            label: d.label,
            good: !!d.item,
            note: d.note,
            lvl: L.n,
            item: d.item,
            gen: { color: d.color, shape: d.shape },
        };
    });
});
const ALL_NODES: WorldNode[] = [...BASE_NODES, ...ERA_NODES];
const TOTAL_CARDS = 5 + LEVELS.reduce((a, l) => a + l.steps.length, 0);

const TREES = ([
    { x: 424, y: 520, s: 1.05 },
    { x: 300, y: 604, s: 0.92 },
    { x: 178, y: 700, s: 1.12 },
    { x: 556, y: 420, s: 0.86 },
    { x: 378, y: 986, s: 1 },
    { x: 624, y: 1004, s: 1.08 },
    { x: 236, y: 1052, s: 0.9 },
    { x: 706, y: 1128, s: 1.02 },
    { x: 838, y: 620, s: 0.95 },
    { x: 300, y: 424, s: 1.1 },
    { x: 152, y: 862, s: 0.88 },
    { x: 596, y: 552, s: 0.8 },
    { x: 470, y: 1156, s: 0.98 },
    { x: 900, y: 980, s: 0.9 },
    { x: 200, y: 480, s: 0.84 },
    { x: 820, y: 486, s: 0.82 },
] as { x: number; y: number; s: number }[]).map((t) => ({ ...t, ...S2(t.x, t.y), s: t.s * 1.15 }));

const BUSHES = ([
    { x: 470, y: 900, s: 1 },
    { x: 560, y: 760, s: 0.9 },
    { x: 660, y: 900, s: 1.1 },
    { x: 350, y: 660, s: 0.85 },
    { x: 610, y: 1080, s: 1 },
    { x: 250, y: 620, s: 0.8 },
    { x: 760, y: 700, s: 0.95 },
    { x: 430, y: 300, s: 0.9 },
    { x: 880, y: 780, s: 0.85 },
    { x: 300, y: 1180, s: 1 },
] as { x: number; y: number; s: number }[]).map((t) => ({ ...t, ...S2(t.x, t.y), s: t.s * 1.15 }));

/* غابة كثيفة في الشمال الشرقي + شجر متفرق على السهل */
const FOREST_TREES = (() => {
    const out: { x: number; y: number; s: number }[] = [];
    let seed = 7;
    const rnd = () => {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
    };
    for (let i = 0; i < 90; i += 1) {
        const ang = -0.2 - rnd() * 1.5;
        const rad = 240 + rnd() * 720;
        const x = Math.round(CENTER.x + Math.cos(ang) * rad * 1.35);
        const y = Math.round(CENTER.y + Math.sin(ang) * rad);
        out.push({ x, y, s: 0.8 + rnd() * 0.5 });
    }
    return out;
})();

const SAND = { rx: 1118, ry: 1488 };
const GRASS = { rx: 936, ry: 1272 };
const START = S2(500, 1128);

function landValue(x: number, y: number, rx: number, ry: number) {
    const dx = x - CENTER.x;
    const dy = y - CENTER.y;
    const r = wobble(Math.atan2(dy, dx));
    return Math.hypot(dx / (rx * r), dy / (ry * r));
}

function walkable(x: number, y: number) {
    if (CAVE_MODE) return Math.hypot(x - CAVE_ROOM.x, y - CAVE_ROOM.y) < CAVE_ROOM.r;
    if (landValue(x, y, SAND.rx, SAND.ry) > 0.985) return false;
    if (Math.hypot((x - POND.x) / POND.rx, (y - POND.y) / POND.ry) < 1.08) return false;
    /* الجبل: مقفول غير من ممر التسلّق */
    const mk = Math.hypot((x - MOUNTAIN.x) / MOUNTAIN.rx, (y - MOUNTAIN.y) / MOUNTAIN.ry);
    if (mk < 0.9 && !CLIMB_OPEN) {
        const gate = CLIMB_GATE;
        const inPath = Math.hypot((x - gate.x) / 150, (y - gate.y) / 190) < 1;
        if (!inPath) return false;
    }
    return true;
}

function relevant(node: WorldNode, step: number) {
    if (step === 1) return node.kind === 'flint' || node.kind === 'pyrite';
    if (step === 3) return node.kind === 'grass-dry' || node.kind === 'leaves-dry';
    if (step === 4) return node.kind === 'fire';
    if (step === 5) return node.kind === 'core';
    return false;
}

function targetFor(step: number, inv: { flint: number; pyrite: number; grass: number; leaves: number }, nodes: WorldNode[]) {
    const pick = (test: (n: WorldNode) => boolean) => nodes.find((n) => !n.taken && test(n)) || null;
    if (step === 1) {
        if (inv.flint < 2) return pick((n) => n.kind === 'flint');
        if (inv.pyrite < 1) return pick((n) => n.kind === 'pyrite');
        return null;
    }
    if (step === 2) return null;
    if (step === 3) {
        if (inv.grass < 1) return pick((n) => n.kind === 'grass-dry');
        return pick((n) => n.kind === 'leaves-dry');
    }
    if (step === 4) return nodes.find((n) => n.kind === 'fire') || null;
    if (step === 5) return nodes.find((n) => n.kind === 'core') || null;
    return null;
}

const TASK: Record<number, string> = {
    1: 'روح للصخور اللي فوق واجمع 2 صوان و1 بيريت',
    2: 'اصنع شرارة: خبط الصوان في البيريت',
    3: 'روح للمرج اللي على الشمال وهات عشب جاف وورق ناشف',
    4: 'ارجع للكانون اللي في وسط الجزيرة وولّع النار',
    5: 'روح للصوانة الكبيرة، اكسرها، واعمل سكين حجري',
};

function Flame({ heat }: { heat: number }) {
    const opacity = Math.min(1, 0.4 + heat / 180);
    const outer = Math.min(1, 0.5 + heat / 200);
    return (
        <svg width="64" height="78" viewBox="0 0 76 92" aria-hidden="true">
            <path
                d="M38 6 C48 28 62 38 62 58 a24 24 0 0 1-48 0 C14 42 26 32 32 18 C34 28 38 32 42 34 C44 26 42 16 38 6 Z"
                fill="#d97a2b"
                opacity={opacity}
            />
            <path
                d="M38 38 C44 50 52 56 52 66 a14 14 0 0 1-28 0 C24 58 32 52 35 44 C36 50 38 52 40 53 C41 48 40 43 38 38 Z"
                fill="#f0a552"
                opacity={outer}
            />
        </svg>
    );
}

function Gauge({
    label,
    value,
    band,
    hint,
}: {
    label: string;
    value: number;
    band?: { from: number; to: number };
    hint?: string;
}) {
    const clamped = Math.max(0, Math.min(100, value));
    const inBand = band ? clamped >= band.from && clamped <= band.to : false;
    const fillColor = band ? (inBand ? '#2f8b6f' : '#c2703a') : '#2f8b6f';
    return (
        <div className="isl-gauge">
            <div className="isl-gauge-head">
                <span className="isl-gauge-label">{label}</span>
                <span className="isl-gauge-val">
                    <b>{Math.round(clamped)}%</b>
                    {band ? <i className={inBand ? 'is-in' : 'is-out'}>{inBand ? 'في المنطقة' : 'برّه المنطقة'}</i> : null}
                </span>
            </div>
            <div className="isl-gauge-track">
                {band ? (
                    <span className="isl-band" style={{ insetInlineStart: `${band.from}%`, width: `${band.to - band.from}%` }} />
                ) : null}
                <span className="isl-gauge-fill" style={{ width: `${clamped}%`, background: fillColor }} />
                <span className="isl-gauge-mark" style={{ insetInlineStart: `${clamped}%`, background: fillColor }} />
            </div>
            {hint ? <span className="isl-gauge-hint">{hint}</span> : null}
        </div>
    );
}

function FlakeIcon({ kind }: { kind: string }) {
    if (kind === 'thin')
        return (
            <svg width="40" height="40" viewBox="0 0 44 44" aria-hidden="true">
                <polygon points="6,30 34,10 36,15 9,34" fill="#9aa1a4" />
                <polygon points="6,30 34,10 20,26" fill="#b6bcbe" />
            </svg>
        );
    if (kind === 'thick')
        return (
            <svg width="40" height="40" viewBox="0 0 44 44" aria-hidden="true">
                <polygon points="8,32 30,12 38,22 18,36" fill="#8d9497" />
                <polygon points="30,12 38,22 30,26" fill="#aab0b2" />
            </svg>
        );
    return (
        <svg width="40" height="40" viewBox="0 0 44 44" aria-hidden="true">
            <circle cx="22" cy="24" r="12" fill="#c2beb8" />
            <circle cx="18" cy="20" r="4" fill="#d6d1c6" />
        </svg>
    );
}

function KnifeIcon() {
    return (
        <svg width="92" height="68" viewBox="0 0 96 72" aria-hidden="true">
            <rect x="10" y="34" width="56" height="8" rx="4" fill="#8a6a4a" transform="rotate(-14 38 38)" />
            <polygon points="58,40 92,20 96,26 64,46" fill="#9aa1a4" />
            <polygon points="58,40 92,20 78,34" fill="#b6bcbe" />
            <rect x="52" y="30" width="6" height="16" rx="3" fill="#5c4a35" transform="rotate(-14 55 38)" />
        </svg>
    );
}

/* ---------------- canvas drawing ---------------- */

export function App() {
    const [show3DPreview, setShow3DPreview] = useState(false);
    const show3DRef = useRef(false);
    show3DRef.current = show3DPreview;
    const saved = useRef<SaveData | null>(loadSave()).current;
    const [inv, setInv] = useState(saved ? saved.inv : { flint: 0, pyrite: 0, grass: 0, leaves: 0 });
    const [step, setStep] = useState(saved ? saved.step : 1);
    const [recallQ, setRecallQ] = useState<{ q: string; opts: { label: string; ok?: boolean; why: string }[] } | null>(null);
    const recallCb = useRef<null | (() => void)>(null);
    const [recallFb, setRecallFb] = useState<string | null>(null);
    const [recallCard, setRecallCard] = useState(false);
    const perfRef = useRef<Set<string>>(new Set());
    const [cards, setCards] = useState<number[]>(saved ? saved.cards : []);
    const [msg, setMsg] = useState('');
    useEffect(() => {
        if (!msg) return;
        const id = window.setTimeout(() => setMsg(''), 4200);
        return () => window.clearTimeout(id);
    }, [msg]);
    const [tone, setTone] = useState<Tone>('note');
    const [near, setNear] = useState<string | null>(null);
    const [nearGuru, setNearGuru] = useState(false);
    const [panel, setPanel] = useState<Panel>(null);
    const [oldPage, setOldPage] = useState(0);
    const [buildPage, setBuildPage] = useState(0);
    const [turnHidden, setTurnHidden] = useState(-1);
    const [techPage, setTechPage] = useState(0);
    const [rewPage, setRewPage] = useState(0);
    const [fireLit, setFireLit] = useState(!!(saved && saved.fireLit));
    const [sparks, setSparks] = useState(saved ? saved.sparks : 0);
    const [marker, setMarker] = useState(18);
    const [hitFlash, setHitFlash] = useState(false);
    const [fire, setFire] = useState({ o2: 34, heat: 8 });
    const [fireStarted, setFireStarted] = useState(false);
    const [flake, setFlake] = useState<string | null>(null);
    const [knots, setKnots] = useState(saved ? saved.knots : 0);
    const [lvl, setLvl] = useState(saved ? saved.lvl : 1);
    const [sidx, setSidx] = useState(saved ? saved.sidx : 0);
    const [inv2, setInv2] = useState<Record<string, number>>(saved ? saved.inv2 : {});
    const [ecards, setEcards] = useState<string[]>(saved ? saved.ecards : []);
    const [cph, setCph] = useState(0);
    const [ctap, setCtap] = useState(0);
    const [chit, setChit] = useState(0);
    const [cfb, setCfb] = useState<{ text: string; ok: boolean } | null>(null);
    const [pts, setPts] = useState(saved ? saved.pts : 0);
    const [earned, setEarned] = useState(saved ? saved.earned : 0);
    const [gain, setGain] = useState(0);
    const [ptsShown, setPtsShown] = useState(saved ? saved.pts : 0);
    const [levelUp, setLevelUp] = useState(0);
    const [newBadge, setNewBadge] = useState('');
    const [muted, setMuted] = useState(!!(saved && saved.muted));
    const [bigText, setBigText] = useState(!!(saved && saved.bigText));
    const [calm, setCalm] = useState(!!(saved && saved.calm));
    const [herb, setHerb] = useState<number>(saved && typeof saved.herb === 'number' ? saved.herb : 0);
    const [foundThings, setFoundThings] = useState<string[]>(saved && saved.things ? saved.things : []);
    const [thingCard, setThingCard] = useState<Thing | null>(null);
    const [plusFx, setPlusFx] = useState<{ k: number; n: number } | null>(null);
    const [gatherHits, setGatherHits] = useState<Record<string, number>>({});
    const [climbOpen, setClimbOpen] = useState(CLIMB_OPEN);
    const [farmCrop, setFarmCrop] = useState<{ at: number; kind: string } | null>(null);
    const [inCave, setInCave] = useState(false);
    const [mapMode, setMapMode] = useState(false);
    const mapModeRef = useRef(false);
    const afterThingRef = useRef<(() => void) | null>(null);
    const plusSeq = useRef(0);
    const doneCardRef = useRef<number | null>(null);

    /* التطبيق بياخد مقاس الشاشة الظاهر بالظبط (مش مقاس الـlayout) */
    useEffect(() => {
        const vv = window.visualViewport;
        const apply = () => {
            const w = Math.round(vv ? vv.width : window.innerWidth);
            const h = Math.round(vv ? vv.height : window.innerHeight);
            document.documentElement.style.setProperty('--vvw', `${w}px`);
            document.documentElement.style.setProperty('--vvh', `${h}px`);
        };
        apply();
        vv?.addEventListener('resize', apply);
        vv?.addEventListener('scroll', apply);
        window.addEventListener('resize', apply);
        window.addEventListener('orientationchange', apply);
        return () => {
            vv?.removeEventListener('resize', apply);
            vv?.removeEventListener('scroll', apply);
            window.removeEventListener('resize', apply);
            window.removeEventListener('orientationchange', apply);
        };
    }, []);
    const [introSeen, setIntroSeen] = useState<boolean>(() => {
        try {
            return window.localStorage.getItem('island-intro-v3') === '1';
        } catch {
            return true;
        }
    });
    const closeIntro = () => {
        setIntroSeen(true);
        try {
            window.localStorage.setItem('island-intro-v3', '1');
        } catch {
            /* مش مشكلة */
        }
    };
    const [hudMin, setHudMin] = useState(false);
    const [bup, setBup] = useState<Record<string, number>>(
        saved && saved.bup ? saved.bup : saved && saved.built ? Object.fromEntries(saved.built.map((b) => [b, 1])) : {},
    );
    const built = Object.keys(bup);
    const [found, setFound] = useState<string[]>(saved && saved.found ? saved.found : []);
    const [justBuilt, setJustBuilt] = useState<number | null>(null);
    const justBuiltRef = useRef<number | null>(null);
    const needsRef = useRef({ water: 80, food: 80, warm: 75, energy: 85 });
    const guruRef = useRef(false);
    const nearRef = useRef<string | null>(null);
    const panelRef = useRef<string | null>(null);
    const oldOpenRef = useRef(false);
    const oldSpotRef = useRef({ ...OLD_SPOT });
    const thingsRef = useRef<string[]>(saved && saved.things ? saved.things : []);
    const propsRef = useRef(PROP_LIST.map((p) => ({ ...p })));
    const cityStageRef = useRef(0);
    const foundRef = useRef<string[]>(saved && saved.found ? saved.found : []);
    const [doneLv, setDoneLv] = useState<number[]>(saved && saved.doneLv ? saved.doneLv : []);
    /* مرحلة المدينة: بتكبر مع عدد العصور اللي خلصها */
    const cityStage = (() => {
        const n = doneLv.length;
        if (n <= 0) return 0;
        if (n <= 1) return 1;
        if (n <= 3) return 2;
        if (n <= 5) return 3;
        if (n <= 7) return 4;
        return 5;
    })();
    justBuiltRef.current = justBuilt;
    cityStageRef.current = cityStage;
    const builtRef = useRef<string[]>([]);
    const bupRef = useRef<Record<string, number>>({});
    const [needs, setNeeds] = useState(saved && saved.needs ? saved.needs : { water: 80, food: 80, warm: 75, energy: 85 });
    needsRef.current = needs;
    nearRef.current = near;
    panelRef.current = panel;
    thingsRef.current = foundThings;
    const [resting, setResting] = useState(false);
    const [atWater, setAtWater] = useState(false);
    const [restCool, setRestCool] = useState(0);
    const [dayT, setDayT] = useState(0.3);
    const [rain, setRain] = useState(0);
    const [owned, setOwned] = useState<string[]>(saved ? saved.owned : ['o-white']);
    const [outfit, setOutfit] = useState(saved ? saved.outfit : '#e6d8b6');
    const [decor, setDecor] = useState<string[]>(saved ? saved.decor : []);

    const wrapRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const outfitRef = useRef('#e6d8b6');
    const jumpRef = useRef<(n: number) => void>(() => {});
    const goRef = useRef<(x: number, y: number) => void>(() => {});
    const decorRef = useRef<string[]>([]);
    const progressRef = useRef(1);
    const skyRef = useRef({ day: 0.3, rain: 0, night: false });
    const nightRef = useRef(false);
    const markerRef = useRef({ v: 18, d: 1, s: 1.9 });
    const curL = lvl >= 2 ? LEVELS.find((l) => l.n === lvl) || null : null;
    const curS = curL ? curL.steps[Math.min(sidx, curL.steps.length - 1)] : null;
    const eraDone = !!curL && sidx >= curL.steps.length;
    const live = useRef<{
        step: number;
        inv: typeof inv;
        fireLit: boolean;
        lvl: number;
        gather: Record<string, number> | null;
        craft: boolean;
        inv2: Record<string, number>;
        doneLv: number[];
    }>({
        step, inv, fireLit, lvl, gather: null, craft: false, inv2, doneLv: [],
    });
    live.current = {
        step,
        inv,
        fireLit,
        lvl,
        gather: curS && !eraDone ? curS.gather || null : null,
        craft: !!curS && !eraDone && !!curS.craft,
        inv2,
        doneLv,
    };
    const game = useRef<{
        nodes: WorldNode[];
        take: (id: string) => void;
        pop: (text: string, x: number, y: number) => void;
        reset: () => void;
        restock: () => void;
        syncPosition: (x: number, y: number) => void;
        getPosition: () => { x: number; y: number };
    } | null>(null);

    const say = (text: string, nextTone: Tone = 'note') => {
        if (nextTone === 'bad') snd.nope();
        setMsg(text);
        setTone(nextTone);
    };

    useEffect(() => {
        if (!msg) return;
        const id = setTimeout(() => setMsg(''), 8000);
        return () => clearTimeout(id);
    }, [msg]);

    const unlock = (n: number) => setCards((c) => (c.includes(n) ? c : [...c, n]));

    // مؤشر الخبط
    useEffect(() => {
        if (panel !== 'strike' || sparks >= 3) return;
        const id = setInterval(() => {
            const m = markerRef.current;
            m.v += m.d * m.s;
            if (m.v >= 100) {
                m.v = 100;
                m.d = -1;
            } else if (m.v <= 0) {
                m.v = 0;
                m.d = 1;
            }
            setMarker(m.v);
        }, 24);
        return () => clearInterval(id);
    }, [panel, sparks]);

    const curPhase = panel === 'craft' && curS && curS.craft ? curS.craft.phases[cph] : null;

    outfitRef.current = outfit;
    decorRef.current = decor;
    builtRef.current = built;
    bupRef.current = bup;
    progressRef.current = lvl;
    const dayHours = dayT * 24;
    const nightAmt = dayHours < 6 ? 1 - dayHours / 6 : dayHours > 18 ? (dayHours - 18) / 6 : 0;
    skyRef.current = { day: dayT, rain, night: nightAmt > 0.45 };
    nightRef.current = nightAmt > 0.45;

    const award = (n: number) => {
        if (n < 60) snd.step();
        setPts((v) => v + n);
        setEarned((v) => v + n);
        setGain(n);
    };

    useEffect(() => {
        if (!gain) return;
        const id = setTimeout(() => setGain(0), 1400);
        return () => clearTimeout(id);
    }, [gain]);

    const doneKeys = useRef<string[]>(saved ? saved.doneKeys : []);
    const lvlRef = useRef(saved ? saved.lvl : 1);
    useEffect(() => {
        if (lvl > lvlRef.current) award(60);
        lvlRef.current = lvl;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [lvl]);

    useEffect(() => {
        const keys: string[] = [];
        if (curL) {
            for (let i = 0; i < sidx; i += 1) keys.push(`L${lvl}:${i}`);
        } else {
            for (let i = 1; i < step; i += 1) keys.push(`L1:${i}`);
            if (step >= 5 && panel === 'done') keys.push('L1:5');
        }
        const fresh = keys.filter((k) => !doneKeys.current.includes(k));
        if (!fresh.length) return;
        doneKeys.current = [...doneKeys.current, ...fresh];
        award(12 * fresh.length);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [curL, lvl, sidx, step, panel]);

    const buyReward = (r: (typeof REWARDS)[number]) => {
        if (pts < r.cost || owned.includes(r.id)) {
            snd.nope();
            return;
        }
        snd.coin();
        setPts((v) => v - r.cost);
        setOwned((o) => [...o, r.id]);
        if (r.kind === 'outfit') setOutfit(r.value);
        else setDecor((d) => (d.includes(r.value) ? d : [...d, r.value]));
        say(`خدت ${r.name}.`, 'ok');
    };
    const useReward = (r: (typeof REWARDS)[number]) => {
        if (r.kind === 'outfit') setOutfit(r.value);
        else setDecor((d) => (d.includes(r.value) ? d.filter((x) => x !== r.value) : [...d, r.value]));
    };

    // مؤشر التوقيت في مراحل الصنع
    useEffect(() => {
        if (!curPhase || curPhase.t !== 'timing') return;
        const id = setInterval(() => {
            const m = markerRef.current;
            m.v += m.d * m.s;
            if (m.v >= 100) {
                m.v = 100;
                m.d = -1;
            } else if (m.v <= 0) {
                m.v = 0;
                m.d = 1;
            }
            setMarker(m.v);
        }, 24);
        return () => clearInterval(id);
    }, [curPhase]);

    // اللي اتجمع بدري بيتحسب
    useEffect(() => {
        if (!curL || sidx >= curL.steps.length) return;
        const st = curL.steps[sidx];
        if (!st.gather) return;
        if (Object.entries(st.gather).every(([k, v]) => (inv2[k] || 0) >= v)) {
            setEcards((c) => (c.includes(`${lvl}-${sidx}`) ? c : [...c, `${lvl}-${sidx}`]));
            askRecall(sidx, () => {
                setSidx(sidx + 1);
                setMsg(st.done);
                setTone('ok');
            });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [lvl, sidx, inv2]);

    // حرارة النار والأكسجين
    useEffect(() => {
        if (panel !== 'fire' || fireLit || !fireStarted) return;
        const id = setInterval(() => {
            setFire((f) => {
                if (f.heat >= 100) return f;
                const o2 = Math.max(0, f.o2 - 2.6);
                const inBand = o2 >= 30 && o2 <= 80;
                const heat = Math.max(0, Math.min(100, f.heat + (inBand ? 3.6 : -2.6)));
                return { o2, heat };
            });
        }, 240);
        return () => clearInterval(id);
    }, [panel, fireLit, fireStarted]);

    useEffect(() => {
        if (panel !== 'fire' || fireLit || fire.heat < 100) return;
        setFireLit(true);
        setStep(5);
        unlock(4);
        say('النار ولّعت. بطاقة علم 4 اتفتحت: اكسر الصوانة الكبيرة واعمل سكين.', 'ok');
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [panel, fire.heat, fireLit]);

    /* -------- the game loop -------- */
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const sand = blobPath(SAND.rx, SAND.ry);
        const grass = blobPath(GRASS.rx, GRASS.ry);
        const nodes: WorldNode[] = ALL_NODES.map((n) => ({ ...n }));
        /* عناصر العصر الحالي + عناصر العصور اللي خلصها، عشان مواد البناء ما تخلصش */
        const isActive = (n: WorldNode) => n.lvl === 0 || n.lvl === live.current.lvl || live.current.doneLv.includes(n.lvl);
        const player = { x: START.x, y: START.y, dir: 1, moving: false, anim: 0, vx: 0, vy: 0 };
        const cam = { x: 0, y: 0 };
        let stuckT = 0;
        const joy = { active: false, bx: 0, by: 0, x: 0, y: 0, id: -1, anchored: false };
        /* العصا ليها مكان ثابت في نص الشاشة اليمين تحت، والسحب من أي حتة تانية بيفضل شغال */
        const joyBase = () => {
            const w = canvas.clientWidth || 1;
            const h = canvas.clientHeight || 1;
            const r = Math.max(46, Math.min(62, Math.round(Math.min(w, h) * 0.11)));
            return { x: w - r - 26, y: h - r - 22, r };
        };
        const keys = new Set<string>();
        const floats: { x: number; y: number; text: string; life: number }[] = [];
        const bits: { x: number; y: number; vx: number; vy: number; life: number }[] = [];
        let target: { x: number; y: number } | null = null;
        let nearId: string | null = null;
        let wetId = false;
        let down: { x: number; y: number; t: number } | null = null;
        let time = 0;
        let last = performance.now();
        let raf = 0;

        /* لو منصّة وقعت في ميّة أو شجر، نزحزحها لمكان بيتنمشى فيه */
        for (const p of propsRef.current) {
            if (walkable(p.x, p.y)) continue;
            for (let d = 1; d < 14; d += 1) {
                const off = d * 16;
                if (walkable(p.x + off, p.y)) { p.x += off; break; }
                if (walkable(p.x - off, p.y)) { p.x -= off; break; }
                if (walkable(p.x, p.y + off)) { p.y += off; break; }
                if (walkable(p.x, p.y - off)) { p.y -= off; break; }
            }
        }

        {
            const o = oldSpotRef.current;
            if (!walkable(o.x, o.y)) {
                for (let d = 1; d < 14; d += 1) {
                    const off = d * 16;
                    if (walkable(o.x + off, o.y)) { o.x += off; break; }
                    if (walkable(o.x - off, o.y)) { o.x -= off; break; }
                    if (walkable(o.x, o.y + off)) { o.y += off; break; }
                    if (walkable(o.x, o.y - off)) { o.y -= off; break; }
                }
            }
        }

        /* أقرب نقطة يمشي فيها اللاعب: بنلف حوالين النقطة في دواير */
        const nearestWalkable = (x: number, y: number): [number, number] => {
            for (let r = 20; r <= 900; r += 20) {
                for (let k = 0; k < 16; k += 1) {
                    const a = (k / 16) * Math.PI * 2;
                    const cx = x + Math.cos(a) * r;
                    const cy = y + Math.sin(a) * r;
                    if (walkable(cx, cy)) return [Math.round(cx), Math.round(cy)];
                }
            }
            return [START.x, START.y];
        };
        /* بنصفّر كل حالة اللمس والعصا مع أي نقلة (دخول الكهف أو الخروج منه) */
        const resetInput = () => {
            joy.active = false;
            joy.anchored = false;
            joy.id = -1;
            down = null;
            target = null;
            keys.clear();
            stuckT = 0;
        };
        goRef.current = (x: number, y: number) => {
            /* بننزّل اللاعب جنب الحاجة مش فوقها، وفي مكان يمشي فيه */
            const spots: [number, number][] = [
                [x, y + 66],
                [x - 56, y + 46],
                [x + 56, y + 46],
                [x, y - 70],
                [x, y],
            ];
            let spot: [number, number] | undefined = spots.find(([cx, cy]) => walkable(cx, cy));
            if (!spot) spot = nearestWalkable(x, y);
            player.x = spot[0];
            player.y = spot[1];
            player.vx = 0;
            player.vy = 0;
            target = null;
            resetInput();
        };

        if (location.hash === '#dev') {
            (window as any).__g = {
                jump: (n: number) => jumpRef.current(n),
                walkable: (x: number, y: number) => walkable(x, y),
                tp: (x: number, y: number) => {
                    player.x = x;
                    player.y = y;
                    player.vx = 0;
                    player.vy = 0;
                    target = null;
                },
                pos: () => ({ x: Math.round(player.x), y: Math.round(player.y) }),
            };
        }

        const pushNear = (id: string | null) => {
            if (id === nearId) return;
            nearId = id;
            setNear(id);
        };

        const local = (e: PointerEvent) => {
            const r = canvas.getBoundingClientRect();
            return { x: e.clientX - r.left, y: e.clientY - r.top };
        };

        const onDown = (e: PointerEvent) => {
            const p = local(e);
            const base = joyBase();
            const inBase = Math.hypot(p.x - base.x, p.y - base.y) <= base.r + 26;
            if (!inBase) {
                down = { x: p.x, y: p.y, t: performance.now() };
                return;
            }
            joy.active = true;
            joy.anchored = true;
            joy.bx = base.x;
            joy.by = base.y;
            joy.x = p.x;
            joy.y = p.y;
            joy.id = e.pointerId;
            down = { x: p.x, y: p.y, t: performance.now() };
            target = null;
            try {
                canvas.setPointerCapture(e.pointerId);
            } catch {
                /* ignore */
            }
        };
        const onMove = (e: PointerEvent) => {
            if (!joy.active || e.pointerId !== joy.id) return;
            const p = local(e);
            joy.x = p.x;
            joy.y = p.y;
        };
        const onUp = (e: PointerEvent) => {
            if (e.pointerId !== joy.id) return;
            const p = local(e);
            /* مفيش مشي باللمس: لمسة على الشاشة مكان ما كانش المفروض تمشي اللاعب.
               الحركة بس من عصا التحكم بالسحب (أو الكيبورد على الكمبيوتر). */
            joy.active = false;
            joy.id = -1;
            down = null;
        };
        const onKey = (e: KeyboardEvent) => {
            if (show3DRef.current) return;
            const k = e.key;
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd'].includes(k)) {
                keys.add(k);
                target = null;
                if (k.startsWith('Arrow')) e.preventDefault();
            }
        };
        const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key);

        canvas.addEventListener('pointerdown', onDown);
        canvas.addEventListener('pointermove', onMove);
        canvas.addEventListener('pointerup', onUp);
        canvas.addEventListener('pointercancel', onUp);
        window.addEventListener('keydown', onKey);
        window.addEventListener('keyup', onKeyUp);

        game.current = {
            nodes,
            take: (id: string) => {
                const n = nodes.find((item) => item.id === id);
                if (n) {
                    n.taken = true;
                    (n as WorldNode & { takenAt?: number }).takenAt = performance.now();
                }
            },
            pop: (text: string, x: number, y: number) => {
                floats.push({ x, y: y - 26, text, life: 1 });
                for (let i = 0; i < 7; i += 1) {
                    bits.push({
                        x,
                        y: y - 6,
                        vx: (Math.random() - 0.5) * 60,
                        vy: -30 - Math.random() * 40,
                        life: 0.6,
                    });
                }
            },
            syncPosition: (x: number, y: number) => { player.x = x; player.y = y; player.vx = 0; player.vy = 0; target = null; },
            getPosition: () => ({ x: player.x, y: player.y }),
            restock: () => {
                nodes.forEach((n) => {
                    if (n.lvl === live.current.lvl) n.taken = false;
                });
                player.x = START.x;
                player.y = START.y;
                player.vx = 0;
                player.vy = 0;
                target = null;
                pushNear(null);
            },
            reset: () => {
                nodes.forEach((n) => {
                    n.taken = false;
                });
                player.x = START.x;
                player.y = START.y;
                player.vx = 0;
                player.vy = 0;
                target = null;
                floats.length = 0;
                bits.length = 0;
                pushNear(null);
            },
        };

        let bootErrShown = false;
        const frame = (now: number) => {
            try {
            const dt = Math.min(0.05, (now - last) / 1000);
            last = now;
            time += dt;

            // حركة
            let ax = 0;
            let ay = 0;
            if (joy.active) {
                const dx = joy.x - joy.bx;
                const dy = joy.y - joy.by;
                const len = Math.hypot(dx, dy);
                if (len > 6) {
                    const m = Math.min(1, len / 52);
                    ax = (dx / len) * m;
                    ay = (dy / len) * m;
                }
            } else if (target) {
                const dx = target.x - player.x;
                const dy = target.y - player.y;
                const d = Math.hypot(dx, dy);
                if (d < 10) target = null;
                else {
                    ax = dx / d;
                    ay = dy / d;
                }
            }
            if (keys.has('ArrowLeft') || keys.has('a')) ax -= 1;
            if (keys.has('ArrowRight') || keys.has('d')) ax += 1;
            if (keys.has('ArrowUp') || keys.has('w')) ay -= 1;
            if (keys.has('ArrowDown') || keys.has('s')) ay += 1;
            const alen = Math.hypot(ax, ay);
            if (alen > 1) {
                ax /= alen;
                ay /= alen;
            }

            /* التعب بيبطّأ المشي، مش بيمنعك */
            const speed = needsRef.current.energy < 8 ? 190 : 221;
            player.vx += (ax * speed - player.vx) * Math.min(1, dt * 14);
            player.vy += (ay * speed - player.vy) * Math.min(1, dt * 14);
            const nx = player.x + player.vx * dt;
            const ny = player.y + player.vy * dt;
            if (walkable(nx, player.y)) player.x = nx;
            else player.vx = 0;
            if (walkable(player.x, ny)) player.y = ny;
            else player.vy = 0;

            /* حارس: لو العصا مدفوعة ومفيش حركة اتقبلت لمدة قصيرة، نتأكد إن اللاعب مش محبوس في مكان مقفول */
            if ((ax !== 0 || ay !== 0) && Math.hypot(player.vx, player.vy) < 5) {
                stuckT += dt;
                if (stuckT > 0.6) {
                    stuckT = 0;
                    if (!walkable(player.x, player.y)) {
                        const sp2 = nearestWalkable(player.x, player.y);
                        player.x = sp2[0];
                        player.y = sp2[1];
                    }
                }
            } else stuckT = 0;
            const sp = Math.hypot(player.vx, player.vy);
            player.moving = sp > 12;
            if (player.moving) player.anim += dt;
            if (player.vx > 12) player.dir = 1;
            if (player.vx < -12) player.dir = -1;

            // كاميرا
            const vw = canvas.clientWidth || 360;
            const vh = canvas.clientHeight || 470;
            /* تكبير الجزيرة في الوضع الأفقي: الجزيرة تملأ العرض بدل ما تبقى صغيرة في النص */
            const zoom = vw > vh ? Math.max(1, Math.min(1.5, (vw * 0.88) / (SAND.rx * 2))) : 1;
            const vwz = vw / zoom;
            const vhz = vh / zoom;
            const cx = WORLD.w > vwz ? Math.max(0, Math.min(WORLD.w - vwz, player.x - vwz / 2)) : (WORLD.w - vwz) / 2;
            const cy = WORLD.h > vhz ? Math.max(0, Math.min(WORLD.h - vhz, player.y - vhz / 2)) : (WORLD.h - vhz) / 2;
            cam.x = cx;
            cam.y = cy;
            canvas.dataset.px = String(Math.round(player.x));
            canvas.dataset.py = String(Math.round(player.y));
            canvas.dataset.cx = String(Math.round(cam.x));
            canvas.dataset.cy = String(Math.round(cam.y));

            /* العناصر اللي اتاخدت بترجع تاني بعد شوية، فمفيش مادة تخلص */
            const nowMs = performance.now();
            for (const n of nodes) {
                if (!n.taken) continue;
                if (!n.lvl && !n.respawn) continue;
                const at = (n as WorldNode & { takenAt?: number }).takenAt || 0;
                if (nowMs - at > 30000) n.taken = false;
            }

            // مكان جديد قريب؟
            for (const lm of LANDMARKS) {
                if (foundRef.current.includes(lm.id)) continue;
                if (Math.hypot(player.x - lm.x, player.y - lm.y) > 54) continue;
                foundRef.current = [...foundRef.current, lm.id];
                setFound(foundRef.current);
                discoverRef.current(lm);
            }

            /* بنرسم اللي في الشاشة بس: ده اللي بيخفف الرسم على الموبايلات المتوسطة */
            const inView = (x: number, y: number, pad = 90) =>
                x > cam.x - pad && x < cam.x + vwz + pad && y > cam.y - pad && y < cam.y + vhz + pad;

            // أقرب عنصر
            let best: WorldNode | null = null;
            let bestScore = 1e9;
            for (const n of nodes) {
                if (!isActive(n)) continue;
                if (n.taken && n.kind !== 'fire' && n.kind !== 'core') continue;
                const d = Math.hypot(n.x - player.x, n.y - player.y);
                if (d >= 58) continue;
                const lcn = live.current;
                const needed = lcn.lvl >= 2
                    ? !n.taken && ((lcn.gather && n.item && lcn.gather[n.item] !== undefined && (lcn.inv2[n.item] || 0) < lcn.gather[n.item]) || (lcn.craft && n.kind === 'fire'))
                    : !n.taken && relevant(n, lcn.step);
                const tier = needed ? 0 : n.kind === 'water' && !n.item ? 2 : 1;
                const score = tier * 1000 + d;
                if (score < bestScore) {
                    bestScore = score;
                    best = n;
                }
            }
            pushNear(best ? best.id : null);

            /* المشي جنب منصّة: علامة + هادية ونقط، من غير أي بطاقة ولا شاشة */
            const curEra = live.current.lvl || 1;
            const caveHide = (x: number, y: number) => CAVE_MODE && Math.hypot(x - CAVE_ROOM.x, y - CAVE_ROOM.y) > CAVE_ROOM.r - 40;
            for (const p of propsRef.current) {
                if (caveHide(p.x, p.y)) continue;
                if (p.t.era > curEra || p.t.era < curEra - 1) continue;
                if (thingsRef.current.includes(p.t.id)) continue;
                if (Math.hypot(player.x - p.x, player.y - p.y) < 46) {
                    thingsRef.current = [...thingsRef.current, p.t.id];
                    setFoundThings(thingsRef.current);
                    setPts((v) => v + 6);
                    snd.collect();
                    bumpPlus(6);
                }
            }

            const gd = Math.hypot(player.x - GURU.x, player.y - GURU.y);
            const gNow = gd < 54;
            if (gNow !== guruRef.current) {
                guruRef.current = gNow;
                setNearGuru(gNow);
            }

            // قرب الميّة: لو أي ناحية حوالين اللاعب مش مشي يبقى واقف على حد الميّة
            const wetNow =
                !walkable(player.x + 30, player.y) ||
                !walkable(player.x - 30, player.y) ||
                !walkable(player.x, player.y + 30) ||
                !walkable(player.x, player.y - 30);
            if (wetNow !== wetId) {
                wetId = wetNow;
                setAtWater(wetNow);
            }

            // رسم
            const dpr = Math.min(1.5, window.devicePixelRatio || 1);
            const cw = Math.round(vw * dpr);
            const ch = Math.round(vh * dpr);
            if (canvas.width !== cw || canvas.height !== ch) {
                canvas.width = cw;
                canvas.height = ch;
            }
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, vw, vh);

            ctx.save();
            ctx.translate(-cam.x, -cam.y);
            ctx.scale(zoom, zoom);
            drawWater(ctx, cam.x, cam.y, vwz, vhz, time);
            drawIsland(ctx, sand, grass, time);

            /* الكهف: طبقة تحت الأرض ليها أرضيتها وصخرها */
            if (CAVE_MODE) {
                ctx.fillStyle = '#12161a';
                ctx.fillRect(cam.x, cam.y, vwz, vhz);
                ctx.save();
                ctx.beginPath();
                ctx.ellipse(CAVE_ROOM.x, CAVE_ROOM.y, CAVE_ROOM.r, CAVE_ROOM.r * 0.92, 0, 0, Math.PI * 2);
                ctx.fillStyle = '#2c3338';
                ctx.fill();
                ctx.strokeStyle = '#3d454b';
                ctx.lineWidth = 16;
                ctx.stroke();
                ctx.strokeStyle = 'rgba(0,0,0,0.35)';
                ctx.lineWidth = 3;
                for (let i = 0; i < 14; i += 1) {
                    const a = (i / 14) * Math.PI * 2;
                    ctx.beginPath();
                    ctx.moveTo(CAVE_ROOM.x + Math.cos(a) * CAVE_ROOM.r * 0.55, CAVE_ROOM.y + Math.sin(a) * CAVE_ROOM.r * 0.55);
                    ctx.lineTo(CAVE_ROOM.x + Math.cos(a) * CAVE_ROOM.r * 0.98, CAVE_ROOM.y + Math.sin(a) * CAVE_ROOM.r * 0.98);
                    ctx.stroke();
                }
                ctx.fillStyle = '#cfd6da';
                ctx.font = '700 26px system-ui';
                ctx.textAlign = 'center';
                ctx.fillText('الكهف', CAVE_ROOM.x, CAVE_ROOM.y - CAVE_ROOM.r * 0.72);
                ctx.restore();
            }
            if (progressRef.current >= 3) drawPath(ctx);

            /* ===== تضاريس الجزيرة الكبيرة ===== */
            /* النهر: من الجبل للبحيرة */
            if (inView(RIVER[1][0], RIVER[1][1], 900)) {
                ctx.save();
                ctx.strokeStyle = '#2f7d92';
                ctx.lineWidth = 74;
                ctx.lineJoin = 'round';
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(RIVER[0][0], RIVER[0][1]);
                for (let i = 1; i < RIVER.length; i += 1) ctx.lineTo(RIVER[i][0], RIVER[i][1]);
                ctx.stroke();
                ctx.strokeStyle = '#3f97ad';
                ctx.lineWidth = 58;
                ctx.stroke();
                ctx.strokeStyle = 'rgba(255,255,255,0.22)';
                ctx.lineWidth = 2;
                ctx.setLineDash([16, 22]);
                ctx.lineDashOffset = -time * 0.02;
                ctx.stroke();
                ctx.setLineDash([]);
                ctx.restore();
            }
            /* الجبل: ثلاث درجات ارتفاع */
            if (inView(MOUNTAIN.x, MOUNTAIN.y, 700)) {
                const bands: [number, string][] = [
                    [1, '#9a9382'],
                    [0.72, '#8b8474'],
                    [0.46, '#7b7566'],
                ];
                ctx.save();
                for (const [k, col] of bands) {
                    const p2 = new Path2D();
                    const n2 = 54;
                    for (let i = 0; i <= n2; i += 1) {
                        const a2 = (i / n2) * Math.PI * 2;
                        const rr = 1 + 0.09 * Math.sin(a2 * 3 + k * 4) + 0.06 * Math.sin(a2 * 5 - k);
                        const px = MOUNTAIN.x + Math.cos(a2) * MOUNTAIN.rx * k * rr;
                        const py = MOUNTAIN.y + Math.sin(a2) * MOUNTAIN.ry * k * rr;
                        if (i === 0) p2.moveTo(px, py);
                        else p2.lineTo(px, py);
                    }
                    p2.closePath();
                    ctx.fillStyle = col;
                    ctx.fill(p2);
                }
                ctx.strokeStyle = 'rgba(60,55,45,0.35)';
                ctx.lineWidth = 2;
                for (let i = 0; i < 26; i += 1) {
                    const a3 = (i / 26) * Math.PI * 2;
                    ctx.beginPath();
                    ctx.moveTo(MOUNTAIN.x + Math.cos(a3) * MOUNTAIN.rx * 0.45, MOUNTAIN.y + Math.sin(a3) * MOUNTAIN.ry * 0.45);
                    ctx.lineTo(MOUNTAIN.x + Math.cos(a3) * MOUNTAIN.rx * 0.95, MOUNTAIN.y + Math.sin(a3) * MOUNTAIN.ry * 0.95);
                    ctx.stroke();
                }
                /* صخر متناثر على الجبل عشان ميبقاش قرص سادة */
                for (let i = 0; i < 22; i += 1) {
                    const a4 = i * 2.399;
                    const rad = 0.2 + ((i * 37) % 70) / 100;
                    const rx4 = MOUNTAIN.x + Math.cos(a4) * MOUNTAIN.rx * rad * 0.92;
                    const ry4 = MOUNTAIN.y + Math.sin(a4) * MOUNTAIN.ry * rad * 0.92;
                    const sz = 9 + ((i * 13) % 12);
                    ctx.fillStyle = i % 3 === 0 ? '#a9a293' : '#8f887a';
                    ctx.beginPath();
                    ctx.moveTo(rx4 - sz, ry4 + sz * 0.5);
                    ctx.lineTo(rx4 - sz * 0.4, ry4 - sz * 0.7);
                    ctx.lineTo(rx4 + sz * 0.5, ry4 - sz * 0.5);
                    ctx.lineTo(rx4 + sz, ry4 + sz * 0.5);
                    ctx.closePath();
                    ctx.fill();
                    ctx.fillStyle = 'rgba(255,255,255,0.22)';
                    ctx.beginPath();
                    ctx.moveTo(rx4 - sz * 0.4, ry4 - sz * 0.7);
                    ctx.lineTo(rx4 + sz * 0.5, ry4 - sz * 0.5);
                    ctx.lineTo(rx4 + sz * 0.1, ry4 - sz * 0.1);
                    ctx.closePath();
                    ctx.fill();
                }
                ctx.fillStyle = '#efe9dc';
                ctx.font = '700 26px system-ui';
                ctx.textAlign = 'center';
                ctx.fillText('الجبل', MOUNTAIN.x, MOUNTAIN.y + 8);
                ctx.restore();
            }
            /* أرض الزرع: مربعات محروثة وسور خشب */
            if (inView(FARM.x, FARM.y, 600)) {
                ctx.save();
                const fx = FARM.x - FARM.w / 2;
                const fy = FARM.y - FARM.h / 2;
                ctx.fillStyle = '#7a5c3e';
                ctx.fillRect(fx, fy, FARM.w, FARM.h);
                /* خطوط الحرث: رفايح تراب غامق وفاتح */
                for (let i = 0; i < 8; i += 1) {
                    ctx.fillStyle = i % 2 ? '#6a4d33' : '#84663f';
                    ctx.fillRect(fx + 10, fy + 12 + i * 35, FARM.w - 20, 16);
                }
                /* سور خشب حوالين الأرض */
                ctx.fillStyle = '#8a6a45';
                for (let i = 0; i < 12; i += 1) {
                    const px2 = fx + 14 + i * ((FARM.w - 28) / 11);
                    ctx.fillRect(px2 - 3, fy - 10, 6, 18);
                    ctx.fillRect(px2 - 3, fy + FARM.h - 8, 6, 18);
                }
                for (let i = 0; i < 8; i += 1) {
                    const py2 = fy + 10 + i * ((FARM.h - 20) / 7);
                    ctx.fillRect(fx - 10, py2 - 3, 18, 6);
                    ctx.fillRect(fx + FARM.w - 8, py2 - 3, 18, 6);
                }
                ctx.strokeStyle = 'rgba(90,66,40,0.55)';
                ctx.lineWidth = 3;
                ctx.strokeRect(fx, fy, FARM.w, FARM.h);
                ctx.fillStyle = '#f0ead9';
                ctx.font = '700 24px system-ui';
                ctx.textAlign = 'center';
                ctx.fillText('أرض الزرع', FARM.x, FARM.y - FARM.h / 2 - 14);
                ctx.restore();
            }
            /* فم الكهف */
            if (inView(CAVE.x, CAVE.y, 400)) {
                ctx.save();
                ctx.fillStyle = '#6d6656';
                ctx.beginPath();
                ctx.ellipse(CAVE.x, CAVE.y + 10, 96, 64, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#1b1f22';
                ctx.beginPath();
                ctx.ellipse(CAVE.x, CAVE.y + 16, 58, 44, 0, Math.PI, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#f0ead9';
                ctx.font = '700 22px system-ui';
                ctx.textAlign = 'center';
                ctx.fillText('الكهف', CAVE.x, CAVE.y - 58);
                ctx.restore();
            }

            const sprites: { y: number; draw: () => void }[] = [];
            /* حاجات العصر: منصّات في الجزيرة */
            /* منصّات العصر الحالي + اللي فات من غير ما تتكشف، والباقي مخفي عشان الجزيرة تفضل مدينة */
            for (const p of propsRef.current) {
                if (p.t.era > curEra || p.t.era < curEra - 1) continue;
                const gotIt = thingsRef.current.includes(p.t.id);
                if (gotIt && p.t.era !== curEra) continue;
                if (inView(p.x, p.y, 80)) {
                    sprites.push({ y: p.y, draw: () => drawProp(ctx, { id: p.t.id, x: p.x, y: p.y, color: propColor(p.t.era), found: gotIt }, time) });
                }
            }
            for (const t of [...TREES, ...FOREST_TREES]) {
                if (caveHide(t.x, t.y)) continue;
                if (!inView(t.x, t.y, 70)) continue;
                sprites.push({ y: t.y, draw: () => drawTree(ctx, t.x, t.y, t.s) });
            }
            for (const b of BUSHES) {
                if (caveHide(b.x, b.y)) continue;
                if (!inView(b.x, b.y, 50)) continue;
                sprites.push({ y: b.y, draw: () => drawBush(ctx, b.x, b.y, b.s) });
            }
            // طيور بتعدي فوق الجزيرة
            for (let i = 0; i < 2; i += 1) {
                const bx = ((time * 0.035 + i * 520) % (WORLD.w + 240)) - 120;
                const by = 170 + i * 110 + Math.sin(time / 900 + i) * 14;
                sprites.push({
                    y: by,
                    draw: () => {
                        ctx.strokeStyle = '#2f3b36';
                        ctx.lineWidth = 2;
                        const flap = Math.sin(time / 160 + i) * 3;
                        ctx.beginPath();
                        ctx.moveTo(bx - 7, by);
                        ctx.quadraticCurveTo(bx - 3, by - 4 - flap, bx, by);
                        ctx.quadraticCurveTo(bx + 3, by - 4 - flap, bx + 7, by);
                        ctx.stroke();
                    },
                });
            }
            const bset = builtRef.current;
            for (const b of BUILDINGS) {
                if (!bset.includes(b.id)) continue;
                sprites.push({
                    /* النقط بتترسم بعد المبنى نفسه (y أكبر) عشان تبان قدامه */
                    y: b.y + 62,
                    draw: () => {
                        /* نقط تحت المبنى بعدد مرات التطوير: مبنى جديد من غير نقط،
                           ومبنى مستوى 3 عنده نقطتين */
                        const lv = bupRef.current[b.id] || 1;
                        const dots = Math.min(2, Math.max(0, lv - 1));
                        for (let i = 0; i < dots; i += 1) {
                            ctx.fillStyle = 'rgba(34,51,47,0.9)';
                            ctx.beginPath();
                            ctx.arc(b.x - 6 + i * 12, b.y + 26, 4.6, 0, Math.PI * 2);
                            ctx.fill();
                            ctx.fillStyle = '#e9d9a0';
                            ctx.beginPath();
                            ctx.arc(b.x - 6 + i * 12, b.y + 26, 2.1, 0, Math.PI * 2);
                            ctx.fill();
                        }
                    },
                });
                if (b.kind === 'hut')
                    sprites.push({
                        y: b.y + 40,
                        draw: () => {
                            drawHut(ctx, b.x, b.y);
                            const glow = 0.35 + Math.sin(time / 520) * 0.18;
                            ctx.globalAlpha = Math.max(0.08, glow);
                            glowSprite(ctx, b.x + 18, b.y + 6, 26, '255,206,120');
                            ctx.globalAlpha = 1;
                        },
                    });
                else if (b.kind === 'farm') sprites.push({ y: b.y + 50, draw: () => drawFarm(ctx, b.x, b.y, time) });
                else if (b.kind === 'kiln')
                    sprites.push({
                        y: b.y + 40,
                        draw: () => {
                            drawFactory(ctx, b.x, b.y, time);
                            for (let k = 0; k < 3; k += 1) {
                                const p = (time / 1600 + k / 3) % 1;
                                ctx.fillStyle = `rgba(220,220,220,${0.35 * (1 - p)})`;
                                ctx.beginPath();
                                ctx.arc(b.x + Math.sin(p * 6 + k) * 6, b.y - 44 - p * 46, 6 + p * 10, 0, Math.PI * 2);
                                ctx.fill();
                            }
                        },
                    });
                else
                    sprites.push({
                        y: b.y + 40,
                        draw: () => {
                            ctx.fillStyle = 'rgba(0,0,0,0.14)';
                            ctx.beginPath();
                            ctx.ellipse(b.x, b.y + 30, 34, 11, 0, 0, Math.PI * 2);
                            ctx.fill();
                            ctx.fillStyle = b.kind === 'store' ? '#a9825a' : '#8f7a5c';
                            ctx.fillRect(b.x - 26, b.y - 6, 52, 34);
                            ctx.fillStyle = b.kind === 'store' ? '#7d5f3f' : '#6d5b42';
                            ctx.beginPath();
                            ctx.moveTo(b.x - 32, b.y - 6);
                            ctx.lineTo(b.x, b.y - 34);
                            ctx.lineTo(b.x + 32, b.y - 6);
                            ctx.closePath();
                            ctx.fill();
                            ctx.fillStyle = '#3a2f22';
                            ctx.fillRect(b.x - 5, b.y + 12, 10, 16);
                            if (b.kind === 'shop') {
                                /* ترس بيلف على الورشة */
                                const rot = time / 420;
                                ctx.save();
                                ctx.translate(b.x, b.y + 2);
                                ctx.rotate(rot);
                                ctx.fillStyle = '#8a8f98';
                                for (let gI = 0; gI < 6; gI += 1) {
                                    ctx.rotate(Math.PI / 3);
                                    ctx.fillRect(-2, -13, 4, 5);
                                }
                                ctx.beginPath();
                                ctx.arc(0, 0, 7, 0, Math.PI * 2);
                                ctx.fill();
                                ctx.restore();
                            }
                        },
                    });
            }
            const dec = decorRef.current;
            if (dec.includes('totem')) {
                sprites.push({
                    y: 610,
                    draw: () => {
                        ctx.fillStyle = '#8a5f3a';
                        ctx.fillRect(556, 566, 9, 44);
                        ctx.fillStyle = '#c8a24a';
                        ctx.fillRect(548, 552, 25, 16);
                        ctx.fillStyle = '#3a2f22';
                        ctx.fillRect(553, 557, 4, 5);
                        ctx.fillRect(564, 557, 4, 5);
                    },
                });
            }
            if (dec.includes('lanterns')) {
                for (let i = 0; i < 4; i += 1) {
                    const a = i * 1.57 + 0.6;
                    const lx = 500 + Math.cos(a) * 86;
                    const ly = 660 + Math.sin(a) * 86;
                    sprites.push({
                        y: ly,
                        draw: () => {
                            ctx.globalAlpha = 0.55;
                            glowSprite(ctx, lx, ly - 26, 30, '255,214,130');
                            ctx.globalAlpha = 1;
                            ctx.fillStyle = '#6d4a2f';
                            ctx.fillRect(lx - 1.6, ly - 26, 3.2, 26);
                            ctx.fillStyle = '#ffd27a';
                            ctx.beginPath();
                            ctx.arc(lx, ly - 30, 5.2, 0, Math.PI * 2);
                            ctx.fill();
                        },
                    });
                }
            }
            const lc = live.current;
            const eraGlow = (n: WorldNode) =>
                !n.taken &&
                ((lc.gather && n.item && lc.gather[n.item] !== undefined && (lc.inv2[n.item] || 0) < lc.gather[n.item]) ||
                    (lc.craft && n.kind === 'fire'));
            for (const n of nodes) {
                if (!isActive(n)) continue;
                if (!inView(n.x, n.y, 70)) continue;
                const glow = lc.lvl >= 2 ? !!eraGlow(n) : relevant(n, lc.step) && !n.taken;
                sprites.push({ y: n.y, draw: () => drawNode(ctx, n, time, glow) });
                if ((glow || n.id === nearId) && (n.item || n.kind === 'climb' || n.kind === 'farm' || n.kind === 'cavemouth')) {
                    const vb = n.item ? (SOURCE_OF[n.item] ? SOURCE_OF[n.item].verb : 'اجمع') : n.kind === 'climb' ? 'اطلع' : n.kind === 'farm' ? 'ازرع' : 'انزل';
                    sprites.push({
                        y: n.y + 2,
                        draw: () => {
                            ctx.save();
                            ctx.font = '700 13px system-ui';
                            ctx.textAlign = 'center';
                            ctx.lineWidth = 4;
                            ctx.strokeStyle = 'rgba(20,34,30,0.85)';
                            ctx.fillStyle = '#fff6d8';
                            ctx.strokeText(vb, n.x, n.y - 34);
                            ctx.fillText(vb, n.x, n.y - 34);
                            ctx.restore();
                        },
                    });
                }
                if (n.kind === 'fire' && live.current.fireLit) {
                    sprites.push({
                        y: n.y + 1,
                        draw: () => {
                            ctx.globalAlpha = 0.55;
                            glowSprite(ctx, n.x, n.y - 6, 46, '255,180,90');
                            ctx.globalAlpha = 1;
                            const h = 20 + Math.sin(time * 9) * 3;
                            ctx.fillStyle = '#e8853a';
                            ctx.beginPath();
                            ctx.moveTo(n.x, n.y - 4);
                            ctx.quadraticCurveTo(n.x - 9, n.y - h * 0.6, n.x, n.y - h - 8);
                            ctx.quadraticCurveTo(n.x + 9, n.y - h * 0.6, n.x, n.y - 4);
                            ctx.fill();
                            ctx.fillStyle = '#f7c168';
                            ctx.beginPath();
                            ctx.moveTo(n.x, n.y - 5);
                            ctx.quadraticCurveTo(n.x - 4.5, n.y - h * 0.45, n.x, n.y - h);
                            ctx.quadraticCurveTo(n.x + 4.5, n.y - h * 0.45, n.x, n.y - 5);
                            ctx.fill();
                        },
                    });
                }
            }
            for (const lm of LANDMARKS) {
                if (!inView(lm.x, lm.y, 120)) continue;
                const got = foundRef.current.includes(lm.id);
                sprites.push({ y: lm.y, draw: () => drawLandmark(ctx, lm, time, got) });
            }

            /* المدينة: كل مرحلة بتضيف حاجاتها */
            const st = cityStageRef.current;
            for (const p of CITY_PIECES) {
                if (p.stage > st) continue;
                if (!inView(p.x, p.y, 90)) continue;
                sprites.push({ y: p.y, draw: () => drawCityPiece(ctx, p, time) });
            }

            /* اختراع كل عصر واقف في مكانه في المدينة */
            for (const inv of INVENTIONS) {
                if (!live.current.doneLv.includes(inv.lvl)) continue;
                if (!inView(inv.x, inv.y, 90)) continue;
                const hot = justBuiltRef.current === inv.lvl;
                sprites.push({ y: inv.y, draw: () => drawInvention(ctx, inv, time, hot) });
            }

            /* المخترع واقف في المدينة */
            if (inView(GURU.x, GURU.y, 90)) {
                sprites.push({ y: GURU.y, draw: () => drawInventor(ctx, time, guruRef.current) });
            }

            /* ناس بتمشي في المدينة لما تكبر */
            if (st >= 2) {
                const shirts = ['#7c8f6a', '#8f7c6a', '#6a7c8f'];
                for (let i = 0; i < 3; i += 1) {
                    const ph = i * 2.1;
                    const vx = 500 + Math.cos(time / 2600 + ph) * (58 + i * 24);
                    const vy = 725 + Math.sin(time / 3100 + ph) * 38;
                    if (!inView(vx, vy, 60)) continue;
                    const dir = Math.sin(time / 2600 + ph) > 0 ? 1 : -1;
                    sprites.push({
                        y: vy,
                        draw: () => drawPlayer(ctx, { x: vx, y: vy, dir, moving: true, anim: time * 3.4 + i }, time, shirts[i]),
                    });
                }
            }
            const posing = !player.moving && (!!nearRef.current || panelRef.current === 'craft');
            sprites.push({ y: player.y, draw: () => drawPlayer(ctx, { ...player, work: posing }, time, outfitRef.current) });
            sprites.sort((a, b) => a.y - b.y);
            for (const s of sprites) s.draw();

            // نصوص طايرة
            for (let i = floats.length - 1; i >= 0; i -= 1) {
                const f = floats[i];
                f.life -= dt;
                f.y -= dt * 26;
                if (f.life <= 0) {
                    floats.splice(i, 1);
                    continue;
                }
                ctx.globalAlpha = Math.min(1, f.life * 1.6);
                ctx.font = '700 13px system-ui, -apple-system, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillStyle = '#1f3a34';
                ctx.strokeStyle = 'rgba(255,255,255,0.9)';
                ctx.lineWidth = 3;
                ctx.strokeText(f.text, f.x, f.y);
                ctx.fillText(f.text, f.x, f.y);
                ctx.globalAlpha = 1;
            }

            // شظايا صغيرة
            for (let i = bits.length - 1; i >= 0; i -= 1) {
                const b = bits[i];
                b.life -= dt;
                if (b.life <= 0) {
                    bits.splice(i, 1);
                    continue;
                }
                b.x += b.vx * dt;
                b.y += b.vy * dt;
                b.vy += 120 * dt;
                ctx.globalAlpha = b.life;
                ctx.fillStyle = '#d9d3c4';
                ctx.fillRect(b.x, b.y, 2.5, 2.5);
                ctx.globalAlpha = 1;
            }

            ctx.restore();

            /* ===== الخريطة: الجزيرة كلها في مربع صغير فوق ===== */
            if (mapModeRef.current) {
                const RATIO = WORLD.h / WORLD.w;
                const EDGE = 16;   // مسافة ثابتة من حرف الشاشة ومن الشريط السفلي
                const PAD = 12;    // مسافة جوه المربع للكلام
                const maxMW = Math.min(150, Math.floor((vh - 2 * EDGE - 16) / RATIO));
                const MW = Math.max(120, maxMW);
                const MH = Math.round(MW * RATIO);
                const pw = MW + 16;
                const ph = MH + 16;
                const mx = EDGE;                    // الزاوية فوق على الشمال
                const my = EDGE;
                const sx = MW / WORLD.w;
                const sy = MH / WORLD.h;
                ctx.save();
                ctx.fillStyle = 'rgba(12,26,30,0.82)';
                ctx.strokeStyle = 'rgba(255,255,255,0.28)';
                ctx.lineWidth = 2;
                ctx.fillRect(mx, my, pw, ph);
                ctx.strokeRect(mx, my, pw, ph);
                ctx.save();
                ctx.translate(mx + 8, my + 8);
                ctx.fillStyle = '#2f7d92';
                ctx.fillRect(0, 0, MW, MH);
                ctx.translate(MW * 0.11, MH * 0.11);
                ctx.scale(sx * 0.78, sy * 0.78);
                ctx.fillStyle = '#e8d8b2';
                ctx.beginPath();
                ctx.ellipse(CENTER.x, CENTER.y, SAND.rx, SAND.ry, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#7fa25a';
                ctx.beginPath();
                ctx.ellipse(CENTER.x, CENTER.y, GRASS.rx, GRASS.ry, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#8b8474';
                ctx.beginPath();
                ctx.ellipse(MOUNTAIN.x, MOUNTAIN.y, MOUNTAIN.rx * 0.9, MOUNTAIN.ry * 0.9, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#2f7d92';
                ctx.lineWidth = 70;
                ctx.beginPath();
                ctx.moveTo(RIVER[0][0], RIVER[0][1]);
                for (let i2 = 1; i2 < RIVER.length; i2 += 1) ctx.lineTo(RIVER[i2][0], RIVER[i2][1]);
                ctx.stroke();
                ctx.fillStyle = '#6b4f36';
                ctx.fillRect(FARM.x - FARM.w / 2, FARM.y - FARM.h / 2, FARM.w, FARM.h);
                ctx.fillStyle = '#1b1f22';
                ctx.beginPath();
                ctx.arc(CAVE.x, CAVE.y, 60, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#2f6d63';
                ctx.beginPath();
                ctx.arc(CAMP.x, CAMP.y, 50, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#e8452c';
                ctx.beginPath();
                ctx.arc(player.x, player.y, 60, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
                /* الأسامي: كل اسم جوه المربع بمسافة 10 بكسل، ولو مش داخل يتقصّر */
                ctx.save();
                ctx.font = '700 12px system-ui';
                ctx.textAlign = 'left';
                ctx.textBaseline = 'middle';
                ctx.lineWidth = 3;
                ctx.strokeStyle = 'rgba(10,20,22,0.85)';
                ctx.fillStyle = '#f2f5ec';
                const innerL = mx + PAD;
                const innerR = mx + pw - PAD;
                const putLabel = (text: string, anchorX: number, anchorY: number) => {
                    let lb = text;
                    if (ctx.measureText(lb).width > innerR - innerL) lb = lb.slice(0, Math.max(1, lb.length - 1));
                    const w2 = ctx.measureText(lb).width;
                    if (w2 > innerR - innerL) return;
                    const lx2 = Math.min(Math.max(anchorX, innerL), innerR - w2);
                    const ly2 = Math.min(Math.max(anchorY, my + PAD + 6), my + ph - PAD - 6);
                    ctx.strokeText(lb, lx2, ly2);
                    ctx.fillText(lb, lx2, ly2);
                };
                putLabel('الجبل', innerL, my + PAD + Math.round(MH * 0.18));
                putLabel('الكهف', innerR - 40, my + PAD + Math.round(MH * 0.16));
                putLabel('الغابة', innerR - 40, my + PAD + Math.round(MH * 0.55));
                putLabel('الزرع', innerL, my + PAD + Math.round(MH * 0.72));
                ctx.restore();
                ctx.restore();
            }

            const sky = skyRef.current;
            if (sky.night) {
                const dark = 0.34 * Math.min(1, Math.abs(1 - (sky.day * 24) / 6));
                ctx.fillStyle = `rgba(12,22,44,${dark})`;
                ctx.fillRect(0, 0, vw, vh);
                // نور دافي حوالين اللاعب عشان تشوف نفسك وانت ماشي بالليل
                const lpx = player.x - cam.x;
                const lpy = player.y - cam.y;
                ctx.globalAlpha = 0.34;
                glowSprite(ctx, lpx, lpy, 160, '255,244,214');
                ctx.globalAlpha = 1;
                ctx.fillStyle = 'rgba(255,255,255,0.6)';
                for (let i = 0; i < 26; i += 1) {
                    const sx = ((i * 137) % 100) / 100 * vw;
                    const sy = ((i * 91) % 100) / 100 * vh * 0.6;
                    ctx.fillRect(sx, sy, 1.6, 1.6);
                }
            }
            if (sky.rain > 0) {
                ctx.fillStyle = 'rgba(48,66,86,0.2)';
                ctx.fillRect(0, 0, vw, vh);
                ctx.strokeStyle = 'rgba(205,228,244,0.55)';
                ctx.lineWidth = 1.3;
                for (let i = 0; i < 70; i += 1) {
                    const rx = ((i * 53 + time * 120) % (vw + 60)) - 30;
                    const ry = ((i * 97 + time * 520) % (vh + 40)) - 20;
                    ctx.beginPath();
                    ctx.moveTo(rx, ry);
                    ctx.lineTo(rx - 4, ry + 14);
                    ctx.stroke();
                }
            }

            // سهم الاتجاه
            const activeNodes = nodes.filter(isActive);
            const goal =
                live.current.lvl >= 2
                    ? activeNodes.find((n) => n.kind !== 'fire' && eraGlow(n)) || activeNodes.find((n) => n.kind === 'fire' && eraGlow(n)) || null
                    : targetFor(live.current.step, live.current.inv, nodes);
            if (goal) {
                const sx = goal.x - cam.x;
                const sy = goal.y - cam.y;
                const m = 34;
                if (sx < -10 || sx > vw + 10 || sy < -10 || sy > vh + 10) {
                    const px = Math.max(m, Math.min(vw - m, sx));
                    const py = Math.max(m + 30, Math.min(vh - m - 50, sy));
                    const ang = Math.atan2(sy - py, sx - px);
                    ctx.save();
                    ctx.translate(px, py);
                    ctx.rotate(ang);
                    ctx.fillStyle = 'rgba(255,255,255,0.92)';
                    ctx.beginPath();
                    ctx.moveTo(13, 0);
                    ctx.lineTo(-8, 8);
                    ctx.lineTo(-8, -8);
                    ctx.closePath();
                    ctx.fill();
                    ctx.restore();
                }
            }

            // عصا التحكم: قاعدة ثابتة على اليمين تحت، والمقبض بيتحرك مع الإيد
            if (!mapModeRef.current) {
                const base = joyBase();
                const held = joy.active && joy.anchored;
                ctx.save();
                ctx.fillStyle = held ? 'rgba(255,255,255,0.34)' : 'rgba(255,255,255,0.24)';
                ctx.beginPath();
                ctx.arc(base.x, base.y, base.r, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = held ? 'rgba(20,42,38,0.72)' : 'rgba(20,42,38,0.42)';
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(base.x, base.y, base.r, 0, Math.PI * 2);
                ctx.stroke();
                let kx = base.x;
                let ky = base.y;
                if (held) {
                    const dx = joy.x - base.x;
                    const dy = joy.y - base.y;
                    const len = Math.hypot(dx, dy);
                    const lim = base.r - 12;
                    kx = len > lim ? base.x + (dx / len) * lim : joy.x;
                    ky = len > lim ? base.y + (dy / len) * lim : joy.y;
                }
                ctx.fillStyle = held ? 'rgba(255,255,255,0.88)' : 'rgba(255,255,255,0.66)';
                ctx.beginPath();
                ctx.arc(kx, ky, Math.round(base.r * 0.42), 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = 'rgba(20,42,38,0.35)';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.arc(kx, ky, Math.round(base.r * 0.42), 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
                /* لو السحب بدأ بره العصا، نرسم حلقة الإيد زي الأول */
                if (joy.active && !joy.anchored) {
                    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.arc(joy.bx, joy.by, 34, 0, Math.PI * 2);
                    ctx.stroke();
                    const dx = joy.x - joy.bx;
                    const dy = joy.y - joy.by;
                    const len = Math.hypot(dx, dy);
                    const fx = len > 34 ? joy.bx + (dx / len) * 34 : joy.x;
                    const fy = len > 34 ? joy.by + (dy / len) * 34 : joy.y;
                    ctx.fillStyle = 'rgba(255,255,255,0.62)';
                    ctx.beginPath();
                    ctx.arc(fx, fy, 15, 0, Math.PI * 2);
                    ctx.fill();
                }
            }

            } catch (err) {
                // لو أي إطار رمى خطأ، الحلقة تكمل ومتوقفش اللعبة، والخطأ يبان مرة واحدة
                if (!bootErrShown) {
                    bootErrShown = true;
                    const w = window as unknown as { __islandBootError?: (m: string) => void };
                    const msg = err instanceof Error ? err.message : String(err);
                    if (w.__islandBootError) w.__islandBootError(`خطأ في الرسم: ${msg}`);
                }
            }
            raf = requestAnimationFrame(frame);
        };
        raf = requestAnimationFrame(frame);

        return () => {
            cancelAnimationFrame(raf);
            canvas.removeEventListener('pointerdown', onDown);
            canvas.removeEventListener('pointermove', onMove);
            canvas.removeEventListener('pointerup', onUp);
            canvas.removeEventListener('pointercancel', onUp);
            window.removeEventListener('keydown', onKey);
            window.removeEventListener('keyup', onKeyUp);
            game.current = null;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const nearNode = ALL_NODES.find((n) => n.id === near) || null;


    const drink = () => {
        setNeeds((n) => ({ ...n, water: 100 }));
        say('شربت ميّة. العطش راح.', 'ok');
        snd.collect();
    };

    const act = (targetId?: string) => {
        const activeNear = targetId ?? near;
        const activeNode = activeNear ? ALL_NODES.find((n) => n.id === activeNear) || null : nearNode;
        const waterNode = activeNode && activeNode.kind === 'water' && !activeNode.item ? activeNode : null;
        if (waterNode || (!activeNear && atWater)) {
            drink();
            return;
        }
        if (!activeNear) return;
        const node = game.current?.nodes.find((n) => n.id === activeNear);
        if (!node) return;

        if (node.kind === 'climb') {
            if (CLIMB_OPEN) {
                say('الممر مفتوح. اطلع للجبل.', 'note');
                return;
            }
            if ((inv2.rope || 0) >= 2) {
                setInv2((c) => ({ ...c, rope: (c.rope || 0) - 2 }));
                CLIMB_OPEN = true;
                setClimbOpen(true);
                snd.craft();
                say('عملت سلّم من حبلين وربطته في الممر. الجبل مفتوح دلوقتي.', 'ok');
                return;
            }
            say('الممر ده محتاج سلّم: 2 حبل. اصنع الحبل الأول وبعدين اطلع.', 'bad');
            return;
        }

        if (node.kind === 'farm') {
            const now = Date.now();
            if (!farmCrop) {
                if ((inv2.grain || 0) >= 1) {
                    setInv2((c) => ({ ...c, grain: (c.grain || 0) - 1 }));
                    setFarmCrop({ at: now, kind: 'grain' });
                    say('زرعت قمح. استنى دقيقة وبعدين احصد.', 'ok');
                    return;
                }
                if ((inv2.fiber || 0) >= 1) {
                    setInv2((c) => ({ ...c, fiber: (c.fiber || 0) - 1 }));
                    setFarmCrop({ at: now, kind: 'fiber' });
                    say('زرعت ألياف. استنى دقيقة وبعدين احصد.', 'ok');
                    return;
                }
                say('محتاج زريعة: قمح أو ألياف تزرعها.', 'bad');
                return;
            }
            const wait = 60000;
            const left = Math.max(0, wait - (now - farmCrop.at));
            if (left > 0) {
                say(`الزرع لسه بيطلع. باقي ${Math.ceil(left / 1000)} ثانية.`, 'note');
                return;
            }
            setFarmCrop(null);
            const key = farmCrop.kind;
            setInv2((c) => ({ ...c, [key]: (c[key] || 0) + 3 }));
            snd.collect();
            game.current?.pop(`+ 3 ${key === 'grain' ? 'قمح' : 'ألياف'}`, node.x, node.y);
            say('حصاد! 3 حبات من أرضك.', 'ok');
            return;
        }

        if (node.kind === 'cavemouth') {
            if (node.id === 'cave-exit') {
                CAVE_MODE = false;
                setInCave(false);
                goRef.current(CAVE.x, CAVE.y + 130);
                say('طلعت بره الكهف.', 'note');
                return;
            }
            CAVE_MODE = true;
            setInCave(true);
            goRef.current(CAVE_ROOM.x, CAVE_ROOM.y + 240);
            say('نزلت الكهف. عروق حديد ونحاس وفحم في الصخر.', 'ok');
            return;
        }

        if (node.kind === 'herb') {
            if (needs.energy < 4) {
                say('إيدك بقت تقيلة من التعب. استريح شوية وبعدها اقطف.', 'bad');
                return;
            }
            game.current?.take(node.id);
            snd.collect();
            game.current?.pop('+ عشبة', node.x, node.y);
            setHerb((v) => v + 1);
            setNeeds((v) => ({ ...v, energy: Math.max(0, v.energy - 2) }));
            setNear(null);
            say('قطفت عشبة. عشبتين بيعملوا دوا يرجّع طاقتك.', 'ok');
            return;
        }

        if (lvl >= 2 && curL && curS) {
            if (node.kind === 'fire') {
                if (eraDone) say('النار مولّعة. المستوى خلص.', 'note');
                else if (curS.craft) {
                    setCph(0);
                    setCtap(0);
                    setChit(0);
                    setCfb(null);
                    markerRef.current = { v: 18, d: 1, s: 1.9 };
                    setPanel('craft');
                } else say('الكانون جاهز. كمّل جمع الحاجات اللي في المهمة الأول.', 'note');
                return;
            }
            if (!node.item) {
                say(node.note, 'bad');
                return;
            }
            if (needs.energy < 1) {
                say('الطاقة خلصت. دوس استريح، أو استنى ثواني والطاقة بترجع لوحدها.', 'bad');
                return;
            }
            const src = SOURCE_OF[node.item as string] || { kind: 'harvest' as SourceKind, taps: 2, verb: 'اجمع' };
            if ((src.kind === 'mine' || src.kind === 'climb') && cards.length < 5 && lvl > 1) {
                say('الصخر ده محتاج أداة تعدين من العصر اللي قبله. خلّص أول أداة الأول.', 'bad');
                return;
            }
            /* كل ضربة بتدي وحدة في الشنطة فوراً. العقدة فيها وحدات بعدد ضرباتها وبتخلص بعد آخر وحدة */
            const hits = (gatherHits[node.id] || 0) + 1;
            setNeeds((v) => ({ ...v, energy: Math.max(0, v.energy - 1) }));
            const key = node.item as string;
            setInv2((c) => ({ ...c, [key]: (c[key] || 0) + 1 }));
            snd.collect();
            game.current?.pop(`+ 1 ${node.label}`, node.x, node.y);
            if (hits < src.taps) {
                setGatherHits((g) => ({ ...g, [node.id]: hits }));
                say(`${src.verb}: +1 (${hits} من ${src.taps})`, 'ok');
                return;
            }
            setGatherHits((g) => ({ ...g, [node.id]: 0 }));
            game.current?.take(node.id);
            setNear(null);
            say(node.note, 'ok');
            return;
        }

        if (node.kind === 'fire') {
            if (step < 4) {
                say('الكانون جاهز، بس لسه معاكش شرارة ولا حشو. هات صوان وبيريت وعشب جاف الأول.', 'bad');
                return;
            }
            if (step === 4) {
                setPanel('fire');
                return;
            }
            say('النار مولّعة وبتدفي. باقي الأداة.', 'note');
            return;
        }
        if (node.kind === 'core') {
            if (step < 5) {
                say('لسه محتاج نار قبل ما تصنع أداة. ولّع الكانون الأول.', 'bad');
                return;
            }
            setPanel('knife');
            return;
        }
        if (!node.good) {
            say(node.note, 'bad');
            return;
        }
        game.current?.take(node.id);
        game.current?.pop(`+ ${node.label}`, node.x, node.y);
        setNeeds((v) => ({ ...v, energy: Math.max(0, v.energy - 1) }));
        const next = { ...inv };
        if (node.kind === 'flint') next.flint += 1;
        else if (node.kind === 'pyrite') next.pyrite += 1;
        else if (node.kind === 'grass-dry') next.grass += 1;
        else if (node.kind === 'leaves-dry') next.leaves += 1;
        setInv(next);
        setNear(null);
        if (step === 1 && next.flint >= 2 && next.pyrite >= 1) {
            unlock(1);
            setStep(2);
            say('معاك صوان وبيريت. بطاقة علم 1 اتفتحت: دوس «اصنع شرارة».', 'ok');
            return;
        }
        if (step === 3 && next.grass >= 1 && next.leaves >= 1) {
            unlock(3);
            setStep(4);
            say('الحشو جاهز. بطاقة علم 3 اتفتحت: ارجع للكانون في وسط الجزيرة.', 'ok');
            return;
        }
        say(node.note, 'ok');
    };

    const sceneSourceNodes = game.current?.nodes || ALL_NODES;
    const sceneNodes = useMemo(
        () => sceneSourceNodes.filter((n) =>
            (n.lvl === undefined || n.lvl === 0 || n.lvl === lvl || doneLv.includes(n.lvl))
            && Math.hypot(n.x - CENTER.x, n.y - CENTER.y) < 1550
        ),
        [sceneSourceNodes, lvl, doneLv, inv, inv2, herb, gatherHits, step, near],
    );
    const sceneInteract = useCallback((id: string) => act(id), [act]);
    const sceneMove = useCallback((x: number, y: number) => game.current?.syncPosition(x, y), []);

    const strike = () => {
        // بنحكم على نفس الرقم اللي اللاعب شايفه على الشاشة مش على قيمة المؤشر الداخلية،
        // عشان الضربة اللي شكلها جوه المنطقة تتحسب من أول مرة.
        const v = marker;
        if (v < ZONE_LO || v > ZONE_HI) {
            setHitFlash(false);
            say('برة المنطقة المضوّية. استنى المؤشر يدخل النص وبعدين اخبط.', 'bad');
            return;
        }
        const next = sparks + 1;
        setSparks(next);
        setHitFlash(true);
        setTimeout(() => setHitFlash(false), 260);
        markerRef.current.s = Math.min(3, markerRef.current.s + 0.3);
        if (next >= 3) {
            unlock(2);
            if (inv.grass >= 1 && inv.leaves >= 1) {
                unlock(3);
                setStep(4);
                say('تلات شرارات، والحشو كان معاك من قبل كده. بطاقتين علم اتفتحوا: ارجع للكانون وولّع النار.', 'ok');
            } else {
                setStep(3);
                say('تلات شرارات. بطاقة علم 2 اتفتحت: الشرارة محتاجة حاجة جافة تستقبلها. اقفل وروح للمرج.', 'ok');
            }
        } else {
            say(`شرارة! فاضل ${3 - next}.`, 'ok');
        }
    };

    const blow = () => {
        if (fireLit) return;
        setFireStarted(true);
        const next = fire.o2 + 18;
        if (next > 92) {
            setFire({ o2: 50, heat: Math.max(0, fire.heat - 11) });
            say('نفس قوي: الهوا الزيادة طيّر الحرارة والوقود بعيد. اهدى شوية.', 'bad');
            return;
        }
        setFire({ o2: next, heat: fire.heat });
        say('الهوا دخل. خلّي المؤشر في النص.', 'ok');
    };

    const pickFlake = (id: string) => {
        if (id === 'thin') {
            setFlake('thin');
            say('شظية رفيعة، حرفها حاد. اربطها في عصا.', 'ok');
            return;
        }
        if (id === 'thick') say('الشظية التخينة الضغط بيتوزع على سماكة أكبر، فبتكسر بدل ما تقطع.', 'bad');
        else say('الحصاة المدوّرة مفيش فيها حرف، مش بتقطع.', 'bad');
    };

    const tie = () => {
        const next = Math.min(4, knots + 1);
        setKnots(next);
        if (next >= 4) {
            unlock(5);
            setPanel('done');
            say('السكين خلص. بطاقة علم 5 اتفتحت.', 'ok');
        } else {
            say(`لفّة ${next} من 4. كمّل.`, 'ok');
        }
    };

    const closeThing = () => {
        setPanel(null);
        const after = afterThingRef.current;
        afterThingRef.current = null;
        if (after) window.setTimeout(after, 260);
    };
    const bumpPlus = (n: number) => {
        plusSeq.current += 1;
        setPlusFx({ k: plusSeq.current, n });
        window.setTimeout(() => setPlusFx(null), 1500);
    };
    const closeCraft = () => {
        setPanel(null);
        setCph(0);
        setCtap(0);
        setChit(0);
        setCfb(null);
    };
    const finishCraft = () => {
        if (!curL || !curS) return;
        snd.craft();
        if (bup.shop) award(8 * bup.shop);
        const key = `${lvl}-${sidx}`;
        setEcards((c) => (c.includes(key) ? c : [...c, key]));
        setCph(0);
        setCtap(0);
        setChit(0);
        setCfb(null);
        say(curS.done, 'ok');
        const stepName = curS.name;
        perfRef.current.add(key);
        askRecall(sidx, () => {
            setSidx(sidx + 1);
            const tid = stepThing(lvl, stepName);
            const made = tid ? THINGS.find((t) => t.id === tid) || null : null;
            const fresh = made && !thingsRef.current.includes(made.id) ? made : null;
            if (fresh) {
                thingsRef.current = [...thingsRef.current, fresh.id];
                setFoundThings(thingsRef.current);
            }
            const last = sidx + 1 >= curL.steps.length;
            if (last) {
                if (bup.store) award(20 * bup.store);
                setDoneLv((v) => (v.includes(lvl) ? v : [...v, lvl]));
                setJustBuilt(lvl);
                window.setTimeout(() => setJustBuilt(null), 60000);
            }
            if (fresh) {
                /* البطاقة بتطلع بعد ما الصنعة تخلص، وبتوصف الحاجة اللي إيدك عملتها */
                afterThingRef.current = last ? () => setPanel('edone') : null;
                setThingCard(fresh);
                setPanel('thing');
            } else {
                setPanel(last ? 'edone' : null);
            }
        });
    };
    const phaseDone = (why?: string) => {
        if (!curS || !curS.craft) return;
        if (cph + 1 >= curS.craft.phases.length) {
            finishCraft();
        } else {
            setCph(cph + 1);
            setCtap(0);
            setChit(0);
            setCfb(why ? { text: why, ok: true } : null);
        }
    };
    const craftTap = () => {
        if (!curPhase || curPhase.t !== 'taps') return;
        const n = ctap + 1;
        setCtap(n);
        if (n >= curPhase.n) phaseDone(curPhase.marks ? curPhase.marks[n - 1] : undefined);
        else setCfb(curPhase.marks ? { text: curPhase.marks[n - 1], ok: true } : null);
    };
    const craftHit = () => {
        if (!curPhase || curPhase.t !== 'timing') return;
        const v = marker;
        if (v < ZONE_LO || v > ZONE_HI) {
            setCfb({ text: 'خارج المنطقة. استنى المؤشر يرجع للنص وبعدين اطرق.', ok: false });
            return;
        }
        const n = chit + 1;
        setChit(n);
        markerRef.current.s = Math.min(3, markerRef.current.s + 0.25);
        if (n >= curPhase.n) phaseDone('ضربة نضيفة، كملت كل الضربات.');
        else setCfb({ text: `ضربة نضيفة. فاضل ${curPhase.n - n}.`, ok: true });
    };
    const craftPick = (o: { ok?: boolean; why: string }) => {
        if (o.ok) phaseDone(o.why);
        else setCfb({ text: o.why, ok: false });
    };
    /* سؤال تذكّر: بعد ما يعمل الخطوة نفسها، وباختيارات من نفس المادة */
    const askRecall = (i: number, then: () => void) => {
        const st = curL?.steps[i];
        const key = `${lvl}-${i}`;
        if (!st || !st.card || !perfRef.current.has(key)) {
            then();
            return;
        }
        const first = st.card.body.split(/[.،]/)[0].trim();
        const right = first.length > 78 ? first.slice(0, 78) + '…' : first;
        const wrongs = RECALL_BY_STEP[`${lvl}|${st.name}`] || RECALL_EXTRA[lvl] || [
            { label: `عشان "${st.name}" تخلص بسرعة`, why: 'السرعة مش سبب علمي. السبب هو المشكلة اللي الخطوة بتحلها.' },
            { label: 'مفيش سبب، كان تخمين وخلاص', why: 'مش تخمين: كل خطوة ليها سبب. بص على البطاقة.' },
        ];
        recallCb.current = then;
        setRecallFb(null);
        setRecallCard(false);
        setRecallQ({
            q: `عملت "${st.name}" خلاص. ليه عملتها؟`,
            opts: [
                { label: right, ok: true, why: 'صح. ده السبب اللي البطاقة بتشرحه.' },
                ...wrongs.map((o) => ({ label: o.label, why: o.why })),
            ].sort(() => Math.random() - 0.5),
        });
        setPanel('recall');
    };
    const recallPick = (o: { label: string; ok?: boolean; why: string }) => {
        if (o.ok) {
            const cb = recallCb.current;
            recallCb.current = null;
            setRecallQ(null);
            setRecallFb(null);
            setPanel(null);
            cb?.();
        } else {
            setRecallFb(o.why);
        }
    };

    const startLevel = (n: number) => {
        const L = LEVELS.find((l) => l.n === n);
        if (!L) return;
        live.current.lvl = n;
        setLvl(n);
        setSidx(0);
        setInv2({});
        setPanel(null);
        setNear(null);
        game.current?.restock();
        say(`المستوى ${n}: ${L.title}. ${L.steps[0].task}.`, 'note');
        setPanel('problem');
    };

    jumpRef.current = startLevel;

    if (typeof window !== 'undefined' && window.location.hash === '#dev') {
        (window as any).__ga = {
            panel: setPanel,
            thing: (id: string) => {
                const t = THINGS.find((x) => x.id === id);
                if (t) {
                    setThingCard(t);
                    setPanel('thing');
                }
            },
            lvl: setLvl,
            openClimb: () => { CLIMB_OPEN = true; },
            pts,
            celebrate: setLevelUp,
            audio: () => snd.state(),
            save: () => {
                try {
                    return window.localStorage.getItem(SAVE_KEY);
                } catch {
                    return 'blocked';
                }
            },
            storage: () => storageAvailable(),
            need: (k: 'water' | 'food' | 'warm' | 'energy', v: number) => setNeeds((n) => ({ ...n, [k]: v })),
            day: (v: number) => setDayT(v),
            rain: (v: number) => setRain(v),
            needs: () => needs,
            items: () => (curL ? Object.keys(curL.items) : []),
            cards: (a: number[]) => setCards(a),
            give: (o: Record<string, number>) => setInv2((v) => ({ ...v, ...o })),
            built: () => built,
            bups: () => bup,
            doneLv: () => doneLv,
            finish: (n: number) => {
                live.current.lvl = n;
                setLvl(n);
                setDoneLv((v) => (v.includes(n) ? v : [...v, n]));
                setJustBuilt(n);
                setPanel('edone');
            },
            nodes: () => (game.current ? game.current.nodes.map((n) => ({ label: n.label, id: n.id, kind: n.kind, item: (n as any).item || null, lvl: n.lvl, taken: !!n.taken, x: n.x, y: n.y })) : []),
            props: () => propsRef.current.map((p) => ({ id: p.t.id, n: p.t.n, x: p.x, y: p.y, era: p.t.era })),
            things: () => thingsRef.current,
            stepsOf: (n: number) => {
                const L = LEVELS.find((l) => l.n === n);
                return L ? L.steps.map((st) => st.name) : [];
            },
            takeAt: (i: number) => {
                const list = game.current ? game.current.nodes : [];
                const n = list[i];
                if (!n) return false;
                game.current!.take(n.id);
                return true;
            },
            craftAt: (l: number, s: number, ph: number) => {
                const L = LEVELS.find((x) => x.n === l);
                const st = L && L.steps[s];
                const n = st && st.craft ? st.craft.phases.length : 0;
                setLvl(l);
                setSidx(s);
                setCtap(0);
                setChit(0);
                setCfb(null);
                setCph(ph < 0 ? Math.max(0, n - 1) : ph);
                setPanel('craft');
            },
            phaseAt: (l: number, s: number, ph: number) => {
                const L = LEVELS.find((x) => x.n === l);
                const st = L && L.steps[s];
                if (!st || !st.craft) return null;
                const p = st.craft.phases[ph < 0 ? st.craft.phases.length - 1 : ph];
                return p ? JSON.parse(JSON.stringify(p)) : null;
            },
            types: (l: number, s: number) => {
                const L = LEVELS.find((x) => x.n === l);
                const st = L && L.steps[s];
                return st && st.craft ? st.craft.phases.map((p) => p.t) : [];
            },
            clear: () => {
                window.localStorage.removeItem(SAVE_KEY);
                window.location.reload();
            },
        };
    }

    /* ارتفاع الشريط السفلي بيتقاس وبيتحفظ في متغير عشان ستاك الحركة يقعد فوقه بالظبط */
    useEffect(() => {
        const el = document.querySelector('.isl-app .isl-bottom') as HTMLElement | null;
        if (!el) return;
        const set = () => document.documentElement.style.setProperty('--isl-bottom-h', `${el.offsetHeight}px`);
        set();
        const ro = new ResizeObserver(set);
        ro.observe(el);
        return () => ro.disconnect();
    }, []);

    /* كارت «خلصت المستوى» بيطلع لوحده زي باقي الكروت، مرة واحدة لكل مستوى */
    useEffect(() => {
        if (!eraDone) return;
        if (doneCardRef.current === lvl) return;
        doneCardRef.current = lvl;
        if (panel === null) setPanel('edone');
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [eraDone, lvl]);

    mapModeRef.current = mapMode;

    const actionLabel = (() => {
        if (!nearNode) return atWater ? 'اشرب ميّة' : null;
        if (nearNode.kind === 'water' && !nearNode.item) return 'اشرب ميّة';
        if (nearNode.kind === 'climb') return CLIMB_OPEN ? 'اطلع للجبل' : 'ابنِ سلّم (2 حبل)';
        if (nearNode.kind === 'farm') {
            if (!farmCrop) return (inv2.grain || 0) >= 1 || (inv2.fiber || 0) >= 1 ? 'ازرع' : 'ازرع (محتاج زريعة)';
            const left = Math.max(0, 60000 - (Date.now() - farmCrop.at));
            return left > 0 ? `الزرع بيطلع (${Math.ceil(left / 1000)}ث)` : 'احصد';
        }
        if (nearNode.kind === 'cavemouth') return nearNode.id === 'cave-exit' ? 'اطلع بره' : 'انزل الكهف';
        if (lvl >= 2) {
            if (nearNode.kind === 'fire') return curS && curS.craft && !eraDone ? curS.craft.label : 'الكانون';
            const src = nearNode.item ? SOURCE_OF[nearNode.item] : null;
            if (src) {
                const h = gatherHits[nearNode.id] || 0;
                return h > 0 ? `${src.verb} (${h}/${src.taps})` : `${src.verb}`;
            }
            return `اجمع ${nearNode.label}`;
        }
        if (nearNode.kind === 'climb') return CLIMB_OPEN ? 'اطلع للجبل' : 'ابنِ سلّم (2 حبل)';
        if (nearNode.kind === 'farm') {
            if (!farmCrop) return (inv2.grain || 0) >= 1 || (inv2.fiber || 0) >= 1 ? 'ازرع' : 'ازرع (محتاج زريعة)';
            const left = Math.max(0, 60000 - (Date.now() - farmCrop.at));
            return left > 0 ? `الزرع بيطلع (${Math.ceil(left / 1000)}ث)` : 'احصد';
        }
        if (nearNode.kind === 'cavemouth') return nearNode.id === 'cave-exit' ? 'اطلع بره' : 'انزل الكهف';
        if (nearNode.kind === 'fire') return step === 4 ? 'ولّع النار' : 'الكانون';
        if (nearNode.kind === 'core') return 'اكسر الصوانة';
        return `اجمع ${nearNode.label}`;
    })();

    const allCards = [
        ...cards
            .slice()
            .sort((a, b) => a - b)
            .filter((n) => n >= 1 && n <= SCIENCE.length)
            .map((n) => ({ id: `1-${n}`, tag: 'مستوى 1', title: SCIENCE[n - 1].title, body: SCIENCE[n - 1].body })),
        ...LEVELS.flatMap((L) =>
            L.steps.map((st, i) => ({ id: `${L.n}-${i}`, tag: `مستوى ${L.n}`, title: st.card.title, body: st.card.body })),
        ).filter((c) => ecards.includes(c.id)),
    ];
    const eraNeeds: Record<string, number> = {};
    if (curL) for (const st of curL.steps) for (const [k, v] of Object.entries(st.gather || {})) eraNeeds[k] = Math.max(eraNeeds[k] || 0, v);
    const openLevels = LEVELS.filter((l) =>
        !doneLv.includes(l.n) && (PREREQ[l.n] || [[1]]).every((grp) => grp.some((p) => p === 1 || doneLv.includes(p))),
    );
    const MAX_LEVEL = LEVELS.reduce((m, l) => Math.max(m, l.n), 0);
    const finalDone = doneLv.includes(MAX_LEVEL);
    /* الترتيب: اللي بعده على طول، وبعدها أول مستوى مفتوح قدامه،
       وبعد ما يخلص آخر عصر مفيش رجوع لورا — دي النهاية */
    const nextLevel = finalDone
        ? null
        : LEVELS.find((l) => l.n === lvl + 1 && !doneLv.includes(l.n)) ||
          openLevels.filter((l) => l.n > lvl)[0] ||
          openLevels.filter((l) => l.n !== lvl)[0] ||
          null;
    const leftEras = LEVELS.filter((l) => !doneLv.includes(l.n) && l.n !== lvl);

    const level = 1 + Math.floor(earned / 120);
    const lvlPts = earned % 120;
    const badgeList = [
        { id: 'start', icon: 'sprout', name: 'أول خطوة', got: earned >= 12 },
        { id: 'fire', icon: 'flame', name: 'ولّعت النار', got: fireLit },
        { id: 'tool', icon: 'knife', name: 'أول أداة', got: cards.length >= 5 || lvl >= 2 },
        { id: 'first', icon: 'island', name: 'خلّصت المستوى 1', got: lvl >= 2 },
        { id: 'lv3', color: '#b87333', icon: 'medal', name: 'لفل 3', got: level >= 3 },
        { id: 'lv5', color: '#9aa3ad', icon: 'medal', name: 'لفل 5', got: level >= 5 },
        { id: 'lv10', color: '#d4a017', icon: 'medal', name: 'لفل 10', got: level >= 10 },
        { id: 'cards10', icon: 'cards', name: '10 بطاقات', got: allCards.length >= 10 },
        { id: 'shop', icon: 'gift', name: 'أول مكافأة', got: owned.length > 1 },
    ];
    const prevLevel = useRef(saved ? 1 + Math.floor(saved.earned / 120) : 1);
    const seenBadges = useRef<string[]>(saved ? saved.seenBadges : []);
    const ptsAnim = useRef(saved ? saved.pts : 0);

    useEffect(() => {
        if (level > prevLevel.current) {
            setLevelUp(level);
            snd.levelUp();
        }
        prevLevel.current = level;
    }, [level]);

    useEffect(() => {
        if (!levelUp) return;
        const id = setTimeout(() => setLevelUp(0), 3000);
        return () => clearTimeout(id);
    }, [levelUp]);

    const badgeKey = badgeList.map((b) => `${b.id}:${b.got ? 1 : 0}`).join('|');
    useEffect(() => {
        const fresh = badgeList.filter((b) => b.got && !seenBadges.current.includes(b.id));
        if (!fresh.length) return;
        seenBadges.current = [...seenBadges.current, ...fresh.map((b) => b.id)];
        setNewBadge(fresh[fresh.length - 1].id);
        const id = setTimeout(() => setNewBadge(''), 3200);
        return () => clearTimeout(id);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [badgeKey]);

    useEffect(() => {
        const from = ptsAnim.current;
        const to = pts;
        if (from === to) return;
        const t0 = performance.now();
        let raf = 0;
        const tick = (t: number) => {
            const k = Math.min(1, (t - t0) / 520);
            const v = Math.round(from + (to - from) * (1 - (1 - k) ** 3));
            ptsAnim.current = v;
            setPtsShown(v);
            if (k < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [pts]);

    useEffect(() => {
        snd.setMuted(muted);
    }, [muted]);

    useEffect(() => {
        const id = setInterval(() => setDayT((d) => (d + 1 / 240) % 1), 1000);
        return () => clearInterval(id);
    }, []);

    useEffect(() => {
        const id = setInterval(() => {
            setRain((r) => (r > 0 ? r - 1 : Math.random() < 0.01 ? 28 : 0));
        }, 1000);
        return () => clearInterval(id);
    }, []);

    const wasNight = useRef(false);
    useEffect(() => {
        if (nightRef.current && !wasNight.current) say('الليل جه. البرد بيزيد — اقرب من النار.', 'note');
        if (!nightRef.current && wasNight.current) say('الشمس طلعت. الدنيا دفيت.', 'ok');
        wasNight.current = nightRef.current;
    }, [dayT]);

    const wasRain = useRef(false);
    useEffect(() => {
        if (rain > 0 && !wasRain.current) say('المطر بدأ. هتحتاج دفا.', 'note');
        wasRain.current = rain > 0;
    }, [rain]);

    useEffect(() => {
        if (restCool <= 0) return;
        const id = setInterval(() => setRestCool((c) => Math.max(0, c - 1)), 1000);
        return () => clearInterval(id);
    }, [restCool]);

    useEffect(() => {
        const id = setInterval(() => {
            setNeeds((n) => ({
                water: Math.max(0, n.water - 0.9),
                food: Math.max(0, n.food - 0.7 * (1 - 0.12 * Math.max(0, (bup.farm || 0) - 1))),
                warm: Math.max(
                    0,
                    n.warm - (fireLit ? 0.15 : 0.6) - (nightRef.current ? 0.5 : 0) - (skyRef.current.rain > 0 ? 0.35 : 0),
                ),
                energy: nightRef.current
                    ? Math.max(0, n.energy - 0.25)
                    : Math.min(100, n.energy + 0.6),
            }));
        }, 4000);
        return () => clearInterval(id);
    }, [fireLit, bup]);

    /* مكان جديد: بناخد منه حاجة مرة واحدة + نقاط، وبنكتبه في الحفظ */
    const discoverRef = useRef<(lm: Landmark) => void>(() => {});
    discoverRef.current = (lm: Landmark) => {
        const L = lvl >= 2 ? LEVELS.find((l) => l.n === lvl) || null : null;
        const keys = L ? Object.keys(L.items) : [];
        /* كل مكان بيدي حاجة ليها معنى، ولو المستوى الحالي مفيهوش الحاجة دي
           بناخد أقرب حاجة موجودة عشان الهدية ما تروحش هدر */
        const want: Record<string, string[]> = {
            cave: ['stone', 'flint', 'iron'],
            wreck: ['wood', 'rope', 'fiber'],
            reeds: ['fiber', 'straw', 'clay'],
            ore: ['copper', 'iron', 'stone'],
            bigtree: ['fiber', 'wood', 'clay'],
            spring: [],
        };
        const pref = (want[lm.kind] || []).find((k) => keys.includes(k));
        const item = pref || (lm.kind === 'spring' ? undefined : keys[0]);
        if (lm.kind === 'spring') setNeeds((n) => ({ ...n, water: 100 }));
        if (lm.kind === 'bigtree') setNeeds((n) => ({ ...n, energy: Math.min(100, n.energy + 35) }));
        if (item) setInv2((v) => ({ ...v, [item]: (v[item] || 0) + 2 }));
        setPts((v) => v + 8);
        setEarned((v) => v + 8);
        game.current?.pop(`+ ${lm.name}`, lm.x, lm.y);
        const n = foundRef.current.length;
        say(`${lm.note} (مكان ${n} من ${LANDMARKS.length})`, 'ok');
        snd.craft();
    };

    const restTarget = useRef<keyof typeof needs | null>(null);

    useEffect(() => {
        const keys = Object.keys(needs) as (keyof typeof needs)[];
        const low = keys.find((k) => needs[k] <= 0);
        if (!low || restTarget.current) return;
        restTarget.current = low;
        const label = low === 'water' ? 'العطش' : low === 'food' ? 'الجوع' : low === 'warm' ? 'البرد' : 'التعب';
        setResting(true);
        setPts((v) => Math.max(0, v - 6));
        say(`${label} وقّفك وخسرت 6 نقاط. خد نفسك شوية…`, 'bad');
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [needs]);

    useEffect(() => {
        if (!resting) return;
        const t = setTimeout(() => {
            const k = restTarget.current;
            if (k) setNeeds((n) => ({ ...n, [k]: 45 }));
            restTarget.current = null;
            setResting(false);
        }, 4200);
        return () => clearTimeout(t);
    }, [resting]);

    useEffect(() => {
        if (!fireLit) return;
        const id = setInterval(() => setNeeds((n) => ({ ...n, warm: Math.min(100, n.warm + 1.2) })), 5000);
        return () => clearInterval(id);
    }, [fireLit]);

    /* صوت المطر بيروح وييجي مع الجو */
    useEffect(() => {
        snd.rain(rain > 0);
    }, [rain]);

    useEffect(() => {
        writeSave({
            v: SAVE_VERSION,
            lvl,
            sidx,
            step,
            inv,
            cards,
            ecards,
            inv2,
            pts,
            earned,
            owned,
            outfit,
            decor,
            muted,
            fireLit,
            found,
            sparks,
            knots,
            needs,
            built,
            bup,
            doneLv,
            bigText,
            calm,
            herb,
            things: foundThings,
            doneKeys: doneKeys.current,
            seenBadges: seenBadges.current,
        });
    }, [lvl, sidx, step, inv, cards, ecards, inv2, pts, earned, owned, outfit, decor, muted, fireLit, sparks, knots, needs, built, bup, doneLv, bigText, calm, herb, foundThings]);

    useEffect(() => {
        if (!saved) {
            setPanel('problem');
            return;
        }
        live.current.lvl = saved.lvl;
        if (saved.lvl > 1) game.current?.restock();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        const kick = () => snd.start();
        const onVis = () => {
            if (document.hidden) snd.suspend();
            else snd.resume();
        };
        document.addEventListener('visibilitychange', onVis);
        window.addEventListener('pagehide', () => snd.suspend());
        window.addEventListener('pageshow', () => snd.resume());
        window.addEventListener('pointerdown', kick);
        window.addEventListener('keydown', kick);
        return () => {
            document.removeEventListener('visibilitychange', onVis);
            window.removeEventListener('pointerdown', kick);
            window.removeEventListener('keydown', kick);
        };
    }, []);


    /* ---------- البناء ---------- */
    type CostRow = { k: string; n: number; have: number; label: string };
    const buildCostOf = (ra: string, rb: string, costA: number, costB: number) => {
        const rows: CostRow[] = [
            { k: ra, n: costA, have: inv2[ra] || 0, label: RESNAME[ra] || ra },
        ];
        if (rb && rb !== ra) rows.push({ k: rb, n: costB, have: inv2[rb] || 0, label: RESNAME[rb] || rb });
        return rows;
    };
    const MAXUP = 3;
    const nextB = (id: string) => (bup[id] || 0) + 1;
    type BDef = { id: string; name: string; minLvl: number; ra: string; rb: string; costA: number; costB: number };
    const canUp = (b: BDef) => {
        const lv = nextB(b.id);
        if (lv > MAXUP || !curL) return false;
        if (lvl < b.minLvl + (lv - 1)) return false;
        return buildCostOf(b.ra, b.rb, b.costA * lv, b.costB * lv).every((c) => c.have >= c.n);
    };
    const doUp = (b: BDef) => {
        if (!canUp(b)) return;
        const lv = nextB(b.id);
        const cost = buildCostOf(b.ra, b.rb, b.costA * lv, b.costB * lv);
        setInv2((v) => {
            const n = { ...v };
            for (const c of cost) n[c.k] = Math.max(0, (n[c.k] || 0) - c.n);
            return n;
        });
        setBup((v) => ({ ...v, [b.id]: lv }));
        snd.craft();
        say(lv === 1 ? `بنيت ${b.name}.` : `${b.name} اتطوّر للمستوى ${lv}.`, 'ok');
    };

    return (
        <div className={`isl-app${bigText ? ' is-big' : ''}${calm ? ' is-calm' : ''}${!introSeen ? ' is-intro' : ''}${panel ? ' is-sheet' : ''}`} lang="ar" dir="rtl">
            <div className="isl-frame" ref={wrapRef}>
                <canvas ref={canvasRef} className="isl-canvas" />
                <button type="button" className="isl-3d-launch" onClick={() => setShow3DPreview(true)}>ادخل عالم 3D</button>
                {show3DPreview && <Island3DPreview onClose={() => setShow3DPreview(false)} nodes={sceneNodes} landmarks={LANDMARKS} playerStart={game.current?.getPosition() || START} builtCount={built.length} onInteract={sceneInteract} onPlayerMove={sceneMove} />}
                            <div className={`isl-hud${hudMin ? ' is-min' : ''}`}>
                                <div className="isl-hud-row isl-toggle-row">
                                    <button
                                        type="button"
                                        className="isl-pill is-btn isl-hudtoggle"
                                        onClick={() => setHudMin((v) => !v)}
                                        title={hudMin ? 'وسّع الشريط' : 'صغّر الشريط'}
                                    >
                                        {hudMin ? '⋯' : '−'}
                                    </button>
                                    <button
                                        type="button"
                                        className="isl-pill is-btn isl-gear"
                                        onClick={() => setPanel('more')}
                                        title="الإعدادات وكل الشاشات"
                                        aria-label="الإعدادات وكل الشاشات"
                                    >
                                        <Icon name="gear" size={15} />
                                    </button>
                                </div>
                                <div className="isl-hud-row">
                                    {curL ? (
                                        Object.entries(eraNeeds).map(([k, need]) => (
                                            <span key={k} className={`isl-pill${(inv2[k] || 0) >= need ? ' is-on' : ''}`}>
                                                {curL.items[k].label} <b>{Math.min(inv2[k] || 0, need)}/{need}</b>
                                            </span>
                                        ))
                                    ) : (
                                        <>
                                            <span className={`isl-pill${inv.flint >= 2 ? ' is-on' : ''}`}>
                                                صوان <b>{inv.flint}/2</b>
                                            </span>
                                            <span className={`isl-pill${inv.pyrite >= 1 ? ' is-on' : ''}`}>
                                                بيريت <b>{inv.pyrite}/1</b>
                                            </span>
                                            <span className={`isl-pill${inv.grass >= 1 ? ' is-on' : ''}`}>
                                                عشب جاف <b>{inv.grass}/1</b>
                                            </span>
                                            <span className={`isl-pill${inv.leaves >= 1 ? ' is-on' : ''}`}>
                                                ورق ناشف <b>{inv.leaves}/1</b>
                                            </span>
                                        </>
                                    )}
                                </div>
                                <div className="isl-hud-row">
                                    <span className="isl-task">{curL ? (eraDone ? `خلصت المستوى ${lvl}` : curS?.task) : TASK[step]}</span>
                                </div>
                            <div className="isl-hud-row">
                                <span className="isl-sky" title={skyRef.current.night ? 'ليل' : 'نهار'}>
                                    <Icon name={skyRef.current.night ? 'moon' : 'sun'} size={14} />
                                    {rain > 0 ? <Icon name="rain" size={13} /> : null}
                                </span>
                            </div>
                            <div className="isl-hud-row isl-needs">
                                {([
                                    ['water', 'drop', 'ميّة'],
                                    ['food', 'meat', 'أكل'],
                                    ['warm', 'flame', 'دفا'],
                                    ['energy', 'bolt', 'طاقة'],
                                ] as [keyof typeof needs, string, string][]).map(([k, icon, label]) => (
                                    <span
                                        key={k}
                                        className={`isl-need${needs[k] < 25 ? ' is-low' : ''}`}
                                        title={`${label}: ${Math.round(needs[k])}%`}
                                    >
                                        <span className="isl-need-top">
                                            <Icon name={icon as any} size={12} />
                                            <span className="isl-need-bar">
                                                <span style={{ width: `${Math.max(4, Math.round(needs[k]))}%` }} />
                                            </span>
                                        </span>
                                        <span className="isl-need-label">{label}</span>
                                    </span>
                                ))}
                            </div>
                            {herb > 0 ? (
                                <div className="isl-hud-row isl-herb-row">
                                    <span className="isl-pill is-on" title="أعشاب للدوا">
                                        عشبة <b>{herb}</b>
                                    </span>
                                </div>
                            ) : null}
                            {(() => {
                                const order: (keyof typeof needs)[] = ['water', 'food', 'warm', 'energy'];
                                const lowKey = order.filter((k) => needs[k] < 30).sort((a, b) => needs[a] - needs[b])[0];
                                if (!lowKey) return null;
                                const hint =
                                    lowKey === 'water'
                                        ? 'العطش قلّ: انزل للميّة واشرب'
                                        : lowKey === 'food'
                                          ? lvl >= 7
                                              ? 'جعان: كُل من الزرع'
                                              : 'جعان: كُل توت من الشجر'
                                          : lowKey === 'warm'
                                            ? fireLit
                                                ? 'برد: قرّب من الكانون'
                                                : 'برد: ولّع النار أو قرّب منها'
                                            : 'تعبان: استريح شوية';
                                return <div className={`isl-need-hint is-${lowKey}`}>{hint}</div>;
                            })()}
                                {!curL && step === 2 && panel === null && turnHidden !== step ? (
                                    <div className="isl-turncard-back">
                                        <div className="isl-turncard">
                                            <button type="button" className="isl-x" onClick={() => setTurnHidden(step)}>
                                                ×
                                            </button>
                                            <b>دورك دلوقتي</b>
                                            <span>اصنع الشرارة: اخبط الصوان بالبيريت لما المؤشر يدخل المنطقة المضوّية.</span>
                                            <button type="button" className="isl-pill is-btn is-cta" onClick={() => setPanel('strike')}>
                                                يلا نصنع شرارة
                                            </button>
                                        </div>
                                    </div>
                                ) : null}


                            <div className="isl-actstack">
                            {msg ? <div className={`isl-toast is-${tone}`}>{msg}</div> : null}
                            {plusFx ? <div key={plusFx.k} className="isl-plusfx">{`+${plusFx.n}`}</div> : null}
                            {actionLabel ? (
                                <div className="isl-act">
                                    <button type="button" onClick={act}>
                                        {actionLabel}
                                    </button>
                                </div>
                            ) : null}
                                <div className="isl-actbar">
                                {nearGuru ? (
                                    <button type="button" className="isl-pill is-btn is-cta" onClick={() => setPanel('guru')}>
                                        اسأل المخترع
                                    </button>
                                ) : null}
                                {herb >= 2 && needs.energy < 65 ? (
                                    <button
                                        type="button"
                                        className="isl-pill is-btn is-med"
                                        onClick={() => {
                                            setHerb((h) => Math.max(0, h - 2));
                                            setNeeds((n) => ({ ...n, energy: Math.min(100, n.energy + 45) }));
                                            snd.craft();
                                            say('عملت دوا من عشبتين. الطاقة رجعت والجسم ارتاح.', 'ok');
                                        }}
                                    >
                                        {`دوا من الأعشاب (${herb})`}
                                    </button>
                                ) : null}
                                {(nearNode && nearNode.item === 'water') || needs.water < 50 ? (
                                    <button
                                        type="button"
                                        className="isl-pill is-btn"
                                        onClick={() => {
                                            setNeeds((n) => ({ ...n, water: 100 }));
                                            say('شربت ميّة. العطش راح.', 'ok');
                                            snd.collect();
                                        }}
                                    >
                                        {nearNode && nearNode.item === 'water' ? 'اشرب ميّة' : 'انزل اشرب من الميّة'}
                                    </button>
                                ) : null}
                                {lvl >= 7 ? (
                                    <button
                                        type="button"
                                        className="isl-pill is-btn"
                                        onClick={() => {
                                            setNeeds((n) => ({ ...n, food: 100 }));
                                            say('أكلت من الزرع. الجوع راح.', 'ok');
                                            snd.collect();
                                        }}
                                    >
                                        كل من الزرع
                                    </button>
                                ) : needs.food < 50 ? (
                                    <button
                                        type="button"
                                        className="isl-pill is-btn"
                                        onClick={() => {
                                            setNeeds((n) => ({ ...n, food: 100 }));
                                            say('أكلت توت من الشجر. الجوع راح.', 'ok');
                                            snd.collect();
                                        }}
                                    >
                                        كل توت من الشجر
                                    </button>
                                ) : null}
                                <button
                                    type="button"
                                    className="isl-pill is-btn"
                                    disabled={resting || restCool > 0}
                                    onClick={() => {
                                        setNeeds((n) => ({ ...n, energy: Math.min(100, n.energy + 35 + 10 * Math.max(0, (bup.hut || 0) - 1)) }));
                                        setRestCool(20);
                                        say('استريحت شوية. الطاقة رجعت.', 'ok');
                                    }}
                                >
                                    {restCool > 0 ? `استريح (${restCool})` : 'استريح'}
                                </button>
                                                            {panel === null && eraDone ? (
                                        <button type="button" className="isl-pill is-btn" onClick={() => setPanel('edone')}>
                                            {nextLevel ? `كمّل: المستوى ${nextLevel.n}` : 'شوف آخر المستويات'}
                                        </button>
                                    ) : null}
                                    {panel === null && !curL && lvl === 1 && step >= 5 ? (
                                        <button type="button" className="isl-pill is-btn" onClick={() => setPanel('done')}>
                                            كمّل: المستوى 2
                                        </button>
                                    ) : null}
                                </div>
                                </div>
                            </div>


                        {levelUp ? (
                            <div className="isl-lvlup">
                                <div className="isl-lvlup-card">
                                    <span className="isl-lvlup-k">لفل جديد</span>
                                    <span className="isl-lvlup-n">{levelUp}</span>
                                </div>
                                {[1, 2, 3, 4, 5, 6].map((n) => (
                                    <span key={n} className={`isl-spark isl-spark-${n}`}>
                                        <Icon name="sparkle" size={16} />
                                    </span>
                                ))}
                            </div>
                        ) : null}


                            {panel === 'strike' ? (
                                <div className="isl-sheet-back">
                                    <div className="isl-sheet">
                                        <div className="isl-sheet-head">
                                            <h3>اصنع شرارة</h3>
                                            <button type="button" className="isl-x" onClick={() => setPanel(null)}>
                                                ×
                                            </button>
                                        </div>
                                        <p>
                                            خبط الصوان في البيريت. المؤشر بيتحرك، ودوس «اخبط» لما يبقى في المنطقة المضوّية.
                                            محتاج 3 شرارات.
                                        </p>
                                        <div className="isl-track">
                                            <span
                                                className="isl-zone"
                                                style={{ insetInlineStart: `${ZONE_LO}%`, width: `${ZONE_HI - ZONE_LO}%` }}
                                            />
                                            <span
                                                className={`isl-marker${hitFlash ? ' is-hit' : ''}`}
                                                style={{ insetInlineStart: `calc(${marker}% - 4px)` }}
                                            />
                                        </div>
                                        <div className={`isl-inzone${marker >= ZONE_LO && marker <= ZONE_HI ? ' is-on' : ''}`}>
                                            {marker >= ZONE_LO && marker <= ZONE_HI
                                                ? 'المؤشر جوه المنطقة: اخبط دلوقتي'
                                                : 'استنى المؤشر يدخل المنطقة المضوّية'}
                                        </div>
                                        <div className="isl-tags">
                                            <span className={`isl-tag${sparks >= 3 ? ' is-on' : ''}`}>شرارات {sparks} من 3</span>
                                        </div>
                                        <FileButton variant="primary" onClick={strike} disabled={sparks >= 3}>
                                            اخبط
                                        </FileButton>
                                        {sparks >= 3 ? (
                                            <FileButton variant="secondary" onClick={() => setPanel(null)}>
                                                تمام، روح للمرج
                                            </FileButton>
                                        ) : null}
                                    </div>
                                </div>
                            ) : null}

                            {panel === 'fire' ? (
                                <div className="isl-sheet-back">
                                    <div className="isl-sheet">
                                        <div className="isl-sheet-head">
                                            <h3>ولّع النار</h3>
                                            <button type="button" className="isl-x" onClick={() => setPanel(null)}>
                                                ×
                                            </button>
                                        </div>
                                        <div className="isl-fire-row">
                                            <Flame heat={fire.heat} />
                                            <p>
                                                {fireLit
                                                    ? 'النار ولّعت.'
                                                    : fire.heat > 45
                                                      ? 'الجمرة بتبدأ تشتعل.'
                                                      : 'جمرة صغيرة على العشب الجاف.'}
                                            </p>
                                        </div>
                                        <p>
                                            دوس «انفخ» وخلّي مؤشر الأكسجين في المنطقة المضوّية. كل نفس بيدخّل هوا، والأكسجين
                                            بينقص لوحده، والحرارة بتزيد طول ما إنت في النص.
                                        </p>
                                        <Gauge
                                            label="الأكسجين (الهوا)"
                                            value={fire.o2}
                                            band={{ from: 30, to: 80 }}
                                            hint={
                                                fire.o2 > 86
                                                    ? 'نفسك قوي، اهدى شوية'
                                                    : fire.o2 < 26
                                                      ? 'الهوا قل، انفخ'
                                                      : 'في النص، تمام'
                                            }
                                        />
                                        <Gauge
                                            label="الحرارة"
                                            value={fire.heat}
                                            hint={fire.heat >= 100 ? 'وصلت. النار ولّعت.' : 'بتزيد طول ما الهوا في النص'}
                                        />
                                        <div className="isl-tags">
                                            <span className="isl-tag is-on">الوقود: عشب جاف وورق ناشف</span>
                                        </div>
                                        <FileButton variant="primary" onClick={blow} disabled={fireLit}>
                                            انفخ
                                        </FileButton>
                                        {fireLit ? (
                                            <FileButton variant="secondary" onClick={() => setPanel(null)}>
                                                تمام، روح للصوانة الكبيرة
                                            </FileButton>
                                        ) : null}
                                    </div>
                                </div>
                            ) : null}

                            {panel === 'knife' ? (
                                <div className="isl-sheet-back">
                                    <div className="isl-sheet">
                                        <div className="isl-sheet-head">
                                            <h3>اعمل سكين حجري</h3>
                                            <button type="button" className="isl-x" onClick={() => setPanel(null)}>
                                                ×
                                            </button>
                                        </div>
                                        <p>كسّرت الصوانة، وطلعت منها تلات حتت. اختار اللي تنفع تقطع.</p>
                                        <div className="isl-flakes">
                                            {[
                                                { id: 'thin', label: 'شظية رفيعة' },
                                                { id: 'thick', label: 'شظية تخينة' },
                                                { id: 'pebble', label: 'حصاة مدوّرة' },
                                            ].map((f) => (
                                                <button
                                                    key={f.id}
                                                    type="button"
                                                    className={`isl-flake${flake === f.id ? ' is-on' : ''}`}
                                                    onClick={() => pickFlake(f.id)}
                                                >
                                                    <FlakeIcon kind={f.id} />
                                                    <span>{f.label}</span>
                                                </button>
                                            ))}
                                        </div>
                                        {flake === 'thin' ? (
                                            <>
                                                <p>لف الحبل حوالين العصا والشظية: دوس «لف» أربع مرات.</p>
                                                <FileButton variant="primary" onClick={tie} disabled={knots >= 4}>
                                                    لف الحبل
                                                </FileButton>
                                                <div className="isl-tags">
                                                    <span className={`isl-tag${knots >= 4 ? ' is-on' : ''}`}>لفّات {knots} من 4</span>
                                                </div>
                                            </>
                                        ) : null}
                                    </div>
                                </div>
                            ) : null}

                            {panel === 'craft' && curS && curS.craft && curPhase ? (
                                <div className="isl-sheet-back">
                                    <div className="isl-sheet isl-sheet-craft">
                                        <div className="isl-sheet-head">
                                            <h3>{curS.craft.label}</h3>
                                            <button type="button" className="isl-x" onClick={closeCraft}>
                                                ×
                                            </button>
                                        </div>

                                        <div className="isl-tags">
                                            <span className="isl-tag is-place">{`مكان الشغل: ${placeOf(lvl)}`}</span>
                                            <button
                                                type="button"
                                                className="isl-pill is-btn is-tiny"
                                                onClick={() => {
                                                    const inv2p = INVENTIONS.find((i) => i.lvl === lvl);
                                                    setPanel(null);
                                                    if (inv2p) goRef.current(inv2p.x, inv2p.y);
                                                }}
                                            >
                                                روح للمكان
                                            </button>
                                            <span className="isl-tag">{`مرحلة ${cph + 1} من ${curS.craft.phases.length}`}</span>
                                        </div>
                                        {curPhase.t === 'choice' ? (
                                            <>
                                                <p>
                                                    <b>{curPhase.q}</b>
                                                </p>
                                                <div className="isl-opts">
                                                    {curPhase.opts.map((o) => (
                                                        <button key={o.label} type="button" className="isl-opt" onClick={() => craftPick(o)}>
                                                            {o.label}
                                                        </button>
                                                    ))}
                                                </div>
                                            </>
                                        ) : null}
                                        {curPhase.t === 'taps' ? (
                                            <>
                                                <p>{curPhase.text}</p>
                                                <div className="isl-tags">
                                                    <span className={`isl-tag${ctap >= curPhase.n ? ' is-on' : ''}`}>{`${ctap} من ${curPhase.n}`}</span>
                                                </div>
                                                <FileButton variant="primary" onClick={craftTap}>
                                                    {curPhase.label}
                                                </FileButton>
                                            </>
                                        ) : null}
                                        {curPhase.t === 'timing' ? (
                                            <>
                                                <p>{curPhase.text}</p>
                                                <div className="isl-track">
                                                    <span
                                                        className="isl-zone"
                                                        style={{ insetInlineStart: `${ZONE_LO}%`, width: `${ZONE_HI - ZONE_LO}%` }}
                                                    />
                                                    <span
                                                        className={`isl-marker${hitFlash ? ' is-hit' : ''}`}
                                                        style={{ insetInlineStart: `calc(${marker}% - 4px)` }}
                                                    />
                                                </div>
                                                <div className="isl-tags">
                                                    <span className={`isl-tag${chit >= curPhase.n ? ' is-on' : ''}`}>{`${chit} من ${curPhase.n}`}</span>
                                                </div>
                                                <FileButton variant="primary" onClick={craftHit}>
                                                    {curPhase.label}
                                                </FileButton>
                                            </>
                                        ) : null}
                                        {isMiniGame(curPhase) ? (
                                            <MiniGame
                                                key={cph}
                                                phase={
                                                    curPhase.t === 'heat' && bup.kiln
                                                        ? { ...curPhase, hold: Math.max(3, curPhase.hold - (bup.kiln - 1)) }
                                                        : curPhase
                                                }
                                                onDone={phaseDone}
                                                onMiss={setCfb}
                                            />
                                        ) : null}
                                        {cfb ? <div className={`isl-fb ${cfb.ok ? 'is-ok' : 'is-bad'}`}>{cfb.text}</div> : null}
                                    </div>
                                </div>
                            ) : null}

                            {panel === 'tech' ? (() => {
                                const isDone = (n: number) => doneLv.includes(n);
                                const isOpen = (n: number) => openLevels.some((x) => x.n === n);
                                const techCur =
                                    LEVELS.find((L) => L.n === lvl && !isDone(L.n)) ||
                                    LEVELS.find((L) => isOpen(L.n) && !isDone(L.n)) ||
                                    null;
                                const others = LEVELS.filter((L) => !isDone(L.n) && (!techCur || L.n !== techCur.n));
                                const openRows = others.filter((L) => isOpen(L.n));
                                const lockedRows = others.filter((L) => !isOpen(L.n));
                                const doneRows = LEVELS.filter((L) => isDone(L.n));
                                const reqText = (n: number) =>
                                    (PREREQ[n] || [[1]])
                                        .map((grp) => grp.map((r) => (r === 1 ? 'البداية' : LEVELS.find((x) => x.n === r)?.title || r)).join(' أو '))
                                        .join(' + ');
                                return (
                                <div className="isl-sheet-back">
                                    <div className="isl-sheet">
                                        <div className="isl-sheet-head">
                                            <h3>شجرة الاختراعات</h3>
                                            <button type="button" className="isl-x" onClick={() => setPanel(null)}>
                                                ×
                                            </button>
                                        </div>
                                        <div className="isl-tech">
                                            <div className="isl-tech-sec">{techCur ? 'دلوقتي' : 'العصور'}</div>
                                            {techCur ? (
                                                <div className="isl-tech-row is-cur">
                                                    <span className="isl-tech-n">{techCur.n}</span>
                                                    <div className="isl-tech-txt">
                                                        <b>{techCur.title}</b>
                                                        <span>{`${techCur.made} · ${techCur.era}`}</span>
                                                        <span>{techCur.steps[0] ? techCur.steps[0].task : ''}</span>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        className="isl-pill is-btn"
                                                        onClick={() => {
                                                            const same = lvl === techCur.n;
                                                            setPanel(null);
                                                            if (!same) startLevel(techCur.n);
                                                        }}
                                                    >
                                                        كمّل
                                                    </button>
                                                </div>
                                            ) : (
                                                <p>خلصت كل العصور اللي فتحتها. اختار عصر مفتوح من تحت لو عايز تعيده.</p>
                                            )}
                                            {others.length ? (
                                                <>
                                                    <div className="isl-tech-sec">{`مستويات تانية (${others.length})`}</div>
                                                    {others.slice(techPage * 2, techPage * 2 + 2).map((L) => (
                                                        <div key={L.n} className={`isl-tech-row${isOpen(L.n) ? ' is-open' : ''}${isDone(L.n) ? ' is-done' : ''}`}>
                                                            <span className="isl-tech-n">{L.n}</span>
                                                            <div className="isl-tech-txt">
                                                                <b>{L.title}</b>
                                                                <span>
                                                                    {isDone(L.n) || isOpen(L.n)
                                                                        ? `${L.made} · ${L.era}`
                                                                        : `محتاج: ${reqText(L.n)}`}
                                                                </span>
                                                            </div>
                                                            {isOpen(L.n) && !isDone(L.n) ? (
                                                                <button type="button" className="isl-pill is-btn" onClick={() => startLevel(L.n)}>
                                                                    ابدأ
                                                                </button>
                                                            ) : (
                                                                <i>{isDone(L.n) ? 'خلص' : 'مقفول'}</i>
                                                            )}
                                                        </div>
                                                    ))}
                                                    <Pager page={techPage} pages={Math.max(1, Math.ceil(others.length / 2))} onPage={setTechPage} />
                                                </>
                                            ) : null}
                                        </div>
                                    </div>
                                </div>
                                );
                            })() : null}

                            {panel === 'build' ? (
                                <div className="isl-sheet-back">
                                    <div className="isl-sheet">
                                        <div className="isl-sheet-head">
                                            <h3>البناء</h3>
                                            <button type="button" className="isl-x" onClick={() => setPanel(null)}>
                                                ×
                                            </button>
                                        </div>
                                        <div className="isl-build-list">
                                            {BUILDINGS.slice(buildPage * 3, buildPage * 3 + 3).map((b) => {
                                                const lvNow = bup[b.id] || 0;
                                                const lvNext = lvNow + 1;
                                                const cost = buildCostOf(b.ra, b.rb, b.costA * lvNext, b.costB * lvNext);
                                                const maxed = lvNow >= MAXUP;
                                                const locked = lvl < b.minLvl + (lvNext - 1);
                                                const ok = canUp(b);
                                                return (
                                                    <div key={b.id} className={`isl-build${lvNow ? ' is-done' : ''}`}>
                                                        <div className="isl-build-head">
                                                            <b>{b.name}</b>
                                                            {lvNow ? <i>{`مستوى ${lvNow} من ${MAXUP}`}</i> : locked ? <i>{`من المستوى ${b.minLvl}`}</i> : null}
                                                        </div>
                                                        <span>{b.note}</span>
                                                        {maxed ? (
                                                            <span>أقصى مستوى.</span>
                                                        ) : !locked ? (
                                                            <>
                                                                <div className="isl-build-cost">
                                                                    {cost.map((c) => (
                                                                        <span key={c.k}>{`${c.label} ${c.have}/${c.n}`}</span>
                                                                    ))}
                                                                </div>
                                                                <button
                                                                    type="button"
                                                                    className="isl-pill is-btn"
                                                                    disabled={!ok}
                                                                    onClick={() => doUp(b)}
                                                                >
                                                                    {ok ? (lvNow ? 'طوّر' : 'ابني') : 'محتاج موارد'}
                                                                </button>
                                                            </>
                                                        ) : null}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                        <Pager page={buildPage} pages={Math.max(1, Math.ceil(BUILDINGS.length / 3))} onPage={setBuildPage} />
                                    </div>
                                </div>
                            ) : null}

                            {panel === 'bag' ? (
                                <div className="isl-sheet-back">
                                    <div className="isl-sheet">
                                        <div className="isl-sheet-head">
                                            <h3>الحقيبة</h3>
                                            <button type="button" className="isl-x" onClick={() => setPanel(null)}>
                                                ×
                                            </button>
                                        </div>
                                        {curL ? (
                                            <>
                                                <Facts
                                                    items={Object.keys(curL.items).map((k) => ({
                                                        label: curL.items[k].label,
                                                        value: `${inv2[k] || 0}${curS && curS.gather && curS.gather[k] ? ` / محتاج ${curS.gather[k]}` : ''}`,
                                                    }))}
                                                />
                                                <div className="isl-bag-notes">
                                                    {Object.keys(curL.items).map((k) => {
                                                        const nd = curL.nodes.find((x) => x.item === k);
                                                        return (
                                                            <div key={k} className="isl-bag-note">
                                                                <b>{curL.items[k].label}</b>
                                                                <span>{nd ? nd.note : 'موجود في الجزيرة'}</span>
                                                                <span className="isl-src">{`المصدر: ${sourceOf(k)}`}</span>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </>
                                        ) : (
                                            <Facts
                                                items={[
                                                    { label: 'صوان', value: `${inv.flint}` },
                                                    { label: 'بيريت', value: `${inv.pyrite}` },
                                                    { label: 'عشب جاف', value: `${inv.grass}` },
                                                    { label: 'ورق ناشف', value: `${inv.leaves}` },
                                                ]}
                                            />
                                        )}
                                        <p>دي مواردك وكل واحدة بتتستخدم في إيه. الكميات بتتحفظ مع تقدمك.</p>
                                    </div>
                                </div>
                            ) : null}

                            {panel === 'edone' && curL ? (
                                <div className="isl-sheet-back">
                                    <div className="isl-sheet">
                                        <div className="isl-sheet-head">
                                            <h3>{`خلصت المستوى ${lvl}: ${curL.title}`}</h3>
                                            <button type="button" className="isl-x" onClick={() => setPanel(null)}>
                                                ×
                                            </button>
                                        </div>
                                        {nextLevel ? (
                                            <Facts
                                                items={[
                                                    { label: 'العصر', value: curL.era },
                                                    { label: 'اللي طلعت بيه', value: curL.made },
                                                    { label: 'بطاقات العلم', value: `${allCards.length} من ${TOTAL_CARDS}` },
                                                ]}
                                            />
                                        ) : null}
                                        {(() => {
                                            const inv = justBuilt ? INVENTIONS.find((i) => i.lvl === justBuilt) : null;
                                            if (!inv) return null;
                                            return (
                                                <FileButton
                                                    variant="secondary"
                                                    onClick={() => {
                                                        setPanel(null);
                                                        goRef.current(inv.x, inv.y);
                                                    }}
                                                >
                                                    {`روح شوف ${inv.name} في المدينة`}
                                                </FileButton>
                                            );
                                        })()}
                                        {nextLevel ? (
                                            <FileButton variant="primary" onClick={() => startLevel(nextLevel.n)}>
                                                {`كمّل: المستوى ${nextLevel.n}، ${nextLevel.title}`}
                                            </FileButton>
                                        ) : (
                                            <>
                                                <div className="isl-final">
                                                    <b>خلصت الطريق</b>
                                                    <span>من أول شرارة على الصوان لآخر ترانزستور. المدينة اللي بنيتها بقت على الخريطة.</span>
                                                </div>
                                                <Facts
                                                    items={[
                                                        { label: 'المباني', value: `${built.length}` },
                                                        { label: 'بطاقات العلم', value: `${allCards.length} من ${TOTAL_CARDS}` },
                                                        { label: 'أماكن اكتشفتها', value: `${found.length} من ${LANDMARKS.length}` },
                                                        { label: 'النقط', value: `${pts}` },
                                                    ]}
                                                />
                                                {leftEras.length ? (
                                                    <div className="isl-left-eras">
                                                        <b>عصور لسه مفتوحة</b>
                                                        <span>تقدر تخلصها براحتك، مش شرط عشان تكمل.</span>
                                                        <div className="isl-left-row">
                                                            {leftEras.map((L) => (
                                                                <button
                                                                    key={L.n}
                                                                    type="button"
                                                                    className="isl-pill is-btn"
                                                                    onClick={() => startLevel(L.n)}
                                                                >
                                                                    {`${L.n} · ${L.title}`}
                                                                </button>
                                                            ))}
                                                        </div>
                                                    </div>
                                                ) : null}
                                                <FileButton variant="primary" onClick={() => setPanel('rewards')}>
                                                    اصرف النقط في المكافآت
                                                </FileButton>
                                            </>
                                        )}
                                        <FileButton variant="secondary" onClick={() => setPanel(null)}>
                                            خليني أتمشى
                                        </FileButton>
                                    </div>
                                </div>
                            ) : null}

                            {panel === 'guru' ? (
                                <div className="isl-sheet-back">
                                    <div className="isl-sheet">
                                        <div className="isl-sheet-head">
                                            <h3>المخترع</h3>
                                            <button type="button" className="isl-x" onClick={() => setPanel(null)}>
                                                ×
                                            </button>
                                        </div>
                                        <p className="isl-guru-say">
                                            {curL ? `المشكلة اللي قدامك: ${PROBLEMS[lvl] || curL.title}` : 'ابني الأول: نار، وبعدها أداة. من غيرهم مفيش حاجة هتتعمل.'}
                                        </p>
                                        {curL && curS ? (
                                            <div className="isl-guru-step">
                                                <b>{`دلوقتي: ${curS.name}`}</b>
                                                <span>{curS.task}</span>
                                                <span className="isl-step-place">{`مكان الشغل: ${placeOf(lvl)}`}</span>
                                            </div>
                                        ) : null}
                                        <p className="isl-guru-tip">
                                            {curS && curS.craft
                                                ? 'الحاجات اللي محتاجها فوق. لو حاجة ناقصة، العناصر اللي في العصر ده بترجع تاني بعد نص دقيقة.'
                                                : 'اجمع اللي مكتوب في المهمة. لو نسيت حاجة، افتح الحقيبة وهتلاقي كل مادة ومصدرها.'}
                                        </p>
                                        <div className="isl-lab-actions">
                                            <button
                                                type="button"
                                                className="isl-pill is-btn"
                                                onClick={() => {
                                                    setPanel('steps');
                                                }}
                                            >
                                                شوف خطوات المستوى
                                            </button>
                                            <button type="button" className="isl-pill is-btn" onClick={() => setPanel('museum')}>
                                                {`حاجات العصر (${THINGS.filter((t) => t.era === lvl).length})`}
                                            </button>
                                            <button type="button" className="isl-pill is-btn" onClick={() => setPanel(null)}>
                                                تمام
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ) : null}

                            {panel === 'thing' && thingCard ? (
                                <div className="isl-sheet-back">
                                    <div className="isl-sheet">
                                        <div className="isl-sheet-head">
                                            <h3>{`عملت: ${thingCard.n}`}</h3>
                                            <button type="button" className="isl-x" onClick={closeThing}>
                                                ×
                                            </button>
                                        </div>
                                        <div className="isl-thing-art">
                                            <ThingArt thing={thingCard} size={84} />
                                        </div>
                                        <Facts
                                            items={[
                                                { label: 'التاريخ', value: thingCard.y },
                                                { label: 'البلد', value: thingCard.c },
                                                { label: 'العصر في اللعبة', value: `عصر ${thingCard.era}` },
                                            ]}
                                        />
                                        <p className="isl-guru-say">{thingCard.w}</p>
                                        <div className="isl-lab-actions">
                                            <button
                                                type="button"
                                                className="isl-pill is-btn"
                                                onClick={() => {
                                                    setPanel('museum');
                                                }}
                                            >
                                                {`المتحف (${foundThings.length} من ${THINGS.length})`}
                                            </button>
                                            <button type="button" className="isl-pill is-btn" onClick={closeThing}>
                                                تمام
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ) : null}

                            {panel === 'old' ? (
                                <div className="isl-sheet-back">
                                    <div className="isl-sheet">
                                        <div className="isl-sheet-head">
                                            <h3>{`المنصّة القديمة (${THINGS.filter((th) => th.era < lvl - 1 && !foundThings.includes(th.id)).length})`}</h3>
                                            <button type="button" className="isl-x" onClick={() => setPanel(null)}>
                                                ×
                                            </button>
                                        </div>
                                        <p className="isl-guru-say">حاجات العصور اللي فاتت واللي ما اكتشفتهاش. دوس على أي واحدة تكتشفها وتاخد نقط.</p>
                                        <div className="isl-old-list">
                                            {THINGS.filter((th) => th.era < lvl - 1 && !foundThings.includes(th.id)).slice(oldPage * 6, oldPage * 6 + 6).map((th) => (
                                                <button
                                                    key={th.id}
                                                    type="button"
                                                    className="isl-old-row"
                                                    onClick={() => {
                                                        thingsRef.current = [...thingsRef.current, th.id];
                                                        setFoundThings(thingsRef.current);
                                                        setPts((v) => v + 6);
                                                        snd.collect();
                                                    }}
                                                >
                                                    <span className="isl-old-era">{`عصر ${th.era}`}</span>
                                                    <span className="isl-old-name">{th.n}</span>
                                                    <span className="isl-old-c">{th.c}</span>
                                                </button>
                                            ))}
                                        </div>
                                        <Pager
                                            page={oldPage}
                                            pages={Math.max(1, Math.ceil(THINGS.filter((th) => th.era < lvl - 1 && !foundThings.includes(th.id)).length / 6))}
                                            onPage={setOldPage}
                                        />
                                    </div>
                                </div>
                            ) : null}

                            {panel === 'museum' ? <MuseumSheet found={foundThings} onClose={() => setPanel(null)} /> : null}

                            {panel === 'more' ? <MoreSheet onOpen={(k) => setPanel(k as Panel)} onClose={() => setPanel(null)} /> : null}
                            {panel === 'ref' ? <RefSheet onClose={() => setPanel(null)} /> : null}
                            {panel === 'lab' ? <LabSheet onClose={() => setPanel(null)} /> : null}
                            {panel === 'steps' ? <StepsSheet level={curL} sidx={sidx} onClose={() => setPanel(null)} /> : null}
                            {panel === 'news' ? <NewsSheet onClose={() => setPanel(null)} /> : null}
                            {panel === 'settings' ? (
                                <SettingsSheet
                                    muted={muted}
                                    onMute={(v) => setMuted(v)}
                                    big={bigText}
                                    onBig={setBigText}
                                    calm={calm}
                                    onCalm={setCalm}
                                    onReset={() => {
                                        try {
                                            window.localStorage.removeItem(SAVE_KEY);
                                        } catch {
                                            /* مش مشكلة */
                                        }
                                        window.location.reload();
                                    }}
                                    onNews={() => setPanel('news')}
                                    onClose={() => setPanel(null)}
                                />
                            ) : null}

                            {panel === 'cards' ? (
                                <div className="isl-sheet-back">
                                    <div className="isl-sheet">
                                        <div className="isl-sheet-head">
                                            <h3>بطاقات العلم {allCards.length} من {TOTAL_CARDS}</h3>
                                            <button type="button" className="isl-x" onClick={() => setPanel(null)}>
                                                ×
                                            </button>
                                        </div>
                                        <div className="isl-cards">
                                            {allCards.length === 0 ? (
                                                <p>لسه مفيش بطاقة. أول واحدة بتتفتح لما تجمع 2 صوان و1 بيريت.</p>
                                            ) : (
                                                allCards.map((c) => (
                                                    <div key={c.id} className="isl-card">
                                                        <h4>{`${c.tag}: ${c.title}`}</h4>
                                                        <p>{c.body}</p>
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ) : null}

                            {panel === 'rewards' ? (
                                <div className="isl-sheet-back">
                                    <div className="isl-sheet">
                                        <div className="isl-sheet-head">
                                            <h3>المكافآت</h3>
                                            <button type="button" className="isl-x" onClick={() => setPanel(null)}>
                                                ×
                                            </button>
                                        </div>
                                        <p>
                                            {`عندك ${pts} نقطة. كل خطوة بتخلصها بتديك 12 نقطة، وكل مستوى 60. اصرفهم على شكل الشخصية وديكور الجزيرة.`}
                                        </p>
                                        <div className="isl-shop">
                                            {REWARDS.slice(rewPage * 4, rewPage * 4 + 4).map((r) => {
                                                const has = owned.includes(r.id);
                                                const on = r.kind === 'outfit' ? outfit === r.value : decor.includes(r.value);
                                                return (
                                                    <div className="isl-shop-item" key={r.id}>
                                                        <div>
                                                            <strong>{r.name}</strong>
                                                            <span>{r.desc}</span>
                                                        </div>
                                                        {has ? (
                                                            <button
                                                                type="button"
                                                                className={`isl-buy${on ? ' is-on' : ''}`}
                                                                onClick={() => useReward(r)}
                                                            >
                                                                {on ? 'مستخدم' : 'استخدم'}
                                                            </button>
                                                        ) : (
                                                            <button
                                                                type="button"
                                                                className="isl-buy"
                                                                disabled={pts < r.cost}
                                                                onClick={() => buyReward(r)}
                                                            >
                                                                {`${r.cost} نقطة`}
                                                            </button>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>
                            ) : null}

                            {panel === 'done' ? (
                                <div className="isl-sheet-back">
                                    <div className="isl-sheet">
                                        <div className="isl-sheet-head">
                                            <h3>بقى عندك نار وسكين</h3>
                                            <button type="button" className="isl-x" onClick={() => setPanel(null)}>
                                                ×
                                            </button>
                                        </div>
                                        <div className="isl-done-banner">
                                            <i>✓</i>
                                            <div>
                                                <b>المستوى 1 خلص!</b>
                                                <span>اللي بعده: المستوى 2، حبل وفخار</span>
                                            </div>
                                        </div>
                                        <div className="isl-final">
                                            <Flame heat={100} />
                                            <KnifeIcon />
                                        </div>
                                        <Facts
                                            items={[
                                                { label: 'اللي طلعت بيه', value: 'نار، وسكين حجري' },
                                                { label: 'بطاقات العلم', value: '5 من 5' },
                                                { label: 'الخطوات', value: '5' },
                                            ]}
                                        />
                                        <FileButton variant="primary" onClick={() => startLevel(2)}>
                                            كمّل: المستوى 2، حبل وفخار
                                        </FileButton>
                                        <FileButton variant="secondary" onClick={() => setPanel(null)}>
                                            خليني أتمشى في الجزيرة
                                        </FileButton>
                                    </div>
                                </div>
                            ) : null}
                        </div>
                            {panel === 'recall' && recallQ ? (
                                <div className="isl-sheet-back">
                                    <div className="isl-sheet">
                                        <div className="isl-sheet-head">
                                            <h3>سؤال تذكّر</h3>
                                            <button type="button" className="isl-x" onClick={() => setPanel(null)}>
                                                ×
                                            </button>
                                        </div>
                                        <p className="isl-problem">{recallQ.q}</p>
                                        <div className="isl-opts">
                                            {recallQ.opts.map((o) => (
                                                <button
                                                    key={o.label}
                                                    type="button"
                                                    className="isl-opt"
                                                    onClick={() => recallPick(o)}
                                                >
                                                    {o.label}
                                                </button>
                                            ))}
                                        </div>
                                        {recallFb ? <p className="isl-fb bad">{recallFb}</p> : null}
                                        <button
                                            type="button"
                                            className="isl-pill is-btn"
                                            onClick={() => setRecallCard((v) => !v)}
                                        >
                                            {recallCard ? 'اقفل البطاقة' : 'افتح الكشكول وشوف البطاقة'}
                                        </button>
                                        {recallCard && curL && curL.steps[sidx] ? (
                                            <div className="isl-problem">
                                                <span className="isl-problem-who">{curL.steps[sidx].card.title}</span>
                                                {curL.steps[sidx].card.body}
                                            </div>
                                        ) : null}
                                    </div>
                                </div>
                            ) : null}

                            {panel === 'problem' ? (
                                <div className="isl-sheet-back">
                                    <div className="isl-sheet">
                                        <div className="isl-sheet-head">
                                            <h3>مشكلة</h3>
                                            <button type="button" className="isl-x" onClick={() => setPanel(null)}>
                                                ×
                                            </button>
                                        </div>
                                        <p className="isl-problem">
                                            <span className="isl-problem-who">الشخصية</span>
                                            {PROBLEMS[lvl] || PROBLEMS[1]}
                                        </p>
                                        <p className="isl-bar-lbl">
                                            {`المستوى ${lvl}: ${(curL ? curL.title : 'النار')} — الحل هو اختراع، مش حاجة من غير سبب.`}
                                        </p>
                                        <FileButton variant="primary" onClick={() => setPanel(null)}>
                                            يلا نشوف الحل
                                        </FileButton>
                                    </div>
                                </div>
                            ) : null}

                            {panel === 'progress' ? (
                                <div className="isl-sheet-back">
                                    <div className="isl-sheet">
                                        <div className="isl-sheet-head">
                                            <h3>تقدّمك</h3>
                                            <button type="button" className="isl-x" onClick={() => setPanel(null)}>
                                                ×
                                            </button>
                                        </div>
                                        <div className="isl-side-head">
                                            <div className={`isl-lvbadge${levelUp ? ' is-pop' : ''}`}>
                                                <span className="isl-lvbadge-n">{level}</span>
                                                <span className="isl-lvbadge-t">لفل</span>
                                            </div>
                                            <div className="isl-ptswrap">
                                                <span className="isl-pts-big">{ptsShown}</span>
                                                <span className="isl-pts-lbl">نقطة</span>
                                            </div>
                                        </div>
                                        <div
                                            className="isl-bar"
                                            role="progressbar"
                                            aria-valuemin={0}
                                            aria-valuemax={120}
                                            aria-valuenow={lvlPts}
                                        >
                                            <span
                                                className="isl-bar-fill"
                                                style={{ width: `${Math.max(4, Math.round((lvlPts / 120) * 100))}%` }}
                                            />
                                        </div>
                                        <p className="isl-bar-lbl">{`باقي ${120 - lvlPts} نقطة ونطلع لفل ${level + 1}`}</p>
                                        <div className="isl-badges">
                                            {badgeList.map((b) => (
                                                <span
                                                    key={b.id}
                                                    className={`isl-badge${b.got ? ' is-on' : ''}${newBadge === b.id ? ' is-new' : ''}`}
                                                    title={b.got ? b.name : `لسه: ${b.name}`}
                                                >
                                                    <span className="isl-badge-i">{b.got ? <Icon name={b.icon as any} size={15} color={(b as any).color} /> : <Icon name="lock" size={13} />}</span>
                                                    <span className="isl-badge-n">{b.name}</span>
                                                </span>
                                            ))}
                                        </div>
                                        <p className="isl-hint">
                                            اسحب بإيدك في الجزيرة عشان الشخصية تمشي، ولما تقرّب من حاجة دوس الزر اللي تحت.
                                            الشخصية مش بتعدي الميّة. كل خطوة = 12 نقطة، وكل مستوى = 60.
                                            {storageAvailable()
                                                ? 'تقدّمك محفوظ على الجهاز: اقفل الصفحة وارجع تكمّل من نفس المكان.'
                                                : 'المتصفح هنا مانع التخزين، فالتقدّم بيفضل في الصفحة دي بس. في نسخة التطبيق (APK) التقدّم بيتحفظ عادي.'}
                                        </p>
                                    </div>
                                </div>
                            ) : null}
            <div className="isl-bottom">
                <div className="isl-tools">
                    <button type="button" className="isl-tb is-pts" onClick={() => setPanel('progress')}>
                        <span className="isl-tb-lv">{level}</span>
                        <span className="isl-tb-pts">{ptsShown}</span>
                        <span className="isl-tb-bar">
                            <span style={{ width: `${Math.max(6, Math.round((lvlPts / 120) * 100))}%` }} />
                        </span>
                    </button>
                    <button type="button" className="isl-tb" onClick={() => setPanel('cards')}>
                        <Icon name="cards" size={15} />
                        <span>{`${allCards.length}/${TOTAL_CARDS}`}</span>
                    </button>
                    <button type="button" className="isl-tb" onClick={() => setPanel('rewards')}>
                        <Icon name="gift" size={15} />
                        <span>مكافآت</span>
                    </button>
                    <button
                        type="button"
                        className={`isl-tb${muted ? ' is-off' : ''}`}
                        onClick={() => setMuted((m) => !m)}
                        aria-pressed={!muted}
                        aria-label={muted ? 'شغّل الصوت' : 'اقفل الصوت'}
                    >
                        <Icon name={muted ? 'sound-off' : 'sound-on'} size={16} />
                    </button>
                    <button type="button" className={`isl-tb isl-tb-map${mapMode ? ' is-on' : ''}`} onClick={() => setMapMode((v) => !v)} title="الخريطة">
                        {mapMode ? 'اقفل' : 'خريطة'}
                    </button>
                </div>
                <div className="isl-strip">
                    {(curL
                        ? curL.steps.map((st, i) => ({ n: i + 1, name: st.name, done: sidx > i, current: sidx === i }))
                        : STEPS.map((st) => ({ n: st.n, name: st.name, done: step > st.n, current: step === st.n }))
                    ).map((c) => (
                        <span key={c.n} className={`isl-chip${c.done ? ' is-done' : ''}${c.current ? ' is-current' : ''}`}>
                            <span className="isl-chip-n">{c.done ? '✓' : c.n}</span>
                            <span>{c.name}</span>
                        </span>
                    ))}
                </div>
            </div>
            {!introSeen ? <IntroSheet onDone={closeIntro} /> : null}
        </div>
    );
}