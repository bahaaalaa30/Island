import type { Landmark, WorldNode } from '../game/types';

/**
 * Renderer boundary between the existing, renderer-independent game data
 * and the 3D scene. Game rules remain in App/game systems; this module only
 * converts coordinates and presentation metadata.
 */
export type ScenePoint = { x: number; y: number; z: number };

export type SceneResourceNode = {
  id: string;
  kind: WorldNode['kind'];
  label: string;
  position: ScenePoint;
  item?: string;
  taken: boolean;
  active: boolean;
  interactable: boolean;
  source: WorldNode;
};

export type SceneLandmark = {
  id: string;
  name: string;
  kind: Landmark['kind'];
  position: ScenePoint;
  source: Landmark;
};

export type WorldTransform = {
  originX: number;
  originY: number;
  unitsPerPixel: number;
  groundHeight?: number;
};

const DEFAULT_GROUND = 0;

export function toScenePoint(
  x: number,
  y: number,
  transform: WorldTransform,
  height = DEFAULT_GROUND,
): ScenePoint {
  const scale = Number.isFinite(transform.unitsPerPixel) && transform.unitsPerPixel > 0
    ? transform.unitsPerPixel
    : 0.004;
  return {
    x: (x - transform.originX) * scale,
    y: height,
    z: (y - transform.originY) * scale,
  };
}

/**
 * Keeps every original node available to the game controller. The renderer
 * may hide inactive nodes, but it must never decide whether gathering succeeds.
 */
export function toSceneNodes(
  nodes: readonly WorldNode[],
  transform: WorldTransform,
  currentLevel: number,
  completedLevels: readonly number[],
): SceneResourceNode[] {
  const completed = new Set(completedLevels);
  return nodes.map((source) => {
    const active = source.lvl === undefined || source.lvl === 0
      || source.lvl === currentLevel || completed.has(source.lvl);
    return {
      id: source.id,
      kind: source.kind,
      label: source.label,
      position: toScenePoint(source.x, source.y, transform),
      ...(source.item ? { item: source.item } : {}),
      taken: Boolean(source.taken),
      active,
      interactable: active && !source.taken,
      source,
    };
  });
}

export function toSceneLandmarks(
  landmarks: readonly Landmark[],
  transform: WorldTransform,
): SceneLandmark[] {
  return landmarks.map((source) => ({
    id: source.id,
    name: source.name,
    kind: source.kind,
    position: toScenePoint(source.x, source.y, transform),
    source,
  }));
}
