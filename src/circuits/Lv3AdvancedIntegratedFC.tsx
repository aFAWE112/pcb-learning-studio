import React from 'react';

export const LV3_TSX_SOURCE = `// Lv.3 Advanced — Integrated MCU + Onboard Center IMU + 3.3V LDO + VBAT Sense + USB-C CC (tscircuit TSX)
export const Lv3AdvancedIntegratedFC = () => (
  <board width="44mm" height="42mm" layers={2}>
    {/* Bare Integrated MCU (ESP32-S2) & Central CoG IMU (MPU6050) */}
    <chip name="U_MCU" footprint="soic16" pcbX={0} pcbY={-5} />
    <chip name="U_IMU" footprint="soic8" pcbX={0} pcbY={6} />

    {/* Onboard 3.3V LDO (ME6211) + Local 100nF Decoupling MLCCs */}
    <chip name="U_LDO" footprint="sot23_5" pcbX={-7} pcbY={-16} />
    <capacitor name="C_MCU" capacitance="100nF" footprint="0402" pcbX={-7} pcbY={-5} />
    <capacitor name="C_IMU" capacitance="100nF" footprint="0402" pcbX={-7} pcbY={6} />

    {/* VBAT Voltage Divider (100k / 100k -> ADC) & USB-C 5.1k CC Resistors */}
    <resistor name="R_VB1" resistance="100k" footprint="0402" pcbX={8} pcbY={-5} />
    <resistor name="R_VB2" resistance="100k" footprint="0402" pcbX={8} pcbY={-9} />
    <resistor name="R_CC1" resistance="5.1k" footprint="0402" pcbX={-2} pcbY={-17} />
    <resistor name="R_CC2" resistance="5.1k" footprint="0402" pcbX={3} pcbY={-17} />
  </board>
);`;

export const Lv3AdvancedIntegratedFC: React.FC = () => (
  <board width="44mm" height="42mm" layers={2}>
    {/* Integrated MCU & Central CoG IMU */}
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
        pin1: 'VDD',
        pin2: 'GND',
        pin3: 'SDA',
        pin4: 'SCL',
        pin5: 'INT',
        pin6: 'AD0',
        pin7: 'NC1',
        pin8: 'NC2',
      }}
    />

    {/* 3.3V LDO Regulator + Local Decoupling MLCCs */}
    <chip
      name="U_LDO"
      footprint="sot23_5"
      pcbX={-7}
      pcbY={-16}
      pinLabels={{ pin1: 'VIN', pin2: 'GND', pin3: 'EN', pin4: 'NC', pin5: 'VOUT' }}
    />
    <capacitor name="C_LDO_IN" capacitance="10uF" footprint="0603" pcbX={-13} pcbY={-16} />
    <capacitor name="C_MCU" capacitance="100nF" footprint="0402" pcbX={-8} pcbY={-5} />
    <capacitor name="C_IMU" capacitance="100nF" footprint="0402" pcbX={-8} pcbY={7} />

    {/* VBAT Voltage Divider (100k + 100k -> ADC) + USB-C 5.1k CC1/CC2 Pull-Downs */}
    <resistor name="R_VB1" resistance="100k" footprint="0402" pcbX={8} pcbY={-4} />
    <resistor name="R_VB2" resistance="100k" footprint="0402" pcbX={8} pcbY={-8} />
    <resistor name="R_CC1" resistance="5.1k" footprint="0402" pcbX={-1} pcbY={-17} />
    <resistor name="R_CC2" resistance="5.1k" footprint="0402" pcbX={4} pcbY={-17} />
    <pinheader
      name="J_BATT"
      pinCount={2}
      pitch="2.0mm"
      pcbX={11}
      pcbY={-17}
      pinLabels={{ pin1: 'VBAT', pin2: 'GND' }}
    />

    {/* 4x Compact Corner MOSFET Drivers with Clean Courtyard Spacing */}
    <mosfet name="Q1" channelType="n" mosfetMode="enhancement" footprint="sot23" pcbX={-17} pcbY={15} />
    <diode name="D1" footprint="sod123" pcbX={-10} pcbY={15} />
    <resistor name="R1" resistance="10k" footprint="0402" pcbX={-17} pcbY={9} />

    <mosfet name="Q2" channelType="n" mosfetMode="enhancement" footprint="sot23" pcbX={17} pcbY={15} />
    <diode name="D2" footprint="sod123" pcbX={10} pcbY={15} />
    <resistor name="R2" resistance="10k" footprint="0402" pcbX={17} pcbY={9} />

    <mosfet name="Q3" channelType="n" mosfetMode="enhancement" footprint="sot23" pcbX={-17} pcbY={-10} />
    <diode name="D3" footprint="sod123" pcbX={-17} pcbY={-2} />
    <resistor name="R3" resistance="10k" footprint="0402" pcbX={-12} pcbY={-10} />

    <mosfet name="Q4" channelType="n" mosfetMode="enhancement" footprint="sot23" pcbX={17} pcbY={-10} />
    <diode name="D4" footprint="sod123" pcbX={17} pcbY={-2} />
    <resistor name="R4" resistance="10k" footprint="0402" pcbX={12} pcbY={-10} />

    {/* Power Tree: VBAT -> LDO -> 3.3V -> MCU & IMU */}
    <trace from=".J_BATT > .pin1" to="net.VBAT" />
    <trace from=".J_BATT > .pin2" to="net.GND" />
    <trace from=".U_LDO > .pin1" to="net.VBAT" />
    <trace from=".U_LDO > .pin3" to="net.VBAT" />
    <trace from=".U_LDO > .pin2" to="net.GND" />
    <trace from=".U_LDO > .pin5" to="net.V33" />
    <trace from=".C_LDO_IN > .pin1" to="net.VBAT" />
    <trace from=".C_LDO_IN > .pin2" to="net.GND" />

    <trace from=".U_MCU > .pin1" to="net.V33" />
    <trace from=".U_MCU > .pin2" to="net.GND" />
    <trace from=".C_MCU > .pin1" to="net.V33" />
    <trace from=".C_MCU > .pin2" to="net.GND" />

    <trace from=".U_IMU > .pin1" to="net.V33" />
    <trace from=".U_IMU > .pin2" to="net.GND" />
    <trace from=".C_IMU > .pin1" to="net.V33" />
    <trace from=".C_IMU > .pin2" to="net.GND" />

    {/* I2C Bus & VBAT ADC Divider */}
    <trace from=".U_MCU > .pin7" to=".U_IMU > .pin3" />
    <trace from=".U_MCU > .pin8" to=".U_IMU > .pin4" />
    <trace from=".R_VB1 > .pin1" to="net.VBAT" />
    <trace from=".R_VB1 > .pin2" to=".U_MCU > .pin9" />
    <trace from=".R_VB2 > .pin1" to=".U_MCU > .pin9" />
    <trace from=".R_VB2 > .pin2" to="net.GND" />
    <trace from=".R_CC1 > .pin2" to="net.GND" />
    <trace from=".R_CC2 > .pin2" to="net.GND" />

    {/* 4-Channel PWM & Flyback */}
    <trace from=".U_MCU > .pin3" to=".Q1 > .gate" />
    <trace from=".Q1 > .gate" to=".R1 > .pin1" />
    <trace from=".R1 > .pin2" to="net.GND" />
    <trace from=".Q1 > .source" to="net.GND" />
    <trace from=".Q1 > .drain" to=".D1 > .anode" />
    <trace from=".D1 > .cathode" to="net.VBAT" />

    <trace from=".U_MCU > .pin4" to=".Q2 > .gate" />
    <trace from=".Q2 > .gate" to=".R2 > .pin1" />
    <trace from=".R2 > .pin2" to="net.GND" />
    <trace from=".Q2 > .source" to="net.GND" />
    <trace from=".Q2 > .drain" to=".D2 > .anode" />
    <trace from=".D2 > .cathode" to="net.VBAT" />

    <trace from=".U_MCU > .pin5" to=".Q3 > .gate" />
    <trace from=".Q3 > .gate" to=".R3 > .pin1" />
    <trace from=".R3 > .pin2" to="net.GND" />
    <trace from=".Q3 > .source" to="net.GND" />
    <trace from=".Q3 > .drain" to=".D3 > .anode" />
    <trace from=".D3 > .cathode" to="net.VBAT" />

    <trace from=".U_MCU > .pin6" to=".Q4 > .gate" />
    <trace from=".Q4 > .gate" to=".R4 > .pin1" />
    <trace from=".R4 > .pin2" to="net.GND" />
    <trace from=".Q4 > .source" to="net.GND" />
    <trace from=".Q4 > .drain" to=".D4 > .anode" />
    <trace from=".D4 > .cathode" to="net.VBAT" />
  </board>
);
