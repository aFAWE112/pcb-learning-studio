import type { CompiledTsCircuitBoard } from './tscircuitEngine';

/**
 * Maps component reference prefixes & values to real JLCPCB / LCSC Basic/Extended Part Numbers
 * so exported BOM CSV files can be uploaded directly to JLCPCB SMT Assembly.
 */
function lookupLcscPart(name: string, ftype: string, footprint: string): { comment: string; lcsc: string } {
  const n = name.toUpperCase();
  if (n.startsWith('Q')) return { comment: 'SI2302DS / AO3400A N-MOSFET 20V 2.5A', lcsc: 'C20526' };
  if (n.startsWith('D')) return { comment: 'SS14 / 1N5819 Schottky Diode 40V 1A', lcsc: 'C2480' };
  if (n.includes('BULK')) return { comment: '470uF 10V Low-ESR Bulk Capacitor', lcsc: 'C134743' };
  if (n.includes('HF') || n.includes('ANA') || n.includes('LDO_IN')) {
    return { comment: '10uF 16V X5R MLCC', lcsc: 'C19702' };
  }
  if (n.startsWith('C')) return { comment: '100nF 16V X7R Decoupling MLCC', lcsc: 'C1525' };
  if (n.startsWith('RG')) return { comment: '22R 1% Gate Stopper Resistor', lcsc: 'C25092' };
  if (n.includes('CC')) return { comment: '5.1k 1% USB-C PD Pull-Down Resistor', lcsc: 'C25905' };
  if (n.includes('VB')) return { comment: '100k 1% VBAT Sense Divider Resistor', lcsc: 'C25741' };
  if (n.startsWith('R')) return { comment: '10k 1% Pull-Down Resistor', lcsc: 'C25804' };
  if (n.startsWith('FB')) return { comment: '600R@100MHz Ferrite Bead Filter', lcsc: 'C1002' };
  if (n.includes('MCU')) return { comment: 'ESP32-S2FN4R2 240MHz Wi-Fi MCU', lcsc: 'C701342' };
  if (n.includes('IMU')) return { comment: 'ICM-42688-P / MPU-6050 6-Axis IMU', lcsc: 'C2655145' };
  if (n.includes('LDO')) return { comment: 'ME6211C33M5G-N 3.3V 500mA LDO', lcsc: 'C82942' };
  if (n.includes('ESD')) return { comment: 'USBLC6-2SC6 USB 2.0 ESD TVS', lcsc: 'C7519' };
  if (n.includes('BATT')) return { comment: 'JST-PH 2.0mm 2-Pin Battery Header', lcsc: 'C131337' };
  if (n.startsWith('J')) return { comment: '2.54mm Pin Header Strip', lcsc: 'C124375' };
  return { comment: `${ftype || 'Component'} ${footprint || ''}`.trim(), lcsc: 'C25804' };
}

/**
 * Generates a JLCPCB-compliant SMT Assembly BOM (.csv) directly from compiled tscircuit Circuit JSON.
 */
export function generateJlcpcbBomCsv(board: CompiledTsCircuitBoard): string {
  const sourceComps = board.circuitJson.filter((e) => e.type === 'source_component');
  const pcbComps = board.circuitJson.filter((e) => e.type === 'pcb_component');

  // Group identical parts (Comment + Footprint + LCSC) as JLCPCB recommends
  const grouped = new Map<
    string,
    { comment: string; designators: string[]; footprint: string; lcsc: string }
  >();

  for (const sc of sourceComps) {
    const name: string = sc.name || 'U?';
    const pc = pcbComps.find((p) => p.source_component_id === sc.source_component_id);
    const footprint =
      sc.footprint_description ||
      (pc && pc.footprint_name) ||
      sc.ftype ||
      'SMD';
    const { comment, lcsc } = lookupLcscPart(name, sc.ftype || '', String(footprint));
    const key = `${comment}|${lcsc}`;
    if (!grouped.has(key)) {
      grouped.set(key, { comment, designators: [], footprint: String(footprint), lcsc });
    }
    grouped.get(key)!.designators.push(name);
  }

  const lines = ['Comment,Designator,Footprint,LCSC Part #'];
  grouped.forEach((g) => {
    lines.push(
      `"${g.comment}","${g.designators.join(', ')}","${g.footprint}","${g.lcsc}"`
    );
  });

  return lines.join('\r\n') + '\r\n';
}

/**
 * Generates a JLCPCB-compliant Pick & Place CPL (.csv) using exact X/Y/Rotation coordinates
 * extracted from the real compiled tscircuit pcb_component objects!
 */
export function generateJlcpcbCplCsv(board: CompiledTsCircuitBoard): string {
  const sourceById = new Map<string, any>();
  board.circuitJson
    .filter((e) => e.type === 'source_component')
    .forEach((sc) => sourceById.set(sc.source_component_id, sc));

  const pcbComps = board.circuitJson.filter((e) => e.type === 'pcb_component');
  const lines = ['Designator,Mid X,Mid Y,Layer,Rotation'];

  for (const pc of pcbComps) {
    const sc = sourceById.get(pc.source_component_id);
    const designator = sc?.name || pc.pcb_component_id || 'U?';
    const cx = typeof pc.center?.x === 'number' ? pc.center.x : 0;
    const cy = typeof pc.center?.y === 'number' ? pc.center.y : 0;
    const layer = pc.layer === 'bottom' ? 'Bottom' : 'Top';
    const rot = typeof pc.rotation === 'number' ? pc.rotation : 0;
    lines.push(`${designator},${cx.toFixed(3)}mm,${cy.toFixed(3)}mm,${layer},${rot.toFixed(1)}`);
  }

  return lines.join('\r\n') + '\r\n';
}

export function triggerTextDownload(filename: string, content: string, mime = 'text/csv;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
