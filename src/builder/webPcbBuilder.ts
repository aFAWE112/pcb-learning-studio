/**
 * Interactive Web PCB CAD Editor Engine (TypeScript)
 * --------------------------------------------------
 * Lets users build custom PCBs directly in the browser:
 * - Place, move, rotate (90°), edit & delete real SMD/THT electronic components
 * - Multi-layer copper routing (F.Cu Top Red / B.Cu Bottom Blue) with 45° chamfer snapping
 * - Place Vias, toggle Bottom Solid GND Pour, zoom/pan viewport, undo stack
 * - Live real-time DRC checks + Live tscircuit (.tsx) code generation
 * - 1-click export of custom board to KiCad (.kicad_pcb), JLCPCB BOM (.csv), JLCPCB CPL (.csv), and .tsx
 */

export type BuilderTool = 'select' | 'route' | 'via' | 'delete';
export type CopperLayer = 'F.Cu' | 'B.Cu';

export interface PadDef {
  num: string;
  name: string;
  dx: number; // mm relative to component center
  dy: number;
  w: number;  // mm
  h: number;
  tht?: boolean;
}

export interface ComponentTemplate {
  type: string;
  category: 'IC' | 'Power' | 'Passive' | 'Connector';
  label: string;
  prefix: string;
  defaultValue: string;
  footprint: string;
  tscTag: 'chip' | 'mosfet' | 'diode' | 'resistor' | 'capacitor' | 'pinheader' | 'led';
  lcsc: string;
  bodyW: number; // mm
  bodyH: number; // mm
  color: string;
  pads: PadDef[];
}

export interface PlacedComponent {
  id: string;
  ref: string;
  type: string;
  value: string;
  footprint: string;
  x: number;        // mm from board center
  y: number;        // mm from board center
  rotation: number; // 0 | 90 | 180 | 270
}

export interface PlacedTrace {
  id: string;
  layer: CopperLayer;
  widthMm: number;
  net: string;
  points: Array<{ x: number; y: number }>;
}

export interface PlacedVia {
  id: string;
  x: number;
  y: number;
  drillMm: number;
  outerMm: number;
  net: string;
}

export interface BuilderDRCReport {
  score: number;
  errors: Array<{ level: 'error' | 'warn' | 'ok'; text: string }>;
  stats: { comps: number; traces: number; vias: number; pads: number };
}

export const COMPONENT_LIBRARY: ComponentTemplate[] = [
  {
    type: 'esp32',
    category: 'IC',
    label: 'ESP32-S2 MCU',
    prefix: 'U',
    defaultValue: 'ESP32-S2',
    footprint: 'soic16',
    tscTag: 'chip',
    lcsc: 'C701342',
    bodyW: 7.5,
    bodyH: 10.2,
    color: '#1e293b',
    pads: [
      { num: '1', name: '3V3', dx: -4.4, dy: -3.81, w: 1.4, h: 0.7 },
      { num: '2', name: 'GND', dx: -4.4, dy: -2.54, w: 1.4, h: 0.7 },
      { num: '3', name: 'PWM1', dx: -4.4, dy: -1.27, w: 1.4, h: 0.7 },
      { num: '4', name: 'PWM2', dx: -4.4, dy: 0, w: 1.4, h: 0.7 },
      { num: '5', name: 'PWM3', dx: -4.4, dy: 1.27, w: 1.4, h: 0.7 },
      { num: '6', name: 'PWM4', dx: -4.4, dy: 2.54, w: 1.4, h: 0.7 },
      { num: '7', name: 'SDA', dx: -4.4, dy: 3.81, w: 1.4, h: 0.7 },
      { num: '8', name: 'SCL', dx: 4.4, dy: 3.81, w: 1.4, h: 0.7 },
      { num: '9', name: 'ADC', dx: 4.4, dy: 2.54, w: 1.4, h: 0.7 },
      { num: '10', name: 'D+', dx: 4.4, dy: 1.27, w: 1.4, h: 0.7 },
      { num: '11', name: 'D-', dx: 4.4, dy: 0, w: 1.4, h: 0.7 },
      { num: '12', name: 'LED', dx: 4.4, dy: -1.27, w: 1.4, h: 0.7 },
      { num: '13', name: 'EN', dx: 4.4, dy: -2.54, w: 1.4, h: 0.7 },
      { num: '14', name: 'IO0', dx: 4.4, dy: -3.81, w: 1.4, h: 0.7 },
    ],
  },
  {
    type: 'imu',
    category: 'IC',
    label: 'IMU 6-Axis (QFN)',
    prefix: 'U',
    defaultValue: 'MPU6050',
    footprint: 'soic8',
    tscTag: 'chip',
    lcsc: 'C2655145',
    bodyW: 5.0,
    bodyH: 5.0,
    color: '#0f172a',
    pads: [
      { num: '1', name: 'VDD', dx: -3.0, dy: -1.6, w: 1.2, h: 0.65 },
      { num: '2', name: 'GND', dx: -3.0, dy: -0.5, w: 1.2, h: 0.65 },
      { num: '3', name: 'SDA', dx: -3.0, dy: 0.6, w: 1.2, h: 0.65 },
      { num: '4', name: 'SCL', dx: -3.0, dy: 1.7, w: 1.2, h: 0.65 },
      { num: '5', name: 'INT', dx: 3.0, dy: 1.7, w: 1.2, h: 0.65 },
      { num: '6', name: 'AD0', dx: 3.0, dy: 0.6, w: 1.2, h: 0.65 },
      { num: '7', name: 'NC', dx: 3.0, dy: -0.5, w: 1.2, h: 0.65 },
      { num: '8', name: 'NC', dx: 3.0, dy: -1.6, w: 1.2, h: 0.65 },
    ],
  },
  {
    type: 'ldo',
    category: 'Power',
    label: '3.3V LDO (SOT-23-5)',
    prefix: 'U',
    defaultValue: 'ME6211-3.3V',
    footprint: 'sot23_5',
    tscTag: 'chip',
    lcsc: 'C82942',
    bodyW: 3.0,
    bodyH: 2.0,
    color: '#1e1b4b',
    pads: [
      { num: '1', name: 'VIN', dx: -1.0, dy: 1.4, w: 0.7, h: 1.0 },
      { num: '2', name: 'GND', dx: 0, dy: 1.4, w: 0.7, h: 1.0 },
      { num: '3', name: 'EN', dx: 1.0, dy: 1.4, w: 0.7, h: 1.0 },
      { num: '4', name: 'NC', dx: 1.0, dy: -1.4, w: 0.7, h: 1.0 },
      { num: '5', name: 'VOUT', dx: -1.0, dy: -1.4, w: 0.7, h: 1.0 },
    ],
  },
  {
    type: 'mosfet',
    category: 'Power',
    label: 'N-MOSFET (SI2302)',
    prefix: 'Q',
    defaultValue: 'SI2302',
    footprint: 'sot23',
    tscTag: 'mosfet',
    lcsc: 'C20526',
    bodyW: 3.0,
    bodyH: 1.6,
    color: '#18181b',
    pads: [
      { num: '1', name: 'G', dx: -0.95, dy: 1.15, w: 0.8, h: 1.0 },
      { num: '2', name: 'S', dx: 0.95, dy: 1.15, w: 0.8, h: 1.0 },
      { num: '3', name: 'D', dx: 0, dy: -1.15, w: 0.9, h: 1.0 },
    ],
  },
  {
    type: 'diode',
    category: 'Power',
    label: 'Schottky Diode (SS14)',
    prefix: 'D',
    defaultValue: 'SS14',
    footprint: 'sod123',
    tscTag: 'diode',
    lcsc: 'C2480',
    bodyW: 3.6,
    bodyH: 1.8,
    color: '#111827',
    pads: [
      { num: '1', name: 'A', dx: -1.9, dy: 0, w: 1.1, h: 1.3 },
      { num: '2', name: 'K', dx: 1.9, dy: 0, w: 1.1, h: 1.3 },
    ],
  },
  {
    type: 'resistor',
    category: 'Passive',
    label: 'Resistor (0805)',
    prefix: 'R',
    defaultValue: '10k',
    footprint: '0805',
    tscTag: 'resistor',
    lcsc: 'C25804',
    bodyW: 2.2,
    bodyH: 1.3,
    color: '#0f172a',
    pads: [
      { num: '1', name: '1', dx: -1.05, dy: 0, w: 0.9, h: 1.3 },
      { num: '2', name: '2', dx: 1.05, dy: 0, w: 0.9, h: 1.3 },
    ],
  },
  {
    type: 'capacitor',
    category: 'Passive',
    label: 'MLCC Cap (0805)',
    prefix: 'C',
    defaultValue: '100nF',
    footprint: '0805',
    tscTag: 'capacitor',
    lcsc: 'C1525',
    bodyW: 2.2,
    bodyH: 1.3,
    color: '#92400e',
    pads: [
      { num: '1', name: '+', dx: -1.05, dy: 0, w: 0.9, h: 1.3 },
      { num: '2', name: '-', dx: 1.05, dy: 0, w: 0.9, h: 1.3 },
    ],
  },
  {
    type: 'led',
    category: 'Passive',
    label: 'Status LED (0805)',
    prefix: 'LED',
    defaultValue: 'GREEN',
    footprint: '0805',
    tscTag: 'led',
    lcsc: 'C2297',
    bodyW: 2.2,
    bodyH: 1.3,
    color: '#15803d',
    pads: [
      { num: '1', name: 'A', dx: -1.05, dy: 0, w: 0.9, h: 1.3 },
      { num: '2', name: 'K', dx: 1.05, dy: 0, w: 0.9, h: 1.3 },
    ],
  },
  {
    type: 'batt',
    category: 'Connector',
    label: 'PH2.0 Battery (2P)',
    prefix: 'J',
    defaultValue: 'PH2.0-2P',
    footprint: 'pinrow2',
    tscTag: 'pinheader',
    lcsc: 'C131337',
    bodyW: 6.2,
    bodyH: 4.2,
    color: '#e2e8f0',
    pads: [
      { num: '1', name: 'VBAT', dx: -1.0, dy: 0, w: 1.5, h: 1.5, tht: true },
      { num: '2', name: 'GND', dx: 1.0, dy: 0, w: 1.5, h: 1.5, tht: true },
    ],
  },
  {
    type: 'header4',
    category: 'Connector',
    label: 'Pin Header (4P)',
    prefix: 'J',
    defaultValue: 'HDR-4P',
    footprint: 'pinrow4',
    tscTag: 'pinheader',
    lcsc: 'C124375',
    bodyW: 10.4,
    bodyH: 2.6,
    color: '#1e293b',
    pads: [
      { num: '1', name: 'P1', dx: -3.81, dy: 0, w: 1.6, h: 1.6, tht: true },
      { num: '2', name: 'P2', dx: -1.27, dy: 0, w: 1.6, h: 1.6, tht: true },
      { num: '3', name: 'P3', dx: 1.27, dy: 0, w: 1.6, h: 1.6, tht: true },
      { num: '4', name: 'P4', dx: 3.81, dy: 0, w: 1.6, h: 1.6, tht: true },
    ],
  },
  {
    type: 'usbc',
    category: 'Connector',
    label: 'USB-C Receptacle',
    prefix: 'J',
    defaultValue: 'USB-C',
    footprint: 'soic8',
    tscTag: 'chip',
    lcsc: 'C165948',
    bodyW: 8.9,
    bodyH: 6.6,
    color: '#94a3b8',
    pads: [
      { num: '1', name: 'VBUS', dx: -2.8, dy: -3.5, w: 0.9, h: 1.2 },
      { num: '2', name: 'D-', dx: -1.0, dy: -3.5, w: 0.7, h: 1.2 },
      { num: '3', name: 'D+', dx: 0.4, dy: -3.5, w: 0.7, h: 1.2 },
      { num: '4', name: 'CC1', dx: 1.6, dy: -3.5, w: 0.7, h: 1.2 },
      { num: '5', name: 'GND', dx: 2.9, dy: -3.5, w: 0.9, h: 1.2 },
    ],
  },
];

export const MASK_THEMES: Record<string, { board: string; pour: string; border: string }> = {
  matteBlack: { board: '#11151e', pour: 'rgba(56, 189, 248, 0.13)', border: '#334155' },
  green: { board: '#0d4728', pour: 'rgba(34, 197, 94, 0.18)', border: '#16a34a' },
  purple: { board: '#2d1448', pour: 'rgba(168, 85, 247, 0.17)', border: '#9333ea' },
  blue: { board: '#0c2e68', pour: 'rgba(59, 130, 246, 0.18)', border: '#2563eb' },
  red: { board: '#5f1313', pour: 'rgba(239, 68, 68, 0.16)', border: '#dc2626' },
};

export interface ComponentGuideDoc {
  roleTh: string;
  specsTh: string;
  pinGuideTh: string[];
  seniorTipTh: string;
  pitfallTh: string;
}

export const COMPONENT_DOCS: Record<string, ComponentGuideDoc> = {
  esp32: {
    roleTh: 'ไมโครคอนโทรลเลอร์หลัก (สมองกล 240MHz + Wi-Fi 2.4GHz) ทำหน้าที่อ่านค่ามุมเอียงจาก IMU คำนวณลูป PID และส่งสัญญาณพัลส์ PWM 20kHz ไปขับ MOSFET ทั้ง 4 ช่อง',
    specsTh: 'แรงดันทำงาน 3.0V–3.6V (ห้ามจ่ายไฟแบต 3.7V–4.2V เข้าขา 3V3 โดยตรง!) • กระแสพีคตอนส่ง Wi-Fi ~350mA',
    pinGuideTh: [
      'Pin 1 (3V3): รับไฟเลี้ยง +3.3V สะอาดจาก LDO (ต้องวาง C 100nF ชิดขานี้ที่สุด)',
      'Pin 2 (GND): กราวด์หลัก ต่อลงแผ่น Solid GND Plane ทันที',
      'Pin 3–6 (PWM1–4): ส่งสัญญาณ PWM ไปขา Gate ของ MOSFET (ผ่าน R 22Ω)',
      'Pin 7–8 (SDA/SCL): บัส I2C 400kHz เชื่อมกับเซนเซอร์ IMU (ต้องมี R Pull-up 4.7kΩ)',
      'Pin 10–11 (D+/D-): สายข้อมูล USB คู่ขนาน 90Ω Differential Pair',
    ],
    seniorTipTh: 'วางคาปาซิเตอร์ 100nF + 10µF ห่างจากขา 3V3 ไม่เกิน 1.5 mm และห้ามเททองแดงทุกเลเยอร์ใต้บริเวณเสาอากาศ Wi-Fi 2.4GHz เด็ดขาด',
    pitfallTh: 'ลืมใส่ R Pull-up 10kΩ ที่ขา EN ทำให้ชิปไม่ยอมบูต หรือเดินเส้นไฟ 3V3 ยาวอ้อมบอร์ดจนไฟตกตอนเปิด Wi-Fi',
  },
  imu: {
    roleTh: 'เซนเซอร์วัดความเร่งและอัตราการหมุน 6 แกน (3-Axis Gyro + 3-Axis Accelerometer) หัวใจของการรักษาสมดุลโดรนและหุ่นยนต์',
    specsTh: 'ไฟเลี้ยง VDD 3.3V • สื่อสารผ่าน I2C (SDA/SCL) ความเร็ว 400kHz (หรือ SPI ในรุ่น ICM-42688-P)',
    pinGuideTh: [
      'Pin 1 (VDD): รับไฟเลี้ยง +3.3V ที่กรองสัญญาณรบกวนแล้ว (วาง C 100nF ประชิดขา)',
      'Pin 2 (GND): ต่อลงเกาะกราวด์เงียบ (Quiet AGND) ไม่ปนกับกระแสมอเตอร์',
      'Pin 3–4 (SDA/SCL): ต่อเข้าขา SDA/SCL ของ MCU ให้สั้นและตรงที่สุด',
      'Pin 6 (AD0): ต่อลง GND เพื่อกำหนด I2C Address เป็น 0x68 (มาตรฐาน)',
    ],
    seniorTipTh: 'ต้องวางไว้ใกล้จุดศูนย์ถ่วงกลางแผ่น PCB (0,0) ให้มากที่สุด และห้ามลากเส้นไฟมอเตอร์หรือวาง MOSFET ร้อนๆ ชิดตัวชิป IMU',
    pitfallTh: 'ปล่อยให้กระแสไหลกลับ (Return Current) ของมอเตอร์วิ่งผ่านใต้ท้องชิป IMU ทำให้ค่า Gyro สั่นกวนจนจูน PID ไม่นิ่ง',
  },
  ldo: {
    roleTh: 'ไอซีแปลงแรงดันไฟตรงแบบสัญญาณรบกวนต่ำ (Low-Dropout Linear Regulator) แปลงไฟแบต 3.7V–5V ลงเป็นไฟ +3.3V นิ่งเรียบสำหรับเลี้ยง MCU และเซนเซอร์',
    specsTh: 'Input สูงสุด 6.0V • Output +3.3V จ่ายกระแสสูงสุด 500mA • Dropout ต่ำเพียง ~120mV',
    pinGuideTh: [
      'Pin 1 (VIN): รับไฟเข้าจากแบตเตอรี่ (+VBAT) หรือ VBUS 5V (ใส่ C 1µF–10µF ชิดขานี้)',
      'Pin 2 (GND): กราวด์อ้างอิงและช่วยระบายความร้อนลงแผ่นทองแดง',
      'Pin 3 (EN): ขาเปิดทำงาน ต่อพ่วงเข้ากับขา VIN ได้เลยเพื่อให้เปิดตลอดเวลา',
      'Pin 5 (VOUT): จ่ายไฟออก +3.3V สะอาด (ต้องใส่ C เซรามิก 1µF–10µF ชิดขาออกเสมอเพื่อกันออสซิลเลต)',
    ],
    seniorTipTh: 'วาง C ฝั่งขาเข้า (VIN) และขาออก (VOUT) ชิดตัวถัง SOT-23-5 ให้มากที่สุด และขยายลายทองแดงขา GND ให้ใหญ่เพื่อช่วยระบายความร้อน',
    pitfallTh: 'ไม่ใส่ Capacitor ที่ขา VOUT ทำให้วงจรควบคุมภายใน LDO เกิดอาการแกว่ง (Oscillation) แรงดันไม่นิ่ง!',
  },
  mosfet: {
    roleTh: 'สวิตช์อิเล็กทรอนิกส์กำลังสูง (N-Channel Logic-Level MOSFET) รับคำสั่ง PWM กระแสต่ำจาก MCU เพื่อเปิด-ปิดกระแสสูง 2.5A ให้มอเตอร์โดยไม่เกิดความร้อนสะสม',
    specsTh: 'ทนแรงดัน Vds สูงสุด 20V • กระแสต่อเนื่อง 2.5A–4A • ความต้านทานขณะเปิด Rds(on) ต่ำเพียง ~45 mΩ ที่ Vgs 3.3V',
    pinGuideTh: [
      'Pin 1 (G - Gate): รับสัญญาณ PWM จาก MCU + ต่อ R 10kΩ Pull-down ลง GND',
      'Pin 2 (S - Source): ต่อลงแผ่นกราวด์หลัก (PGND) ด้วยลายทองแดงกว้าง ≥ 1.2mm หรือหลาย Via',
      'Pin 3 (D - Drain): ต่อเข้าขั้วลบมอเตอร์ และต่อเข้าขา Anode ของไดโอด Flyback (SS14)',
    ],
    seniorTipTh: 'วาง MOSFET + ไดโอด Schottky + C เซรามิก 10µF ให้ชิดกันที่สุดที่มุมบอร์ด เพื่อบีบพื้นที่วงรอบสวิตชิ่ง (Hot Loop Area) ลดคลื่น EMI กวนเซนเซอร์',
    pitfallTh: 'ลืมต่อ R 10kΩ Pull-down ที่ขา Gate ทำให้มอเตอร์หมุนพุ่งเองตอนเสียบแบต หรือลากเส้นขา Source เล็กเกินไปจนร้อนไหม้',
  },
  diode: {
    roleTh: 'ไดโอดชอตกีความเร็วสูง (Flyback / Freewheeling Diode) ทำหน้าที่ดูดซับและวนกระแสย้อนกลับ (Back-EMF) จากขดลวดมอเตอร์ตอน MOSFET ตัดไฟ PWM 20kHz',
    specsTh: 'ทนแรงดันย้อนกลับ 40V • กระแส 1A • แรงดันตกคร่อมต่ำเพียง ~0.35V (เปิดรับกระแสไวระดับนาโนวินาที)',
    pinGuideTh: [
      'Pin 1 (A - Anode): ต่อเข้าจุดสวิตชิ่งขา Drain ของ MOSFET (และขั้วลบมอเตอร์)',
      'Pin 2 (K - Cathode มีแถบขีดสีขาว): ต้องหันไปต่อเข้าไฟบวกแบตเตอรี่ (+VBAT) เสมอ!',
    ],
    seniorTipTh: 'วางประชิดขา Drain ของ MOSFET ให้ระยะทางสั้นที่สุด (< 3 mm) เพื่อให้กระแสเหนี่ยวนำถูกระบายทันทีโดยไม่แพร่คลื่นรบกวน',
    pitfallTh: 'หันแถบสีขาว (Cathode) ผิดด้านไปลง GND หรือต่อกลับขั้ว — ทันทีที่สั่งเปิด MOSFET กระแสแบตจะช็อตผ่านไดโอดจนไหม้ทันที!',
  },
  resistor: {
    roleTh: 'ตัวต้านทาน SMD จำกัดกระแส กำหนดระดับแรงดันอ้างอิง (Pull-up / Pull-down) ลดการสั่นสะท้อนสัญญาณ (Gate Stopper) หรือแบ่งแรงดันวัดแบตเตอรี่',
    specsTh: 'แพ็กเกจ 0805 (2.0×1.25mm) กำลังไฟ 1/8W (0.125W) • บัดกรีด้วยมือได้ง่ายและตรวจเช็กด้วยสายตาสะดวก',
    pinGuideTh: [
      'Pin 1 & Pin 2: ไม่มีขั้ว (สามารถวางหมุนสลับด้าน 0° หรือ 180° ได้อิสระเพื่อให้ลากลายทองแดงไม่ไขว้ทับกัน)',
    ],
    seniorTipTh: 'หากใช้เป็น Gate Stopper (22Ω) ให้วางชิดขา Gate ของ MOSFET, หากเป็น Pull-down (10kΩ) วางใกล้ขา Gate, และหากเป็น USB-C CC (5.1kΩ) ต้องแยกตัวละเส้นสำหรับ CC1 และ CC2',
    pitfallTh: 'ใช้ตัวต้านทานตัวเดียวรวบขา CC1+CC2 ของพอร์ต USB-C เข้าด้วยกัน ทำให้เสียบสาย USB-C บางเส้นแล้วไฟไม่จ่าย',
  },
  capacitor: {
    roleTh: 'ตัวเก็บประจุเซรามิกหลายชั้น (MLCC) หรือ Bulk Capacitor ทำหน้าที่เป็นถังสำรองประจุความเร็วสูง กรองไฟกระเพื่อม (Ripple) และจ่ายกระแสฉับพลันให้ชิปไม่วูบรีเซ็ต',
    specsTh: '100nF (X7R) กรองความถี่สูงระดับ 10–100MHz • 10µF–470µF สำรองพลังงานความถี่ต่ำกันไฟแบตตกวูบ',
    pinGuideTh: [
      'Pin 1 (+): ต่อเข้ารางไฟเลี้ยง (เช่น +3.3V หรือ +VBAT) — สำหรับ MLCC เซรามิกไม่มีขั้ว แต่ Electrolytic 470µF ต้องเช็กขั้วบวก/ลบให้ถูก!',
      'Pin 2 (-): ต่อลงกราวด์ (GND) ด้วยรู Via ที่สั้นและชิดแผ่น Pad ที่สุด',
    ],
    seniorTipTh: 'กฎเหล็ก Decoupling: ต้องวาง C 100nF ห่างจากขา VDD ของชิปไม่เกิน 1.5 mm และลากเส้นไฟเข้าที่ขา C ก่อนแล้วจึงต่อไปเข้าขาชิปเสมอ!',
    pitfallTh: 'วาง C 100nF ไว้มุมบอร์ดห่างจากชิปเป็นเซนติเมตร ทำให้ความเหนี่ยวนำแฝงของลายทองแดงบล็อกการทำงานความถี่สูงจน C ไร้ประโยชน์',
  },
  led: {
    roleTh: 'ไดโอดเปล่งแสงแสดงสถานะการทำงาน (Power Good, Wi-Fi Connected, หรือสถานะ Armed/Disarmed ของระบบควบคุม)',
    specsTh: 'แรงดันตกคร่อม Vf ~2.0V–3.0V (สีเขียว/ฟ้า) • กระแสเหมาะสม 3mA–10mA (ต้องต่ออนุกรมกับตัวต้านทาน 220Ω–1kΩ เสมอ!)',
    pinGuideTh: [
      'Pin 1 (A - Anode ขั้วบวก): รับไฟจากขา GPIO หรือ +3.3V ผ่านตัวต้านทานจำกัดกระแส',
      'Pin 2 (K - Cathode ขั้วลบ มักมีจุดแต้มสีเขียวใต้ท้อง): ต่อลง GND',
    ],
    seniorTipTh: 'ใช้ค่า R 1kΩ แทน 220Ω สำหรับไฟสถานะบนบอร์ดยุคใหม่ เพราะ LED SMD สว่างมากอยู่แล้วและช่วยประหยัดพลังงานแบตเตอรี่ได้ถึง 4 เท่า',
    pitfallTh: 'ต่อ LED คร่อมไฟ 3.3V หรือ GPIO โดยไม่มีตัวต้านทานอนุกรม ทำให้กระแสไหลเกินพิกัดจนหลอดขาดหรือขา GPIO พัง',
  },
  batt: {
    roleTh: 'ขั้วต่อแบตเตอรี่มาตรฐาน JST-PH 2.0mm สำหรับรับพลังงานหลักจากแบตเตอรี่ LiPo 1S (3.7V–4.2V) จ่ายกระแสสูงให้ทั้งระบบ',
    specsTh: 'ระยะห่างขา Pitch 2.0mm • รองรับกระแสต่อเนื่องสูงสุด ~4A–6A (พีคสั้นๆ 8A)',
    pinGuideTh: [
      'Pin 1 (VBAT +): ขั้วบวกแบตเตอรี่ ต้องลากด้วยลายทองแดงกว้างพิเศษ ≥ 2.0–2.5 mm!',
      'Pin 2 (GND -): ขั้วลบแบตเตอรี่ ต่อเข้าแผ่น Solid Ground Plane โดยตรง',
    ],
    seniorTipTh: 'วางที่ขอบด้านหลังของบอร์ด หันช่องเสียบออกด้านนอกเพื่อเสียบ/ถอดสายแบตง่าย และวาง Bulk Cap 470µF ดักไว้ใกล้ขั้วนี้ทันที',
    pitfallTh: 'ไม่เขียนสกรีนเครื่องหมาย + และ − ตัวใหญ่ๆ บนแผ่น PCB หรือเช็กขั้วสายแบตสลับด้าน (แบตจีนบางยี่ห้อสลับสายแดง/ดำในหัว PH2.0!)',
  },
  header4: {
    roleTh: 'ก้านต่อสายอเนกประสงค์ 4 พิน (ระยะมาตรฐาน 2.54mm / 0.1 นิ้ว) สำหรับต่อโมดูลเสริม พอร์ตดีบัก UART, I2C เสริม หรือเซนเซอร์วัดระยะทาง',
    specsTh: 'รูเจาะชุบทองแดง Through-Hole Ø 1.0mm แข็งแรงทนแรงดึงสายไฟ ไม่หลุดลอกง่ายเหมือนแผ่นแปะ SMD',
    pinGuideTh: [
      'Pin 1–4 (P1–P4): กำหนดลำดับมาตรฐานแนะนำเป็น VCC, GND, SCL/TX, SDA/RX เพื่อลดโอกาสเสียบสายสลับทำโมดูลไหม้',
    ],
    seniorTipTh: 'วางเรียงชิดขอบบอร์ดและใส่กรอบสกรีนชื่อสัญญาณทุกขา (เช่น 3V3 / GND / SDA / SCL) ให้ชัดเจนสำหรับเวลาจิ้มวัดด้วย Logic Analyzer',
    pitfallTh: 'วางขาไฟเลี้ยง VCC กับ GND สลับลำดับมั่วโดยไม่มีตัวอักษรสกรีนกำกับ ทำให้ตอนเสียบใช้งานจริงเผลอเสียบกลับหัว',
  },
  usbc: {
    roleTh: 'พอร์ตเชื่อมต่อ USB Type-C สำหรับจ่ายไฟ 5V ชาร์จ/ทดสอบวงจร และรับ-ส่งข้อมูลความเร็วสูงเพื่ออัปโหลดเฟิร์มแวร์เข้าสู่ชิป MCU',
    specsTh: 'VBUS 5V • สายสัญญาณคู่ขนาน D+/D- (USB 2.0 480Mbps / Full-Speed 12Mbps)',
    pinGuideTh: [
      'Pin 1 (VBUS): ไฟบวก +5V จากสาย USB (ต่อเข้าขา VIN ของ LDO 3.3V ผ่านไดโอดกันไฟย้อน)',
      'Pin 2–3 (D- / D+): คู่สายสัญญาณข้อมูล เดินขนานชิดกันเข้าชิป ESD แล้วเข้า MCU',
      'Pin 4 (CC1/CC2): ต้องต่อตัวต้านทาน 5.1kΩ ลง GND เพื่อขอไฟ 5V จากหัวชาร์จ USB-C PD!',
      'Pin 5 (GND): กราวด์หลักและโครงโลหะยึดพอร์ต',
    ],
    seniorTipTh: 'วางยื่นขอบพอร์ตออกเสมอแนวเส้นขอบบอร์ด (Edge.Cuts) พอดีเพื่อเสียบหัวสายไม่ติด และวางชิปกันไฟสถิต TVS ESD (USBLC6) ดักชิดพอร์ตที่สุด',
    pitfallTh: 'ลืมใส่ R 5.1kΩ ลง GND ที่ขา CC1 และ CC2 ทำให้เสียบสาย USB-C to C จากโน้ตบุ๊กรุ่นใหม่แล้วไม่มีไฟ 5V จ่ายออกมาเลย!',
  },
};

export function getContextualValueHint(type: string, rawVal: string): string | null {
  const v = rawVal.trim().toLowerCase();
  if (type === 'resistor') {
    if (v.includes('10k')) return 'ค่า 10kΩ เหมาะสำหรับทำ Pull-down ขา Gate ของ MOSFET หรือ Pull-up ขา EN';
    if (v === '22' || v === '22r' || v === '22ω' || v === '33' || v === '47') {
      return `ค่า ${rawVal} เหมาะสำหรับทำ Gate Stopper อนุกรมหน้าขา Gate ลดคลื่นสั่น Ringing!`;
    }
    if (v.includes('5.1k') || v.includes('5k1')) return 'ค่า 5.1kΩ ใช้ต่อขา CC1 / CC2 ของพอร์ต USB-C ลง GND เพื่อขอไฟ 5V';
    if (v.includes('4.7k') || v.includes('4k7')) return 'ค่า 4.7kΩ เหมาะที่สุดสำหรับทำ Pull-up สายสัญญาณ I2C (SDA / SCL) เข้ากับไฟ 3.3V';
    if (v.includes('100k')) return 'ค่า 100kΩ นิยมใช้คู่กัน 2 ตัวทำวงจรแบ่งแรงดัน (Voltage Divider) วัดไฟแบตเข้าขา ADC';
    if (v.includes('220') || v.includes('330') || v === '1k') return `ค่า ${rawVal} เหมาะสำหรับต่ออนุกรมจำกัดกระแสให้หลอดไฟ LED`;
  }
  if (type === 'capacitor') {
    if (v.includes('100n') || v.includes('0.1u')) return 'ค่า 100nF ใช้เป็น High-Frequency Decoupling — ต้องวางชิดขา VDD ของชิป ≤ 1.5 mm!';
    if (v.includes('10u') || v.includes('4.7u')) return 'ค่า 10µF ใช้กรองไฟหน้า/หลัง LDO หรือวางมุมบอร์ดเป็น HF Bypass ของ MOSFET';
    if (v.includes('470u') || v.includes('220u')) return 'ค่า 470µF เป็น Bulk Reservoir Cap ดักไฟตกวูบ — วางใกล้ขั้วแบตเตอรี่ PH2.0!';
  }
  return null;
}

export function getTemplate(type: string): ComponentTemplate {
  return COMPONENT_LIBRARY.find((c) => c.type === type) || COMPONENT_LIBRARY[5];
}

export class WebPCBBuilderEngine {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  onUpdate: () => void;

  boardW = 46; // mm
  boardH = 38; // mm
  gridMm = 1.0;
  maskTheme = 'matteBlack';
  showGndPour = true;
  showGrid = true;
  showSilk = true;

  tool: BuilderTool = 'select';
  activeLayer: CopperLayer = 'F.Cu';
  traceWidthMm = 0.5;
  activeNet = 'SIG';
  placingType: string | null = null;

  components: PlacedComponent[] = [];
  traces: PlacedTrace[] = [];
  vias: PlacedVia[] = [];
  selectedCompId: string | null = null;
  selectedTraceId: string | null = null;

  activeRoutePts: Array<{ x: number; y: number }> = [];
  hoverMm = { x: 0, y: 0 };
  snappedPad: { x: number; y: number; label: string } | null = null;

  // Viewport Camera (Zoom & Pan in CSS pixels, HiDPI crisp rendering!)
  cssW = 900;
  cssH = 600;
  dpr = 1;
  zoom = 11.0; // CSS pixels per mm
  panX = 0;
  panY = 22;
  private hasFitted = false;
  private rafPending = false;
  private uiRafPending = false;
  private isDraggingComp = false;
  private dragOffsetMm = { x: 0, y: 0 };
  private isPanning = false;
  private panStart = { x: 0, y: 0 };
  private undoStack: string[] = [];

  constructor(canvas: HTMLCanvasElement, onUpdate: () => void) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.onUpdate = onUpdate;
    this._bindEvents();
    this.loadPreset('mosfet-driver', false);
  }

  /** Coalesces multiple pointer/state updates into at most 1 render per display frame (60 FPS) */
  scheduleRender() {
    if (this.rafPending) return;
    this.rafPending = true;
    requestAnimationFrame(() => {
      this.rafPending = false;
      this.renderNow();
    });
  }

  private _scheduleUIUpdate() {
    if (this.uiRafPending) return;
    this.uiRafPending = true;
    requestAnimationFrame(() => {
      this.uiRafPending = false;
      this.onUpdate();
    });
  }

  /** Syncs backing bitmap to exact CSS pixel size * devicePixelRatio (with strict no-op guard!) */
  resize(cssWidth: number, cssHeight: number) {
    if (cssWidth < 40 || cssHeight < 40) return;
    const nextW = Math.min(3840, Math.floor(cssWidth));
    const nextH = Math.min(2400, Math.floor(cssHeight));
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2);

    if (this.hasFitted && nextW === this.cssW && nextH === this.cssH && nextDpr === this.dpr) {
      return;
    }

    this.cssW = nextW;
    this.cssH = nextH;
    this.dpr = nextDpr;
    this.canvas.width = Math.floor(this.cssW * this.dpr);
    this.canvas.height = Math.floor(this.cssH * this.dpr);

    if (!this.hasFitted) {
      this.hasFitted = true;
      this.resetCamera();
    } else {
      this.renderNow();
    }
  }

  private _saveUndo() {
    const snap = JSON.stringify({
      components: this.components,
      traces: this.traces,
      vias: this.vias,
    });
    this.undoStack.push(snap);
    if (this.undoStack.length > 40) this.undoStack.shift();
  }

  undo() {
    const prev = this.undoStack.pop();
    if (!prev) return;
    const parsed = JSON.parse(prev);
    this.components = parsed.components;
    this.traces = parsed.traces;
    this.vias = parsed.vias;
    this.selectedCompId = null;
    this.activeRoutePts = [];
    this.render();
    this.onUpdate();
  }

  private _nextRef(prefix: string): string {
    let n = 1;
    while (this.components.some((c) => c.ref === `${prefix}${n}`)) n++;
    return `${prefix}${n}`;
  }

  screenToMm(clientX: number, clientY: number) {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const cx = this.cssW / 2 + this.panX;
    const cy = this.cssH / 2 + this.panY;
    return { x: (sx - cx) / this.zoom, y: (sy - cy) / this.zoom };
  }

  mmToScreen(mx: number, my: number) {
    return {
      x: this.cssW / 2 + this.panX + mx * this.zoom,
      y: this.cssH / 2 + this.panY + my * this.zoom,
    };
  }

  snapMm(val: number): number {
    return Math.round(val / this.gridMm) * this.gridMm;
  }

  getWorldPads(comp: PlacedComponent) {
    const tpl = getTemplate(comp.type);
    const rad = (comp.rotation * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    return tpl.pads.map((p) => ({
      ...p,
      wx: comp.x + p.dx * cos - p.dy * sin,
      wy: comp.y + p.dx * sin + p.dy * cos,
      ref: comp.ref,
    }));
  }

  findNearestPad(mx: number, my: number, radiusMm = 1.6) {
    let best: { x: number; y: number; label: string; d: number } | null = null;
    for (const c of this.components) {
      for (const p of this.getWorldPads(c)) {
        const d = Math.hypot(mx - p.wx, my - p.wy);
        if (d <= radiusMm && (!best || d < best.d)) {
          best = { x: p.wx, y: p.wy, label: `${c.ref}.${p.name}`, d };
        }
      }
    }
    return best;
  }

  hitTestComponent(mx: number, my: number): PlacedComponent | null {
    for (let i = this.components.length - 1; i >= 0; i--) {
      const c = this.components[i];
      const tpl = getTemplate(c.type);
      const isRot = c.rotation % 180 !== 0;
      const hw = (isRot ? tpl.bodyH : tpl.bodyW) / 2 + 1.0;
      const hh = (isRot ? tpl.bodyW : tpl.bodyH) / 2 + 1.0;
      if (Math.abs(mx - c.x) <= hw && Math.abs(my - c.y) <= hh) {
        return c;
      }
    }
    return null;
  }

  hitTestTrace(mx: number, my: number): PlacedTrace | null {
    for (let i = this.traces.length - 1; i >= 0; i--) {
      const tr = this.traces[i];
      for (let k = 0; k < tr.points.length - 1; k++) {
        const a = tr.points[k];
        const b = tr.points[k + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len2 = dx * dx + dy * dy || 0.0001;
        const t = Math.max(0, Math.min(1, ((mx - a.x) * dx + (my - a.y) * dy) / len2));
        const dist = Math.hypot(mx - (a.x + t * dx), my - (a.y + t * dy));
        if (dist <= Math.max(0.9, tr.widthMm * 0.7)) return tr;
      }
    }
    return null;
  }

  /** Compute clean 45-degree chamfered corner segment from A -> B */
  private _build45Points(a: { x: number; y: number }, b: { x: number; y: number }) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const adx = Math.abs(dx);
    const ady = Math.abs(dy);
    if (adx < 0.05 || ady < 0.05 || Math.abs(adx - ady) < 0.05) {
      return [b];
    }
    const diag = Math.min(adx, ady);
    const mid =
      adx > ady
        ? { x: a.x + Math.sign(dx) * (adx - diag), y: a.y }
        : { x: a.x, y: a.y + Math.sign(dy) * (ady - diag) };
    return [mid, b];
  }

  private _bindEvents() {
    this.canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const rect = this.canvas.getBoundingClientRect();
        const sx = e.clientX - rect.left;
        const sy = e.clientY - rect.top;
        // World mm coordinate currently under mouse cursor
        const wx = (sx - (this.cssW / 2 + this.panX)) / this.zoom;
        const wy = (sy - (this.cssH / 2 + this.panY)) / this.zoom;

        const factor = e.deltaY < 0 ? 1.15 : 0.87;
        const nextZoom = Math.max(1.5, Math.min(60, this.zoom * factor));

        // Keep world coordinate pinned right under cursor while zooming!
        this.panX = sx - this.cssW / 2 - wx * nextZoom;
        this.panY = sy - this.cssH / 2 - wy * nextZoom;
        this.zoom = nextZoom;
        this.renderNow();
      },
      { passive: false }
    );

    this.canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      if (this.activeRoutePts.length > 0) {
        this._finishActiveTrace();
      } else if (this.placingType) {
        this.placingType = null;
        this.onUpdate();
      }
      this.render();
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      const mm = this.screenToMm(e.clientX, e.clientY);

      // Middle click or Alt+Left drag pans the board
      if (e.button === 1 || (e.button === 0 && e.altKey)) {
        this.isPanning = true;
        this.panStart = { x: e.clientX - this.panX, y: e.clientY - this.panY };
        return;
      }
      if (e.button !== 0) return;

      // 1. Placing new component from library
      if (this.placingType) {
        this._saveUndo();
        const tpl = getTemplate(this.placingType);
        const comp: PlacedComponent = {
          id: `c_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          ref: this._nextRef(tpl.prefix),
          type: tpl.type,
          value: tpl.defaultValue,
          footprint: tpl.footprint,
          x: this.snapMm(mm.x),
          y: this.snapMm(mm.y),
          rotation: 0,
        };
        this.components.push(comp);
        this.selectedCompId = comp.id;
        this.placingType = null;
        this.tool = 'select';
        this.render();
        this.onUpdate();
        return;
      }

      // 2. Delete Tool
      if (this.tool === 'delete') {
        const hitC = this.hitTestComponent(mm.x, mm.y);
        if (hitC) {
          this._saveUndo();
          this.components = this.components.filter((c) => c.id !== hitC.id);
          if (this.selectedCompId === hitC.id) this.selectedCompId = null;
          this.render();
          this.onUpdate();
          return;
        }
        const hitT = this.hitTestTrace(mm.x, mm.y);
        if (hitT) {
          this._saveUndo();
          this.traces = this.traces.filter((t) => t.id !== hitT.id);
          this.render();
          this.onUpdate();
          return;
        }
        const hitV = this.vias.find((v) => Math.hypot(v.x - mm.x, v.y - mm.y) <= 1.2);
        if (hitV) {
          this._saveUndo();
          this.vias = this.vias.filter((v) => v.id !== hitV.id);
          this.render();
          this.onUpdate();
        }
        return;
      }

      // 3. Place Via Tool
      if (this.tool === 'via') {
        this._saveUndo();
        this.vias.push({
          id: `v_${Date.now()}`,
          x: this.snapMm(mm.x),
          y: this.snapMm(mm.y),
          drillMm: 0.3,
          outerMm: 0.65,
          net: this.activeNet,
        });
        this.render();
        this.onUpdate();
        return;
      }

      // 4. Route Copper Trace Tool (45-degree Manhattan routing + Pad snap!)
      if (this.tool === 'route') {
        const pad = this.findNearestPad(mm.x, mm.y, 1.8);
        const pt = pad ? { x: pad.x, y: pad.y } : { x: this.snapMm(mm.x), y: this.snapMm(mm.y) };
        if (this.activeRoutePts.length === 0) {
          this.activeRoutePts.push(pt);
        } else {
          const prev = this.activeRoutePts[this.activeRoutePts.length - 1];
          const segPts = this._build45Points(prev, pt);
          this.activeRoutePts.push(...segPts);
          if (pad) {
            // Auto-complete trace cleanly on destination pad!
            this._finishActiveTrace();
          }
        }
        this.render();
        return;
      }

      // 5. Select & Drag Component Tool
      const hitC = this.hitTestComponent(mm.x, mm.y);
      if (hitC) {
        this._saveUndo();
        this.selectedCompId = hitC.id;
        this.selectedTraceId = null;
        this.isDraggingComp = true;
        this.dragOffsetMm = { x: mm.x - hitC.x, y: mm.y - hitC.y };
        this.render();
        this.onUpdate();
        return;
      }

      const hitT = this.hitTestTrace(mm.x, mm.y);
      this.selectedCompId = null;
      this.selectedTraceId = hitT ? hitT.id : null;
      this.render();
      this.onUpdate();
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (this.isPanning) return;
      const mm = this.screenToMm(e.clientX, e.clientY);
      this.hoverMm = { x: this.snapMm(mm.x), y: this.snapMm(mm.y) };
      this.snappedPad = this.tool === 'route' ? this.findNearestPad(mm.x, mm.y, 1.8) : null;

      if (this.isDraggingComp && this.selectedCompId) {
        const c = this.components.find((item) => item.id === this.selectedCompId);
        if (c) {
          c.x = this.snapMm(mm.x - this.dragOffsetMm.x);
          c.y = this.snapMm(mm.y - this.dragOffsetMm.y);
          this._scheduleUIUpdate();
        }
      }
      this.scheduleRender();
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.isPanning) return;
      this.panX = e.clientX - this.panStart.x;
      this.panY = e.clientY - this.panStart.y;
      this.scheduleRender();
    });

    window.addEventListener('pointerup', () => {
      this.isDraggingComp = false;
      this.isPanning = false;
    });
  }

  private _finishActiveTrace() {
    if (this.activeRoutePts.length >= 2) {
      this._saveUndo();
      this.traces.push({
        id: `t_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        layer: this.activeLayer,
        widthMm: this.traceWidthMm,
        net: this.activeNet,
        points: [...this.activeRoutePts],
      });
      this.onUpdate();
    }
    this.activeRoutePts = [];
  }

  rotateSelected() {
    if (!this.selectedCompId) return;
    const c = this.components.find((item) => item.id === this.selectedCompId);
    if (!c) return;
    this._saveUndo();
    c.rotation = (c.rotation + 90) % 360;
    this.render();
    this.onUpdate();
  }

  deleteSelected() {
    if (this.selectedCompId) {
      this._saveUndo();
      this.components = this.components.filter((c) => c.id !== this.selectedCompId);
      this.selectedCompId = null;
      this.render();
      this.onUpdate();
    } else if (this.selectedTraceId) {
      this._saveUndo();
      this.traces = this.traces.filter((t) => t.id !== this.selectedTraceId);
      this.selectedTraceId = null;
      this.render();
      this.onUpdate();
    }
  }

  zoomBy(factor: number) {
    this.zoom = Math.max(1.5, Math.min(60, this.zoom * factor));
    this.renderNow();
  }

  resetCamera() {
    const usableW = Math.max(200, this.cssW - 96);
    const usableH = Math.max(180, this.cssH - 170);
    this.zoom = Math.max(2.5, Math.min(22, Math.min(usableW / this.boardW, usableH / this.boardH) * 0.88));
    this.panX = 0;
    this.panY = 22; // Clear space below top floating toolbar
    this.renderNow();
  }

  loadPreset(preset: 'blank' | 'led-blinker' | 'mosfet-driver' | 'senior-fc', emitUpdate = true) {
    this._saveUndo();
    this.selectedCompId = null;
    this.selectedTraceId = null;
    this.activeRoutePts = [];

    if (preset === 'blank') {
      this.boardW = 44;
      this.boardH = 36;
      this.components = [];
      this.traces = [];
      this.vias = [];
    } else if (preset === 'led-blinker') {
      this.boardW = 36;
      this.boardH = 26;
      this.components = [
        { id: 'c1', ref: 'J1', type: 'batt', value: '5V IN', footprint: 'pinrow2', x: -12, y: 0, rotation: 90 },
        { id: 'c2', ref: 'R1', type: 'resistor', value: '330Ω', footprint: '0805', x: -2, y: -3, rotation: 0 },
        { id: 'c3', ref: 'LED1', type: 'led', value: 'GREEN', footprint: '0805', x: 8, y: -3, rotation: 0 },
        { id: 'c4', ref: 'C1', type: 'capacitor', value: '100nF', footprint: '0805', x: -2, y: 5, rotation: 0 },
      ];
      this.traces = [
        { id: 't1', layer: 'F.Cu', widthMm: 0.8, net: 'VCC', points: [{ x: -12, y: -1 }, { x: -10, y: -3 }, { x: -3.05, y: -3 }] },
        { id: 't2', layer: 'F.Cu', widthMm: 0.5, net: 'SIG', points: [{ x: -0.95, y: -3 }, { x: 6.95, y: -3 }] },
        { id: 't3', layer: 'B.Cu', widthMm: 0.8, net: 'GND', points: [{ x: 9.05, y: -3 }, { x: 9.05, y: 5 }, { x: -12, y: 5 }, { x: -12, y: 1 }] },
      ];
      this.vias = [{ id: 'v1', x: 9, y: -3, drillMm: 0.3, outerMm: 0.65, net: 'GND' }];
    } else if (preset === 'mosfet-driver') {
      this.boardW = 46;
      this.boardH = 36;
      this.components = [
        { id: 'c1', ref: 'J1', type: 'batt', value: 'LiPo 1S', footprint: 'pinrow2', x: 0, y: 13, rotation: 0 },
        { id: 'c2', ref: 'C1', type: 'capacitor', value: '470µF', footprint: '1206', x: -8, y: 12, rotation: 0 },
        { id: 'c3', ref: 'U1', type: 'esp32', value: 'ESP32-S2', footprint: 'soic16', x: 0, y: 0, rotation: 0 },
        { id: 'c4', ref: 'Q1', type: 'mosfet', value: 'SI2302', footprint: 'sot23', x: -15, y: -9, rotation: 0 },
        { id: 'c5', ref: 'R1', type: 'resistor', value: '10k', footprint: '0805', x: -15, y: -3, rotation: 0 },
        { id: 'c6', ref: 'D1', type: 'diode', value: 'SS14', footprint: 'sod123', x: -15, y: -14, rotation: 0 },
        { id: 'c7', ref: 'Q2', type: 'mosfet', value: 'SI2302', footprint: 'sot23', x: 15, y: -9, rotation: 0 },
        { id: 'c8', ref: 'R2', type: 'resistor', value: '10k', footprint: '0805', x: 15, y: -3, rotation: 0 },
        { id: 'c9', ref: 'D2', type: 'diode', value: 'SS14', footprint: 'sod123', x: 15, y: -14, rotation: 0 },
      ];
      this.traces = [
        { id: 't1', layer: 'F.Cu', widthMm: 2.0, net: 'VBAT', points: [{ x: -1, y: 13 }, { x: -19, y: 13 }, { x: -19, y: -14 }, { x: -13.1, y: -14 }] },
        { id: 't2', layer: 'F.Cu', widthMm: 2.0, net: 'VBAT', points: [{ x: -1, y: 13 }, { x: 19, y: 13 }, { x: 19, y: -14 }, { x: 16.9, y: -14 }] },
        { id: 't3', layer: 'F.Cu', widthMm: 0.35, net: 'PWM1', points: [{ x: -4.4, y: -1.27 }, { x: -10, y: -1.27 }, { x: -15.95, y: -7.85 }] },
        { id: 't4', layer: 'F.Cu', widthMm: 0.35, net: 'PWM2', points: [{ x: -4.4, y: 0 }, { x: 8, y: 0 }, { x: 14.05, y: -7.85 }] },
        { id: 't5', layer: 'B.Cu', widthMm: 1.8, net: 'GND', points: [{ x: 1, y: 13 }, { x: 1, y: 7 }, { x: -14, y: 7 }, { x: -14.05, y: -7.85 }] },
      ];
      this.vias = [
        { id: 'v1', x: -14, y: -6, drillMm: 0.3, outerMm: 0.65, net: 'GND' },
        { id: 'v2', x: 16, y: -6, drillMm: 0.3, outerMm: 0.65, net: 'GND' },
      ];
    } else {
      // Senior Integrated FC Starter
      this.boardW = 48;
      this.boardH = 40;
      this.components = [
        { id: 'c1', ref: 'U1', type: 'esp32', value: 'ESP32-S2', footprint: 'soic16', x: 0, y: 3, rotation: 0 },
        { id: 'c2', ref: 'U2', type: 'imu', value: 'ICM-42688', footprint: 'soic8', x: 0, y: -9, rotation: 0 },
        { id: 'c3', ref: 'C1', type: 'capacitor', value: '100nF', footprint: '0805', x: -6, y: -9, rotation: 90 },
        { id: 'c4', ref: 'C2', type: 'capacitor', value: '100nF', footprint: '0805', x: -7, y: 1, rotation: 90 },
        { id: 'c5', ref: 'U3', type: 'ldo', value: 'ME6211-3.3V', footprint: 'sot23_5', x: -13, y: 13, rotation: 0 },
        { id: 'c6', ref: 'J1', type: 'usbc', value: 'USB-C', footprint: 'soic8', x: 0, y: 16, rotation: 0 },
        { id: 'c7', ref: 'J2', type: 'batt', value: 'LiPo 1S', footprint: 'pinrow2', x: 13, y: 14, rotation: 0 },
        { id: 'c8', ref: 'Q1', type: 'mosfet', value: 'SI2302', footprint: 'sot23', x: -17, y: -11, rotation: 0 },
        { id: 'c9', ref: 'D1', type: 'diode', value: 'SS14', footprint: 'sod123', x: -17, y: -15, rotation: 0 },
        { id: 'c10', ref: 'Q2', type: 'mosfet', value: 'SI2302', footprint: 'sot23', x: 17, y: -11, rotation: 0 },
        { id: 'c11', ref: 'D2', type: 'diode', value: 'SS14', footprint: 'sod123', x: 17, y: -15, rotation: 0 },
      ];
      this.traces = [
        { id: 't1', layer: 'F.Cu', widthMm: 0.25, net: 'I2C_SDA', points: [{ x: -4.4, y: 6.81 }, { x: -8, y: 6.81 }, { x: -8, y: -8.4 }, { x: -3, y: -8.4 }] },
        { id: 't2', layer: 'F.Cu', widthMm: 0.25, net: 'USB_DP', points: [{ x: 0.4, y: 12.5 }, { x: 4.4, y: 8.5 }, { x: 4.4, y: 4.27 }] },
        { id: 't3', layer: 'F.Cu', widthMm: 0.25, net: 'USB_DM', points: [{ x: -1.0, y: 12.5 }, { x: 3.4, y: 8.1 }, { x: 4.4, y: 3.0 }] },
        { id: 't4', layer: 'F.Cu', widthMm: 2.2, net: 'VBAT', points: [{ x: 12, y: 14 }, { x: 20, y: 14 }, { x: 20, y: -15 }, { x: 18.9, y: -15 }] },
      ];
      this.vias = [
        { id: 'v1', x: -6, y: -11, drillMm: 0.3, outerMm: 0.65, net: 'GND' },
        { id: 'v2', x: 18, y: -9, drillMm: 0.3, outerMm: 0.65, net: 'GND' },
        { id: 'v3', x: -16, y: -9, drillMm: 0.3, outerMm: 0.65, net: 'GND' },
      ];
    }

    this.resetCamera();
    if (emitUpdate) this.onUpdate();
  }

  runLiveDRC(): BuilderDRCReport {
    const errors: Array<{ level: 'error' | 'warn' | 'ok'; text: string }> = [];
    let score = 100;

    // 1. Check board bounds
    const outOfBounds = this.components.filter((c) => {
      const tpl = getTemplate(c.type);
      return (
        Math.abs(c.x) + tpl.bodyW / 2 > this.boardW / 2 ||
        Math.abs(c.y) + tpl.bodyH / 2 > this.boardH / 2
      );
    });
    if (outOfBounds.length > 0) {
      score -= 25;
      errors.push({
        level: 'error',
        text: `DRC-BOUND: ${outOfBounds.map((c) => c.ref).join(', ')} ยื่นออกนอกขอบบอร์ด (${this.boardW}×${this.boardH}mm)`,
      });
    }

    // 2. Courtyard overlap check
    for (let i = 0; i < this.components.length; i++) {
      for (let j = i + 1; j < this.components.length; j++) {
        const a = this.components[i];
        const b = this.components[j];
        const ta = getTemplate(a.type);
        const tb = getTemplate(b.type);
        const minX = (ta.bodyW + tb.bodyW) / 2 + 0.5;
        const minY = (ta.bodyH + tb.bodyH) / 2 + 0.5;
        if (Math.abs(a.x - b.x) < minX && Math.abs(a.y - b.y) < minY) {
          score -= 20;
          errors.push({
            level: 'error',
            text: `DRC-COURTYARD: ${a.ref} ทับซ้อนกับ ${b.ref} — ขยับห่างออกอย่างน้อย 0.5mm`,
          });
        }
      }
    }

    // 3. Power rail width check
    const thinPower = this.traces.filter(
      (t) => (t.net === 'VBAT' || t.net === 'VCC' || t.net === 'GND') && t.widthMm < 1.0
    );
    if (thinPower.length > 0) {
      score -= 15;
      errors.push({
        level: 'warn',
        text: `DRC-CURRENT: พบรางไฟ (${thinPower[0].net}) กว้างเพียง ${thinPower[0].widthMm}mm — แนะนำ ≥ 1.5–2.5mm`,
      });
    }

    // 4. Decoupling cap check when MCU is present
    const hasMcu = this.components.some((c) => c.type === 'esp32');
    const hasCap = this.components.some((c) => c.type === 'capacitor');
    if (hasMcu && !hasCap) {
      score -= 15;
      errors.push({
        level: 'warn',
        text: 'PI-WARN: มีชิป MCU แต่ยังไม่ได้วาง Capacitor (100nF) กรองไฟเลี้ยงชิดขา VDD',
      });
    }

    if (errors.length === 0 && this.components.length > 0) {
      errors.push({
        level: 'ok',
        text: '✔ ผ่านการตรวจสอบ Clearance, Board Edge และ Power Rules ทั้งหมด!',
      });
    } else if (this.components.length === 0) {
      errors.push({
        level: 'warn',
        text: 'คลิกเลือกอุปกรณ์จากแถบซ้ายแล้ววางลงบนบอร์ดเพื่อเริ่มออกแบบ PCB ของคุณ',
      });
    }

    const totalPads = this.components.reduce((acc, c) => acc + getTemplate(c.type).pads.length, 0);
    return {
      score: Math.max(0, score),
      errors,
      stats: {
        comps: this.components.length,
        traces: this.traces.length,
        vias: this.vias.length,
        pads: totalPads,
      },
    };
  }

  /** Generates live, valid tscircuit TSX code representing the user's custom built PCB! */
  generateLiveTsCircuitTSX(): string {
    const lines = [
      `// Auto-generated live from Web PCB Builder (tscircuit TSX)`,
      `export const MyCustomPCB = () => (`,
      `  <board width="${this.boardW}mm" height="${this.boardH}mm" layers={2}>`,
    ];

    for (const c of this.components) {
      const tpl = getTemplate(c.type);
      const rot = c.rotation ? ` pcbRotation={${c.rotation}}` : '';
      if (tpl.tscTag === 'resistor') {
        lines.push(`    <resistor name="${c.ref}" resistance="${c.value}" footprint="${c.footprint}" pcbX={${c.x}} pcbY={${-c.y}}${rot} />`);
      } else if (tpl.tscTag === 'capacitor') {
        lines.push(`    <capacitor name="${c.ref}" capacitance="${c.value}" footprint="${c.footprint}" pcbX={${c.x}} pcbY={${-c.y}}${rot} />`);
      } else if (tpl.tscTag === 'mosfet') {
        lines.push(`    <mosfet name="${c.ref}" channelType="n" mosfetMode="enhancement" footprint="${c.footprint}" pcbX={${c.x}} pcbY={${-c.y}}${rot} />`);
      } else if (tpl.tscTag === 'diode') {
        lines.push(`    <diode name="${c.ref}" footprint="${c.footprint}" pcbX={${c.x}} pcbY={${-c.y}}${rot} />`);
      } else if (tpl.tscTag === 'led') {
        lines.push(`    <led name="${c.ref}" color="${c.value.toLowerCase()}" footprint="${c.footprint}" pcbX={${c.x}} pcbY={${-c.y}}${rot} />`);
      } else if (tpl.tscTag === 'pinheader') {
        lines.push(`    <pinheader name="${c.ref}" pinCount={${tpl.pads.length}} pitch="2.54mm" pcbX={${c.x}} pcbY={${-c.y}}${rot} />`);
      } else {
        lines.push(`    <chip name="${c.ref}" footprint="${c.footprint}" pcbX={${c.x}} pcbY={${-c.y}}${rot} />`);
      }
    }

    if (this.traces.length > 0) {
      lines.push(`    {/* ${this.traces.length} Custom Routed Copper Traces (${this.vias.length} Vias) */}`);
    }
    lines.push(`  </board>`);
    lines.push(`);`);
    return lines.join('\n');
  }

  /** Exports custom built board to real KiCad 7/8 (.kicad_pcb) */
  exportKiCadPCB(): string {
    const ox = 120;
    const oy = 100;
    const hw = this.boardW / 2;
    const hh = this.boardH / 2;
    const segLines: string[] = [];
    for (const tr of this.traces) {
      for (let i = 0; i < tr.points.length - 1; i++) {
        const a = tr.points[i];
        const b = tr.points[i + 1];
        segLines.push(
          `  (segment (start ${(ox + a.x).toFixed(2)} ${(oy + a.y).toFixed(2)}) (end ${(ox + b.x).toFixed(2)} ${(oy + b.y).toFixed(2)}) (width ${tr.widthMm.toFixed(2)}) (layer "${tr.layer}") (net 1))`
        );
      }
    }
    const viaLines = this.vias.map(
      (v) =>
        `  (via (at ${(ox + v.x).toFixed(2)} ${(oy + v.y).toFixed(2)}) (size ${v.outerMm}) (drill ${v.drillMm}) (layers "F.Cu" "B.Cu") (net 2))`
    );
    const textLines = this.components.map(
      (c) =>
        `  (gr_text "${c.ref} (${c.value})" (at ${(ox + c.x).toFixed(2)} ${(oy + c.y).toFixed(2)} ${c.rotation}) (layer "F.SilkS") (effects (font (size 1.0 1.0) (thickness 0.18))))`
    );

    return `(kicad_pcb (version 20221018) (generator "web_pcb_builder_studio")
  (general (thickness 1.6))
  (paper "A4")
  (layers
    (0 "F.Cu" signal)
    (31 "B.Cu" signal)
    (36 "B.SilkS" user "B.Silkscreen")
    (37 "F.SilkS" user "F.Silkscreen")
    (38 "B.Mask" user)
    (39 "F.Mask" user)
    (44 "Edge.Cuts" user)
  )
  (net 0 "")
  (net 1 "SIGNAL_OR_PWR")
  (net 2 "GND")
  (gr_rect (start ${(ox - hw).toFixed(2)} ${(oy - hh).toFixed(2)}) (end ${(ox + hw).toFixed(2)} ${(oy + hh).toFixed(2)}) (layer "Edge.Cuts") (width 0.15))
${textLines.join('\n')}
${segLines.join('\n')}
${viaLines.join('\n')}
)
`;
  }

  /** Exports custom built board to JLCPCB BOM CSV */
  exportBomCsv(): string {
    const lines = ['Comment,Designator,Footprint,LCSC Part #'];
    for (const c of this.components) {
      const tpl = getTemplate(c.type);
      lines.push(`"${c.value}","${c.ref}","${c.footprint}","${tpl.lcsc}"`);
    }
    return lines.join('\r\n') + '\r\n';
  }

  /** Exports custom built board to JLCPCB CPL Pick & Place CSV */
  exportCplCsv(): string {
    const lines = ['Designator,Mid X,Mid Y,Layer,Rotation'];
    for (const c of this.components) {
      lines.push(`${c.ref},${c.x.toFixed(3)}mm,${(-c.y).toFixed(3)}mm,Top,${c.rotation.toFixed(1)}`);
    }
    return lines.join('\r\n') + '\r\n';
  }

  render() {
    this.scheduleRender();
  }

  renderNow() {
    if (!this.canvas.offsetParent) return;
    const ctx = this.ctx;
    const W = this.cssW;
    const H = this.cssH;
    const theme = MASK_THEMES[this.maskTheme] || MASK_THEMES.matteBlack;

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // 1. Deep Obsidian CAD Canvas Background
    ctx.fillStyle = '#05070d';
    ctx.fillRect(0, 0, W, H);

    // Subtle Infinite Outer Engineering Grid (capped step >= 18px for ultra-fast 60 FPS draw!)
    if (this.showGrid) {
      const rawStep = this.gridMm * this.zoom;
      const stepPx = rawStep < 18 ? Math.max(18, rawStep * 2) : rawStep;
      const ox = ((W / 2 + this.panX) % stepPx + stepPx) % stepPx;
      const oy = ((H / 2 + this.panY) % stepPx + stepPx) % stepPx;
      ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
      for (let x = ox; x < W; x += stepPx) {
        for (let y = oy; y < H; y += stepPx) {
          ctx.fillRect(x, y, 1.3, 1.3);
        }
      }
    }

    // 2. Board Substrate Rectangle (fast drop-backdrop without expensive CPU shadowBlur!)
    const tl = this.mmToScreen(-this.boardW / 2, -this.boardH / 2);
    const bwPx = this.boardW * this.zoom;
    const bhPx = this.boardH * this.zoom;
    const cornerR = Math.max(4, this.zoom * 1.0);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.beginPath();
    ctx.roundRect(tl.x + 6, tl.y + 8, bwPx, bhPx, cornerR);
    ctx.fill();

    ctx.fillStyle = theme.board;
    ctx.beginPath();
    ctx.roundRect(tl.x, tl.y, bwPx, bhPx, cornerR);
    ctx.fill();

    // Bottom Solid Ground Plane Copper Pour Visualization
    if (this.showGndPour) {
      const inset = this.zoom * 0.7;
      ctx.fillStyle = theme.pour;
      ctx.beginPath();
      ctx.roundRect(tl.x + inset, tl.y + inset, bwPx - inset * 2, bhPx - inset * 2, 6);
      ctx.fill();
    }

    // Crisp Yellow Edge.Cuts Outline + Board Dimensions
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(tl.x, tl.y, bwPx, bhPx, Math.max(4, this.zoom * 1.0));
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${this.boardW} mm × ${this.boardH} mm • FR-4 1.6mm`, tl.x + bwPx / 2, tl.y - 10);

    // 3. Draw Bottom Copper Traces (B.Cu Blue) first, then Top Copper Traces (F.Cu Red)
    const drawLayerTraces = (layer: CopperLayer, color: string) => {
      for (const tr of this.traces) {
        if (tr.layer !== layer || tr.points.length < 2) continue;
        const isSel = tr.id === this.selectedTraceId;
        ctx.strokeStyle = isSel ? '#ffffff' : color;
        ctx.lineWidth = Math.max(2, tr.widthMm * this.zoom);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        tr.points.forEach((pt, idx) => {
          const sp = this.mmToScreen(pt.x, pt.y);
          if (idx === 0) ctx.moveTo(sp.x, sp.y);
          else ctx.lineTo(sp.x, sp.y);
        });
        ctx.stroke();
      }
    };
    drawLayerTraces('B.Cu', 'rgba(56, 189, 248, 0.88)');
    drawLayerTraces('F.Cu', 'rgba(239, 68, 68, 0.92)');

    // 4. Draw Vias (Golden Annular Ring + Dark Drill)
    for (const v of this.vias) {
      const sp = this.mmToScreen(v.x, v.y);
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, Math.max(3.5, (v.outerMm / 2) * this.zoom), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#05070d';
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, Math.max(1.6, (v.drillMm / 2) * this.zoom), 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Draw Placed Electronic Components (Body + Gold Pads + Pin-1 Dot + Silkscreen)
    for (const c of this.components) {
      const tpl = getTemplate(c.type);
      const center = this.mmToScreen(c.x, c.y);
      const isSel = c.id === this.selectedCompId;

      ctx.save();
      ctx.translate(center.x, center.y);
      ctx.rotate((c.rotation * Math.PI) / 180);

      // Courtyard selection highlight
      if (isSel) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 3]);
        ctx.strokeRect(
          (-tpl.bodyW / 2 - 1.2) * this.zoom,
          (-tpl.bodyH / 2 - 1.2) * this.zoom,
          (tpl.bodyW + 2.4) * this.zoom,
          (tpl.bodyH + 2.4) * this.zoom
        );
        ctx.setLineDash([]);
      }

      // Pads
      for (const p of tpl.pads) {
        const px = p.dx * this.zoom;
        const py = p.dy * this.zoom;
        const pw = p.w * this.zoom;
        const ph = p.h * this.zoom;
        ctx.fillStyle = '#e5be4a';
        if (p.tht) {
          ctx.beginPath();
          ctx.arc(px, py, Math.max(4, pw / 2), 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#05070d';
          ctx.beginPath();
          ctx.arc(px, py, Math.max(2, pw / 4), 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.roundRect(px - pw / 2, py - ph / 2, pw, ph, 2);
          ctx.fill();
        }
      }

      // Component Epoxy Body
      ctx.fillStyle = tpl.color;
      ctx.strokeStyle = isSel ? '#7dd3fc' : 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(
        (-tpl.bodyW / 2) * this.zoom,
        (-tpl.bodyH / 2) * this.zoom,
        tpl.bodyW * this.zoom,
        tpl.bodyH * this.zoom,
        3
      );
      ctx.fill();
      ctx.stroke();

      // Cathode band for diode or Pin-1 index dot for IC
      if (tpl.type === 'diode') {
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect((tpl.bodyW / 2 - 0.7) * this.zoom, (-tpl.bodyH / 2) * this.zoom, 0.55 * this.zoom, tpl.bodyH * this.zoom);
      } else if (tpl.category === 'IC') {
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc((-tpl.bodyW / 2 + 0.9) * this.zoom, (-tpl.bodyH / 2 + 0.9) * this.zoom, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Silkscreen Designator & Pin Names when selected / zoomed in
      if (this.showSilk) {
        ctx.fillStyle = '#f8fafc';
        ctx.font = `700 ${Math.max(9, Math.min(12, this.zoom * 0.78))}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.fillText(c.ref, 0, 3);
      }

      if (isSel && this.zoom >= 10.5) {
        ctx.fillStyle = '#fde047';
        ctx.font = '600 8.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        for (const p of tpl.pads) {
          ctx.fillText(p.name, p.dx * this.zoom, p.dy * this.zoom + 2.5);
        }
      }

      ctx.restore();
    }

    // 6. Active Routing Rubber-Band Preview (45-degree chamfer live preview!)
    if (this.tool === 'route' && this.activeRoutePts.length > 0) {
      const target = this.snappedPad ? { x: this.snappedPad.x, y: this.snappedPad.y } : this.hoverMm;
      const last = this.activeRoutePts[this.activeRoutePts.length - 1];
      const preview = [...this.activeRoutePts, ...this._build45Points(last, target)];
      ctx.strokeStyle = this.activeLayer === 'F.Cu' ? '#f87171' : '#38bdf8';
      ctx.lineWidth = Math.max(2, this.traceWidthMm * this.zoom);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      preview.forEach((pt, idx) => {
        const sp = this.mmToScreen(pt.x, pt.y);
        if (idx === 0) ctx.moveTo(sp.x, sp.y);
        else ctx.lineTo(sp.x, sp.y);
      });
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 7. Pad Snap Ring or Ghost Component Preview
    if (this.snappedPad) {
      const sp = this.mmToScreen(this.snappedPad.x, this.snappedPad.y);
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(sp.x + 12, sp.y - 12, 74, 18);
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(this.snappedPad.label, sp.x + 16, sp.y + 1);
    }

    if (this.placingType) {
      const tpl = getTemplate(this.placingType);
      const sp = this.mmToScreen(this.hoverMm.x, this.hoverMm.y);
      ctx.save();
      ctx.globalAlpha = 0.65;
      ctx.fillStyle = '#0ea5e9';
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 1.5;
      ctx.fillRect(
        sp.x - (tpl.bodyW / 2) * this.zoom,
        sp.y - (tpl.bodyH / 2) * this.zoom,
        tpl.bodyW * this.zoom,
        tpl.bodyH * this.zoom
      );
      ctx.strokeRect(
        sp.x - (tpl.bodyW / 2) * this.zoom,
        sp.y - (tpl.bodyH / 2) * this.zoom,
        tpl.bodyW * this.zoom,
        tpl.bodyH * this.zoom
      );
      ctx.restore();
    }

    // 8. Bottom-Left Live Coordinate & Zoom Scale HUD (positioned cleanly above bottom hint bar)
    const zoomPct = Math.round((this.zoom / 10) * 100);
    ctx.fillStyle = 'rgba(12, 17, 30, 0.90)';
    ctx.beginPath();
    ctx.roundRect(14, H - 72, 316, 26, 7);
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(
      `X: ${this.hoverMm.x.toFixed(1)}mm  Y: ${(-this.hoverMm.y).toFixed(1)}mm  |  Zoom: ${zoomPct}%  |  Grid: ${this.gridMm}mm`,
      24,
      H - 55
    );
  }
}
