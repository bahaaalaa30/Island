# Island — Story, Buildings & Progression Rework
**Target branch:** `main`  
**Baseline reviewed:** `b5882d1a18177ee7bec614b8573c242e66b1f049` (version 3.22)  
**Status:** Design specification for implementation  
**Scope:** Existing campaign levels 1–15, building system, resource economy, laboratory, scientist/mentor, narrative progression and transition to a city/modern eras.

---

## 1. Product direction

Island must stop feeling like a sequence of isolated crafting recipes. It should feel like one continuous survival-to-civilization story in which the player solves problems, creates infrastructure, discovers new places, and sees the island change.

**Core rule:** Every important item must have a purpose, every building must produce a measurable effect, every discovery must unlock a new possibility, and every level must change the state of the world.

The first 15 levels remain the foundation of the existing game. They are not discarded or renamed casually: their existing scientific crafting content is retained and reorganized into a stronger campaign with story beats, construction objectives, rewards and connected dependencies.

## 2. Verified problems in the current implementation

Based on the current `main` source:

1. The build catalog in `src/App.tsx` contains only five buildings: hut, store, shop, kiln and farm.
2. Building costs are charged from `inv2`, the same inventory used by the active level's gathering/crafting steps.
3. `startLevel()` resets `inv2` to an empty object, so resources do not behave like a stable settlement stockpile across levels.
4. Buildings are mostly progression-gated and have weak or indirect effects. The hut/farm affect a couple of survival values, the store/shop award points, and the kiln changes a craft timing parameter. Most buildings do not create a persistent production chain.
5. Building is not part of the mandatory level objective. The player can complete a level without noticing the build panel.
6. The level completion flow is driven by the final craft step. It does not verify that a required building or world upgrade has been completed.
7. `LabSheet` in `src/sheets/extras.tsx` is an illustration/encyclopedia: selecting a recipe animates a beaker but does not consume ingredients, create an output, unlock a discovery, or change the world.
8. The scientist/mentor panel in `App.tsx` mostly repeats the current problem and points the player to the steps/museum. It does not remember experiments, issue branching research quests, or reward discoveries.
9. The current campaign levels 2–15 have gathering/crafting steps, while level 1 is separately embedded in `App.tsx`. This split should be unified gradually.
10. `doneLv`, `bup`, `built`, `inv2`, `ecards` and `things` are saved, but there is no dedicated persistent construction stock, project queue, research state or experiment ledger.

These are the reasons the player can build something and feel no meaningful result, or be short of building materials while the same materials are needed for the current recipe.

## 3. New game loop

Every chapter follows this connected sequence:

1. **Story problem:** a character, event or environmental change reveals a need.
2. **Investigation:** talk to the scientist/mentor, inspect a landmark, or compare evidence.
3. **Exploration:** discover a region and gather the correct raw materials.
4. **Processing:** use a real workstation/building to turn raw materials into construction components or crafting inputs.
5. **Construction:** build or upgrade an infrastructure asset when the chapter calls for it.
6. **Operation:** activate it and see a concrete effect: water arrives, food is produced, storage grows, an area opens, energy is generated, or people can work.
7. **Discovery:** record the principle and unlock a technology/recipe.
8. **Reward and consequence:** gain a tool, blueprint, region access, resident, research point or city upgrade.
9. **Next chapter hook:** the result creates the next problem.

A level should not end immediately after the player completes the last mini-game. It ends after its required outcome is verified.

## 4. Separate the inventories

This is the first critical technical correction.

### 4.1 Three distinct stores

- **Field inventory:** temporary materials gathered for the active crafting objective. It can be reset between level sessions if necessary.
- **Settlement stockpile:** persistent raw materials and components reserved for construction, production and trade.
- **Equipment/tools:** durable unlocks or crafted tools, tracked separately from consumable material stacks.

Never charge a building from the same stack that the active recipe needs. Never silently delete settlement resources when switching levels.

### 4.2 Resource acquisition rules

- Each level explicitly lists its required construction resources as well as crafting resources.
- The mission screen shows two separate counters: `لأداة المرحلة` and `للبناء والتطوير`.
- Resource nodes identify the intended use and source.
- A resource needed for a mandatory building is guaranteed to be obtainable in the current or previously unlocked region.
- A mission may add a small, clearly labeled starter grant if the player has already exhausted a finite node.
- Resource nodes respawn only when the resource is renewable; mined finite veins need depletion and later alternatives.
- The bag shows source, current amount, reserved amount and uses.
- Construction costs are reserved when a project starts and deducted on completion, or deducted atomically on start with a refund if cancelled. They must never be deducted twice.

### 4.3 Migration
Add a new save schema version. Preserve the old `inv2` as legacy/field inventory; do not guess that its contents are construction stock. Initialize the settlement stockpile safely and grant a one-time starter pack only where required by a mandatory mission. Keep a backup of the old save before migration.

## 5. Buildings: functional catalog

Buildings are grouped by role. A building is accepted only if it has an input, output, service, capacity, unlock or measurable world effect.

### 5.1 Early settlement

| Building | Unlock / materials concept | Real effect |
|---|---|---|
| Lean-to / shelter | branches, fiber, rope, leaves | improves warmth/rest and provides first resident housing |
| Campfire / hearth | stone, dry fuel | cooking, warmth, night safety, early heat source |
| Water collector | wood, clay, rope | stores water; reduces trips to the spring |
| Storage hut | timber, rope, clay | increases settlement stock capacity; separates stored stock from field inventory |
| Tool bench | wood, stone, rope | unlocks repair and basic tool recipes; reduces crafting waste |
| Drying rack | wood, fiber | preserves food and herbs; enables medicine preparation |
| Pottery kiln | clay, stone, fuel | processes pottery and later ceramics; improves batch yield |

### 5.2 Farming village

| Building | Real effect |
|---|---|
| Field / farm | produces grain over time when seed, water and labor are available |
| Irrigation canal | extends farm output and opens dry land |
| Shaduf / water lift | moves water from the river to a higher field |
| Granary | stores grain and reduces spoilage |
| Animal pen | produces manure, milk/fiber/food when the relevant animals are unlocked |
| Brick yard | converts mud + straw + water into building bricks |
| Well / cistern | provides local water capacity and drought resilience |
| Village house | adds housing capacity; residents become available for jobs |

### 5.3 Metalworking and engineering

| Building | Real effect |
|---|---|
| Charcoal pit | converts wood into charcoal at a controlled rate |
| Smelting furnace | processes copper/iron ore into metal, consuming fuel |
| Blacksmith workshop | turns metal into tools, fasteners, blades and machine parts |
| Foundry | produces repeatable cast components and bronze/iron parts |
| Quarry / mine camp | increases extraction capacity but consumes tools and finite deposits |
| Carpenter workshop | converts logs to boards, beams, wheels and frames |
| Mason yard | produces cut stone, lime mortar and durable construction parts |

### 5.4 Mechanical and industrial city

| Building | Real effect |
|---|---|
| Watermill / windmill | generates mechanical power and processes grain |
| Machine workshop | builds gears, pumps, axles and precision components |
| Boiler house | supplies controlled steam to connected machines |
| Factory | converts bulk inputs to products; requires workers, energy and transport |
| Rail depot | connects remote resource sites to the settlement |
| Port / shipyard | opens sea routes, trade and new islands |
| Power station | generates electricity and powers connected buildings |
| Battery station | stores excess electricity and stabilizes supply |
| Laboratory | unlocks experiments, analysis and advanced recipes |
| School / library | trains workers and raises research throughput |
| Hospital / sanitation | protects population health and enables city growth |
| Market / distribution center | balances local stock and reduces delivery bottlenecks |

### 5.5 Modern era

| Building | Real effect |
|---|---|
| Electronics lab | manufactures circuit boards, sensors and control units |
| Radio tower | enables long-range communication and remote expeditions |
| Airport | unlocks aircraft, long-distance travel and aerial surveys |
| Vehicle factory | manufactures cars, trucks and service vehicles |
| Space center | unlocks launch systems, orbital missions and off-island expansion |
| Research campus | supports advanced materials, computing, medicine and AI |

## 6. Building effects and upgrades

Each building uses a data definition and an instance state. Proposed model:

```ts
type BuildingDefinition = {
  id: string;
  name: string;
  era: number;
  unlockLevel: number;
  cost: Record<string, number>;
  buildTime: number;
  inputs?: Record<string, number>;
  outputs?: Record<string, number>;
  workers?: number;
  power?: number;
  effects: BuildingEffect[];
  upgradeIds: string[];
  visualStage: string[];
};

type BuildingInstance = {
  id: string;
  definitionId: string;
  level: number;
  status: 'planned' | 'building' | 'active' | 'paused' | 'damaged';
  progress: number;
  assignedWorkers: number;
  storedInputs: Record<string, number>;
  produced: Record<string, number>;
};
```

Possible effect types include:
- `capacity`: increase storage/housing/water capacity.
- `production`: generate a resource per simulation tick.
- `conversion`: process inputs into outputs.
- `service`: reduce need decay or provide health/education/safety.
- `unlock`: enable a recipe, workstation, region or vehicle.
- `network`: connect water, power, road, rail or communication.
- `efficiency`: reduce cost/time/waste.
- `population`: house residents or create jobs.

Upgrades must improve a measurable stat, unlock a new recipe or expand capacity. Level 2/3 should visually change the building. No upgrade should merely grant points.

## 7. Building becomes part of the campaign

A new `build` mission step is required. It is not a side note and cannot be skipped when it is a chapter objective.

Proposed mission step union:

```ts
type MissionStep =
  | { type: 'gather'; requirements: Record<string, number>; purpose: 'craft' | 'construction' }
  | { type: 'craft'; recipeId: string }
  | { type: 'build'; buildingId: string; minLevel?: number }
  | { type: 'operate'; buildingId: string; condition: string }
  | { type: 'discover'; discoveryId: string }
  | { type: 'talk'; characterId: string; dialogueId: string }
  | { type: 'explore'; regionId: string }
  | { type: 'research'; technologyId: string };
```

The level-completion validator checks all required mission steps and world conditions. The mission panel always displays:
- current objective;
- why it matters to the story;
- materials needed and where to find them;
- construction/crafting progress;
- reward preview;
- next unlock.

A mandatory building step auto-highlights the build menu and its relevant blueprint. After construction, it points the player to operate the building and see its effect.

## 8. Story rewrite: current levels 1–15

The existing invention/learning content remains the scientific backbone. The narrative layer adds named characters, dialogue, discoveries, construction goals and consequences. The scientist is a recurring character and co-investigator, not a button that repeats the task.

| Level | Existing science/crafting core | Story chapter and required building/world result | Unlock / reward |
|---|---|---|---|
| 1 — النار والأداة | flint, pyrite, tinder, fire, stone tool | The player wakes after a storm. Establish a safe camp: light the hearth and build the first shelter. The scientist is first encountered through a damaged field journal / signal, then becomes a guide. | campfire, shelter, first research note, night safety |
| 2 — الحبل والفخار | fiber, rope, clay, pottery | Rain threatens the camp and water cannot be carried. Build a water collector and a storage rack after crafting rope and a vessel. | water storage, storage capacity, pottery recipes |
| 3 — النحاس والبرونز | ore, charcoal, smelting, bronze, bell/plow | A broken tool and a strange green vein lead to the first mine survey. Establish a charcoal pit and smelting furnace; use the bell as a warning signal. | mine access, furnace, bronze tools, deeper cave |
| 4 — الحديد والفولاذ | iron, charcoal, forge, steel | The cave passage collapses and the stone tools cannot clear it. Build a blacksmith workshop; make reinforced tools and repair the route. | workshop, iron tool durability, new mountain area |
| 5 — الطوب اللبن والشادوف | mud brick, shaduf, irrigation canal | A second survivor appears and the camp becomes a settlement. Build a brick house, well/cistern and irrigation channel; activate a farm plot. | village stage, first resident, food production, new farmland |
| 6 — الزجاج والورق والعدسة | glass, papyrus/paper, lens | The scientist finds an old map fragment. Build a laboratory/observatory workspace and use the lens to inspect a clue and identify a new resource site. | laboratory level 1, research board, hidden coastal cave |
| 7 — الطاحونة والتروس | wheel, gears, water/wind mill | Manual grain processing cannot feed the growing settlement. Build and operate a mill; connect it to the granary/farm chain. | mechanical power, faster food processing, village upgrade |
| 8 — المحرك البخاري | boiler, piston, safety valve, steam engine | Flooding traps ore underground. Build a boiler house and pump station; the steam pump drains the mine and reveals a rail corridor. | steam power, mine expansion, rail blueprint |
| 9 — الكهرباء | magnet, generator, battery, bulb | A storm damages the settlement and night work is impossible. Build a power station and battery bank; connect the first lamps to the settlement. | electricity network, night visibility, powered machines |
| 10 — السيليكون والترانزستور | silicon purification, doping, transistor, circuit | The lab instruments need a controller. Upgrade the lab into an electronics workshop; build a simple control circuit that automates one production task. | electronics lab, automation, precision manufacturing |
| 11 — الموجات والراديو | coils, antenna, microphone/amplifier, radio | A signal is heard from beyond the sea. Build a radio tower and establish a two-way communication link; triangulate a new island. | radio network, expedition island, remote weather clue |
| 12 — المنطق والحساب | logic gates, memory, computing | Production is too complex to manage manually. Build a computing room and program a simple scheduler to balance water, food and power. | computing, city management tools, automation policies |
| 13 — الورق والطباعة | paper, ink, press, book | New residents need shared knowledge. Build a print shop and school/library; publish the island's discoveries and train workers. | education, skilled labor, faster research |
| 14 — الساعة والتروس | clock, pendulum, timing mechanism | Trains, pumps and factories run out of sync. Build a town clock/timekeeping station and synchronize production schedules and transport. | time standards, logistics efficiency, city planning |
| 15 — التلغراف | cable, coil, battery, Morse/telegraph | A distant settlement answers the radio signal. Build a telegraph station and connect it to the port; a rescue/expedition mission reveals that the island is only the beginning. | telegraph network, port expansion, transition-to-city chapter |

### 8.1 Mandatory vs optional
- Each chapter has 1–2 mandatory construction outcomes, not five repetitive buildings.
- Optional projects provide alternate resources, quality-of-life boosts or lore.
- Players are never required to guess that a building exists. Story dialogue and objective UI introduce it before materials are required.
- A mandatory building is always affordable through guaranteed resources, provided the player follows the mission.
- If the player already owns the building, the objective is satisfied; do not force a duplicate.
- The level can be replayed without duplicating rewards or consuming unique story items again.

## 9. The scientist becomes a real system

The scientist has four jobs:

### 9.1 Story character
- Appears at key discoveries and region transitions.
- Reacts to the player's choices and the state of the settlement.
- Remembers completed experiments and unlocked technologies.
- Has a research journal and a personal story arc.
- Dialogue changes when a player has already discovered a clue or built a relevant facility.

### 9.2 Mission director
Issues investigation missions with:
- a question;
- evidence to collect;
- an experiment to perform;
- a result to interpret;
- a practical application to unlock.

### 9.3 Research advisor
- Explains dependencies and why a technology is currently blocked.
- Recommends one or two next steps without removing player choice.
- Shows the material and facility requirements for research.
- Warns when a resource chain is missing.

### 9.4 Research progression
Research points are earned by first-time discoveries, completed experiments, field samples and applied inventions. Repeating the same experiment only gives a small practice/skill reward, not unlimited research points.

## 10. Laboratory becomes interactive and consequential

The current lab only selects a recipe and plays a visual animation. Replace it with an experiment system.

An experiment has:
- unlocked/locked state;
- required lab level;
- required materials;
- procedure/minigame;
- predicted outcome prompt;
- observed result;
- discovery ID;
- reward/unlock;
- one-time completion flag.

Example progression:
1. **Lime experiment:** collect limestone, heat it in the kiln, observe quicklime; unlock lime mortar / water treatment branch.
2. **Bronze experiment:** compare copper alone vs copper + tin; unlock bronze alloy recipe and improve foundry output.
3. **Glass experiment:** test sand + flux at controlled heat; unlock glass production and lens crafting.
4. **Paper experiment:** pulp fibers, spread, press and dry; unlock paper batches and printing.
5. **Steel experiment:** compare iron with controlled carbon content; unlock steel tools and precision parts.
6. **Battery experiment:** assemble dissimilar metals/electrolyte; unlock stored electrical power.
7. **Semiconductor experiment:** purify silicon and compare doped/undoped behavior; unlock transistor and circuit production.

The experiment UI must show inventory availability and the required station. Running an experiment consumes inputs and grants a real output/discovery. The same discovery cannot be farmed repeatedly. If the player lacks materials, it explains where to get them. The animation should represent the experiment's actual steps rather than be a decorative loop.

## 11. Story presentation and immersion

- Add a short opening scene for each major era, not long unskippable cutscenes.
- Use dialogue portraits or speech bubbles with concise Egyptian Arabic.
- Each chapter ends with a visible world-state change.
- Add a mission journal: main story, side discoveries, construction projects, and unresolved clues.
- Add environmental storytelling: wreckage, old foundations, cave markings, weather events, signal sources, and abandoned machines.
- Give the player meaningful choices at selected points: where to place priorities, which research branch first, how to power a district, or which region to explore.
- Rewards are layered: useful blueprint/material, research knowledge, access, residents, visual transformation, and achievements.
- Use anticipation: show a distant mountain pass, ruined harbor or radio signal before the player can reach it.

## 12. Transition from island to city and advanced life

The end of level 15 is not the end of the game. It is the first major campaign finale.

### Transition chapter A — From settlement to city
- Population and housing become explicit systems.
- The settlement becomes a town through connected roads, water, power, food and services.
- The player selects district priorities while the city planner handles automatic construction.
- Residents have jobs, skills, needs and visible daily routines.
- New districts open as the island map expands.

### Transition chapter B — Transport age
1. Carts and roads: connect farms, mines and workshops.
2. Boats and port: reach a nearby island and trade for scarce resources.
3. Steam locomotive: connect distant mines and factories.
4. Cars and trucks: require engines, fuel, roads and maintenance.
5. Aircraft: require refined materials, engine systems, control surfaces, navigation and an airport.
6. Air survey missions reveal terrain and resource deposits that cannot be seen from ground level.

Vehicles must not be cosmetic unlocks: they change movement, carrying capacity, travel time, region access and logistics throughput.

### Transition chapter C — Space exploration
- Build an observatory and tracking station.
- Launch weather/communication satellites.
- Develop propulsion, guidance, heat protection and life-support as separate research chains.
- Build the space center and launch vehicle in multiple functional stages.
- Run an orbital mission, return data to Earth, and use the findings to unlock new materials/communications.
- Space travel is a multi-chapter campaign, not a single button that skips the city/transport era.

### Return to Earth
The player returns to a changed world: new data enables better agriculture, climate forecasting, communications, medicine, materials and transport. The space arc should feed back into city development rather than replace it.

## 13. Rewards and progression

Rewards should be useful and varied:
- blueprints and building upgrades;
- new tools or vehicle components;
- permanent storage/production capacity;
- research points and discovery cards;
- new region access;
- residents with useful professions;
- city district expansion;
- new experiment chains;
- optional cosmetics and titles.

Use milestone rewards at:
- first building in each category;
- first operational production chain;
- first new region;
- first resident/profession;
- first power/water network;
- first vehicle;
- first aircraft;
- first orbital mission;
- city transition.

Avoid awarding only points or decorative items for major story milestones.

## 14. Implementation sequence on main

Do not change all 15 levels and the simulation in one giant commit. Implement in vertical slices that can be built and played.

### Sprint 1 — Fix the foundation
1. Add persistent settlement stockpile separate from active-level crafting inventory.
2. Add resource reservation and transaction helpers.
3. Migrate old saves safely without deleting existing progress.
4. Add a building effect registry and make the current five buildings have visible, testable effects.
5. Fix the build UI to show exact resource sources, reserved amounts and missing quantities.
6. Prevent building costs from consuming active mission crafting inputs.
7. Add tests for save migration, inventory separation, costs and effects.

**Acceptance:** Switching levels does not erase settlement stock. Building never steals a material reserved for the current craft. Every existing building changes at least one measurable stat or unlocks a real operation.

### Sprint 2 — Construction missions
1. Extend the mission schema with build/operate/discover/talk/explore steps.
2. Add mandatory building objectives to selected early chapters first (1, 2, 5, 7, 9, 15).
3. Add objective guidance and material source hints.
4. Make level completion wait for all mandatory objectives.
5. Add one-time construction rewards and skip duplicate builds if already owned.

**Acceptance:** A player cannot finish a chapter while its mandatory building objective is incomplete, and always knows what to build and where the materials are.

### Sprint 3 — Expand the building catalog
Add early settlement and village buildings first: shelter, hearth, water collector, storage, tool bench, drying rack, kiln, farm, canal, shaduf, granary, well, brick yard, workshop and mine camp.

**Acceptance:** Each building has a defined recipe, capacity/effect, unlock, upgrade path, visual state and save representation.

### Sprint 4 — Scientist and laboratory
1. Add experiment state to the save.
2. Add ingredient checks, consumption and outputs.
3. Add one-time discovery rewards and unlock graph.
4. Add scientist dialogue/quest state.
5. Make experiments required only when the story introduces them; other experiments remain optional.

**Acceptance:** An experiment changes inventory/research/unlocks and cannot be repeated for infinite rewards.

### Sprint 5 — Rewrite levels 1–15 as story chapters
- Add level 1 to the shared campaign data model.
- Add chapter intro/outro, character dialogue, mission objectives, construction requirement, reward and next-chapter hook.
- Keep current science phases where correct, and repair dependencies/material acquisition.
- Preserve legacy completion IDs and progress.

**Acceptance:** All 15 chapters can be played end-to-end, and each has a clear story reason, construction/world outcome and useful reward.

### Sprint 6 — City transition and transport
Add residents, jobs, districts, city planner, roads, carts, boats, rail, cars and aircraft progressively. Do not build the full population/traffic simulation before the first town prototype is stable.

### Sprint 7 — Space arc
Add observatory, satellite, launch systems, mission sequence, orbital research and return-to-Earth effects.

## 15. Quality gates

Every implementation PR must:
- target `main` as requested;
- be small enough to review;
- include TypeScript/build verification;
- include unit/integration tests for new state transitions;
- preserve existing save data and level IDs;
- avoid resource duplication or silent deletion;
- have clear UI feedback for blocked actions;
- show the building/experiment effect in the world or a measurable panel;
- be playable on mobile landscape.

**No feature is complete if it only appears in a menu.** A building must operate, an experiment must change state, an NPC must affect the story or progression, and a reward must grant a real capability.
