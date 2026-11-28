import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  COMPONENT_LIBRARY,
  COMPONENT_DOCS,
  getTemplate,
  getContextualValueHint,
  WebPCBBuilderEngine,
  type BuilderTool,
  type CopperLayer,
} from './builder/webPcbBuilder';
import {
  PCB_LEVELS,
  PCB_SOLDER_MASKS,
  PCB_NET_INSPECTOR,
  DRC_CHALLENGES,
} from './data/pcbLearningData';
import {
  PCBStudio3D,
  renderPCBCanvasLayout,
  generateKiCadPCBContent,
} from './models/pcbStudioBuilder';
import {
  MosfetOscilloscopeSim,
  ThermalTraceSim,
  EMISignalIntegritySim,
  InteractiveRouterSandbox,
  PowerIntegritySim,
  HighSpeedDiffPairSim,
} from './sim/pcbSimulations';
import {
  compileTsCircuitLevel,
  type CompiledTsCircuitBoard,
  type PCBLevelNumber,
} from './circuits/tscircuitEngine';
import {
  generateJlcpcbBomCsv,
  generateJlcpcbCplCsv,
  triggerTextDownload,
} from './circuits/jlcpcbExporter';

const $ = <T extends HTMLElement = HTMLElement>(id: string): T =>
  document.getElementById(id) as T;

const elToast = $('toast');
let toastTimer: ReturnType<typeof setTimeout> | undefined;
function showToast(msg: string) {
  elToast.textContent = msg;
  elToast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => elToast.classList.remove('show'), 3200);
}

// ============================================================================
// TOP WORKSPACE SWITCHER (Build PCB CAD | 6 Physics Labs | Lv.1->Senior)
// ============================================================================
let activeWorkspace: 'ws-builder' | 'ws-labs' | 'ws-academy' = 'ws-builder';
let academyInitialized = false;

document.querySelectorAll<HTMLElement>('#workspace-switcher .ws-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    activeWorkspace = btn.dataset.ws as typeof activeWorkspace;
    document.querySelectorAll('#workspace-switcher .ws-tab').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.workspace').forEach((w) => w.classList.remove('active'));
    btn.classList.add('active');
    $(activeWorkspace).classList.add('active');

    if (activeWorkspace === 'ws-builder') {
      requestAnimationFrame(resizeBuilderCanvas);
    } else if (activeWorkspace === 'ws-labs') {
      if (activeSimLab === 'sim-router') routerSandbox.draw();
      ensureAnimLoopRunning();
    } else if (activeWorkspace === 'ws-academy') {
      if (!academyInitialized) {
        academyInitialized = true;
        syncPCBLevelUI(1);
      }
      if (activeTscView === 'pcb-3d') requestAnimationFrame(resize3DViewport);
      ensureAnimLoopRunning();
    }
  });
});

// ============================================================================
// WORKSPACE 1: INTERACTIVE WEB PCB BUILDER (CAD EDITOR)
// ============================================================================
const builderCanvas = $<HTMLCanvasElement>('pcb-builder-canvas');
const libListEl = $('comp-library-list');
const propRef = $<HTMLInputElement>('prop-ref');
const propVal = $<HTMLInputElement>('prop-val');
const propX = $<HTMLInputElement>('prop-x');
const propY = $<HTMLInputElement>('prop-y');

const builder = new WebPCBBuilderEngine(builderCanvas, refreshBuilderPanels);

function resizeBuilderCanvas() {
  const host = builderCanvas.parentElement;
  if (!host) return;
  const rect = host.getBoundingClientRect();
  if (rect.width < 40 || rect.height < 40) return;
  builder.resize(rect.width, rect.height);
}

const builderRO = new ResizeObserver(() => resizeBuilderCanvas());
if (builderCanvas.parentElement) {
  builderRO.observe(builderCanvas.parentElement);
}

// Populate Component Library Palette
COMPONENT_LIBRARY.forEach((tpl) => {
  const btn = document.createElement('button');
  btn.className = 'lib-item';
  btn.dataset.ctype = tpl.type;
  btn.innerHTML = `
    <div>
      <strong>${tpl.label}</strong>
      <small>${tpl.footprint} • ${tpl.pads.length} pads • ${tpl.lcsc}</small>
    </div>
    <span class="lib-tag">${tpl.category}</span>
  `;
  btn.addEventListener('click', () => {
    builder.placingType = builder.placingType === tpl.type ? null : tpl.type;
    refreshBuilderPanels();
    if (builder.placingType) {
      showToast(`คลิกบนบอร์ดเพื่อวาง "${tpl.label}" (คลิกขวาเพื่อยกเลิก)`);
    }
  });
  libListEl.appendChild(btn);
});

// Starter Presets
document.querySelectorAll<HTMLElement>('[data-preset]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const preset = btn.dataset.preset as 'blank' | 'led-blinker' | 'mosfet-driver' | 'senior-fc';
    document.querySelectorAll('[data-preset]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    builder.loadPreset(preset);
    $<HTMLInputElement>('inp-board-w').value = String(builder.boardW);
    $<HTMLInputElement>('inp-board-h').value = String(builder.boardH);
    showToast(`โหลดเทมเพลต "${btn.textContent}" เรียบร้อย!`);
  });
});

// Board Dimensions & Mask Swatches
$('inp-board-w').addEventListener('input', (e) => {
  builder.boardW = Math.max(20, Math.min(120, Number((e.target as HTMLInputElement).value) || 46));
  builder.render();
  refreshBuilderPanels();
});
$('inp-board-h').addEventListener('input', (e) => {
  builder.boardH = Math.max(20, Math.min(100, Number((e.target as HTMLInputElement).value) || 36));
  builder.render();
  refreshBuilderPanels();
});

const builderMaskWrap = $('builder-mask-swatches');
PCB_SOLDER_MASKS.forEach((m) => {
  const dot = document.createElement('button');
  dot.className = `swatch${m.id === 'matteBlack' ? ' active' : ''}`;
  dot.title = m.nameTh;
  dot.style.background = m.css;
  dot.addEventListener('click', () => {
    builderMaskWrap.querySelectorAll('.swatch').forEach((s) => s.classList.remove('active'));
    dot.classList.add('active');
    builder.maskTheme = m.id;
    builder.render();
  });
  builderMaskWrap.appendChild(dot);
});

$('b-tog-pour').addEventListener('click', (e) => {
  builder.showGndPour = !builder.showGndPour;
  (e.currentTarget as HTMLElement).classList.toggle('active', builder.showGndPour);
  builder.render();
});
$('b-tog-grid').addEventListener('click', (e) => {
  builder.showGrid = !builder.showGrid;
  (e.currentTarget as HTMLElement).classList.toggle('active', builder.showGrid);
  builder.render();
});
$('b-tog-silk').addEventListener('click', (e) => {
  builder.showSilk = !builder.showSilk;
  (e.currentTarget as HTMLElement).classList.toggle('active', builder.showSilk);
  builder.render();
});

// Floating CAD Toolbar
function setBuilderTool(tool: BuilderTool) {
  builder.tool = tool;
  builder.placingType = null;
  builder.activeRoutePts = [];
  document.querySelectorAll<HTMLElement>('[data-btool]').forEach((b) => {
    b.classList.toggle('active', b.dataset.btool === tool);
  });
  refreshBuilderPanels();
  builder.render();
}

document.querySelectorAll<HTMLElement>('[data-btool]').forEach((btn) => {
  btn.addEventListener('click', () => setBuilderTool(btn.dataset.btool as BuilderTool));
});

document.querySelectorAll<HTMLElement>('[data-blayer]').forEach((btn) => {
  btn.addEventListener('click', () => {
    builder.activeLayer = btn.dataset.blayer as CopperLayer;
    document.querySelectorAll('[data-blayer]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
  });
});

$('sel-trace-width').addEventListener('change', (e) => {
  builder.traceWidthMm = Number((e.target as HTMLSelectElement).value);
});
$('sel-trace-net').addEventListener('change', (e) => {
  builder.activeNet = (e.target as HTMLSelectElement).value;
});
$('b-btn-rotate').addEventListener('click', () => builder.rotateSelected());
$('b-btn-undo').addEventListener('click', () => builder.undo());
$('b-btn-zout').addEventListener('click', () => builder.zoomBy(0.8));
$('b-btn-zin').addEventListener('click', () => builder.zoomBy(1.25));
$('b-btn-fit').addEventListener('click', () => builder.resetCamera());

// Right Property Inspector Form
[propRef, propVal, propX, propY].forEach((inp) => {
  inp.addEventListener('input', () => {
    const c = builder.components.find((item) => item.id === builder.selectedCompId);
    if (!c) return;
    c.ref = propRef.value || c.ref;
    c.value = propVal.value || c.value;
    c.x = Number(propX.value) || 0;
    c.y = -(Number(propY.value) || 0);
    builder.render();
    refreshBuilderPanels(false);
  });
});
$('prop-rotate').addEventListener('click', () => builder.rotateSelected());
$('prop-delete').addEventListener('click', () => builder.deleteSelected());
$('btn-copy-tsx').addEventListener('click', async () => {
  await navigator.clipboard.writeText(builder.generateLiveTsCircuitTSX());
  showToast('คัดลอกโค้ด tscircuit TSX ลง Clipboard เรียบร้อย!');
});

function refreshBuilderPanels(syncInputs = true) {
  // Highlight active placing component
  libListEl.querySelectorAll<HTMLElement>('.lib-item').forEach((el) => {
    el.classList.toggle('placing', el.dataset.ctype === builder.placingType);
  });

  // Inspector + Selected / Placing Component Engineering Guide
  const sel = builder.components.find((c) => c.id === builder.selectedCompId);
  const guideType = sel ? sel.type : builder.placingType;
  const guideEl = $('builder-comp-guide');

  $('builder-inspector-empty').style.display = sel || guideType ? 'none' : 'block';
  $('builder-inspector-form').style.display = sel ? 'flex' : 'none';
  if (sel && syncInputs) {
    propRef.value = sel.ref;
    propVal.value = sel.value;
    propX.value = sel.x.toFixed(1);
    propY.value = (-sel.y).toFixed(1);
  }

  if (guideType) {
    const tpl = getTemplate(guideType);
    const doc = COMPONENT_DOCS[guideType];
    const valHint = sel ? getContextualValueHint(guideType, sel.value) : null;
    guideEl.style.display = 'flex';
    guideEl.innerHTML = doc
      ? `
        <div class="cg-header">
          <strong>${sel ? `${sel.ref} • ` : ''}${tpl.label}</strong>
          <span class="cg-lcsc">${tpl.footprint} • ${tpl.lcsc}</span>
        </div>
        <div class="cg-role"><strong>หน้าที่หลัก:</strong> ${doc.roleTh}<br/><small style="color:#94a3b8;">สเปก: ${doc.specsTh}</small></div>
        ${valHint ? `<div class="cg-val-hint">🎯 <strong>วิเคราะห์ค่า ${sel?.value}:</strong> ${valHint}</div>` : ''}
        <div class="cg-subhead">ผังขาพิน & การต่อวงจร (${tpl.pads.length} Pads)</div>
        <ul class="cg-pin-list">
          ${doc.pinGuideTh.map((p) => `<li>${p}</li>`).join('')}
        </ul>
        <div class="cg-tip">💡 <strong>เทคนิคจัดวาง Senior:</strong> ${doc.seniorTipTh}</div>
        <div class="cg-pitfall">⚠ <strong>ระวังจุดพลาด:</strong> ${doc.pitfallTh}</div>
      `
      : '';
  } else {
    guideEl.style.display = 'none';
  }

  // Live DRC Report
  const drc = builder.runLiveDRC();
  $('builder-stats-badge').textContent = `${drc.stats.comps} Parts • ${drc.stats.traces} Traces • ${drc.stats.vias} Vias`;
  $('builder-drc-score').textContent = `${drc.score}%`;
  const bar = $('builder-drc-bar');
  bar.style.width = `${drc.score}%`;
  bar.style.background =
    drc.score >= 85
      ? 'linear-gradient(90deg, #22c55e, #38bdf8)'
      : drc.score >= 55
      ? 'linear-gradient(90deg, #f59e0b, #f97316)'
      : '#ef4444';

  $('builder-drc-list').innerHTML = drc.errors
    .map((e) => `<div class="drc-pill ${e.level}">${e.text}</div>`)
    .join('');

  // Live tscircuit TSX
  $('builder-live-tsx').textContent = builder.generateLiveTsCircuitTSX();
}

// Keyboard Shortcuts for Pro CAD Speed
window.addEventListener('keydown', (e) => {
  if (activeWorkspace !== 'ws-builder') return;
  if (document.activeElement instanceof HTMLInputElement) return;
  const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && k === 'z') {
    e.preventDefault();
    builder.undo();
  } else if (k === 'v') setBuilderTool('select');
  else if (k === 'w') setBuilderTool('route');
  else if (k === 'x') setBuilderTool('via');
  else if (k === 'd') setBuilderTool('delete');
  else if (k === 'r') builder.rotateSelected();
  else if (k === 'delete' || k === 'backspace') builder.deleteSelected();
  else if (k === 'escape') {
    builder.placingType = null;
    builder.activeRoutePts = [];
    setBuilderTool('select');
  }
});

// ============================================================================
// WORKSPACE 2: 6 REAL-TIME PHYSICS SIMULATION LABS (60 FPS)
// ============================================================================
let activeSimLab = 'sim-mosfet';
const mosfetSim = new MosfetOscilloscopeSim($<HTMLCanvasElement>('canvas-sim-mosfet'));
const thermalSim = new ThermalTraceSim($<HTMLCanvasElement>('canvas-sim-thermal'));
const emiSim = new EMISignalIntegritySim($<HTMLCanvasElement>('canvas-sim-emi'));
const piSim = new PowerIntegritySim($<HTMLCanvasElement>('canvas-sim-pi'));
const siSim = new HighSpeedDiffPairSim($<HTMLCanvasElement>('canvas-sim-si'));

const routerScoreEl = $('router-score');
const routerErrorsEl = $('router-errors');
const routerSandbox = new InteractiveRouterSandbox(
  $<HTMLCanvasElement>('canvas-sim-router'),
  (report) => {
    routerScoreEl.textContent = `DRC Score: ${report.score}%`;
    if (report.passed) {
      routerErrorsEl.className = 'router-errors pass';
      routerErrorsEl.innerHTML = '🏆 ผ่านมาตรฐาน Senior DRC 100%! ลายไฟใหญ่ 2.5mm, ไม่บังเสา Wi-Fi, หักมุม 45° และครบทุกสัญญาณ!';
    } else {
      routerErrorsEl.className = 'router-errors';
      routerErrorsEl.innerHTML = report.errors.map((e) => `<div>${e}</div>`).join('');
    }
  }
);

document.querySelectorAll<HTMLElement>('#sim-lab-switcher .lab-nav-card').forEach((btn) => {
  btn.addEventListener('click', () => {
    activeSimLab = btn.dataset.simlab!;
    document.querySelectorAll('#sim-lab-switcher .lab-nav-card').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.sim-pane').forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    $(activeSimLab).classList.add('active');
    if (activeSimLab === 'sim-router') routerSandbox.draw();
  });
});

// Lab 1 bindings
const sim1Insight = $('sim1-insight');
function refreshSim1Insight() {
  const s = mosfetSim.state;
  if (!s.hasDiode) sim1Insight.innerHTML = '🔥 <strong>ไม่มีไดโอด Flyback (1N5819):</strong> แรงดัน Back-EMF พุ่งทะลุ 20V Max ของ MOSFET จนพัง!';
  else if (!s.hasPullDown) sim1Insight.innerHTML = '⚠ <strong>ถอด R 10kΩ Pull-Down ออก:</strong> กด <strong>Boot</strong> จะเห็นขา Gate ลอยและมอเตอร์พุ่งหมุนเอง!';
  else if (!s.hasBulkCap) sim1Insight.innerHTML = '⚠ <strong>ถอด Cap 470µF ออก:</strong> กด <strong>เร่งเต็ม 100%</strong> ไฟจะตกต่ำกว่า 2.95V จน MCU รีเซ็ต!';
  else if (s.rGate < 10) sim1Insight.innerHTML = '〰️ <strong>R_gate ต่ำเกินไป:</strong> เกิด Gate Ringing ความถี่สูง ลองปรับเป็น 22Ω–33Ω';
  else sim1Insight.innerHTML = '✅ <strong>วงจรสมบูรณ์ระดับ Senior:</strong> ไดโอดคุม Back-EMF ≤ 4.2V, R 10kΩ ล็อก Gate นิ่ง, Cap 470µF กันไฟตก และ R_gate 22Ω ตัด Ringing เรียบเนียน!';
}
$('sim1-tog-diode').addEventListener('click', (e) => {
  const el = e.currentTarget as HTMLElement;
  mosfetSim.state.hasDiode = !mosfetSim.state.hasDiode;
  el.classList.toggle('active', mosfetSim.state.hasDiode);
  el.classList.toggle('danger', !mosfetSim.state.hasDiode);
  el.textContent = mosfetSim.state.hasDiode ? '✅ ไดโอด 1N5819 (Flyback)' : '❌ ถอดไดโอด 1N5819 ออก!';
  refreshSim1Insight();
});
$('sim1-tog-pulldown').addEventListener('click', (e) => {
  const el = e.currentTarget as HTMLElement;
  mosfetSim.state.hasPullDown = !mosfetSim.state.hasPullDown;
  el.classList.toggle('active', mosfetSim.state.hasPullDown);
  el.classList.toggle('danger', !mosfetSim.state.hasPullDown);
  el.textContent = mosfetSim.state.hasPullDown ? '✅ R 10kΩ Pull-Down' : '❌ ถอด R 10kΩ ออก!';
  refreshSim1Insight();
});
$('sim1-tog-cap').addEventListener('click', (e) => {
  const el = e.currentTarget as HTMLElement;
  mosfetSim.state.hasBulkCap = !mosfetSim.state.hasBulkCap;
  el.classList.toggle('active', mosfetSim.state.hasBulkCap);
  el.classList.toggle('danger', !mosfetSim.state.hasBulkCap);
  el.textContent = mosfetSim.state.hasBulkCap ? '✅ Cap 470µF กันไฟตก' : '❌ ถอด Cap 470µF ออก!';
  refreshSim1Insight();
});
$('sim1-btn-boot').addEventListener('click', () => { mosfetSim.triggerBootTest(); refreshSim1Insight(); });
$('sim1-btn-punch').addEventListener('click', () => { mosfetSim.triggerThrottlePunch(); refreshSim1Insight(); });
$('sim1-duty').addEventListener('input', (e) => { mosfetSim.state.duty = Number((e.target as HTMLInputElement).value); $('sim1-duty-val').textContent = `${mosfetSim.state.duty}%`; });
$('sim1-freq').addEventListener('input', (e) => { mosfetSim.state.freqKhz = Number((e.target as HTMLInputElement).value); $('sim1-freq-val').textContent = `${mosfetSim.state.freqKhz} kHz`; });
$('sim1-rgate').addEventListener('input', (e) => { mosfetSim.state.rGate = Number((e.target as HTMLInputElement).value); $('sim1-rgate-val').textContent = `${mosfetSim.state.rGate} Ω`; refreshSim1Insight(); });

// Lab 2 bindings
const sim2Insight = $('sim2-insight');
function refreshSim2Insight() {
  const phys = thermalSim.computePhysics();
  sim2Insight.innerHTML =
    phys.maxTempC >= 130
      ? `🔥 <strong>ลายทองแดงไหม้ (${phys.maxTempC.toFixed(0)}°C > 130°C)!</strong> กระแส ${thermalSim.state.currentA}A (${thermalSim.state.copperOz}oz) ตาม IPC-2221 ต้องกว้าง ≥ <strong>${phys.recWidthMm.toFixed(2)} mm</strong> และใช้ Via ขนาน ≥ <strong>${phys.recVias} รู</strong>`
      : `✅ <strong>ปลอดภัย (${phys.maxTempC.toFixed(1)}°C):</strong> R = ${phys.hotResMOhm.toFixed(1)} mΩ • แรงดันตก ${phys.vDropMv.toFixed(1)} mV • สูญเสียกำลังงาน ${phys.powerLossW.toFixed(2)}W`;
}
$('sim2-width').addEventListener('input', (e) => { thermalSim.state.traceWidthMm = Number((e.target as HTMLInputElement).value); $('sim2-width-val').textContent = `${thermalSim.state.traceWidthMm.toFixed(2)} mm`; refreshSim2Insight(); });
$('sim2-curr').addEventListener('input', (e) => { thermalSim.state.currentA = Number((e.target as HTMLInputElement).value); $('sim2-curr-val').textContent = `${thermalSim.state.currentA.toFixed(1)} A`; refreshSim2Insight(); });
$('sim2-vias').addEventListener('input', (e) => { thermalSim.state.viaCount = Number((e.target as HTMLInputElement).value); $('sim2-vias-val').textContent = `${thermalSim.state.viaCount} Via${thermalSim.state.viaCount > 1 ? 's' : ''}`; refreshSim2Insight(); });
$('sim2-cu-1oz').addEventListener('click', (e) => { thermalSim.state.copperOz = 1; (e.currentTarget as HTMLElement).classList.add('active'); $('sim2-cu-2oz').classList.remove('active'); refreshSim2Insight(); });
$('sim2-cu-2oz').addEventListener('click', (e) => { thermalSim.state.copperOz = 2; (e.currentTarget as HTMLElement).classList.add('active'); $('sim2-cu-1oz').classList.remove('active'); refreshSim2Insight(); });

// Lab 3 bindings
document.querySelectorAll<HTMLElement>('[data-emi-arch]').forEach((btn) => {
  btn.addEventListener('click', () => {
    emiSim.state.arch = btn.dataset.emiArch!;
    document.querySelectorAll('[data-emi-arch]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
  });
});
$('sim3-tog-ant').addEventListener('click', (e) => {
  const el = e.currentTarget as HTMLElement;
  emiSim.state.copperUnderAnt = !emiSim.state.copperUnderAnt;
  el.classList.toggle('active', emiSim.state.copperUnderAnt);
  el.classList.toggle('danger', emiSim.state.copperUnderAnt);
  el.textContent = emiSim.state.copperUnderAnt ? '⚠ ทองแดงบังเสา Wi-Fi (RSSI แย่)' : '✅ เว้นเขต Keep-Out เสา Wi-Fi (38m)';
});
$('sim3-thr').addEventListener('input', (e) => { emiSim.state.motorThrottle = Number((e.target as HTMLInputElement).value); $('sim3-thr-val').textContent = `${emiSim.state.motorThrottle}%`; });

// Lab 4 bindings
document.querySelectorAll<HTMLElement>('[data-rnet]').forEach((btn) => {
  btn.addEventListener('click', () => { routerSandbox.toolNet = btn.dataset.rnet!; document.querySelectorAll('[data-rnet]').forEach((b) => b.classList.remove('active')); btn.classList.add('active'); });
});
document.querySelectorAll<HTMLElement>('[data-rwidth]').forEach((btn) => {
  btn.addEventListener('click', () => { routerSandbox.toolWidthMm = Number(btn.dataset.rwidth); document.querySelectorAll('[data-rwidth]').forEach((b) => b.classList.remove('active')); btn.classList.add('active'); });
});
$('r-btn-undo').addEventListener('click', () => routerSandbox.undo());
$('r-btn-clear').addEventListener('click', () => routerSandbox.clearAll());
$('r-btn-bad').addEventListener('click', () => routerSandbox.loadBeginnerMistakes());
$('r-btn-solve').addEventListener('click', () => routerSandbox.loadSeniorSolution());

// Lab 5 bindings
const sim5Insight = $('sim5-insight');
function refreshSim5Insight() {
  const m = piSim.computeMetrics();
  if (m.brownout) sim5Insight.innerHTML = `🔥 <strong>MCU Brownout (${m.vMin.toFixed(2)}V < 3.0V)!</strong> Loop Inductance พุ่ง ${m.loopInductanceNh.toFixed(1)}nH, Z@100MHz = ${m.z100MHzOhm.toFixed(2)}Ω — ขยับ C 100nF เข้าชิดขา VDD ≤ 1.5mm!`;
  else if (m.z100MHzOhm <= 0.65 && piSim.state.capBank === 'dualMlcc') sim5Insight.innerHTML = `✅ <strong>Senior PI Pass!</strong> L_loop = ${m.loopInductanceNh.toFixed(1)}nH, Ripple ${m.totalRippleMv.toFixed(0)}mVpp, Z@100MHz = ${m.z100MHzOhm.toFixed(2)}Ω`;
  else sim5Insight.innerHTML = `💡 <strong>ปรับจูน PDN:</strong> เลือก <strong>100nF (0402) + 10µF</strong> + ขยับระยะ ≤ 2.0mm เพื่อกด Z@100MHz (${m.z100MHzOhm.toFixed(2)}Ω) ลงต่ำกว่า 0.5Ω`;
}
document.querySelectorAll<HTMLElement>('[data-pi-cap]').forEach((btn) => {
  btn.addEventListener('click', () => { piSim.state.capBank = btn.dataset.piCap as 'none' | 'bulkOnly' | 'dualMlcc'; document.querySelectorAll('[data-pi-cap]').forEach((b) => b.classList.remove('active')); btn.classList.add('active'); refreshSim5Insight(); });
});
$('sim5-tog-reg').addEventListener('click', (e) => {
  piSim.state.regulator = piSim.state.regulator === 'buck' ? 'ldo' : 'buck';
  (e.currentTarget as HTMLElement).textContent = piSim.state.regulator === 'buck' ? '⚡ Buck 1.5MHz (Eff 91%)' : '🧊 3.3V LDO (Low Noise • Eff 78%)';
  refreshSim5Insight();
});
$('sim5-tog-fb').addEventListener('click', (e) => { piSim.state.ferriteFilter = !piSim.state.ferriteFilter; (e.currentTarget as HTMLElement).classList.toggle('active', piSim.state.ferriteFilter); refreshSim5Insight(); });
$('sim5-btn-burst').addEventListener('click', () => { piSim.triggerWifiTxBurst(); refreshSim5Insight(); });
$('sim5-dist').addEventListener('input', (e) => { piSim.state.capDistanceMm = Number((e.target as HTMLInputElement).value); $('sim5-dist-val').textContent = `${piSim.state.capDistanceMm.toFixed(1)} mm`; refreshSim5Insight(); });

// Lab 6 bindings
const sim6Insight = $('sim6-insight');
function syncSim6Sliders() {
  $<HTMLInputElement>('sim6-w').value = String(siSim.state.widthMm);
  $<HTMLInputElement>('sim6-s').value = String(siSim.state.spacingMm);
  $<HTMLInputElement>('sim6-skew').value = String(siSim.state.lengthSkewMm);
  $('sim6-w-val').textContent = `${siSim.state.widthMm.toFixed(2)} mm`;
  $('sim6-s-val').textContent = `${siSim.state.spacingMm.toFixed(2)} mm`;
  $('sim6-skew-val').textContent = `${siSim.state.lengthSkewMm.toFixed(1)} mm`;
  $('sim6-2layer').classList.toggle('active', siSim.state.prepregMm > 0.8);
  $('sim6-4layer').classList.toggle('active', siSim.state.prepregMm <= 0.8);
  const si = siSim.computeSI();
  sim6Insight.innerHTML = si.eyePass
    ? `✅ <strong>USB 2.0 Eye Mask PASS!</strong> Z_diff = <strong>${si.zDiff.toFixed(1)} Ω</strong>, Return Loss ${si.returnLossDb.toFixed(1)}dB, Skew ${si.skewPs.toFixed(0)}ps`
    : `⚠ <strong>Eye Mask FAIL!</strong> Z_diff = <strong>${si.zDiff.toFixed(1)} Ω</strong>, Skew = ${si.skewPs.toFixed(0)}ps → CM EMI ${si.commonModePct.toFixed(0)}% — สลับ 4-Layer หรือกด <strong>Auto-Tune 90Ω</strong>`;
}
$('sim6-2layer').addEventListener('click', () => { siSim.state.prepregMm = 1.5; syncSim6Sliders(); });
$('sim6-4layer').addEventListener('click', () => { siSim.state.prepregMm = 0.2; syncSim6Sliders(); });
$('sim6-autotune').addEventListener('click', () => { siSim.autoTuneSenior90Ohm(); syncSim6Sliders(); showToast('จูน Differential Pair เป็น 90Ω ±2% บน 4-Layer เรียบร้อย!'); });
$('sim6-w').addEventListener('input', (e) => { siSim.state.widthMm = Number((e.target as HTMLInputElement).value); syncSim6Sliders(); });
$('sim6-s').addEventListener('input', (e) => { siSim.state.spacingMm = Number((e.target as HTMLInputElement).value); syncSim6Sliders(); });
$('sim6-skew').addEventListener('input', (e) => { siSim.state.lengthSkewMm = Number((e.target as HTMLInputElement).value); syncSim6Sliders(); });

// ============================================================================
// WORKSPACE 3: LV.1 -> SENIOR ACADEMY & TSCIRCUIT + LAZY 3D STACKUP PEEL
// ============================================================================
const pcb3DCanvas = $<HTMLCanvasElement>('pcb-3d-canvas');
let renderer: THREE.WebGLRenderer | null = null;
let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let controls: OrbitControls | null = null;
const pcbStudio3D = new PCBStudio3D();
pcbStudio3D.root.visible = true;
pcbStudio3D.setLayerExplode(0.7);

function ensure3DRendererInitialized() {
  if (renderer) return;
  renderer = new THREE.WebGLRenderer({ canvas: pcb3DCanvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x04070e);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.78;

  camera = new THREE.PerspectiveCamera(38, 1.2, 0.5, 800);
  camera.position.set(112, 86, 118);
  controls = new OrbitControls(camera, pcb3DCanvas);
  controls.enableDamping = true;
  controls.target.set(0, 22, 0);

  const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.0);
  keyLight.position.set(90, 150, 100);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.0);
  rimLight.position.set(-100, 70, -90);
  scene.add(rimLight);
  scene.add(new THREE.HemisphereLight(0xcbd5e1, 0x0f172a, 0.5));
  scene.add(pcbStudio3D.root);
}

function resize3DViewport() {
  if (!renderer || !camera) return;
  const rect = pcb3DCanvas.getBoundingClientRect();
  if (rect.width > 10 && rect.height > 10) {
    camera.aspect = rect.width / rect.height;
    camera.updateProjectionMatrix();
    renderer.setSize(rect.width, rect.height, false);
  }
}

const pcb2DCanvas = $<HTMLCanvasElement>('pcb-2d-canvas');
const pcb2DCtx = pcb2DCanvas.getContext('2d')!;
const sliderPcbPeel = $<HTMLInputElement>('slider-pcb-peel');
const valPcbPeel = $('val-pcb-peel');
const tscStage = $('tscircuit-stage');
const pcb3DStage = $('pcb-3d-stage');
const netSimStage = $('net-sim-stage');
const tscSvgHost = $('tsc-svg-host');
const tscCodeHost = $('tsc-code-host');
const tscStatsText = $('tsc-stats-text');
const tscZoomControls = $('tsc-zoom-controls');

type LeftViewMode = 'tsc-pcb' | 'tsc-sch' | 'tsc-asm' | 'pcb-3d' | 'tsc-code' | 'net-sim';
let activeTscView: LeftViewMode = 'tsc-pcb';
let lastCompiledBoard: CompiledTsCircuitBoard | null = null;
let tscZoom = 1.0, tscPanX = 0, tscPanY = 0, tscDragging = false;
let tscDragStart = { x: 0, y: 0 };

function applyTscSvgTransform() {
  const svg = tscSvgHost.querySelector('svg') as SVGElement | null;
  if (svg) svg.style.transform = `translate(${tscPanX}px, ${tscPanY}px) scale(${tscZoom})`;
  $('tsc-zoom-reset').textContent = `${Math.round(tscZoom * 100)}%`;
}

function renderActiveLeftView() {
  tscStage.style.display = 'none';
  pcb3DStage.style.display = 'none';
  netSimStage.style.display = 'none';
  tscZoomControls.style.visibility =
    activeTscView === 'tsc-pcb' || activeTscView === 'tsc-sch' || activeTscView === 'tsc-asm' ? 'visible' : 'hidden';

  if (activeTscView === 'pcb-3d') {
    pcb3DStage.style.display = 'flex';
    ensure3DRendererInitialized();
    requestAnimationFrame(resize3DViewport);
    return;
  }
  if (activeTscView === 'net-sim') {
    netSimStage.style.display = 'block';
    redraw2DPCBBlueprint();
    return;
  }
  tscStage.style.display = 'flex';
  if (!lastCompiledBoard) return;
  if (activeTscView === 'tsc-code') {
    tscSvgHost.style.display = 'none';
    tscCodeHost.style.display = 'block';
    tscCodeHost.textContent = lastCompiledBoard.tsxSource;
  } else {
    tscSvgHost.style.display = 'flex';
    tscCodeHost.style.display = 'none';
    tscSvgHost.innerHTML =
      activeTscView === 'tsc-sch'
        ? lastCompiledBoard.schematicSvg
        : activeTscView === 'tsc-asm'
        ? lastCompiledBoard.assemblySvg
        : lastCompiledBoard.pcbSvg;
    applyTscSvgTransform();
  }
}

async function loadTsCircuitLevel(lv: PCBLevelNumber) {
  const compiled = await compileTsCircuitLevel(lv);
  lastCompiledBoard = compiled;
  const st = compiled.stats;
  tscStatsText.textContent = `${st.components} Parts • ${st.traces} Traces • ${st.pads} Pads • ${st.vias} Vias • 0 DRC Err`;
  renderActiveLeftView();
}

document.querySelectorAll<HTMLElement>('#tscircuit-mode-bar [data-tview]').forEach((btn) => {
  btn.addEventListener('click', () => {
    activeTscView = btn.dataset.tview as LeftViewMode;
    document.querySelectorAll<HTMLElement>('#tscircuit-mode-bar [data-tview]').forEach((b) => b.classList.toggle('active', b === btn));
    renderActiveLeftView();
    ensureAnimLoopRunning();
  });
});

$('tsc-zoom-in').addEventListener('click', () => { tscZoom = Math.min(4.5, tscZoom + 0.3); applyTscSvgTransform(); });
$('tsc-zoom-out').addEventListener('click', () => { tscZoom = Math.max(0.6, tscZoom - 0.3); applyTscSvgTransform(); });
$('tsc-zoom-reset').addEventListener('click', () => { tscZoom = 1.0; tscPanX = 0; tscPanY = 0; applyTscSvgTransform(); });
tscSvgHost.addEventListener('wheel', (e) => { e.preventDefault(); tscZoom = Math.max(0.6, Math.min(4.5, tscZoom + (e.deltaY < 0 ? 0.18 : -0.18))); applyTscSvgTransform(); }, { passive: false });
tscSvgHost.addEventListener('pointerdown', (e) => { tscDragging = true; tscDragStart = { x: e.clientX - tscPanX, y: e.clientY - tscPanY }; });
window.addEventListener('pointermove', (e) => { if (!tscDragging) return; tscPanX = e.clientX - tscDragStart.x; tscPanY = e.clientY - tscDragStart.y; applyTscSvgTransform(); });
window.addEventListener('pointerup', () => { tscDragging = false; });

sliderPcbPeel.addEventListener('input', (e) => {
  const pct = Number((e.target as HTMLInputElement).value);
  valPcbPeel.textContent = `${pct}%`;
  pcbStudio3D.setLayerExplode(pct / 100);
});
$('btn-quick-peel').addEventListener('click', () => {
  const nextPct = Number(sliderPcbPeel.value) > 30 ? 0 : 85;
  sliderPcbPeel.value = String(nextPct);
  valPcbPeel.textContent = `${nextPct}%`;
  pcbStudio3D.setLayerExplode(nextPct / 100);
});

const clock = new THREE.Clock();
function redraw2DPCBBlueprint() {
  const mask = PCB_SOLDER_MASKS.find((m) => m.id === pcbStudio3D.maskId) || PCB_SOLDER_MASKS[0];
  renderPCBCanvasLayout(pcb2DCtx, pcb2DCanvas.width, pcb2DCanvas.height, {
    level: pcbStudio3D.level,
    maskColor: mask.css,
    showTopCu: pcbStudio3D.layerVis.topCu,
    showBotCu: pcbStudio3D.layerVis.botCu,
    showIn1Gnd: pcbStudio3D.layerVis.in1Gnd,
    showIn2Pwr: pcbStudio3D.layerVis.in2Pwr,
    showSilk: pcbStudio3D.layerVis.silk,
    showPads: true,
    showMistakes: pcbStudio3D.showMistakes,
    highlightNet: pcbStudio3D.highlightNet,
    time: clock.getElapsedTime(),
  });
}

function syncPCBLevelUI(lv: number) {
  const levelNum = Math.max(1, Math.min(4, Number(lv) || 1)) as PCBLevelNumber;
  pcbStudio3D.setLevel(levelNum);
  document.querySelectorAll<HTMLElement>('#pcb-modal-levels .stage-card').forEach((b) =>
    b.classList.toggle('active', Number(b.dataset.lv) === levelNum)
  );
  const info = PCB_LEVELS[levelNum];
  $('pcb-lesson-header').innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
      <strong style="font-size:14px;color:#fff;">${info.titleTh}</strong>
      <span class="badge-soft">${info.badge}</span>
    </div>
    <p style="margin-top:5px;">${info.summaryTh}</p>
    <div class="pcb-lesson-metrics">
      <span class="pcb-metric-pill">${info.layersCount} Layers</span>
      <span class="pcb-metric-pill">${info.boardSizeMm}</span>
      <span class="pcb-metric-pill">Min Trace: ${info.minTraceMm}mm</span>
      <span class="pcb-metric-pill">Power: ${info.powerTraceMm}mm</span>
      <span class="pcb-metric-pill">${info.weightG}g</span>
    </div>
  `;
  $('pcb-skills-list').innerHTML = info.keySkillsTh.map((s) => `<li>${s}</li>`).join('');
  $('pcb-mistake-text').textContent = info.mistakesVsSeniorTh.mistake;
  $('pcb-senior-text').textContent = info.mistakesVsSeniorTh.seniorFix;
  $('pcb-stackup-list').innerHTML = info.stackup
    .map(
      (st) => `<div class="stackup-row"><div class="stackup-color-bar" style="background:${st.color}"></div><div class="stackup-meta"><strong>${st.name}</strong><span>${st.descTh}</span></div><span class="stackup-thick">${st.thickness}</span></div>`
    )
    .join('');
  redraw2DPCBBlueprint();
  void loadTsCircuitLevel(levelNum);
}

document.querySelectorAll<HTMLElement>('#pcb-modal-levels .stage-card').forEach((b) =>
  b.addEventListener('click', () => syncPCBLevelUI(Number(b.dataset.lv)))
);
document.querySelectorAll<HTMLElement>('[data-pcb-layer]').forEach((b) =>
  b.addEventListener('click', () => { b.classList.toggle('active', pcbStudio3D.toggleLayer(b.dataset.pcbLayer!)); redraw2DPCBBlueprint(); })
);
const btnMistakes = $('btn-toggle-mistakes');
btnMistakes.addEventListener('click', () => {
  const next = !pcbStudio3D.showMistakes;
  pcbStudio3D.setMistakesMode(next);
  btnMistakes.classList.toggle('active', next);
  btnMistakes.textContent = next ? '✅ แสดงจุดพลาด (คลิกแก้)' : '⚠ จุดพลาดมือใหม่';
  redraw2DPCBBlueprint();
});

const netBtnsWrap = $('pcb-net-buttons');
const netDetailList = $('pcb-net-detail-list');
PCB_NET_INSPECTOR.forEach((net) => {
  const b = document.createElement('button');
  b.className = 'pill-toggle';
  b.dataset.netId = net.id;
  b.innerHTML = `<span class="sig-dot" style="background:${net.color}"></span>${net.id}`;
  b.addEventListener('click', () => {
    const activeNet = pcbStudio3D.setHighlightNet(net.id);
    netBtnsWrap.querySelectorAll<HTMLElement>('.pill-toggle').forEach((c) => c.classList.toggle('active', c.dataset.netId === activeNet));
    redraw2DPCBBlueprint();
  });
  netBtnsWrap.appendChild(b);

  const row = document.createElement('div');
  row.className = 'stackup-row';
  row.innerHTML = `<div class="stackup-color-bar" style="background:${net.color}"></div><div class="stackup-meta"><strong>${net.name} • Max ${net.currentMaxA}A (${net.recWidthMm})</strong><span>${net.roleTh}<br/><em style="color:#7dd3fc;">Senior: ${net.seniorRuleTh}</em></span></div>`;
  netDetailList.appendChild(row);
});

const maskSwatches = $('pcb-mask-swatches');
PCB_SOLDER_MASKS.forEach((m, idx) => {
  const dot = document.createElement('button');
  dot.className = `swatch${idx === 0 ? ' active' : ''}`;
  dot.title = m.nameTh;
  dot.style.background = m.css;
  dot.addEventListener('click', () => {
    maskSwatches.querySelectorAll('.swatch').forEach((s) => s.classList.remove('active'));
    dot.classList.add('active');
    pcbStudio3D.setSolderMask(m.id);
    redraw2DPCBBlueprint();
  });
  maskSwatches.appendChild(dot);
});

document.querySelectorAll<HTMLElement>('#pcb-sub-tabs .subtab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#pcb-sub-tabs .subtab-btn').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.pcb-tab-pane').forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    $(btn.dataset.pcbtab!).classList.add('active');
  });
});

const drcListEl = $('drc-list');
DRC_CHALLENGES.forEach((d) => {
  const item = document.createElement('div');
  item.className = 'drc-item';
  item.innerHTML = `<div class="drc-head"><span class="drc-code">${d.code}</span><span class="badge-soft">${d.severity}</span></div><strong style="font-size:12.5px;color:#fff;">${d.titleTh}</strong><p style="font-size:11.5px;color:#cbd5e1;">${d.problemTh}</p><div class="drc-fix">✔ Senior Fix: ${d.fixTh}</div>`;
  item.addEventListener('click', () => {
    activeTscView = 'net-sim';
    document.querySelectorAll<HTMLElement>('#tscircuit-mode-bar [data-tview]').forEach((b) => b.classList.toggle('active', b.dataset.tview === 'net-sim'));
    pcbStudio3D.setMistakesMode(true);
    btnMistakes.classList.add('active');
    renderActiveLeftView();
  });
  drcListEl.appendChild(item);
});
$('btn-drc-autofix').addEventListener('click', () => {
  pcbStudio3D.setMistakesMode(false);
  btnMistakes.classList.remove('active');
  syncPCBLevelUI(4);
  showToast('แก้ไข DRC ครบทั้ง 6 จุด และอัปเกรดเป็นบอร์ด 4-Layer Senior เรียบร้อย!');
});

// ============================================================================
// CONTEXT-AWARE TOP BAR EXPORTS (Custom Built PCB vs Academy Level Board)
// ============================================================================
$('btn-export-bom').addEventListener('click', async () => {
  if (activeWorkspace === 'ws-builder') {
    triggerTextDownload('JLCPCB_BOM_CustomPCB.csv', builder.exportBomCsv());
    showToast('ส่งออก JLCPCB BOM (.csv) จากบอร์ดที่คุณสร้างเองเรียบร้อย!');
  } else {
    const lv = pcbStudio3D.level as PCBLevelNumber;
    const compiled = await compileTsCircuitLevel(lv);
    triggerTextDownload(`JLCPCB_BOM_Lv${lv}.csv`, generateJlcpcbBomCsv(compiled));
    showToast(`ส่งออก JLCPCB BOM (Lv.${lv}) เรียบร้อย!`);
  }
});

$('btn-export-cpl').addEventListener('click', async () => {
  if (activeWorkspace === 'ws-builder') {
    triggerTextDownload('JLCPCB_CPL_CustomPCB.csv', builder.exportCplCsv());
    showToast('ส่งออก JLCPCB Pick & Place CPL (.csv) จากบอร์ดของคุณเรียบร้อย!');
  } else {
    const lv = pcbStudio3D.level as PCBLevelNumber;
    const compiled = await compileTsCircuitLevel(lv);
    triggerTextDownload(`JLCPCB_CPL_Lv${lv}.csv`, generateJlcpcbCplCsv(compiled));
    showToast(`ส่งออก JLCPCB CPL (Lv.${lv}) เรียบร้อย!`);
  }
});

$('btn-export-tsx').addEventListener('click', async () => {
  if (activeWorkspace === 'ws-builder') {
    triggerTextDownload('MyCustomPCB.tsx', builder.generateLiveTsCircuitTSX(), 'text/typescript;charset=utf-8');
    showToast('ส่งออกโค้ด tscircuit "MyCustomPCB.tsx" เรียบร้อย!');
  } else {
    const lv = pcbStudio3D.level as PCBLevelNumber;
    const compiled = await compileTsCircuitLevel(lv);
    triggerTextDownload(`pcb_studio_lv${lv}.circuit.json`, JSON.stringify(compiled.circuitJson, null, 2), 'application/json;charset=utf-8');
    showToast(`ส่งออก "pcb_studio_lv${lv}.circuit.json" เรียบร้อย!`);
  }
});

$('btn-export-kicad').addEventListener('click', () => {
  if (activeWorkspace === 'ws-builder') {
    triggerTextDownload('MyCustomPCB.kicad_pcb', builder.exportKiCadPCB(), 'text/plain;charset=utf-8');
    showToast('ส่งออกไฟล์ KiCad "MyCustomPCB.kicad_pcb" จากบอร์ดที่คุณสร้างเองเรียบร้อย!');
  } else {
    const lv = pcbStudio3D.level;
    triggerTextDownload(`pcb_studio_lv${lv}.kicad_pcb`, generateKiCadPCBContent(lv), 'text/plain;charset=utf-8');
    showToast(`ส่งออกไฟล์ KiCad "pcb_studio_lv${lv}.kicad_pcb" เรียบร้อย!`);
  }
});

// Init Builder & Demand-Driven 60 FPS Loop (0% CPU when idle in Web CAD!)
resizeBuilderCanvas();
refreshBuilderPanels();
refreshSim1Insight();
refreshSim2Insight();
refreshSim5Insight();
syncSim6Sliders();
routerSandbox.draw();

let animRunning = false;
function needsContinuousLoop(): boolean {
  if (activeWorkspace === 'ws-labs' && activeSimLab !== 'sim-router') return true;
  if (activeWorkspace === 'ws-academy' && (activeTscView === 'pcb-3d' || activeTscView === 'net-sim')) {
    return true;
  }
  return false;
}

function ensureAnimLoopRunning() {
  if (animRunning || !needsContinuousLoop()) return;
  animRunning = true;
  clock.getDelta();
  requestAnimationFrame(animate);
}

function animate() {
  if (!needsContinuousLoop()) {
    animRunning = false;
    return;
  }
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  if (activeWorkspace === 'ws-labs') {
    if (activeSimLab === 'sim-mosfet') mosfetSim.update(dt);
    else if (activeSimLab === 'sim-thermal') thermalSim.update(dt);
    else if (activeSimLab === 'sim-emi') emiSim.update(dt);
    else if (activeSimLab === 'sim-pi') piSim.update(dt);
    else if (activeSimLab === 'sim-si') siSim.update(dt);
  } else if (activeWorkspace === 'ws-academy') {
    if (activeTscView === 'pcb-3d' && renderer && scene && camera && controls) {
      pcbStudio3D.update(dt);
      controls.update();
      renderer.render(scene, camera);
    } else if (activeTscView === 'net-sim') {
      redraw2DPCBBlueprint();
    }
  }
}

document.querySelectorAll<HTMLElement>('#sim-lab-switcher .lab-nav-card').forEach((btn) => {
  btn.addEventListener('click', () => ensureAnimLoopRunning());
});

window.addEventListener('resize', () => {
  resizeBuilderCanvas();
  resize3DViewport();
});
