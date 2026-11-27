import React from 'react';

export const LV2_TSX_SOURCE = `// Lv.2 Intermediate — 2-Layer All-SMD Carrier + Decoupling & I2C Bus (tscircuit TSX)
export const Lv2IntermediateSmdBoard = () => (
  <board width="42mm" height="38mm" layers={2}>
    <pinheader name="J_BATT" pinCount={2} pitch="2.0mm" pcbX={0} pcbY={-15}
      pinLabels={{ pin1: "VBAT", pin2: "GND" }} />
    <capacitor name="C_BULK" capacitance="470uF" footprint="1206" pcbX={-10} pcbY={-15} />
    <capacitor name="C_DEC" capacitance="100nF" footprint="0603" pcbX={10} pcbY={-15} />

    {/* ESP32-S2 & GY-521 I2C Headers */}
    <pinheader name="J_MCU" pinCount={8} pitch="2.54mm" pcbX={0} pcbY={0}
      pinLabels={{ pin1: "M1", pin2: "M2", pin3: "M3", pin4: "M4", pin5: "SDA", pin6: "SCL", pin7: "V33", pin8: "GND" }} />
    <pinheader name="J_IMU" pinCount={4} pitch="2.54mm" pcbX={0} pcbY={12}
      pinLabels={{ pin1: "V33", pin2: "GND", pin3: "SCL", pin4: "SDA" }} />

    {/* 4x SMD 0603 / SOT-23 / SOD-123 Motor Stages with Zero Courtyard Overlap */}
    <mosfet name="Q1" channelType="n" mosfetMode="enhancement" footprint="sot23" pcbX={-16} pcbY={13} />
    <resistor name="R1" resistance="10k" footprint="0603" pcbX={-16} pcbY={7} />
    <diode name="D1" footprint="sod123" pcbX={-10} pcbY={13} />
    ... (Q2..Q4 mirrored at 4 corners)
  </board>
);`;

export const Lv2IntermediateSmdBoard: React.FC = () => (
  <board width="42mm" height="38mm" layers={2}>
    <pinheader
      name="J_BATT"
      pinCount={2}
      pitch="2.0mm"
      pcbX={0}
      pcbY={-15}
      pinLabels={{ pin1: 'VBAT', pin2: 'GND' }}
    />
    <capacitor name="C_BULK" capacitance="470uF" footprint="1206" pcbX={-9} pcbY={-15} />
    <capacitor name="C_DEC" capacitance="100nF" footprint="0603" pcbX={9} pcbY={-15} />

    <pinheader
      name="J_MCU"
      pinCount={8}
      pitch="2.54mm"
      pcbX={0}
      pcbY={0}
      pinLabels={{
        pin1: 'M1',
        pin2: 'M2',
        pin3: 'M3',
        pin4: 'M4',
        pin5: 'SDA',
        pin6: 'SCL',
        pin7: 'V33',
        pin8: 'GND',
      }}
    />
    <pinheader
      name="J_IMU"
      pinCount={4}
      pitch="2.54mm"
      pcbX={0}
      pcbY={12}
      pinLabels={{ pin1: 'V33', pin2: 'GND', pin3: 'SCL', pin4: 'SDA' }}
    />

    {/* 4x SMD Motor Driver Stages (Clean Courtyard Clearance) */}
    <mosfet name="Q1" channelType="n" mosfetMode="enhancement" footprint="sot23" pcbX={-16} pcbY={13} />
    <resistor name="R1" resistance="10k" footprint="0603" pcbX={-16} pcbY={7} />
    <diode name="D1" footprint="sod123" pcbX={-10} pcbY={13} />

    <mosfet name="Q2" channelType="n" mosfetMode="enhancement" footprint="sot23" pcbX={16} pcbY={13} />
    <resistor name="R2" resistance="10k" footprint="0603" pcbX={16} pcbY={7} />
    <diode name="D2" footprint="sod123" pcbX={10} pcbY={13} />

    <mosfet name="Q3" channelType="n" mosfetMode="enhancement" footprint="sot23" pcbX={-16} pcbY={-11} />
    <resistor name="R3" resistance="10k" footprint="0603" pcbX={-16} pcbY={-5} />
    <diode name="D3" footprint="sod123" pcbX={-10} pcbY={-9} />

    <mosfet name="Q4" channelType="n" mosfetMode="enhancement" footprint="sot23" pcbX={16} pcbY={-11} />
    <resistor name="R4" resistance="10k" footprint="0603" pcbX={16} pcbY={-5} />
    <diode name="D4" footprint="sod123" pcbX={10} pcbY={-9} />

    {/* Power & Decoupling */}
    <trace from=".J_BATT > .pin1" to="net.VBAT" />
    <trace from=".J_BATT > .pin2" to="net.GND" />
    <trace from=".C_BULK > .pin1" to="net.VBAT" />
    <trace from=".C_BULK > .pin2" to="net.GND" />
    <trace from=".C_DEC > .pin1" to="net.V33" />
    <trace from=".C_DEC > .pin2" to="net.GND" />

    {/* I2C IMU Bus */}
    <trace from=".J_MCU > .pin5" to=".J_IMU > .pin4" />
    <trace from=".J_MCU > .pin6" to=".J_IMU > .pin3" />
    <trace from=".J_MCU > .pin7" to="net.V33" />
    <trace from=".J_IMU > .pin1" to="net.V33" />
    <trace from=".J_MCU > .pin8" to="net.GND" />
    <trace from=".J_IMU > .pin2" to="net.GND" />

    {/* 4-Channel SMD MOSFET Routing */}
    <trace from=".J_MCU > .pin1" to=".Q1 > .gate" />
    <trace from=".Q1 > .gate" to=".R1 > .pin1" />
    <trace from=".R1 > .pin2" to="net.GND" />
    <trace from=".Q1 > .source" to="net.GND" />
    <trace from=".Q1 > .drain" to=".D1 > .anode" />
    <trace from=".D1 > .cathode" to="net.VBAT" />

    <trace from=".J_MCU > .pin2" to=".Q2 > .gate" />
    <trace from=".Q2 > .gate" to=".R2 > .pin1" />
    <trace from=".R2 > .pin2" to="net.GND" />
    <trace from=".Q2 > .source" to="net.GND" />
    <trace from=".Q2 > .drain" to=".D2 > .anode" />
    <trace from=".D2 > .cathode" to="net.VBAT" />

    <trace from=".J_MCU > .pin3" to=".Q3 > .gate" />
    <trace from=".Q3 > .gate" to=".R3 > .pin1" />
    <trace from=".R3 > .pin2" to="net.GND" />
    <trace from=".Q3 > .source" to="net.GND" />
    <trace from=".Q3 > .drain" to=".D3 > .anode" />
    <trace from=".D3 > .cathode" to="net.VBAT" />

    <trace from=".J_MCU > .pin4" to=".Q4 > .gate" />
    <trace from=".Q4 > .gate" to=".R4 > .pin1" />
    <trace from=".R4 > .pin2" to="net.GND" />
    <trace from=".Q4 > .source" to="net.GND" />
    <trace from=".Q4 > .drain" to=".D4 > .anode" />
    <trace from=".D4 > .cathode" to="net.VBAT" />
  </board>
);
