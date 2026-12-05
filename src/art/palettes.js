// Locked Color Palettes extracted from our approved visual references (REF-01 through REF-05).
// All colors structured as 5-step hue-shifted pixel-art ramps: [outline, shadow, mid, lit, highlight].

import { hexToRgba, hexToFloat3 } from '../engine/math.js';

export const PALETTE = {
  verdant: {
    outline:   '#1b120e',
    sandstone: ['#2c1d15', '#5c402a', '#8c6642', '#bd9462', '#e4c58e'],
    brick:     ['#281c17', '#533b2d', '#7c5c44', '#a88462', '#d2b28a'],
    moss:      ['#152b15', '#254c21', '#42762b', '#6da539', '#a2cf58'],
    wood:      ['#21140d', '#422819', '#6b4429', '#94633c', '#bc8959'],
    brass:     ['#2d1d0c', '#69461a', '#a8782b', '#d9aa48', '#fff0a6'],
    turquoise: ['#143536', '#245d5c', '#3b8d87', '#5ec0b5', '#9ee8dc'],
    water:     ['#133a44', '#1f6472', '#3594a3', '#60c6cf', '#bcf4f2'],
    foliage:   ['#102418', '#1e4228', '#336634', '#56913d', '#86bf4e'],
    skyTop:    '#c9a25e',
    skyMid:    '#ebd08b',
    skyLow:    '#f7e9b7',
    mtnFar:    '#75ada1',
    mtnMid:    '#4b847c',
    mtnNear:   '#2a5651',
    sunlight:  '#ffdf82',
    ambient:   [0.64, 0.59, 0.50],
    dirLight:  [1.00, 0.88, 0.62],
  },
  hollow: {
    outline:   '#11131e',
    stone:     ['#181b28', '#2f3447', '#4e556e', '#78809c', '#a8b0c9'],
    brick:     ['#161824', '#292d3f', '#424861', '#656d8a', '#8e96b3'],
    ash:       ['#1e202c', '#3d4154', '#63687d', '#8f94ab', '#c4c9db'],
    petrified: ['#1b1b26', '#3d3c4d', '#68677a', '#9998ab', '#cccbd9'],
    metal:     ['#161a24', '#2c3645', '#495b6e', '#738ca1', '#a9c5d9'],
    crystalV:  ['#2b1240', '#582282', '#8c3ed1', '#c070ff', '#ecc7ff'],
    crystalC:  ['#102c40', '#1c5d7d', '#2ca3cc', '#5ce2ff', '#c9fbff'],
    crimson:   ['#330e20', '#6b1c3b', '#ad2d58', '#e3567e', '#ff9eb8'],
    water:     ['#280c24', '#54153e', '#8c225a', '#c93a78', '#ff80b5'],
    skyTop:    '#171529',
    skyMid:    '#312b52',
    skyLow:    '#62588f',
    mtnFar:    '#464069',
    mtnMid:    '#2c2947',
    mtnNear:   '#1c1a30',
    lightning: '#7ef4ff',
    ambient:   [0.48, 0.46, 0.64],
    dirLight:  [0.58, 0.74, 1.00],
  },
  drifter: {
    outline:   '#13161f',
    hood:      ['#4a3b28', '#7d6442', '#b99c68', '#e0cb98', '#f7ecc9'],
    scarfTeal: ['#1b3336', '#2e5557', '#4b8280', '#70b0a8', '#a3dcd1'],
    scarfAmber:['#4a230b', '#874618', '#c97828', '#f0a643', '#ffd880'],
    tunic:     ['#12151e', '#1e2330', '#2e3647', '#455066', '#65738c'],
    wraps:     ['#4c4335', '#7d705a', '#b3a384', '#dbd0b4', '#f2ecdb'],
    eye:       '#6ef2ff',
    gauntletA: '#ffbe4f',
    gauntletC: '#5ef2ff',
    skin:      ['#4f3428', '#805743', '#ad7c62'],
  },
  regions: {
    observatory: {
      verdantSky: ['#d6ac63', '#f0d794', '#faf0c8'],
      verdantMtn: ['#74ada0', '#4c857d', '#2b5852'],
      hollowSky:  ['#221f3d', '#433b6e', '#867cb8'],
      hollowMtn:  ['#564e82', '#373259', '#211d38'],
    },
    canopy: {
      verdantSky: ['#a8c76b', '#dce699', '#f4f7c8'],
      verdantMtn: ['#558f65', '#346949', '#1c422f'],
      hollowSky:  ['#293045', '#4c5675', '#8892b0'],
      hollowMtn:  ['#616a87', '#3f465e', '#262b3d'],
    },
    aqueduct: {
      verdantSky: ['#6fb8bd', '#a9dce0', '#dcf5f0'],
      verdantMtn: ['#538e94', '#386a73', '#234a54'],
      hollowSky:  ['#241c3d', '#47346b', '#805796'],
      hollowMtn:  ['#583d73', '#39264f', '#241736'],
    },
    city: {
      verdantSky: ['#c98a4f', '#e8b66f', '#f7dca1'],
      verdantMtn: ['#9c7b60', '#70584a', '#473630'],
      hollowSky:  ['#1d1d38', '#383463', '#6c629c'],
      hollowMtn:  ['#4b4475', '#302b52', '#1d1a36'],
    },
    core: {
      verdantSky: ['#8c5b48', '#cf9a5a', '#f2d085'],
      verdantMtn: ['#63434b', '#422c38', '#261824'],
      hollowSky:  ['#26133d', '#542073', '#9e3896'],
      hollowMtn:  ['#6b2478', '#441652', '#260d33'],
    },
  },
};

// Precomputed RGBA arrays for fast pixel-buffer writes
export function rampRGBA(ramp) {
  return ramp.map((h) => hexToRgba(h, 255));
}

export function regionSkyFloats(regionId, reality) {
  const r = PALETTE.regions[regionId] || PALETTE.regions.observatory;
  const arr = reality === 0 ? r.verdantSky : r.hollowSky;
  return arr.map(hexToFloat3);
}

export function regionMtnFloats(regionId, reality) {
  const r = PALETTE.regions[regionId] || PALETTE.regions.observatory;
  const arr = reality === 0 ? r.verdantMtn : r.hollowMtn;
  return arr.map(hexToFloat3);
}
