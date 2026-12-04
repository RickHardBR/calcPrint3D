// powerW = consumo MÉDIO estimado durante a impressão (PLA/PETG), não a potência máxima da fonte.
export const printers = [
  // Anycubic
  { id: 'kobras1v2combo', name: 'Anycubic Kobra S1 V2 Combo (ACE 2 Pro)', powerW: 280 },
  { id: 'kobras1combo', name: 'Anycubic Kobra S1 Combo (ACE Pro)', powerW: 270 },
  { id: 'kobra3combo', name: 'Anycubic Kobra 3 Combo', powerW: 160 },
  { id: 'kobra2pro', name: 'Anycubic Kobra 2 Pro', powerW: 140 },
  { id: 'kobra2neo', name: 'Anycubic Kobra 2 Neo', powerW: 120 },
  // Bambu Lab
  { id: 'bambulaba1mini', name: 'Bambu Lab A1 Mini', powerW: 80 },
  { id: 'bambulaba1', name: 'Bambu Lab A1', powerW: 100 },
  { id: 'bambulabp1s', name: 'Bambu Lab P1S', powerW: 140 },
  { id: 'bambulabx1c', name: 'Bambu Lab X1 Carbon', powerW: 150 },
  // Creality
  { id: 'ender3', name: 'Creality Ender 3', powerW: 110 },
  { id: 'ender3v2neo', name: 'Creality Ender 3 V2 Neo', powerW: 120 },
  { id: 'ender3v3se', name: 'Creality Ender 3 V3 SE', powerW: 100 },
  { id: 'ender3v3ke', name: 'Creality Ender 3 V3 KE', powerW: 120 },
  { id: 'crealityk1', name: 'Creality K1', powerW: 150 },
  { id: 'crealityk1max', name: 'Creality K1 Max', powerW: 200 },
  { id: 'crealityk2pluscombo', name: 'Creality K2 Plus Combo', powerW: 280 },
  // Elegoo
  { id: 'neptune4pro', name: 'Elegoo Neptune 4 Pro', powerW: 150 },
  { id: 'centauricarbon', name: 'Elegoo Centauri Carbon', powerW: 150 },
  // Prusa
  { id: 'prusamk3s', name: 'Prusa i3 MK3S', powerW: 180 },
  { id: 'prusamk4', name: 'Prusa MK4', powerW: 90 },
  // Sovol
  { id: 'sovolsv06', name: 'Sovol SV06', powerW: 120 },
  { id: 'custom', name: 'Outra / Personalizada', powerW: 0 },
];

export const filamentBrands = [
  { id: 'voolt3d', name: 'Voolt3D' },
  { id: '3dlab', name: '3D Lab' },
  { id: 'printi', name: 'Printi' },
  { id: 'maxprint', name: 'Maxprint' },
  { id: 'esun', name: 'Esun' },
  { id: 'creality', name: 'Creality' },
  { id: 'custom', name: 'Outra' },
];

export const filamentTypes = [
  { id: 'pla', name: 'PLA' },
  { id: 'petg', name: 'PETG' },
  { id: 'abs', name: 'ABS' },
  { id: 'tpu', name: 'TPU' },
  { id: 'nylon', name: 'Nylon' },
  { id: 'asa', name: 'ASA' },
];
