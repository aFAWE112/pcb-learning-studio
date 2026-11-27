import React from 'react';

export const LV4_TSX_SOURCE = `// Lv.4 Senior Engineer — 4-Layer High-Density AIO FC (SIG-GND-PWR-SIG • tscircuit TSX)
export const Lv4Senior4LayerAIO = () => (
  <board width="44mm" height="42mm" layers={4}>
    {/* L1: High-Speed MCU + Central Quiet IMU (ICM-42688-P) + LC Ferrite Bead Filter */}
    <chip name="U_MCU" footprint="soic16" pcbX={0} pcbY={-5} />
    <chip name="U_IMU" footprint="soic8" pcbX={0} pcbY={7} />
    <inductor name="FB_IMU" inductance="1uH" footprint="0402" pcbX={-7} pcbY={7} />
    <capacitor name="C_ANA" capacitance="10uF" footprint="0603" pcbX={-7} pcbY={3} />

    {/* 4x Corner Hot-Loop Minimized Stages: MOSFET + Flyback + 10uF HF Bypass + 22Ω Gate Stopper */}
    <mosfet name="Q1" channelType="n" mosfetMode="enhancement" footprint="sot23" pcbX={-17} pcbY={15} />
    <diode name="D1" footprint="sod123" pcbX={-10} pcbY={15} />
    <capacitor name="C_HF1" capacitance="10uF" footprint="0603" pcbX={-17} pcbY={9} />
    <resistor name="RG1" resistance="22" footprint="0402" pcbX={-11} pcbY={9} />
    ... (Q2..Q4 with corner 10uF MLCC & 22Ω gate stoppers + TVS ESD Protection)
  </board>
);`;

export const Lv4Senior4LayerAIO: React.FC = () => (
  <board width="44mm" height="42mm" layers={4}>
    {/* Central High-Speed MCU + Quiet IMU Island */}
    <chip
      name="U_MCU"
      footprint="soic16"
      pcbX={0}
      pcbY={-5}
      pinLabels={{
        pin1: 'V33',
        pin2: 'GND',
        pin3: 'PWM1',
        pin4: 'PWM2',
        pin5: 'PWM3',
        pin6: 'PWM4',
        pin7: 'SDA',
        pin8: 'SCL',
        pin9: 'ADC_BAT',
        pin10: 'USB_DP',
        pin11: 'USB_DM',
        pin12: 'LED',
        pin13: 'NC1',
        pin14: 'NC2',
        pin15: 'NC3',
        pin16: 'NC4',
      }}
    />
    <chip
      name="U_IMU"
      footprint="soic8"
      pcbX={0}
      pcbY={7}
      pinLabels={{
        pin1: 'VDD_ANA',
        pin2: 'AGND',
        pin3: 'SDA',
        pin4: 'SCL',
        pin5: 'INT',
        pin6: 'AD0',
        pin7: 'NC1',
        pin8: 'NC2',
      }}
    />

    {/* LC Ferrite Filter for Quiet Analog IMU Rail (+3.3V_DIG -> FB_IMU -> +3.3V_ANA) */}
    <inductor name="FB_IMU" inductance="1uH" footprint="0402" pcbX={-7} pcbY={7} />
    <capacitor name="C_ANA" capacitance="10uF" footprint="0603" pcbX={-7} pcbY={2} />
    <capacitor name="C_MCU" capacitance="100nF" footprint="0402" pcbX={7} pcbY={-5} />

    {/* 3.3V LDO + TVS ESD Protection + Battery Connector */}
    <chip
      name="U_LDO"
      footprint="sot23_5"
      pcbX={-8}
      pcbY={-16}
      pinLabels={{ pin1: 'VIN', pin2: 'GND', pin3: 'EN', pin4: 'NC', pin5: 'VOUT' }}
    />
    <chip
      name="U_ESD"
      footprint="sot23_5"
      pcbX={1}
      pcbY={-16}
      pinLabels={{ pin1: 'IO1', pin2: 'GND', pin3: 'IO2', pin4: 'VBUS', pin5: 'NC' }}
    />
    <pinheader
      name="J_BATT"
      pinCount={2}
      pitch="2.0mm"
      pcbX={10}
      pcbY={-16}
      pinLabels={{ pin1: 'VBAT', pin2: 'GND' }}
    />

    {/* 4x Senior Hot-Loop Minimized Motor Stages (Clean Courtyard Clearance) */}
    <mosfet name="Q1" channelType="n" mosfetMode="enhancement" footprint="sot23" pcbX={-17} pcbY={15} />
    <diode name="D1" footprint="sod123" pcbX={-10} pcbY={15} />
    <capacitor name="C_HF1" capacitance="10uF" footprint="0603" pcbX={-17} pcbY={9} />
    <resistor name="RG1" resistance="22" footprint="0402" pcbX={-11} pcbY={9} />

    <mosfet name="Q2" channelType="n" mosfetMode="enhancement" footprint="sot23" pcbX={17} pcbY={15} />
    <diode name="D2" footprint="sod123" pcbX={10} pcbY={15} />
    <capacitor name="C_HF2" capacitance="10uF" footprint="0603" pcbX={17} pcbY={9} />
    <resistor name="RG2" resistance="22" footprint="0402" pcbX={11} pcbY={9} />

    <mosfet name="Q3" channelType="n" mosfetMode="enhancement" footprint="sot23" pcbX={-17} pcbY={-12} />
    <diode name="D3" footprint="sod123" pcbX={-17} pcbY={-5} />
    <capacitor name="C_HF3" capacitance="10uF" footprint="0603" pcbX={-17} pcbY={1} />
    <resistor name="RG3" resistance="22" footprint="0402" pcbX={-12} pcbY={-8} />

    <mosfet name="Q4" channelType="n" mosfetMode="enhancement" footprint="sot23" pcbX={17} pcbY={-12} />
    <diode name="D4" footprint="sod123" pcbX={17} pcbY={-5} />
    <capacitor name="C_HF4" capacitance="10uF" footprint="0603" pcbX={17} pcbY={1} />
    <resistor name="RG4" resistance="22" footprint="0402" pcbX={12} pcbY={-8} />

    {/* Power Plane & Quiet Analog Filtering */}
    <trace from=".J_BATT > .pin1" to="net.VBAT" />
    <trace from=".J_BATT > .pin2" to="net.GND" />
    <trace from=".U_LDO > .pin1" to="net.VBAT" />
    <trace from=".U_LDO > .pin3" to="net.VBAT" />
    <trace from=".U_LDO > .pin2" to="net.GND" />
    <trace from=".U_LDO > .pin5" to="net.V33_DIG" />

    <trace from=".U_MCU > .pin1" to="net.V33_DIG" />
    <trace from=".U_MCU > .pin2" to="net.GND" />
    <trace from=".C_MCU > .pin1" to="net.V33_DIG" />
    <trace from=".C_MCU > .pin2" to="net.GND" />

    <trace from=".FB_IMU > .pin1" to="net.V33_DIG" />
    <trace from=".FB_IMU > .pin2" to="net.V33_ANA" />
    <trace from=".U_IMU > .pin1" to="net.V33_ANA" />
    <trace from=".U_IMU > .pin2" to="net.GND" />
    <trace from=".C_ANA > .pin1" to="net.V33_ANA" />
    <trace from=".C_ANA > .pin2" to="net.GND" />

    {/* 90-Ohm USB ESD Protection & I2C Bus */}
    <trace from=".U_MCU > .pin10" to=".U_ESD > .pin1" />
    <trace from=".U_MCU > .pin11" to=".U_ESD > .pin3" />
    <trace from=".U_ESD > .pin2" to="net.GND" />
    <trace from=".U_MCU > .pin7" to=".U_IMU > .pin3" />
    <trace from=".U_MCU > .pin8" to=".U_IMU > .pin4" />

    {/* 4x Hot-Loop Minimized Motor Channels */}
    <trace from=".U_MCU > .pin3" to=".RG1 > .pin1" />
    <trace from=".RG1 > .pin2" to=".Q1 > .gate" />
    <trace from=".Q1 > .source" to="net.GND" />
    <trace from=".Q1 > .drain" to=".D1 > .anode" />
    <trace from=".D1 > .cathode" to="net.VBAT" />
    <trace from=".C_HF1 > .pin1" to="net.VBAT" />
    <trace from=".C_HF1 > .pin2" to="net.GND" />

    <trace from=".U_MCU > .pin4" to=".RG2 > .pin1" />
    <trace from=".RG2 > .pin2" to=".Q2 > .gate" />
    <trace from=".Q2 > .source" to="net.GND" />
    <trace from=".Q2 > .drain" to=".D2 > .anode" />
    <trace from=".D2 > .cathode" to="net.VBAT" />
    <trace from=".C_HF2 > .pin1" to="net.VBAT" />
    <trace from=".C_HF2 > .pin2" to="net.GND" />

    <trace from=".U_MCU > .pin5" to=".RG3 > .pin1" />
    <trace from=".RG3 > .pin2" to=".Q3 > .gate" />
    <trace from=".Q3 > .source" to="net.GND" />
    <trace from=".Q3 > .drain" to=".D3 > .anode" />
    <trace from=".D3 > .cathode" to="net.VBAT" />
    <trace from=".C_HF3 > .pin1" to="net.VBAT" />
    <trace from=".C_HF3 > .pin2" to="net.GND" />

    <trace from=".U_MCU > .pin6" to=".RG4 > .pin1" />
    <trace from=".RG4 > .pin2" to=".Q4 > .gate" />
    <trace from=".Q4 > .source" to="net.GND" />
    <trace from=".Q4 > .drain" to=".D4 > .anode" />
    <trace from=".D4 > .cathode" to="net.VBAT" />
    <trace from=".C_HF4 > .pin1" to="net.VBAT" />
    <trace from=".C_HF4 > .pin2" to="net.GND" />
  </board>
);
