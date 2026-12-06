/* أنواع بيانات اللعبة المشتركة بين الملفات */

export type NodeKind =
    | 'flint'
    | 'pyrite'
    | 'limestone'
    | 'clay'
    | 'pebble'
    | 'grass-dry'
    | 'grass-wet'
    | 'herb'
    | 'leaves-dry'
    | 'leaves-wet'
    | 'wood'
    | 'water'
    | 'core'
    | 'fire'
    | 'climb'
    | 'farm'
    | 'cavemouth'
    | 'orevein'
    | 'gen';

export type WorldNode = {
    id: string;
    kind: NodeKind;
    x: number;
    y: number;
    label: string;
    good: boolean;
    note: string;
    taken?: boolean;
    lvl?: number;
    /* عشبة أو مورد بيرجع لوحده */
    respawn?: boolean;
    item?: string;
    gen?: { color: string; shape: string };
};


export type LandmarkKind = 'spring' | 'bigtree' | 'cave' | 'wreck' | 'reeds' | 'ore';

export type Landmark = {
    id: string;
    name: string;
    x: number;
    y: number;
    kind: LandmarkKind;
    note: string;
};
