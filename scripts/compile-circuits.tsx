import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { Circuit } from '@tscircuit/core';
import {
  convertCircuitJsonToPcbSvg,
  convertCircuitJsonToSchematicSvg,
  convertCircuitJsonToAssemblySvg,
} from 'circuit-to-svg';
import { Lv1BeginnerBoard, LV1_TSX_SOURCE } from '../src/circuits/Lv1BeginnerBoard';
import { Lv2IntermediateSmdBoard, LV2_TSX_SOURCE } from '../src/circuits/Lv2IntermediateSmdBoard';
import { Lv3AdvancedIntegratedFC, LV3_TSX_SOURCE } from '../src/circuits/Lv3AdvancedIntegratedFC';
import { Lv4Senior4LayerAIO, LV4_TSX_SOURCE } from '../src/circuits/Lv4Senior4LayerAIO';

const BOARDS = [
  { level: 1 as const, Component: Lv1BeginnerBoard, tsxSource: LV1_TSX_SOURCE },
  { level: 2 as const, Component: Lv2IntermediateSmdBoard, tsxSource: LV2_TSX_SOURCE },
  { level: 3 as const, Component: Lv3AdvancedIntegratedFC, tsxSource: LV3_TSX_SOURCE },
  { level: 4 as const, Component: Lv4Senior4LayerAIO, tsxSource: LV4_TSX_SOURCE },
];

async function main() {
  const compiled: Record<number, any> = {};

  for (const b of BOARDS) {
    console.log(`[tscircuit] Compiling Lv.${b.level} TSX board...`);
    const circuit = new Circuit();
    circuit.add(React.createElement(b.Component));
    await circuit.renderUntilSettled();

    const circuitJson: any[] = circuit.getCircuitJson() as any[];
    const pcbSvg = convertCircuitJsonToPcbSvg(circuitJson, { width: 480, height: 480 });
    const schematicSvg = convertCircuitJsonToSchematicSvg(circuitJson, { width: 480, height: 480 });
    const assemblySvg = convertCircuitJsonToAssemblySvg(circuitJson, { width: 480, height: 480 });

    const stats = {
      components: circuitJson.filter((e) => e.type === 'source_component').length,
      traces: circuitJson.filter((e) => e.type === 'pcb_trace').length,
      pads: circuitJson.filter((e) => e.type === 'pcb_smtpad' || e.type === 'pcb_plated_hole').length,
      vias: circuitJson.filter((e) => e.type === 'pcb_via').length,
      errors: circuitJson.filter((e) => typeof e.type === 'string' && e.type.includes('error')).length,
    };

    console.log(
      `[tscircuit] Lv.${b.level} OK -> ${stats.components} parts, ${stats.traces} traces, ${stats.pads} pads, ${stats.vias} vias`
    );

    compiled[b.level] = {
      level: b.level,
      circuitJson,
      pcbSvg,
      schematicSvg,
      assemblySvg,
      tsxSource: b.tsxSource,
      stats,
    };
  }

  const outPath = path.resolve('src/circuits/compiledBoards.json');
  fs.writeFileSync(outPath, JSON.stringify(compiled), 'utf-8');
  console.log(`[tscircuit] Wrote compiled Circuit JSON & SVGs -> ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
