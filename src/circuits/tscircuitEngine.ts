import compiledBoardsData from './compiledBoards.json';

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

const BOARDS_MAP = compiledBoardsData as unknown as Record<string, CompiledTsCircuitBoard>;

/**
 * Returns the authentic pre-compiled tscircuit (@tscircuit/core + circuit-to-svg)
 * Circuit JSON, Schematic SVG, PCB Layout SVG, Assembly SVG, and TSX source
 * compiled directly from src/circuits/Lv1..Lv4.tsx via `npm run compile:circuits`.
 */
export async function compileTsCircuitLevel(
  level: PCBLevelNumber
): Promise<CompiledTsCircuitBoard> {
  return BOARDS_MAP[String(level)] || BOARDS_MAP['1'];
}
