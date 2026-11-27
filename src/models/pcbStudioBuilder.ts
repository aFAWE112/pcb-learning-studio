import * as THREE from 'three';
import { PCB_LEVELS, PCB_SOLDER_MASKS } from '../data/pcbLearningData';

function createCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext('2d') };
}

/**
 * Draws a rich procedural 2D PCB CAD layout on a <canvas> for both the 3D PCB texture
 * AND the interactive 2D PCB Blueprint modal inspector!
 */
export function renderPCBCanvasLayout(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  options: Record<string, any> = {}
) {
  const {
    level = 1,
    maskColor = '#0f5e36',
    showTopCu = true,
    showBotCu = true,
    showIn1Gnd = true,
    showIn2Pwr = true,
    showSilk = true,
    showPads = true,
    showMistakes = false,
    highlightNet = null,
    time = 0,
  } = options;

  ctx.clearRect(0, 0, w, h);

  // 1. FR-4 Substrate & Solder Mask Base
  ctx.fillStyle = maskColor;
  ctx.beginPath();
  ctx.roundRect(14, 14, w - 28, h - 28, level >= 3 ? 28 : 14);
  ctx.fill();

  // Subtle FR-4 fiberglass grid texture
  ctx.strokeStyle = 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 1;
  for (let x = 20; x < w - 20; x += 12) {
    ctx.beginPath();
    ctx.moveTo(x, 18);
    ctx.lineTo(x, h - 18);
    ctx.stroke();
  }
  for (let y = 20; y < h - 20; y += 12) {
    ctx.beginPath();
    ctx.moveTo(18, y);
    ctx.lineTo(w - 18, y);
    ctx.stroke();
  }

  const netAlpha = (netId) => {
    if (!highlightNet) return 1.0;
    return highlightNet === netId ? 1.0 : 0.18;
  };

  // 2. Inner Layer 2: Solid Ground Plane (Level 4) or Bottom GND Pour (Level 2/3)
  if ((level >= 2 && showBotCu) || (level === 4 && showIn1Gnd)) {
    ctx.save();
    ctx.globalAlpha = (level === 4 ? 0.34 : 0.28) * netAlpha('GND');
    ctx.fillStyle = '#0284c7';
    // Keep-out at top center antenna zone for Level 3 & 4
    ctx.beginPath();
    ctx.roundRect(30, 30, w - 60, h - 60, 14);
    ctx.fill();

    if (level >= 3 && !showMistakes) {
      // Antenna copper keep-out cutout at front (-Z / top)
      ctx.fillStyle = maskColor;
      ctx.fillRect(w * 0.31, 22, w * 0.38, 66);
    }

    // Level 4 Quiet AGND Island in center for IMU
    if (level === 4 && !showMistakes) {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(w * 0.36, h * 0.38, w * 0.28, h * 0.22);
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  // 3. Inner Layer 3: Split Power Plane (Level 4 only)
  if (level === 4 && showIn2Pwr) {
    ctx.save();
    ctx.globalAlpha = 0.28 * netAlpha('VBAT');
    ctx.fillStyle = '#a855f7';
    // Outer power ring supplying 4 corners
    ctx.fillRect(36, 98, w - 72, h - 134);
    ctx.fillStyle = maskColor;
    ctx.fillRect(92, 134, w - 184, h - 210);
    ctx.restore();
  }

  // Helper to draw PCB copper trace with rounded ends
  const drawTrace = (pts, width, color, netId, dashed = false) => {
    ctx.save();
    ctx.globalAlpha = netAlpha(netId);
    ctx.strokeStyle = highlightNet === netId ? '#ffffff' : color;
    ctx.lineWidth = highlightNet === netId ? width + 3 : width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (dashed) ctx.setLineDash([8, 6]);
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();

    if (highlightNet === netId) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    }
    ctx.restore();
  };

  // Corner coordinates for 4 MOSFET Driver stages (M1 FL, M2 FR, M3 RL, M4 RR)
  const corners = [
    { id: 'M1', x: 96, y: 118, pwmY: 165, side: -1, tag: 'M1 CW' },
    { id: 'M2', x: w - 96, y: 118, pwmY: 165, side: 1, tag: 'M2 CCW' },
    { id: 'M3', x: 96, y: h - 128, pwmY: h - 175, side: -1, tag: 'M3 CCW' },
    { id: 'M4', x: w - 96, y: h - 128, pwmY: h - 175, side: 1, tag: 'M4 CW' },
  ];

  // 4. Bottom Copper Traces (B.Cu)
  if (showBotCu) {
    const botColor = '#2563eb';
    const gndWidth = showMistakes ? 3 : level === 1 ? 14 : 18;
    // Main GND Spine from rear PH2.0 (- pin) to all 4 MOSFET Sources
    drawTrace(
      [
        [w * 0.5 + 26, h - 48],
        [w * 0.5 + 26, h - 92],
        [96, h - 92],
        [96, 136],
      ],
      gndWidth,
      '#38bdf8',
      'GND'
    );
    drawTrace(
      [
        [w * 0.5 + 26, h - 92],
        [w - 96, h - 92],
        [w - 96, 136],
      ],
      gndWidth,
      '#38bdf8',
      'GND'
    );

    if (showMistakes) {
      // Bad split ground trace cutting straight across the board under IMU!
      drawTrace(
        [
          [55, h * 0.48],
          [w - 55, h * 0.48],
        ],
        10,
        '#1e293b',
        'GND',
        true
      );
    }
  }

  // 5. Top Copper Traces (F.Cu)
  if (showTopCu) {
    const vbatWidth = showMistakes ? 2.5 : level === 1 ? 13 : level === 2 ? 16 : 20;
    // +BATT (+3.7V) Heavy Power Rail from rear PH2.0 (+ pin) -> Bulk Cap -> 4 Motor + Pads
    drawTrace(
      [
        [w * 0.5 - 26, h - 48],
        [w * 0.5 - 26, h - 82],
        [54, h - 82],
        [54, 82],
        [w - 54, 82],
        [w - 54, h - 82],
        [w * 0.5 - 26, h - 82],
      ],
      vbatWidth,
      '#ef4444',
      'VBAT'
    );

    // 4x PWM Gate drive traces from MCU pins to MOSFET Gates
    corners.forEach((c) => {
      const mcuX = c.side < 0 ? 156 : w - 156;
      if (showMistakes) {
        // Bad 90-degree acute angle routing!
        drawTrace(
          [
            [mcuX, c.pwmY],
            [c.x, c.pwmY],
            [c.x, c.y + 18],
          ],
          3.5,
          '#f59e0b',
          'PWM'
        );
      } else {
        // Proper 45-degreechamfered routing
        const midX = (mcuX + c.x) * 0.5;
        drawTrace(
          [
            [mcuX, c.pwmY],
            [midX, c.pwmY],
            [c.x, c.y + (c.y < h / 2 ? 24 : -24)],
            [c.x, c.y],
          ],
          4.5,
          '#f59e0b',
          'PWM'
        );
      }

      // Switched Drain node (MOSFET Drain -> Motor(-) Pad & Schottky Anode)
      drawTrace(
        [
          [c.x, c.y - 14],
          [c.x + c.side * 22, c.y - 26],
        ],
        level >= 3 ? 11 : 8,
        '#22c55e',
        'DRAIN'
      );
    });

    // I2C SDA & SCL traces to central IMU
    drawTrace(
      [
        [156, h * 0.47],
        [205, h * 0.47],
        [w * 0.5 - 16, h * 0.45],
      ],
      3.8,
      '#a855f7',
      'I2C'
    );
    drawTrace(
      [
        [156, h * 0.52],
        [205, h * 0.52],
        [w * 0.5 - 16, h * 0.49],
      ],
      3.8,
      '#a855f7',
      'I2C'
    );

    // Level 3 & 4: 90-Ohm USB Differential Pair (D+ / D-) from rear USB-C to MCU
    if (level >= 3) {
      drawTrace(
        [
          [w * 0.5 - 7, h - 38],
          [w * 0.5 - 7, h * 0.62],
        ],
        3.2,
        '#ec4899',
        'USB_DIFF'
      );
      drawTrace(
        [
          [w * 0.5 + 7, h - 38],
          [w * 0.5 + 7, h * 0.62],
        ],
        3.2,
        '#ec4899',
        'USB_DIFF'
      );
    }
  }

  // 6. Pads, Vias, Mounting Holes & Component Footprints
  if (showPads) {
    // 4x M2 Corner Mounting Holes with Grounded Annular Rings & Via Stitching
    const mountPts = [
      [42, 42],
      [w - 42, 42],
      [42, h - 42],
      [w - 42, h - 42],
    ];
    mountPts.forEach(([mx, my]) => {
      ctx.fillStyle = '#e5be4a';
      ctx.beginPath();
      ctx.arc(mx, my, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.arc(mx, my, 9.5, 0, Math.PI * 2);
      ctx.fill();

      // Senior Lv.4 Via Ring around mounting hole
      if (level >= 3) {
        for (let a = 0; a < Math.PI * 2; a += Math.PI / 3) {
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(mx + Math.cos(a) * 13, my + Math.sin(a) * 13, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    });

    // Level 1 & 2: Dual-Row ESP32-S2 Mini Header Pads
    if (level <= 2) {
      for (let i = 0; i < 12; i++) {
        const py = 112 + i * 28;
        for (const px of [156, w - 156]) {
          ctx.fillStyle = level === 1 ? '#cbd5e1' : '#e5be4a';
          ctx.beginPath();
          ctx.arc(px, py, 8.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#090d16';
          ctx.beginPath();
          ctx.arc(px, py, 4.0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else {
      // Level 3 & 4: Bare QFN-56 ESP32-S2 IC Footprint + 9-Via Thermal Ground Pad
      const qfnX = w * 0.5;
      const qfnY = h * 0.63;
      ctx.fillStyle = '#e5be4a';
      ctx.fillRect(qfnX - 24, qfnY - 24, 48, 48);
      // 9 thermal vias inside exposed center pad
      ctx.fillStyle = '#0f172a';
      for (const vx of [-12, 0, 12]) {
        for (const vy of [-12, 0, 12]) {
          ctx.beginPath();
          ctx.arc(qfnX + vx, qfnY + vy, 3.0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Fine-pitch QFN perimeter pads
      ctx.fillStyle = '#fde047';
      for (let i = -20; i <= 20; i += 5) {
        ctx.fillRect(qfnX + i - 1.5, qfnY - 34, 3, 7);
        ctx.fillRect(qfnX + i - 1.5, qfnY + 27, 3, 7);
        ctx.fillRect(qfnX - 34, qfnY + i - 1.5, 7, 3);
        ctx.fillRect(qfnX + 27, qfnY + i - 1.5, 7, 3);
      }

      // Central QFN-24 IMU Footprint (MPU6050 / ICM-42688-P at exact Center of Gravity)
      const imuX = w * 0.5;
      const imuY = h * 0.45;
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.fillRect(imuX - 18, imuY - 18, 36, 36);
      ctx.strokeRect(imuX - 18, imuY - 18, 36, 36);
    }

    // 4 Corner MOSFET + Flyback Diode + Pull-down Resistor + Motor Solder Pads
    corners.forEach((c) => {
      // SOT-23 / DFN MOSFET Pads
      ctx.fillStyle = '#e5be4a';
      ctx.fillRect(c.x - 11, c.y - 6, 7, 12);
      ctx.fillRect(c.x + 4, c.y - 6, 7, 12);
      ctx.fillRect(c.x - 4, c.y - 18, 8, 9);

      // Large Motor M+ (Red) and M- (Blue) Solder Pads on outer edge
      const padEdgeX = c.side < 0 ? 44 : w - 44;
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.roundRect(padEdgeX - 12, c.y - 26, 24, 16, 4);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.roundRect(padEdgeX - 12, c.y - 4, 24, 16, 4);
      ctx.fill();

      // Level 4 High-Frequency 10uF MLCC Bypass Cap at each corner
      if (level === 4 && !showMistakes) {
        ctx.fillStyle = '#b45309';
        ctx.fillRect(c.x - 8, c.y + 16, 16, 8);
      }
    });

    // Level 2-4 Perimeter Ground Via Stitching
    if (level >= 2 && !showMistakes) {
      const step = level === 4 ? 28 : 48;
      for (let x = 76; x < w - 76; x += step) {
        for (const y of [28, h - 28]) {
          ctx.fillStyle = '#e5be4a';
          ctx.beginPath();
          ctx.arc(x, y, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#090d16';
          ctx.beginPath();
          ctx.arc(x, y, 2.0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Level 4 Senior DFM Fiducial Marks (3 corners) & Golden Test Points
    if (level === 4) {
      const fids = [
        [68, 42],
        [w - 68, 42],
        [68, h - 42],
      ];
      fids.forEach(([fx, fy]) => {
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(fx, fy, 7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(fx, fy, 2.8, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }

  // 7. Top Silkscreen Layer (F.SilkS)
  if (showSilk) {
    ctx.strokeStyle = 'rgba(255,255,255,0.82)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(20, 20, w - 40, h - 40, level >= 3 ? 22 : 10);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 16px "JetBrains Mono", monospace';
    ctx.fillText(`MICRO-X110 • PCB LV.${level}`, w * 0.5, 48);

    ctx.font = 'bold 12px "JetBrains Mono", monospace';
    ctx.fillStyle = '#e2e8f0';
    const subTag =
      level === 1
        ? '1-LAYER THT CARRIER'
        : level === 2
        ? '2-LAYER SMD + GND POUR'
        : level === 3
        ? 'INTEGRATED ESP32+IMU FC'
        : '4-LAYER SENIOR AIO FC • 90Ω IMPEDANCE';
    ctx.fillText(subTag, w * 0.5, 66);

    if (level >= 3) {
      ctx.strokeStyle = '#38bdf8';
      ctx.setLineDash([5, 4]);
      ctx.strokeRect(w * 0.31, 24, w * 0.38, 60);
      ctx.setLineDash([]);
      ctx.fillStyle = '#7dd3fc';
      ctx.font = 'bold 11px "JetBrains Mono", monospace';
      ctx.fillText('2.4GHz ANT KEEP-OUT (NO CU)', w * 0.5, 80);
    }

    corners.forEach((c, idx) => {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px "JetBrains Mono", monospace';
      ctx.textAlign = c.side < 0 ? 'left' : 'right';
      const lx = c.side < 0 ? 32 : w - 32;
      ctx.fillText(c.tag, lx, c.y - 34);
      ctx.font = '11px "JetBrains Mono", monospace';
      ctx.fillStyle = '#fde68a';
      ctx.fillText(`Q${idx + 1} • D${idx + 1} • R${idx + 1}(10k)`, c.x, c.y + 34);
    });

    // Rear Battery Connector Label
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fca5a5';
    ctx.font = 'bold 13px "JetBrains Mono", monospace';
    ctx.fillText('+BATT (3.7V)', w * 0.5 - 48, h - 26);
    ctx.fillStyle = '#93c5fd';
    ctx.fillText('GND (-)', w * 0.5 + 48, h - 26);
  }

  // 8. Animated Current Flow & Beginner Mistake Warning Markers
  if (time > 0) {
    // Animated electron pulses along +BATT rail
    const pulse = (time * 120) % 160;
    ctx.fillStyle = '#fef08a';
    for (let p = pulse; p < h - 100; p += 80) {
      ctx.beginPath();
      ctx.arc(54, h - 82 - p * 0.65, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(w - 54, h - 82 - p * 0.65, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (showMistakes) {
    const badges = [
      { x: 54, y: 260, text: '⚠ รางไฟ 0.25mm ร้อนไหม้!' },
      { x: 108, y: 148, text: '⚠ ไม่มี R 10k Pull-down!' },
      { x: w * 0.5, y: 55, text: '⚠ ทองแดงบังเสา Wi-Fi!' },
      { x: w * 0.5, y: h * 0.48, text: '⚠ GND ถูกตัดขาดใต้ IMU!' },
    ];
    badges.forEach((b) => {
      ctx.fillStyle = 'rgba(220, 38, 38, 0.92)';
      ctx.beginPath();
      ctx.roundRect(b.x - 82, b.y - 13, 164, 24, 6);
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px "Noto Sans Thai", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(b.text, b.x, b.y + 3);
    });
  }
}

/**
 * 3D Multi-Layer Interactive PCB Stackup Assembly for the 3D Viewport Workbench!
 * Allows peeling apart Top Components, F.Cu, Inner GND Plane, Inner PWR Plane, FR-4 Core, and B.Cu.
 */
export class PCBStudio3D {
  root: THREE.Group;
  stackGroup: THREE.Group;
  level: number;
  maskId: string;
  layerExplode: number;
  targetLayerExplode: number;
  showMistakes: boolean;
  highlightNet: string | null;
  layerVis: Record<string, boolean>;
  topCanvas: HTMLCanvasElement;
  topCtx: CanvasRenderingContext2D;
  topTexture: THREE.CanvasTexture;
  fr4Mat: THREE.MeshStandardMaterial;
  topFaceMat: THREE.MeshStandardMaterial;
  coreMesh: THREE.Mesh;
  fcuMesh: THREE.Mesh;
  in1GndMesh: THREE.Mesh;
  in2PwrMesh: THREE.Mesh;
  bcuMesh: THREE.Mesh;
  compsGroup: THREE.Group;

  constructor() {
    this.root = new THREE.Group();
    this.root.name = 'PCBStudio3DWorkbench';
    this.root.visible = false;

    this.level = 1;
    this.maskId = 'green';
    this.layerExplode = 0;
    this.targetLayerExplode = 0;
    this.showMistakes = false;
    this.highlightNet = null;
    this.layerVis = {
      topCu: true,
      botCu: true,
      in1Gnd: true,
      in2Pwr: true,
      silk: true,
      comps: true,
    };

    const { canvas, ctx } = createCanvas(640, 680);
    this.topCanvas = canvas;
    this.topCtx = ctx;
    this.topTexture = new THREE.CanvasTexture(this.topCanvas);
    this.topTexture.colorSpace = THREE.SRGBColorSpace;
    this.topTexture.anisotropy = 8;

    this._build3DStackup();
    this.refreshPCBTexture();
  }

  _build3DStackup() {
    // Scale 2.6x so 32x34mm PCB fills the 3D Studio Workbench with crisp macro detail
    const S = 2.6;
    const W = 32.0 * S;
    const L = 34.0 * S;

    this.stackGroup = new THREE.Group();
    this.stackGroup.position.set(0, 22, 0);
    this.root.add(this.stackGroup);

    // 1. FR-4 Core Substrate
    this.fr4Mat = new THREE.MeshStandardMaterial({
      color: 0x0f5e36,
      roughness: 0.55,
      metalness: 0.1,
    });
    this.topFaceMat = new THREE.MeshStandardMaterial({
      map: this.topTexture,
      roughness: 0.34,
      metalness: 0.18,
    });
    const coreMats = [
      this.fr4Mat,
      this.fr4Mat,
      this.topFaceMat,
      this.topFaceMat,
      this.fr4Mat,
      this.fr4Mat,
    ];
    this.coreMesh = new THREE.Mesh(new THREE.BoxGeometry(W, 3.6, L), coreMats);
    this.stackGroup.add(this.coreMesh);

    // 2. F.Cu Top Copper Peel Layer
    this.fcuMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(W * 0.96, L * 0.96),
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        roughness: 0.25,
        metalness: 0.85,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
      })
    );
    this.fcuMesh.rotation.x = -Math.PI / 2;
    this.fcuMesh.position.y = 2.0;
    this.stackGroup.add(this.fcuMesh);

    // 3. In1.Cu Solid Ground Plane (Level 4)
    this.in1GndMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(W * 0.94, L * 0.94),
      new THREE.MeshStandardMaterial({
        color: 0x0284c7,
        roughness: 0.28,
        metalness: 0.88,
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide,
      })
    );
    this.in1GndMesh.rotation.x = -Math.PI / 2;
    this.stackGroup.add(this.in1GndMesh);

    // 4. In2.Cu Split Power Plane (Level 4)
    this.in2PwrMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(W * 0.94, L * 0.94),
      new THREE.MeshStandardMaterial({
        color: 0xa855f7,
        roughness: 0.28,
        metalness: 0.88,
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide,
      })
    );
    this.in2PwrMesh.rotation.x = -Math.PI / 2;
    this.stackGroup.add(this.in2PwrMesh);

    // 5. B.Cu Bottom Copper Ground / High-Current Layer
    this.bcuMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(W * 0.96, L * 0.96),
      new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        roughness: 0.28,
        metalness: 0.85,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
      })
    );
    this.bcuMesh.rotation.x = -Math.PI / 2;
    this.bcuMesh.position.y = -2.0;
    this.stackGroup.add(this.bcuMesh);

    // 6. Top 3D Electronic Components Group (adapts dynamically to Level 1..4)
    this.compsGroup = new THREE.Group();
    this.compsGroup.position.y = 1.8;
    this.stackGroup.add(this.compsGroup);

    this._rebuild3DComponents();
  }

  _rebuild3DComponents() {
    while (this.compsGroup.children.length > 0) {
      this.compsGroup.remove(this.compsGroup.children[0]);
    }

    const epoxyMat = new THREE.MeshStandardMaterial({ color: 0x14171f, roughness: 0.3, metalness: 0.15 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xe5be4a, roughness: 0.2, metalness: 0.92 });
    const silverMat = new THREE.MeshStandardMaterial({ color: 0xdce4ee, roughness: 0.2, metalness: 0.92 });
    const ceramicMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.4, metalness: 0.1 });

    // 4 Corner MOSFETs + Diodes + Pull-downs
    const corners = [
      [-26, -26],
      [26, -26],
      [-26, 24],
      [26, 24],
    ];
    corners.forEach(([cx, cz]) => {
      // SOT-23 or DFN2020 MOSFET
      const mos = new THREE.Mesh(
        new THREE.BoxGeometry(this.level === 4 ? 5.2 : 7.2, 2.4, this.level === 4 ? 5.2 : 4.2),
        epoxyMat
      );
      mos.position.set(cx, 1.2, cz);
      this.compsGroup.add(mos);

      // Flyback Schottky Diode (THT Cylinder in Lv.1, SMD SOD-123 in Lv.2-4)
      if (this.level === 1) {
        const d = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 10, 16), epoxyMat);
        d.rotation.z = Math.PI / 2;
        d.position.set(cx, 3.0, cz + (cz < 0 ? 7 : -7));
        this.compsGroup.add(d);
      } else {
        const d = new THREE.Mesh(new THREE.BoxGeometry(6.5, 2.2, 3.4), epoxyMat);
        d.position.set(cx, 1.1, cz + (cz < 0 ? 6.5 : -6.5));
        this.compsGroup.add(d);
      }

      // 10k Pull-Down Resistor (hidden if showMistakes is active!)
      if (!this.showMistakes) {
        const r = new THREE.Mesh(
          new THREE.BoxGeometry(this.level === 1 ? 9.0 : 4.6, 1.6, 2.6),
          ceramicMat
        );
        r.position.set(cx, 0.9, cz + (cz < 0 ? -6.5 : 6.5));
        this.compsGroup.add(r);
      }
    });

    // Bulk Capacitor at rear/front + Integrated QFN MCU & IMU in Level 3 & 4
    if (this.level <= 2) {
      // Female Headers for ESP32-S2 Mini module
      for (const hx of [-21, 21]) {
        const hdr = new THREE.Mesh(new THREE.BoxGeometry(5.5, 9.5, 54), epoxyMat);
        hdr.position.set(hx, 4.75, 0);
        this.compsGroup.add(hdr);
      }
      // Electrolytic Cap 470uF
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.2, 18, 24), epoxyMat);
      cap.rotation.z = Math.PI / 2;
      cap.position.set(0, 6.4, -29);
      this.compsGroup.add(cap);
    } else {
      // Integrated Bare ESP32-S2 QFN-56 Chip
      const mcu = new THREE.Mesh(new THREE.BoxGeometry(16, 2.2, 16), epoxyMat);
      mcu.position.set(0, 1.1, 10);
      this.compsGroup.add(mcu);

      // Central Onboard IMU QFN-24 at exact Center of Gravity (0,0) with gold index dot
      const imu = new THREE.Mesh(new THREE.BoxGeometry(9.5, 2.0, 9.5), epoxyMat);
      imu.position.set(0, 1.0, -4);
      this.compsGroup.add(imu);
      const dot = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 2.2, 12), goldMat);
      dot.position.set(-3, 1.1, -7);
      this.compsGroup.add(dot);

      // SMD USB-C Connector at rear edge
      const usbc = new THREE.Mesh(new THREE.BoxGeometry(20, 6.5, 14), silverMat);
      usbc.position.set(0, 3.25, 34);
      this.compsGroup.add(usbc);

      // SOT-23-5 3.3V LDO + 0603 Decoupling MLCC array
      const ldo = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.2, 4.2), epoxyMat);
      ldo.position.set(-14, 1.1, 22);
      this.compsGroup.add(ldo);
    }
  }

  setLevel(lvl) {
    this.level = Number(lvl) || 1;
    this._rebuild3DComponents();
    this.refreshPCBTexture();
  }

  setSolderMask(maskId) {
    this.maskId = maskId;
    const found = PCB_SOLDER_MASKS.find((m) => m.id === maskId) || PCB_SOLDER_MASKS[0];
    this.fr4Mat.color.setHex(found.hex);
    this.refreshPCBTexture();
  }

  setMistakesMode(enabled) {
    this.showMistakes = enabled;
    this._rebuild3DComponents();
    this.refreshPCBTexture();
  }

  setHighlightNet(netId) {
    this.highlightNet = this.highlightNet === netId ? null : netId;
    this.refreshPCBTexture();
    return this.highlightNet;
  }

  setLayerExplode(pct01) {
    this.targetLayerExplode = THREE.MathUtils.clamp(pct01, 0, 1);
  }

  toggleLayer(key) {
    this.layerVis[key] = !this.layerVis[key];
    this.refreshPCBTexture();
    return this.layerVis[key];
  }

  refreshPCBTexture(time = 0) {
    const mask = PCB_SOLDER_MASKS.find((m) => m.id === this.maskId) || PCB_SOLDER_MASKS[0];
    renderPCBCanvasLayout(this.topCtx, this.topCanvas.width, this.topCanvas.height, {
      level: this.level,
      maskColor: mask.css,
      showTopCu: this.layerVis.topCu,
      showBotCu: this.layerVis.botCu,
      showIn1Gnd: this.layerVis.in1Gnd,
      showIn2Pwr: this.layerVis.in2Pwr,
      showSilk: this.layerVis.silk,
      showPads: true,
      showMistakes: this.showMistakes,
      highlightNet: this.highlightNet,
      time,
    });
    this.topTexture.needsUpdate = true;

    this.compsGroup.visible = this.layerVis.comps;
    this.fcuMesh.visible = this.layerVis.topCu && this.layerExplode > 0.04;
    this.bcuMesh.visible = this.layerVis.botCu && this.layerExplode > 0.04;
    this.in1GndMesh.visible = this.level === 4 && this.layerVis.in1Gnd && this.layerExplode > 0.04;
    this.in2PwrMesh.visible = this.level === 4 && this.layerVis.in2Pwr && this.layerExplode > 0.04;
  }

  update(dt) {
    if (!this.root.visible) return;
    const diff = this.targetLayerExplode - this.layerExplode;
    if (Math.abs(diff) > 0.001) {
      this.layerExplode += diff * Math.min(1, dt * 8.0);
    } else {
      this.layerExplode = this.targetLayerExplode;
    }

    const e = this.layerExplode;
    this.compsGroup.position.y = 1.9 + e * 38;
    this.fcuMesh.position.y = 1.9 + e * 22;
    this.coreMesh.position.y = 0;
    this.in1GndMesh.position.y = -e * 12;
    this.in2PwrMesh.position.y = -e * 24;
    this.bcuMesh.position.y = -1.9 - e * 36;

    this.fcuMesh.visible = this.layerVis.topCu && e > 0.04;
    this.bcuMesh.visible = this.layerVis.botCu && e > 0.04;
    this.in1GndMesh.visible = this.level === 4 && this.layerVis.in1Gnd && e > 0.04;
    this.in2PwrMesh.visible = this.level === 4 && this.layerVis.in2Pwr && e > 0.04;
  }
}

/**
 * Generates an authentic KiCad 7/8 (.kicad_pcb) S-Expression Board File for any Level (1..4)
 */
export function generateKiCadPCBContent(level = 1) {
  const info = PCB_LEVELS[level] || PCB_LEVELS[1];
  const is4L = level === 4;
  return `(kicad_pcb (version 20221018) (generator "micro_x110_pcb_studio_lv${level}")
  (general
    (thickness ${level === 4 ? '1.0' : level === 3 ? '1.2' : '1.6'})
  )
  (paper "A4")
  (title_block
    (title "${info.titleEn}")
    (date "2026-11-27")
    (rev "v${level}.0")
    (company "MICRO-X110 DIY Drone PCB Learning Lab")
    (comment 1 "${info.titleTh}")
    (comment 2 "Layers: ${info.layersCount} | Min Trace: ${info.minTraceMm}mm | Power Rail: ${info.powerTraceMm}mm")
  )
  (layers
    (0 "F.Cu" signal)
    ${is4L ? '(1 "In1.Cu" power "GND_PLANE")\n    (2 "In2.Cu" power "PWR_PLANE")' : ''}
    (31 "B.Cu" signal)
    (36 "B.SilkS" user "B.Silkscreen")
    (37 "F.SilkS" user "F.Silkscreen")
    (38 "B.Mask" user)
    (39 "F.Mask" user)
    (44 "Edge.Cuts" user)
  )
  (setup
    (pad_to_mask_clearance 0.05)
    (pcbplotparams
      (layerselection 0x00010fc_ffffffff)
      (usegerberextensions true)
    )
  )
  (net 0 "")
  (net 1 "+BATT_3V7")
  (net 2 "GND")
  (net 3 "M1_PWM_GPIO3")
  (net 4 "M2_PWM_GPIO5")
  (net 5 "M3_PWM_GPIO7")
  (net 6 "M4_PWM_GPIO9")
  (net 7 "M1_DRAIN")
  (net 8 "M2_DRAIN")
  (net 9 "M3_DRAIN")
  (net 10 "M4_DRAIN")
  (net 11 "I2C_SDA_GPIO8")
  (net 12 "I2C_SCL_GPIO11")
  (net 13 "+3V3_CLEAN")

  (gr_rect (start 100.0 100.0) (end 132.0 134.0) (layer "Edge.Cuts") (width 0.15))
  (gr_text "MICRO-X110 PCB LV.${level} (${info.badge})" (at 116.0 103.2) (layer "F.SilkS")
    (effects (font (size 1.2 1.2) (thickness 0.22)))
  )

  (segment (start 114.5 131.0) (end 104.0 131.0) (width ${info.powerTraceMm}) (layer "F.Cu") (net 1))
  (segment (start 104.0 131.0) (end 104.0 105.0) (width ${info.powerTraceMm}) (layer "F.Cu") (net 1))
  (segment (start 104.0 105.0) (end 128.0 105.0) (width ${info.powerTraceMm}) (layer "F.Cu") (net 1))
  (segment (start 128.0 105.0) (end 128.0 131.0) (width ${info.powerTraceMm}) (layer "F.Cu") (net 1))

  (segment (start 108.5 112.0) (end 105.5 109.0) (width ${info.minTraceMm}) (layer "F.Cu") (net 3))
  (segment (start 123.5 112.0) (end 126.5 109.0) (width ${info.minTraceMm}) (layer "F.Cu") (net 4))
  (segment (start 108.5 123.0) (end 105.5 126.0) (width ${info.minTraceMm}) (layer "F.Cu") (net 5))
  (segment (start 123.5 123.0) (end 126.5 126.0) (width ${info.minTraceMm}) (layer "F.Cu") (net 6))

  (zone (net 2) (net_name "GND") (layer "${is4L ? 'In1.Cu' : 'B.Cu'}")
    (connect_pads (clearance 0.25))
    (min_thickness 0.2)
    (fill yes (thermal_gap 0.3) (thermal_bridge_width 0.35))
    (polygon (pts (xy 100.5 100.5) (xy 131.5 100.5) (xy 131.5 133.5) (xy 100.5 133.5)))
  )
)
`;
}
