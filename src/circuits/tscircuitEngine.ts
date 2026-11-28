export type PCBLevelNumber = 1 | 2 | 3 | 4;

export interface CompiledTsCircuitBoard {
  level: PCBLevelNumber;
  circuitJson: any[];
  pcbSvg: string;
  schematicSvg: string;
  assemblySvg: string;
  tsxSource: string;
  stats: {
    components: number;
    traces: number;
    pads: number;
    vias: number;
    errors: number;
  };
}

let cachedBoardsMap: Record<string, CompiledTsCircuitBoard> | null = null;

/**
 * Lazy-loads the pre-compiled tscircuit boards JSON chunk on demand so initial Web CAD boot is instant!
 */
export async function compileTsCircuitLevel(
  level: PCBLevelNumber
): Promise<CompiledTsCircuitBoard> {
  if (!cachedBoardsMap) {
    const mod = await import('./compiledBoards.json');
    cachedBoardsMap = (mod.default || mod) as unknown as Record<string, CompiledTsCircuitBoard>;
  }
  return cachedBoardsMap[String(level)] || cachedBoardsMap['1'];
}
