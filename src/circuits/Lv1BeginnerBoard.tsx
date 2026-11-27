import React from 'react';

export const LV1_TSX_SOURCE = `// Lv.1 Beginner — MICRO-X110 4-Channel MOSFET Motor Driver Carrier (tscircuit TSX)
export const Lv1BeginnerBoard = () => (
  <board width="36mm" height="36mm" routingDisabled={false}>
    {/* Battery PH2.0 Input & 470uF Bulk Reservoir Cap */}
    <pinheader name="J_BATT" pinCount={2} pitch="2.0mm" pcbX={0} pcbY={-14}
      pinLabels={{ pin1: "VBAT", pin2: "GND" }} />
    <capacitor name="C_BULK" capacitance="470uF" footprint="1206" pcbX={-8} pcbY={-13} />

    {/* ESP32-S2 Mini PWM Control Header */}
    <pinheader name="J_MCU" pinCount={6} pitch="2.54mm" pcbX={0} pcbY={0}
      pinLabels={{ pin1: "PWM1", pin2: "PWM2", pin3: "PWM3", pin4: "PWM4", pin5: "VBAT", pin6: "GND" }} />

    {/* 4x Low-Side N-Channel MOSFET Channels (SI2302 + 10k Pull-Down + 1N5819 Flyback) */}
    <mosfet name="Q1" channelType="n" mosfetMode="enhancement" footprint="sot23" pcbX={-12} pcbY={11} />
    <resistor name="R1" resistance="10k" footprint="0805" pcbX={-12} pcbY={5} />
    <diode name="D1" footprint="sod123" pcbX={-6} pcbY={11} />

    <mosfet name="Q2" channelType="n" mosfetMode="enhancement" footprint="sot23" pcbX={12} pcbY={11} />
    <resistor name="R2" resistance="10k" footprint="0805" pcbX={12} pcbY={5} />
    <diode name="D2" footprint="sod123" pcbX={6} pcbY={11} />

    <mosfet name="Q3" channelType="n" mosfetMode="enhancement" footprint="sot23" pcbX={-12} pcbY={-7} />
    <resistor name="R3" resistance="10k" footprint="0805" pcbX={-12} pcbY={-2} />
    <diode name="D3" footprint="sod123" pcbX={-6} pcbY={-7} />

    <mosfet name="Q4" channelType="n" mosfetMode="enhancement" footprint="sot23" pcbX={12} pcbY={-7} />
    <resistor name="R4" resistance="10k" footprint="0805" pcbX={12} pcbY={-2} />
    <diode name="D4" footprint="sod123" pcbX={6} pcbY={-7} />

    {/* Power & Signal Traces */}
    <trace from=".J_BATT > .pin1" to=".C_BULK > .pin1" />
    <trace from=".J_BATT > .pin2" to=".C_BULK > .pin2" />
    <trace from=".J_MCU > .pin1" to=".Q1 > .gate" />
    <trace from=".Q1 > .gate" to=".R1 > .pin1" />
    <trace from=".R1 > .pin2" to=".J_BATT > .pin2" />
    <trace from=".Q1 > .source" to=".J_BATT > .pin2" />
    <trace from=".Q1 > .drain" to=".D1 > .anode" />
    <trace from=".D1 > .cathode" to=".J_BATT > .pin1" />
  </board>
);`;

export const Lv1BeginnerBoard: React.FC = () => (
  <board width="36mm" height="36mm">
    {/* Battery PH2.0 Input & 470uF Bulk Cap */}
    <pinheader
      name="J_BATT"
      pinCount={2}
      pitch="2.0mm"
      pcbX={0}
      pcbY={-14}
      pinLabels={{ pin1: 'VBAT', pin2: 'GND' }}
    />
    <capacitor name="C_BULK" capacitance="470uF" footprint="1206" pcbX={-8} pcbY={-13} />

    {/* ESP32-S2 Mini PWM Control Header */}
    <pinheader
      name="J_MCU"
      pinCount={6}
      pitch="2.54mm"
      pcbX={0}
      pcbY={1}
      pinLabels={{
        pin1: 'PWM1',
        pin2: 'PWM2',
        pin3: 'PWM3',
        pin4: 'PWM4',
        pin5: 'VBAT',
        pin6: 'GND',
      }}
    />

    {/* Channel 1 (Front-Left M1 CW) */}
    <mosfet name="Q1" channelType="n" mosfetMode="enhancement" footprint="sot23" pcbX={-12} pcbY={11} />
    <resistor name="R1" resistance="10k" footprint="0805" pcbX={-12} pcbY={6} />
    <diode name="D1" footprint="sod123" pcbX={-6} pcbY={11} />

    {/* Channel 2 (Front-Right M2 CCW) */}
    <mosfet name="Q2" channelType="n" mosfetMode="enhancement" footprint="sot23" pcbX={12} pcbY={11} />
    <resistor name="R2" resistance="10k" footprint="0805" pcbX={12} pcbY={6} />
    <diode name="D2" footprint="sod123" pcbX={6} pcbY={11} />

    {/* Channel 3 (Rear-Left M3 CCW) */}
    <mosfet name="Q3" channelType="n" mosfetMode="enhancement" footprint="sot23" pcbX={-12} pcbY={-7} />
    <resistor name="R3" resistance="10k" footprint="0805" pcbX={-12} pcbY={-2} />
    <diode name="D3" footprint="sod123" pcbX={-6} pcbY={-7} />

    {/* Channel 4 (Rear-Right M4 CW) */}
    <mosfet name="Q4" channelType="n" mosfetMode="enhancement" footprint="sot23" pcbX={12} pcbY={-7} />
    <resistor name="R4" resistance="10k" footprint="0805" pcbX={12} pcbY={-2} />
    <diode name="D4" footprint="sod123" pcbX={6} pcbY={-7} />

    {/* Main Power & Decoupling */}
    <trace from=".J_BATT > .pin1" to="net.VBAT" />
    <trace from=".J_BATT > .pin2" to="net.GND" />
    <trace from=".C_BULK > .pin1" to="net.VBAT" />
    <trace from=".C_BULK > .pin2" to="net.GND" />
    <trace from=".J_MCU > .pin5" to="net.VBAT" />
    <trace from=".J_MCU > .pin6" to="net.GND" />

    {/* Channel 1 Wiring */}
    <trace from=".J_MCU > .pin1" to=".Q1 > .gate" />
    <trace from=".Q1 > .gate" to=".R1 > .pin1" />
    <trace from=".R1 > .pin2" to="net.GND" />
    <trace from=".Q1 > .source" to="net.GND" />
    <trace from=".Q1 > .drain" to=".D1 > .anode" />
    <trace from=".D1 > .cathode" to="net.VBAT" />

    {/* Channel 2 Wiring */}
    <trace from=".J_MCU > .pin2" to=".Q2 > .gate" />
    <trace from=".Q2 > .gate" to=".R2 > .pin1" />
    <trace from=".R2 > .pin2" to="net.GND" />
    <trace from=".Q2 > .source" to="net.GND" />
    <trace from=".Q2 > .drain" to=".D2 > .anode" />
    <trace from=".D2 > .cathode" to="net.VBAT" />

    {/* Channel 3 Wiring */}
    <trace from=".J_MCU > .pin3" to=".Q3 > .gate" />
    <trace from=".Q3 > .gate" to=".R3 > .pin1" />
    <trace from=".R3 > .pin2" to="net.GND" />
    <trace from=".Q3 > .source" to="net.GND" />
    <trace from=".Q3 > .drain" to=".D3 > .anode" />
    <trace from=".D3 > .cathode" to="net.VBAT" />

    {/* Channel 4 Wiring */}
    <trace from=".J_MCU > .pin4" to=".Q4 > .gate" />
    <trace from=".Q4 > .gate" to=".R4 > .pin1" />
    <trace from=".R4 > .pin2" to="net.GND" />
    <trace from=".Q4 > .source" to="net.GND" />
    <trace from=".Q4 > .drain" to=".D4 > .anode" />
    <trace from=".D4 > .cathode" to="net.VBAT" />
  </board>
);
