// Generated from schema/dnpsoup-input.schema.json by scripts/schema-types.mjs.
// Do not edit; run `npm run schema:types`.

export type EigenValuesSettings = EigenValuesSettings1;
export type IntensitySettings = IntensitySettings1;
export type BuildUpSettings = BuildUpSettings1;
export type PowderIntensitySettings = PowderIntensitySettings1;
export type PowderBuildUpSettings = PowderBuildUpSettings1;
export type PowderBuildUpEnhancementSettings = PowderBuildUpEnhancementSettings1;
/**
 * Field profile. The sweep goes in ``task details`` (:class:`FieldProfileDetails`)
 * or, as in files written before schema v2, at the top level; not in both.
 * A field sweep needs ``Gyrotron``, a frequency sweep needs ``Magnet``.
 */
export type FieldProfileSettings = FieldProfileSettings1;
export type Scan1DSettings = Scan1DSettings1;
export type Scan2DSettings = Scan2DSettings1;

/**
 * Complete input for dnpsoup_exec: spin system, pulse sequence and settings.
 */
export interface DNPSOUPInput {
  spinsys: SpinSystem;
  pulseseq: PulseSequence;
  settings:
    | EigenValuesSettings
    | IntensitySettings
    | BuildUpSettings
    | PowderIntensitySettings
    | PowderBuildUpSettings
    | PowderBuildUpEnhancementSettings
    | FieldProfileSettings
    | Scan1DSettings
    | Scan2DSettings;
}
export interface SpinSystem {
  euler?: Euler;
  spins?: {
    [k: string]: Spin | undefined;
  };
  interactions?: (ShieldingInteraction | CsaInteraction | DipolarInteraction | ScalarInteraction)[];
  /**
   * Spin types that microwave/RF components act on
   */
  irradiation?: (
    | "e"
    | "E"
    | "H"
    | "H1"
    | "h"
    | "h1"
    | "D"
    | "D1"
    | "d"
    | "d1"
    | "C13"
    | "c13"
    | "N14"
    | "n14"
    | "N15"
    | "n15"
    | "O17"
    | "o17"
    | "BulkH"
    | "HBulk"
  )[];
  "spin-groups"?: number[][];
  "custom-relaxation"?: CustomRelaxation[];
}
/**
 * ZYZ Euler angles in **radians**.
 */
export interface Euler {
  alpha?: number;
  beta?: number;
  gamma?: number;
}
/**
 * One spin. Coordinates are in Å. Relaxation times are in seconds, written
 * ``t1``/``t2`` or ``T1``/``T2`` (one spelling of each).
 *
 * This interface was referenced by `undefined`'s JSON-Schema definition
 * via the `patternProperty` "^(0|[1-9][0-9]*)$".
 */
export interface Spin {
  type:
    | "e"
    | "E"
    | "H"
    | "H1"
    | "h"
    | "h1"
    | "D"
    | "D1"
    | "d"
    | "d1"
    | "C13"
    | "c13"
    | "N14"
    | "n14"
    | "N15"
    | "n15"
    | "O17"
    | "o17"
    | "BulkH"
    | "HBulk";
  x: number;
  y: number;
  z: number;
  t1?: number;
  T1?: number;
  t2?: number;
  T2?: number;
}
/**
 * Electron g-tensor (principal values are g values).
 */
export interface ShieldingInteraction {
  /**
   * Label for referring to this interaction; the engine does not read it
   */
  id?: number;
  name: "shielding";
  entries: TensorEntries;
}
/**
 * Principal values (``x``, ``y``, ``z``) and orientation of a one-spin tensor.
 */
export interface TensorEntries {
  id: number;
  x: number;
  y: number;
  z: number;
  euler?: Euler;
}
/**
 * Nuclear chemical-shift anisotropy (principal values in ppm).
 */
export interface CsaInteraction {
  /**
   * Label for referring to this interaction; the engine does not read it
   */
  id?: number;
  name: "csa";
  entries: TensorEntries;
}
/**
 * Through-space dipolar coupling computed from spin coordinates.
 *
 * ``hyperfine`` (electron-nucleus), ``dipole`` and ``throughspace`` are all
 * computed the same way by the engine; the name documents intent.
 */
export interface DipolarInteraction {
  /**
   * Label for referring to this interaction; the engine does not read it
   */
  id?: number;
  name: "dipole" | "hyperfine" | "throughspace";
  entries: TwoSpinEntries;
}
export interface TwoSpinEntries {
  id1: number;
  id2: number;
}
export interface ScalarInteraction {
  /**
   * Label for referring to this interaction; the engine does not read it
   */
  id?: number;
  name: "scalar";
  entries: ScalarEntries;
}
export interface ScalarEntries {
  id1: number;
  id2: number;
  /**
   * J coupling in Hz
   */
  value: number;
}
/**
 * Extra relaxation channel: sum of ``operator`` terms with time constant ``t`` (s).
 */
export interface CustomRelaxation {
  /**
   * @minItems 1
   */
  operator: [RelaxationOperator, ...RelaxationOperator[]];
  t: number;
  scale?: number;
}
/**
 * Product operator ``scale * term1 * term2 * ...``.
 */
export interface RelaxationOperator {
  scale: number;
  /**
   * @minItems 1
   */
  terms: [RelaxationTerm, ...RelaxationTerm[]];
}
export interface RelaxationTerm {
  id: number;
  type: "+" | "-" | "x" | "y" | "z" | "i";
}
export interface PulseSequence {
  /**
   * Display name; ignored by the engine
   */
  name?: string;
  /**
   * Time step of one size unit, in seconds
   */
  increment?: number;
  components?: {
    /**
     * This interface was referenced by `undefined`'s JSON-Schema definition
     * via the `patternProperty` "^".
     */
    [k: string]:
      | {
          [k: string]: Channel | undefined;
        }
      | undefined;
  };
  sections?: {
    /**
     * This interface was referenced by `undefined`'s JSON-Schema definition
     * via the `patternProperty` "^".
     */
    [k: string]: PulseSection | ChirpSection | DelaySection | SectionGroup | undefined;
  };
  /**
   * Top-level section names, run in order
   */
  sequence?: string[];
}
/**
 * Radiation on one spin channel: nutation ``frequency`` (Hz, i.e. gamma*B1),
 * ``phase`` (degrees) and carrier ``offset`` (Hz).
 *
 * This interface was referenced by `undefined`'s JSON-Schema definition
 * via the `patternProperty` "^".
 */
export interface Channel {
  frequency: number;
  phase: number;
  /**
   * Hz; null is read as 0
   */
  offset?: number | null;
}
/**
 * Apply one component for ``size`` increments.
 */
export interface PulseSection {
  /**
   * Number of increments (Pulse/Chirp/Delay) or repetitions (Section)
   */
  size: number;
  params?: {
    /**
     * This interface was referenced by `undefined`'s JSON-Schema definition
     * via the `patternProperty` "^".
     */
    [k: string]: number | undefined;
  };
  type: "Pulse" | "pulse";
  /**
   * Exactly one component name
   *
   * @minItems 1
   * @maxItems 1
   */
  names: [string];
}
/**
 * Linear frequency sweep of ``span`` Hz on one component.
 */
export interface ChirpSection {
  /**
   * Number of increments (Pulse/Chirp/Delay) or repetitions (Section)
   */
  size: number;
  params?: {
    /**
     * This interface was referenced by `undefined`'s JSON-Schema definition
     * via the `patternProperty` "^".
     */
    [k: string]: number | undefined;
  };
  type: "Chirp" | "chirp" | "ChirpPulse" | "chirp-pulse";
  /**
   * @minItems 1
   * @maxItems 1
   */
  names: [string];
  span: number;
  "spin type":
    | "e"
    | "E"
    | "H"
    | "H1"
    | "h"
    | "h1"
    | "D"
    | "D1"
    | "d"
    | "d1"
    | "C13"
    | "c13"
    | "N14"
    | "n14"
    | "N15"
    | "n15"
    | "O17"
    | "o17"
    | "BulkH"
    | "HBulk";
}
export interface DelaySection {
  /**
   * Number of increments (Pulse/Chirp/Delay) or repetitions (Section)
   */
  size: number;
  params?: {
    /**
     * This interface was referenced by `undefined`'s JSON-Schema definition
     * via the `patternProperty` "^".
     */
    [k: string]: number | undefined;
  };
  type: "Delay" | "delay";
  /**
   * @maxItems 0
   */
  names?: [];
}
/**
 * Repeat the named child sections ``size`` times, in order.
 */
export interface SectionGroup {
  /**
   * Number of increments (Pulse/Chirp/Delay) or repetitions (Section)
   */
  size: number;
  params?: {
    /**
     * This interface was referenced by `undefined`'s JSON-Schema definition
     * via the `patternProperty` "^".
     */
    [k: string]: number | undefined;
  };
  type: "Section" | "section";
  /**
   * Child section names
   *
   * @minItems 1
   */
  names: [string, ...string[]];
  phase0?: Phase0;
}
export interface Phase0 {
  reset?: boolean;
  seed?: number;
}
export interface EigenValuesSettings1 {
  /**
   * Spin type whose polarization is reported
   */
  acq:
    | "e"
    | "E"
    | "H"
    | "H1"
    | "h"
    | "h1"
    | "D"
    | "D1"
    | "d"
    | "d1"
    | "C13"
    | "c13"
    | "N14"
    | "n14"
    | "N15"
    | "n15"
    | "O17"
    | "o17"
    | "BulkH"
    | "HBulk";
  euler?: Euler;
  ncores?: number;
  Magnet?: Magnet;
  /**
   * Static field in tesla; same as Magnet.b0
   */
  b0?: number;
  Gyrotron?: Gyrotron;
  /**
   * Microwave frequency in Hz; same as Gyrotron.em_frequency
   */
  em_frequency?: number;
  Probe: Probe;
  euler_scheme?: EulerScheme;
  /**
   * Explicit powder orientations
   */
  eulers?: Euler[];
  /**
   * 'simple': unweighted mean over orientations
   */
  averaging_scheme?: "simple" | "Simple" | "SIMPLE";
  task: "EigenValues";
}
export interface Magnet {
  /**
   * Static field in tesla
   */
  b0: number;
}
export interface Gyrotron {
  /**
   * Microwave frequency in Hz
   */
  em_frequency: number;
}
export interface Probe {
  /**
   * Magic-angle spinning rate in Hz (0 = static)
   */
  mas_frequency?: number;
  /**
   * Kelvin
   */
  temperature?: number;
  /**
   * Probe time step in seconds; engine picks one if unset
   */
  mas_increment?: number;
  /**
   * Rotor angle beta in radians (default: the magic angle)
   */
  magic_angle?: number;
}
/**
 * ZCW powder averaging.
 */
export interface EulerScheme {
  /**
   * ZCW set index (larger = more orientations)
   */
  zcw: number;
  /**
   * 0 full sphere, 1 hemisphere, 2 octant
   */
  sphere?: 0 | 1 | 2;
  /**
   * Gamma angles per (alpha, beta); needs `sphere`
   */
  gamma_cnt?: number;
}
export interface IntensitySettings1 {
  /**
   * Spin type whose polarization is reported
   */
  acq:
    | "e"
    | "E"
    | "H"
    | "H1"
    | "h"
    | "h1"
    | "D"
    | "D1"
    | "d"
    | "d1"
    | "C13"
    | "c13"
    | "N14"
    | "n14"
    | "N15"
    | "n15"
    | "O17"
    | "o17"
    | "BulkH"
    | "HBulk";
  euler?: Euler;
  ncores?: number;
  Magnet?: Magnet;
  /**
   * Static field in tesla; same as Magnet.b0
   */
  b0?: number;
  Gyrotron?: Gyrotron;
  /**
   * Microwave frequency in Hz; same as Gyrotron.em_frequency
   */
  em_frequency?: number;
  Probe: Probe;
  euler_scheme?: EulerScheme;
  /**
   * Explicit powder orientations
   */
  eulers?: Euler[];
  /**
   * 'simple': unweighted mean over orientations
   */
  averaging_scheme?: "simple" | "Simple" | "SIMPLE";
  task: "Intensity";
}
export interface BuildUpSettings1 {
  /**
   * Spin type whose polarization is reported
   */
  acq:
    | "e"
    | "E"
    | "H"
    | "H1"
    | "h"
    | "h1"
    | "D"
    | "D1"
    | "d"
    | "d1"
    | "C13"
    | "c13"
    | "N14"
    | "n14"
    | "N15"
    | "n15"
    | "O17"
    | "o17"
    | "BulkH"
    | "HBulk";
  euler?: Euler;
  ncores?: number;
  Magnet?: Magnet;
  /**
   * Static field in tesla; same as Magnet.b0
   */
  b0?: number;
  Gyrotron?: Gyrotron;
  /**
   * Microwave frequency in Hz; same as Gyrotron.em_frequency
   */
  em_frequency?: number;
  Probe: Probe;
  euler_scheme?: EulerScheme;
  /**
   * Explicit powder orientations
   */
  eulers?: Euler[];
  /**
   * 'simple': unweighted mean over orientations
   */
  averaging_scheme?: "simple" | "Simple" | "SIMPLE";
  "task details"?: BuildUpDetails;
  task: "BuildUp";
}
export interface BuildUpDetails {
  /**
   * Record every n-th point of the build-up curve
   */
  sampling_step_size?: number;
}
export interface PowderIntensitySettings1 {
  /**
   * Spin type whose polarization is reported
   */
  acq:
    | "e"
    | "E"
    | "H"
    | "H1"
    | "h"
    | "h1"
    | "D"
    | "D1"
    | "d"
    | "d1"
    | "C13"
    | "c13"
    | "N14"
    | "n14"
    | "N15"
    | "n15"
    | "O17"
    | "o17"
    | "BulkH"
    | "HBulk";
  euler?: Euler;
  ncores?: number;
  Magnet?: Magnet;
  /**
   * Static field in tesla; same as Magnet.b0
   */
  b0?: number;
  Gyrotron?: Gyrotron;
  /**
   * Microwave frequency in Hz; same as Gyrotron.em_frequency
   */
  em_frequency?: number;
  Probe: Probe;
  euler_scheme?: EulerScheme;
  /**
   * Explicit powder orientations
   */
  eulers?: Euler[];
  /**
   * 'simple': unweighted mean over orientations
   */
  averaging_scheme?: "simple" | "Simple" | "SIMPLE";
  task: "PowderIntensity";
}
export interface PowderBuildUpSettings1 {
  /**
   * Spin type whose polarization is reported
   */
  acq:
    | "e"
    | "E"
    | "H"
    | "H1"
    | "h"
    | "h1"
    | "D"
    | "D1"
    | "d"
    | "d1"
    | "C13"
    | "c13"
    | "N14"
    | "n14"
    | "N15"
    | "n15"
    | "O17"
    | "o17"
    | "BulkH"
    | "HBulk";
  euler?: Euler;
  ncores?: number;
  Magnet?: Magnet;
  /**
   * Static field in tesla; same as Magnet.b0
   */
  b0?: number;
  Gyrotron?: Gyrotron;
  /**
   * Microwave frequency in Hz; same as Gyrotron.em_frequency
   */
  em_frequency?: number;
  Probe: Probe;
  euler_scheme?: EulerScheme;
  /**
   * Explicit powder orientations
   */
  eulers?: Euler[];
  /**
   * 'simple': unweighted mean over orientations
   */
  averaging_scheme?: "simple" | "Simple" | "SIMPLE";
  "task details"?: BuildUpDetails;
  task: "PowderBuildUp";
}
export interface PowderBuildUpEnhancementSettings1 {
  /**
   * Spin type whose polarization is reported
   */
  acq:
    | "e"
    | "E"
    | "H"
    | "H1"
    | "h"
    | "h1"
    | "D"
    | "D1"
    | "d"
    | "d1"
    | "C13"
    | "c13"
    | "N14"
    | "n14"
    | "N15"
    | "n15"
    | "O17"
    | "o17"
    | "BulkH"
    | "HBulk";
  euler?: Euler;
  ncores?: number;
  Magnet?: Magnet;
  /**
   * Static field in tesla; same as Magnet.b0
   */
  b0?: number;
  Gyrotron?: Gyrotron;
  /**
   * Microwave frequency in Hz; same as Gyrotron.em_frequency
   */
  em_frequency?: number;
  Probe: Probe;
  euler_scheme?: EulerScheme;
  /**
   * Explicit powder orientations
   */
  eulers?: Euler[];
  /**
   * 'simple': unweighted mean over orientations
   */
  averaging_scheme?: "simple" | "Simple" | "SIMPLE";
  "task details"?: BuildUpDetails;
  task: "PowderBuildUpEnhancement";
}
export interface FieldProfileSettings1 {
  /**
   * Spin type whose polarization is reported
   */
  acq:
    | "e"
    | "E"
    | "H"
    | "H1"
    | "h"
    | "h1"
    | "D"
    | "D1"
    | "d"
    | "d1"
    | "C13"
    | "c13"
    | "N14"
    | "n14"
    | "N15"
    | "n15"
    | "O17"
    | "o17"
    | "BulkH"
    | "HBulk";
  euler?: Euler;
  ncores?: number;
  Magnet?: Magnet;
  /**
   * Static field in tesla; same as Magnet.b0
   */
  b0?: number;
  Gyrotron?: Gyrotron;
  /**
   * Microwave frequency in Hz; same as Gyrotron.em_frequency
   */
  em_frequency?: number;
  Probe: Probe;
  euler_scheme?: EulerScheme;
  /**
   * Explicit powder orientations
   */
  eulers?: Euler[];
  /**
   * 'simple': unweighted mean over orientations
   */
  averaging_scheme?: "simple" | "Simple" | "SIMPLE";
  task: "FieldProfile";
  "task details"?: FieldProfileDetails;
  /**
   * Fields in T
   *
   * @minItems 1
   */
  fields?: [number, ...number[]];
  "field range"?: Range;
  /**
   * Frequencies in Hz
   *
   * @minItems 1
   */
  emrs?: [number, ...number[]];
  "emr range"?: Range;
}
/**
 * The sweep of a field profile: the field (``fields``/``field range``) or the
 * microwave frequency (``emrs``/``emr range``). Exactly one is allowed.
 */
export interface FieldProfileDetails {
  /**
   * Fields in T
   *
   * @minItems 1
   */
  fields?: [number, ...number[]];
  "field range"?: Range;
  /**
   * Frequencies in Hz
   *
   * @minItems 1
   */
  emrs?: [number, ...number[]];
  "emr range"?: Range;
}
/**
 * Field-profile or scan range. The task determines how it is sampled.
 */
export interface Range {
  begin: number;
  end: number;
  step: number;
}
export interface Scan1DSettings1 {
  /**
   * Spin type whose polarization is reported
   */
  acq:
    | "e"
    | "E"
    | "H"
    | "H1"
    | "h"
    | "h1"
    | "D"
    | "D1"
    | "d"
    | "d1"
    | "C13"
    | "c13"
    | "N14"
    | "n14"
    | "N15"
    | "n15"
    | "O17"
    | "o17"
    | "BulkH"
    | "HBulk";
  euler?: Euler;
  ncores?: number;
  Magnet?: Magnet;
  /**
   * Static field in tesla; same as Magnet.b0
   */
  b0?: number;
  Gyrotron?: Gyrotron;
  /**
   * Microwave frequency in Hz; same as Gyrotron.em_frequency
   */
  em_frequency?: number;
  Probe: Probe;
  euler_scheme?: EulerScheme;
  /**
   * Explicit powder orientations
   */
  eulers?: Euler[];
  /**
   * 'simple': unweighted mean over orientations
   */
  averaging_scheme?: "simple" | "Simple" | "SIMPLE";
  task: "scan1d" | "Scan1d";
  "task details": Scan1DDetails;
}
/**
 * ``name`` is a component (GammaB1, EmrPhase) or a section (EmrLength).
 */
export interface Scan1DDetails {
  type:
    | "GammaB1"
    | "GammaB1Type"
    | "EmrGammaB1"
    | "EmrGammaB1Type"
    | "EMRGammaB1"
    | "EMRGammaB1Type"
    | "gamma-b1"
    | "gamma-b1-type"
    | "emr-gamma-b1"
    | "emr-gamma-b1-type"
    | "EmrPhase"
    | "EmrPhaseType"
    | "EMRPhase"
    | "EMRPhaseType"
    | "emr-phase"
    | "emr-phase-type"
    | "EmrLength"
    | "EmrLengthType"
    | "EMRLength"
    | "EMRLengthType"
    | "emr-length"
    | "emr-length-type";
  name: string;
  spin?:
    | "e"
    | "E"
    | "H"
    | "H1"
    | "h"
    | "h1"
    | "D"
    | "D1"
    | "d"
    | "d1"
    | "C13"
    | "c13"
    | "N14"
    | "n14"
    | "N15"
    | "n15"
    | "O17"
    | "o17"
    | "BulkH"
    | "HBulk";
  range: Range;
}
export interface Scan2DSettings1 {
  /**
   * Spin type whose polarization is reported
   */
  acq:
    | "e"
    | "E"
    | "H"
    | "H1"
    | "h"
    | "h1"
    | "D"
    | "D1"
    | "d"
    | "d1"
    | "C13"
    | "c13"
    | "N14"
    | "n14"
    | "N15"
    | "n15"
    | "O17"
    | "o17"
    | "BulkH"
    | "HBulk";
  euler?: Euler;
  ncores?: number;
  Magnet?: Magnet;
  /**
   * Static field in tesla; same as Magnet.b0
   */
  b0?: number;
  Gyrotron?: Gyrotron;
  /**
   * Microwave frequency in Hz; same as Gyrotron.em_frequency
   */
  em_frequency?: number;
  Probe: Probe;
  euler_scheme?: EulerScheme;
  /**
   * Explicit powder orientations
   */
  eulers?: Euler[];
  /**
   * 'simple': unweighted mean over orientations
   */
  averaging_scheme?: "simple" | "Simple" | "SIMPLE";
  task: "scan2d" | "Scan2d";
  "task details": Scan2DDetails;
}
export interface Scan2DDetails {
  type1:
    | "GammaB1"
    | "GammaB1Type"
    | "EmrGammaB1"
    | "EmrGammaB1Type"
    | "EMRGammaB1"
    | "EMRGammaB1Type"
    | "gamma-b1"
    | "gamma-b1-type"
    | "emr-gamma-b1"
    | "emr-gamma-b1-type"
    | "EmrPhase"
    | "EmrPhaseType"
    | "EMRPhase"
    | "EMRPhaseType"
    | "emr-phase"
    | "emr-phase-type"
    | "EmrLength"
    | "EmrLengthType"
    | "EMRLength"
    | "EMRLengthType"
    | "emr-length"
    | "emr-length-type";
  name1: string;
  spin1?:
    | "e"
    | "E"
    | "H"
    | "H1"
    | "h"
    | "h1"
    | "D"
    | "D1"
    | "d"
    | "d1"
    | "C13"
    | "c13"
    | "N14"
    | "n14"
    | "N15"
    | "n15"
    | "O17"
    | "o17"
    | "BulkH"
    | "HBulk";
  range1: Range;
  type2:
    | "GammaB1"
    | "GammaB1Type"
    | "EmrGammaB1"
    | "EmrGammaB1Type"
    | "EMRGammaB1"
    | "EMRGammaB1Type"
    | "gamma-b1"
    | "gamma-b1-type"
    | "emr-gamma-b1"
    | "emr-gamma-b1-type"
    | "EmrPhase"
    | "EmrPhaseType"
    | "EMRPhase"
    | "EMRPhaseType"
    | "emr-phase"
    | "emr-phase-type"
    | "EmrLength"
    | "EmrLengthType"
    | "EMRLength"
    | "EMRLengthType"
    | "emr-length"
    | "emr-length-type";
  name2: string;
  spin2?:
    | "e"
    | "E"
    | "H"
    | "H1"
    | "h"
    | "h1"
    | "D"
    | "D1"
    | "d"
    | "d1"
    | "C13"
    | "c13"
    | "N14"
    | "n14"
    | "N15"
    | "n15"
    | "O17"
    | "o17"
    | "BulkH"
    | "HBulk";
  range2: Range;
}
