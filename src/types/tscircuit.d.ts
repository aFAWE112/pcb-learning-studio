import '@tscircuit/props';
import type {
  BoardProps,
  CapacitorProps,
  ChipProps,
  DiodeProps,
  InductorProps,
  MosfetProps,
  PinHeaderProps,
  ResistorProps,
  TraceProps,
} from '@tscircuit/props';

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      board: BoardProps;
      capacitor: CapacitorProps;
      chip: ChipProps;
      diode: DiodeProps;
      inductor: InductorProps;
      mosfet: MosfetProps;
      pinheader: PinHeaderProps;
      resistor: ResistorProps;
      trace: TraceProps;
    }
  }
}
