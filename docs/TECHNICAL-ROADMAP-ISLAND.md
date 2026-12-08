# Island — Technical Architecture & Implementation Roadmap
**النسخة:** 0.1 — مسودة تأسيسية  
**الحالة:** Proposed / للمراجعة  
**الفرع الأساسي:** `main` عند commit `b5882d1a18177ee7bec614b8573c242e66b1f049`  
**فرع التصميم:** `design/island-civilization-150`

---

## 1. ملخص الحالة الحالية (Repository Baseline)

تمت مراجعة الملفات الفعلية التالية من `main`: `README.md`, `package.json`, `src/App.tsx`, `src/levels.ts`, `src/levels2.ts`, `src/game/types.ts`, `src/game/extra.ts`, `src/game/things.ts`, `src/game/sources.ts`, `src/game/stepthings.ts`, `src/render/world.ts`, `src/systems/save.ts`.

### 1.1 حقائق مؤكدة من المصدر
- README يصف الإصدار الحالي 3.22، لعبة 2D عربية مصرية، React + TypeScript + Canvas، Web وAndroid APK، وشاشة أفقية.
- `package.json` يعتمد React 18 وTypeScript 5.6 وVite 5؛ لا يوجد Game Engine خارجي.
- `src/App.tsx` حجمه نحو 198 KB في baseline، ويحتوي على إدارة حالات كثيرة، منطق التفاعل، واجهات، رسم Canvas وربط أنظمة.
- بيانات المستويات موزعة بين `levels.ts` و`levels2.ts`; `LevelDef` يحتوي n/era/title/made/items/nodes/steps، ومرحلة اللعب بها gather/craft/phases/card.
- المستوى 1 ومحتوى البداية معرفان داخل `App.tsx`، بينما LEVELS_A وLEVELS_B يقدمان المستويات 2–15.
- `BUILDINGS` داخل `App.tsx` ويحتوي حاليًا 5 مبانٍ: مسكن، مخزن، ورشة، فرن، مزرعة.
- البناء الحالي يعتمد على `built` و`bup`، والحد الأقصى للترقية `MAXUP = 3`.
- `cityStage` مشتقة من عدد المستويات المكتملة وتنتج 6 حالات رقمية (0–5)؛ لا تمثل محاكاة مدينة مستقلة.
- `world.ts` يحتوي WORLD ثابتة 2400×3200، ومناطق ومعالم مرسومة، وCITY_PIECES وINVENTIONS ثابتة.
- `SaveData` في `save.ts` يعتمد على `SAVE_KEY = island-save-v1` و`SAVE_VERSION = 2`. البيانات تشمل lvl/sidx/step/inventories/cards/buildings/upgrades/doneLv/found/things وغيرها. الحفظ في localStorage مع ذاكرة fallback.
- `things.ts` يعرف عناصر المتحف، و`sources.ts` يربط بعض المواد بمصادرها، و`stepthings.ts` يربط خطوات الصناعة بمعرفات عناصر.
- لا توجد في الملفات التي تمت مراجعتها منظومة سكان نشطة أو محاكاة وظائف/طلب/إنتاج مدينة متكاملة.

### 1.2 ما لا نفترضه
- لا نفترض وجود backend أو cloud save.
- لا نفترض وجود نظام NPC أو اقتصاد أو pathfinding قائم.
- لا نفترض أن كل عنصر متحف هو مورد قابل للاستهلاك.
- لا نفترض أن كل عناصر المستوى 1–15 متوافقة مع ترتيب الحملة الجديد قبل بناء mapping ومراجعة المحتوى.
- لا نفترض أن تغيير SAVE_VERSION وحده يكفي لترحيل الحفظ.

## 2. أهداف هندسية

1. فصل تعريفات المحتوى عن منطق التشغيل.
2. فصل المحاكاة عن Canvas rendering وReact UI.
3. جعل حالة العالم serializable ومركزية.
4. جعل أنظمة المدينة قابلة للاختبار كوحدات نقية.
5. دعم 150 مستوى وبيانات كثيرة دون تضخم App.tsx.
6. دعم Android متوسط الأداء والعمل دون اتصال.
7. حفظ آمن وترحيل من save schema الحالي.
8. جعل التوسع عبر بيانات جديدة أكثر من تعديل منطق أساسي.
9. الحفاظ على IDs القديمة عبر طبقة توافق.
10. قياس الأداء قبل وبعد، وعدم إدخال ECS ثقيل دون حاجة مثبتة.

## 3. المعمارية المقترحة

**التوصية:** Modular data-driven simulation، وليس إعادة كتابة المحرك أو إدخال ECS كامل من البداية. عدد السكان/المنشآت المتوقع يمكن إدارته بأنظمة نطاقية typed state مع جدولة واضحة. يمكن تبني ECS لاحقًا إذا أثبت القياس الحاجة.

```
src/
  app/
    App.tsx
    providers/
    navigation/

  content/
    eras/
    levels/
    technologies/
    resources/
    recipes/
    buildings/
    professions/
    discoveries/
    regions/
    events/

  domain/
    world/
    player/
    inventory/
    crafting/
    production/
    construction/
    population/
    housing/
    food-water/
    energy/
    logistics/
    research/
    economy/
    environment/
    city-planner/
    progression/

  simulation/
    clock.ts
    scheduler.ts
    tick.ts
    events.ts
    commands.ts
    snapshots.ts

  rendering/
    canvas/
    world/
    buildings/
    citizens/
    effects/
    camera/

  ui/
    hud/
    city/
    production/
    research/
    inventory/
    map/
    settings/

  persistence/
    save-schema.ts
    serialize.ts
    migrations/
    repository.ts

  tests/
    fixtures/
    simulation/
    content-validation/
    migration/
```

هذه خريطة هدف تدريجية، لا نقل جماعي دفعة واحدة. يمكن الاحتفاظ مؤقتًا بمسارات الملفات الحالية واستيرادها من adapters حتى تكتمل كل مرحلة.

## 4. ملكية البيانات وحدود الأنظمة

- **Content definitions:** تعريف ثابت للموارد والوصفات والمباني والتقنيات والمستويات.
- **World state:** حالة جزيرة اللاعب الحالية: مخزون، مناطق، منشآت، سكان، مشاريع، شبكات.
- **Simulation systems:** تحول الحالة عبر ticks أو أوامر اللاعب.
- **Rendering:** يقرأ snapshots ولا يقرر وصفات أو اقتصادًا.
- **UI:** يرسل commands ويعرض الحالة؛ لا يعدّل مخزونًا مباشرة.
- **Persistence:** يحفظ state versioned، لا يحفظ عناصر Canvas أو React objects.

لا يوجد اعتماد عكسي: rendering لا يستدعي قواعد الإنتاج، وUI لا يحسب الناتج الاقتصادي.

## 5. نموذج المحتوى

استخدم IDs ثابتة نصية. لا تعتمد على اسم عربي أو رقم ترتيب كمفتاح للحفظ.

### 5.1 ResourceDefinition
```ts
type ResourceDefinition = {
  id: string;
  label: string;
  category: 'raw' | 'processed' | 'component' | 'consumable' | 'knowledge';
  sources: ResourceSource[];
  renewable: boolean;
  storage: { stackable: boolean; maxStack?: number };
  tags: string[];
  processingRecipeIds: string[];
  usedByRecipeIds: string[];
  museumThingId?: string;
};
```

### 5.2 RecipeDefinition
```ts
type RecipeDefinition = {
  id: string;
  stationId: string;
  inputs: Amount[];
  outputs: Amount[];
  byproducts?: Amount[];
  durationTicks: number;
  energyPerTick?: number;
  requiredTechIds: string[];
  minWorkers?: number;
  skill?: { professionId: string; level: number };
  qualityRule?: string;
};
```

### 5.3 BuildingDefinition
```ts
type BuildingDefinition = {
  id: string;
  category: string;
  eraId: string;
  unlock: UnlockRule;
  footprint: { width: number; height: number };
  construction: ConstructionStage[];
  operation?: OperationDefinition;
  service?: ServiceDefinition;
  upgrades: BuildingUpgrade[];
  districtTags: string[];
  visualStages: string[];
};
```

### 5.4 Citizen
```ts
type Citizen = {
  id: string;
  homeDistrictId: string;
  workplaceId?: string;
  professionId?: string;
  skillByProfession: Record<string, number>;
  needs: { food: number; water: number; health: number; rest: number; safety: number };
  status: 'available' | 'working' | 'training' | 'travelling' | 'sick' | 'unemployed';
};
```

### 5.5 World state
```ts
type WorldState = {
  schemaVersion: number;
  campaign: CampaignState;
  player: PlayerState;
  inventory: InventoryState;
  regions: RegionState[];
  districts: DistrictState[];
  buildings: BuildingInstance[];
  citizens: Citizen[];
  production: ProductionState;
  logistics: LogisticsState;
  environment: EnvironmentState;
  research: ResearchState;
  events: WorldEvent[];
  simulation: { tick: number; lastSavedAt: number };
};
```

الأنواع النهائية يجب أن تتبع الأنواع الفعلية المستخدمة في التنفيذ، والأمثلة أعلاه عقود تصميم أولية وليست كودًا جاهزًا.

## 6. محاكاة المدينة والسكان

### 6.1 City Planner
يعمل كمنظومة تخطيط دورية، لا كل frame. مدخلاته:
- طلب السكان للخدمات.
- occupancy والسعة.
- فرص العمل والإنتاج.
- مخزون المواد والطاقة.
- توفر المواقع والوصول للطرق.
- مستوى التقنية والسياسات.

مخرجاته:
- ConstructionProposal.
- UpgradeProposal.
- ServiceExpansionProposal.
- ResourcePriorityProposal.

قبل اعتماد المشروع:
1. validate unlock.
2. validate site.
3. reserve inputs.
4. reserve labor.
5. ensure utility access.
6. create construction project.
7. commit or release reservations.

### 6.2 السكان
- الاحتياجات تتحدث على tick اقتصادي بطيء.
- الوظائف توزع عند تغير المنشآت/السكان/الأولويات، لا كل frame.
- الإنتاج يحسب على مستوى مجموعات المهنة والمنشآت لتقليل الحمل.
- يمكن استخدام citizen entities للهوية والعرض، لكن الحسابات الجماعية تكون aggregated.
- السكان الظاهرون على Canvas عينة بصرية من حالة السكان الفعلية، وليسوا نسخة ثانية من الحقيقة.

### 6.3 دورة المحاكاة
مقترح مبدئي:
- Render: حسب requestAnimationFrame.
- Player movement/input: حسب frame delta مع clamp.
- Simulation tick: كل 1 ثانية للأنظمة السريعة أو كل 5–10 ثوانٍ للأنظمة الاقتصادية، مع ضبطها بالاختبار.
- City planner: كل 30–60 ثانية لعب أو عند تغير كبير في الطلب.
- Save: بعد أحداث مهمة + debounce دوري.

عند العودة من الخلفية/إغلاق التطبيق:
- لا تنفذ آلاف ticks دفعة واحدة.
- احسب offline progress بحد أقصى معلوم، وبمعادلات مجمعة.
- حدد سقفًا لمدة التقدم غير المتصل في البداية.
- لا تسمح بإكمال بناء أو استهلاك موارد مرتين بسبب إعادة تشغيل التطبيق.

## 7. البناء التلقائي والمناطق

- المدينة تقسم إلى districts وlots.
- كل lot له نوع أرض، مساحة، قيود، قرب من طريق ومرافق، ومخاطر.
- Planner يختار الموقع بتقييم قابل للاختبار.
- المباني الفريدة لها lot/landmark ثابت.
- لا يحجب البناء عقدة مورد فريدة إلا إذا كانت هناك خطوة إزالة/استبدال مقصودة.
- المباني القديمة يمكن أن تتحول إلى تراث أو استخدام ثانوي.
- التوسع الجغرافي يفتح lots جديدة تدريجيًا.
- لا نولّد كل الخريطة دفعة واحدة؛ استخدم region manifests وlazy activation عند الحاجة.

## 8. محرك الإنتاج واللوجستيات

- الإنتاج يحسب من وصفات بيانات.
- المواد تحجز عند بدء المشروع.
- النقل يربط المخازن والمنشآت عبر شبكة طرق.
- زمن النقل يتأثر بالمسافة والسعة والازدحام ونوع النقل.
- لا تُسحب المواد من مخزن بعيد بلا تكلفة/زمن نقل.
- مخازن المدينة لها سعة ونطاق خدمة.
- نستخدم event log صغير لأسباب التعطل: missing-input, no-worker, no-power, no-route, full-output, locked-tech.

## 9. الحفظ والترحيل

### 9.1 الوضع الحالي
`src/systems/save.ts` يستخدم `island-save-v1` و`SAVE_VERSION = 2`. الحقول الحالية تشمل `lvl`, `sidx`, `step`, `inv`, `inv2`, `cards`, `ecards`, `built`, `bup`, `doneLv`, `found`, `things`, `needs`, وغيرها.

### 9.2 استراتيجية الترحيل
- لا تمسح المفتاح القديم عند أول قراءة.
- اقرأ نسخة raw احتياطية قبل migration.
- أنشئ `SaveEnvelope` جديدًا مع `schemaVersion`, `contentVersion`, `createdAt`, `updatedAt`.
- migration functions متسلسلة: v2 -> v3 -> v4 ...
- migration pure قدر الإمكان وقابلة لإعادة التشغيل.
- احتفظ بـlegacy snapshot داخل backup key حتى نجاح الحفظ الجديد.
- أضف mapping صريح لمعرفات المستويات/الخطوات القديمة.
- لا تحوّل `doneLv` رقميًا إلى أرقام جديدة بالتخمين؛ استخدم completed step keys والـlegacy IDs.
- العناصر غير المعروفة تحفظ في `legacyOrphans` ولا تحذف.
- إذا فشل الترحيل، افتح اللعبة على الحفظ القديم أو شاشة استعادة، ولا تبدأ عالمًا جديدًا بصمت.
- اختبر v1/v2 saves حقيقية وملفات تالفة وحقول ناقصة وإصدارات مستقبلية.

### 9.3 IDs
IDs القديمة مثل `t1-fire` ومفاتيح الخطوات `1|الشرارة` يجب أن تدخل جدول توافق. لا تستخدم النص العربي أو index array كهوية دائمة.

## 10. استراتيجية إعادة البناء

لا ننفذ Big Bang rewrite. المقصود بـrebuild هو إعادة بناء الحدود والأنظمة مع استمرار تشغيل اللعبة في كل مرحلة.

- Strangler migration: النظام القديم يعمل خلف adapter، ثم يستبدل جزءًا جزءًا.
- Feature flags للأنظمة الجديدة.
- Golden tests تقارن النتائج المعروفة بين القديم والجديد حيث ينطبق.
- لا نحذف النظام القديم قبل نجاح الاختبارات وترحيل الحفظ.
- لا نغيّر الرسومات أو التوازن في نفس PR الذي يغيّر simulation core.

## 11. مراحل التنفيذ

### Phase 0 — Discovery & content audit
**المخرجات:** inventory لكل resource/recipe/building/level/museum item؛ رسم dependencies؛ قائمة تناقضات علمية؛ save fixtures؛ baseline performance.
**Exit:** كل ID قديم مصنف: keep, map, merge, retire (مع سبب).

### Phase 1 — Domain foundation
**المخرجات:** content registry، world state، commands/events، inventory/recipe engine، validators.
**Exit:** اختبار recipe round-trip، حجز الموارد، عدم خلق/فقد الموارد، واختبارات content graph.

### Phase 2 — Save vNext
**المخرجات:** SaveEnvelope، migrations، backups، recovery UI.
**Exit:** استعادة جميع fixtures القديمة دون فقد التقدم، ورفض آمن للنسخ المستقبلية.

### Phase 3 — Production & buildings
**المخرجات:** مبانٍ قائمة على تعريفات، مراحل إنشاء، تشغيل، مدخلات ومخرجات، صيانة وترقية.
**Exit:** المباني الخمسة الحالية تعمل عبر النظام الجديد، دون منطق خاص داخل App.tsx.

### Phase 4 — Population simulation
**المخرجات:** Citizen model، needs، professions، job allocation، housing، food/water demand.
**Exit:** السكان لا يتجاوزون السكن/الإمدادات بشكل غير مرئي، وكل وظيفة تغيّر إنتاجًا أو خدمة.

### Phase 5 — Automatic city planner
**المخرجات:** district/lot model، demand scoring، construction queue، reservation system، player policies.
**Exit:** المدينة تبني تلقائيًا منشآت مطلوبة، ولا تكرر أو تتذبذب أو تحجز مواد غير متاحة.

### Phase 6 — Island expansion & logistics
**المخرجات:** region manifests، roads, transport, storage networks, resource nodes.
**Exit:** فتح منطقة يضيف موردًا/ميزة، ونقل الموارد يستهلك زمنًا/سعة فعلية.

### Phase 7 — Technology & 150-level campaign
**المخرجات:** 15 eras، 150 level definitions، branching tech graph، level validator، science review.
**Exit:** لا توجد dependency cycles أو levels soft-locked، وكل مستوى له مخرج وظيفي.

### Phase 8 — Rendering/UI integration
**المخرجات:** Canvas render snapshots، citizen visual layer، districts/building visuals، dashboards.
**Exit:** الرسم لا يغير simulation state، ومعدل الإطارات لا يؤثر على الإنتاج.

### Phase 9 — Balance, QA & Android release
**المخرجات:** economy simulation scenarios، device performance matrix، APK build، regression suite.
**Exit:** لا فقد للحفظ، ولا softlocks، ولا duplication/exploits في الموارد، وأداء مستقر على جهاز أندرويد متوسط مستهدف.

## 12. الاختبارات

### Unit
- وصفات ومدخلات/مخرجات.
- حجز وإطلاق موارد.
- حساب الاحتياجات.
- توزيع الوظائف.
- City Planner scoring.
- إنتاج الطاقة والمياه.
- migrations.

### Integration
- سلسلة إنتاج كاملة.
- سكان/وظائف/طعام/ماء.
- بناء تلقائي مع نقص موارد.
- فتح منطقة وربطها بطريق.
- حفظ وإغلاق وإعادة تحميل.

### Property / invariant
- لا مخزون سالب.
- لا موارد تُخلق دون مصدر أو مكافأة.
- لا مشروعان يحجزان نفس الوحدات.
- مجموع السكان لا يتغير إلا بسبب حدث نمو/هجرة/وفاة معرف.
- كل مبنى نشط له احتياجات تشغيل واضحة.
- كل level reward معرف وقابل للاستهلاك.
- simulation output لا يعتمد على FPS.

### Regression
- تشغيل المستوى 1–15 الحالي.
- جميع mini-games الحالية.
- Museum/notes/recall/settings.
- Android rotation and touch.
- localStorage unavailable/corrupt/full.

## 13. الأداء والقيود

- لا تعمل محاكاة الاقتصاد في render loop.
- استخدم tick ثابت أو مجدول مستقل، مع accumulator وحد أقصى catch-up.
- لا تحاكي كل ساكن بحركة pathfinding كل frame.
- اجمع الحسابات حسب المهنة/الحي/المنشأة.
- استخدم dirty flags لتحديث UI عند تغير state فقط.
- ارسم الشخصيات المرئية فقط، واستخدم pooling عند الحاجة.
- قِس CPU, memory, frame time, save time على أجهزة فعلية.
- لا تدخل ECS أو Web Workers أو قواعد بيانات محلية جديدة إلا بعد benchmark يبررها.

## 14. ترتيب PRs المقترح

1. `docs: add Island 150-level civilization design`
2. `refactor: introduce stable content ids and registry`
3. `refactor: introduce serializable world state`
4. `feat: add versioned save migrations and recovery`
5. `feat: add data-driven inventory and recipe engine`
6. `feat: add production building lifecycle`
7. `feat: add citizen needs and profession simulation`
8. `feat: add automatic city planner`
9. `feat: add district and region expansion`
10. `feat: add technology graph and campaign levels`
11. `feat: connect canvas renderer to simulation snapshots`
12. `test: add progression, economy, migration and Android regression suites`

كل PR صغير، قابل للاختبار، ولا يجمع تغيير المعمارية والمحتوى والرسومات معًا.

## 15. المخاطر وطرق الحد منها

| الخطر | الحد منه |
|---|---|
| فقد الحفظ القديم | backups + migrations + fixtures |
| تضخم المحاكاة | aggregated simulation وقياس قبل التعقيد |
| بناء تلقائي عشوائي | planner explainability + reservation + cooldown |
| Soft-lock في المستويات | dependency graph validator + alternate supply |
| اقتصاد غير متوازن | simulation scenarios وtelemetry محلية |
| بطء الموبايل | tick منفصل عن render + profiling |
| تضخم App.tsx | نقل تدريجي خلف adapters |
| عناصر بلا استخدام | content validation وdead-content audit |
| أخطاء علمية | مراجعة مرجعية لكل سلسلة تعليمية |

## 16. قرارات مؤجلة تحتاج تجربة لا تخمين

- معدل نمو السكان والأعمار.
- معدل استهلاك الغذاء والماء.
- سقف التقدم دون اتصال.
- سرعة City Planner.
- أحجام الأحياء وسعة كل lot.
- معدلات تجدد الموارد.
- توازن تكلفة البناء والصيانة.
- عدد السكان الأقصى المعروض ككيانات مرئية.

يتم حسمها عبر prototype واختبارات توازن، لا عبر أرقام نهائية غير مختبرة.

## 17. Definition of Done

لا يعتبر أي نظام مكتملًا إلا إذا:
- قواعده خارج React/Canvas.
- تعريفاته typed وvalidated.
- له unit + integration tests.
- يحفظ ويستعيد.
- يشرح حالات الفشل للمستخدم.
- لا ينتج عناصر شكلية بلا وظيفة.
- يعمل على Web وAndroid.
- لديه قياس أداء أساسي.
- لا يكسر legacy content أو save migration.
