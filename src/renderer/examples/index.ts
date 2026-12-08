// Example inputs that ship with the app: one per DNP mechanism in DNPSOUP's
// published examples. Each file is a copy of `source` in the dnpsoup repository, with a
// FieldProfile's sweep moved into `task details` (the schema v2 layout), the same as the
// copies in dnpsoup-python; tests/renderer/examples-menu.test.ts checks them.
import solidEffect from './BDPA_400MHz_263GHz_fp.json?raw'
import overhauser from './BDPA_Overhauser_400MHz_263GHz_fp.json?raw'
import crossEffect from './TEKPol_eeH_xn2p6y0z0_0p35MHz_3s_inc40ns_ZCW34_g12_fp.json?raw'
import novel from './xband_param83_flip16_mix500_d100k_loop200_scan_gB1_inc1.json?raw'
import offResonanceNovel from './eH_offresNOVEL_fp_000.json?raw'
import integratedSolidEffect from './t1e6ms_t2e5us_t2n500us_loop1k_chirp_300MHz_zcw144_em_fp_step0p01.json?raw'
import topDnp from './top_dnp_p41_zcw55_g10.json?raw'

export interface Example {
  title: string
  description: string
  // Path in the dnpsoup repository's examples/ folder.
  source: string
  content: string
}

export const examples: Example[] = [
  {
    title: 'Solid effect',
    description: 'BDPA and one ¹H, 263 GHz / 9.4 T, static: field profile',
    source: '01_solid_effect_and_overhauser_effect/inputs/BDPA_400MHz_263GHz_fp.json',
    content: solidEffect
  },
  {
    title: 'Overhauser effect',
    description: 'BDPA and one ¹H with zero- and double-quantum cross-relaxation, 263 GHz, static: field profile',
    source: '01_solid_effect_and_overhauser_effect/inputs/BDPA_Overhauser_400MHz_263GHz_fp.json',
    content: overhauser
  },
  {
    title: 'Cross effect',
    description: 'TEKPol electron pair and one ¹H, 263 GHz, 8 kHz MAS: field profile',
    source: '02_cross_effect/inputs/TEKPol_eeH_xn2p6y0z0_0p35MHz_3s_inc40ns_ZCW34_g12_fp.json',
    content: crossEffect
  },
  {
    title: 'NOVEL',
    description: 'Electron, two ¹H and bulk ¹H, X-band (9.8 GHz): scan of the microwave field γB₁',
    source: '03_novel/inputs/xband_param83_flip16_mix500_d100k_loop200_scan_gB1_inc1.json',
    content: novel
  },
  {
    title: 'Off-resonance NOVEL',
    description: 'Electron and one ¹H, X-band (9.785 GHz): powder intensity at one field',
    source: '04_off_resonance_novel/inputs/fp_files/eH_offresNOVEL_fp_000.json',
    content: offResonanceNovel
  },
  {
    title: 'Integrated solid effect',
    description: 'Electron and one ¹H, chirped 94 GHz pulses at 3.35 T: microwave frequency profile',
    source: '05_ise_sse/inputs/t1e6ms_t2e5us_t2n500us_loop1k_chirp_300MHz_zcw144_em_fp_step0p01.json',
    content: integratedSolidEffect
  },
  {
    title: 'TOP-DNP',
    description: 'Electron and two ¹H, X-band pulse train: microwave frequency profile',
    source: '06_top_dnp/inputs/top_dnp_p41_zcw55_g10.json',
    content: topDnp
  }
]
