// Procedural Pixel-Art Sprite Generators for all 8 Regional Enemies + 2 Bosses
// Faithfully reconstructed from locked reference REF-04 (ref_04_enemies_bosses.jpg).

import { hexToRgba } from '../engine/math.js';
import { PALETTE, rampRGBA } from './palettes.js';
import { PixelCanvas } from './pixelCanvas.js';

const V = {
  out:   hexToRgba(PALETTE.verdant.outline),
  stone: rampRGBA(PALETTE.verdant.sandstone),
  moss:  rampRGBA(PALETTE.verdant.moss),
  brass: rampRGBA(PALETTE.verdant.brass),
  wood:  rampRGBA(PALETTE.verdant.wood),
  turq:  rampRGBA(PALETTE.verdant.turquoise),
  amber: rampRGBA(PALETTE.drifter.scarfAmber),
};

const H = {
  out:   hexToRgba(PALETTE.hollow.outline),
  stone: rampRGBA(PALETTE.hollow.stone),
  metal: rampRGBA(PALETTE.hollow.metal),
  crysV: rampRGBA(PALETTE.hollow.crystalV),
  crysC: rampRGBA(PALETTE.hollow.crystalC),
  crim:  rampRGBA(PALETTE.hollow.crimson),
  white: [248, 250, 255, 255],
  eCyan: [92, 234, 255, 240],
  eVio:  [185, 88, 255, 235],
  eCrim: [255, 78, 128, 235],
  eGold: [255, 212, 95, 235],
};

function drawMossStrider(frame) {
  const pc = new PixelCanvas(28, 20);
  const bob = frame === 1 ? -1 : 0;
  // Armored mossy beetle shell
  pc.fillEllipse(14, 11 + bob, 9, 5, V.moss[2]);
  pc.fillEllipse(14, 10 + bob, 8, 4, V.moss[3]);
  pc.fillEllipse(13, 9 + bob, 5, 2, V.moss[4]);
  // Shell ridges
  pc.drawLine(9, 8 + bob, 9, 14 + bob, V.moss[0]);
  pc.drawLine(14, 7 + bob, 14, 14 + bob, V.moss[0]);
  pc.drawLine(18, 8 + bob, 18, 14 + bob, V.moss[0]);
  // Head & curved horns
  pc.fillRect(20, 10 + bob, 4, 5, V.wood[2]);
  pc.drawLine(22, 10 + bob, 25, 6 + bob, V.brass[3]);
  pc.drawLine(23, 12 + bob, 26, 10 + bob, V.brass[2]);
  pc.setPixel(22, 12 + bob, H.eGold, H.eGold);
  // 4 animated legs
  const legOff = frame === 1 ? 1 : -1;
  pc.drawLine(8, 14, 6 + legOff, 18, V.wood[2]);
  pc.drawLine(12, 14, 12 - legOff, 18, V.wood[2]);
  pc.drawLine(16, 14, 17 + legOff, 18, V.wood[2]);
  pc.drawLine(20, 14, 22 - legOff, 18, V.wood[2]);
  pc.applyOutline(V.out);
  return pc;
}

function drawAshStalker(frame) {
  const pc = new PixelCanvas(32, 22);
  const leap = frame === 1 ? -2 : 0;
  // Slender charcoal wolf-hound torso
  pc.fillEllipse(15, 11 + leap, 8, 4, H.stone[2]);
  pc.fillEllipse(16, 10 + leap, 6, 3, H.stone[3]);
  // Snarling head
  pc.fillPolygon([[21, 7 + leap], [28, 9 + leap], [27, 13 + leap], [20, 13 + leap]], H.stone[3]);
  pc.setPixel(25, 9 + leap, H.crysV[4], H.eVio);
  pc.setPixel(27, 12 + leap, H.white);
  // Glowing violet dorsal spine crystals (REF-04!)
  pc.fillPolygon([[10, 7 + leap], [12, 2 + leap], [14, 7 + leap]], H.crysV[3], H.eVio);
  pc.fillPolygon([[14, 7 + leap], [16, 3 + leap], [18, 7 + leap]], H.crysV[4], H.eVio);
  pc.fillPolygon([[18, 8 + leap], [20, 4 + leap], [21, 8 + leap]], H.crysC[3], H.eCyan);
  // Tail + agile legs
  pc.drawLine(7, 10 + leap, 3, 7 + leap, H.stone[2], null, 2);
  const s = frame === 1 ? 3 : 0;
  pc.drawLine(10, 14 + leap, 7 - s, 20, H.stone[2], null, 2);
  pc.drawLine(12, 14 + leap, 12 + s, 20, H.stone[1], null, 2);
  pc.drawLine(20, 13 + leap, 23 + s, 20, H.stone[2], null, 2);
  pc.drawLine(18, 13 + leap, 17 - s, 20, H.stone[1], null, 2);
  pc.applyOutline(H.out);
  return pc;
}

function drawGroveSentinel(frame) {
  const pc = new PixelCanvas(34, 38);
  const bob = frame === 1 ? -1 : 0;
  // Legs
  pc.fillRect(10, 26, 5, 10, V.brass[2]);
  pc.fillRect(18, 26, 5, 10, V.brass[2]);
  pc.fillRect(11, 27, 3, 8, V.brass[3]);
  pc.fillRect(19, 27, 3, 8, V.brass[3]);
  // Heavy sandstone & bronze torso with moss pauldrons
  pc.fillRect(9, 12 + bob, 15, 15, V.brass[2]);
  pc.fillRect(11, 13 + bob, 11, 12, V.brass[3]);
  pc.fillCluster(10, 14 + bob, 4, 3, V.moss, 19);
  pc.fillCluster(23, 14 + bob, 4, 3, V.moss, 29);
  // Horned helmet
  pc.fillRect(13, 5 + bob, 7, 7, V.brass[3]);
  pc.drawLine(12, 6 + bob, 10, 2 + bob, V.brass[4]);
  pc.drawLine(20, 6 + bob, 22, 2 + bob, V.brass[4]);
  pc.fillRect(15, 8 + bob, 3, 2, V.out);
  pc.setPixel(16, 8 + bob, H.eGold, H.eGold);
  // Massive front tower shield (blocks frontal attacks in Verdant!)
  pc.fillPolygon([[23, 12 + bob], [31, 15 + bob], [30, 30 + bob], [23, 33 + bob]], V.stone[3]);
  pc.fillRect(25, 16 + bob, 4, 13, V.brass[3]);
  pc.drawLine(27, 15 + bob, 27, 31 + bob, V.brass[4]);
  pc.applyOutline(V.out);
  return pc;
}

function drawShatteredHusk(frame) {
  const pc = new PixelCanvas(34, 38);
  const hover = frame === 1 ? -2 : 0;
  // Floating fractured charcoal armor segments around blazing exposed crystal core!
  pc.fillRect(10, 27, 4, 9, H.stone[2]);
  pc.fillRect(19, 27, 4, 9, H.stone[2]);
  // Cracked torso plates pushed apart exposing blazing cyan/violet core
  pc.fillRect(8, 12 + hover, 6, 13, H.stone[2]);
  pc.fillRect(19, 12 + hover, 6, 13, H.stone[2]);
  pc.fillEllipse(16, 19 + hover, 4, 5, H.crysV[3], H.eVio);
  pc.fillEllipse(16, 19 + hover, 2, 3, H.crysC[4], H.eCyan);
  pc.setPixel(16, 19 + hover, H.white, H.eCyan);
  // Lightning tendrils
  pc.drawLine(14, 15 + hover, 10, 12 + hover, H.crysC[3], H.eCyan);
  pc.drawLine(18, 22 + hover, 24, 24 + hover, H.crysV[4], H.eVio);
  // Horned cracked helm
  pc.fillRect(13, 5 + hover, 7, 7, H.stone[3]);
  pc.drawLine(12, 6 + hover, 10, 2 + hover, H.stone[4]);
  pc.drawLine(20, 6 + hover, 22, 2 + hover, H.stone[4]);
  pc.setPixel(16, 8 + hover, H.crysC[4], H.eCyan);
  pc.applyOutline(H.out);
  return pc;
}

function drawAmberWasp(frame) {
  const pc = new PixelCanvas(24, 22);
  // Translucent fluttering wings
  const wy = frame === 1 ? 3 : 7;
  pc.fillPolygon([[11, 9], [4, wy], [14, wy + 2]], [255, 240, 175, 210], [220, 190, 90, 120]);
  pc.fillPolygon([[13, 9], [19, wy + 1], [15, wy + 4]], [255, 240, 175, 190]);
  // Striped golden-amber abdomen & thorax
  pc.fillEllipse(10, 13, 5, 3, V.amber[3]);
  pc.drawLine(8, 11, 8, 15, V.out);
  pc.drawLine(11, 10, 11, 16, V.out);
  pc.fillEllipse(16, 11, 3, 3, V.amber[4]);
  pc.setPixel(18, 10, H.eGold, H.eGold);
  pc.drawLine(5, 14, 2, 16, V.brass[4]); // stinger
  pc.applyOutline(V.out);
  return pc;
}

function drawRiftWisp(frame) {
  const pc = new PixelCanvas(22, 26);
  const dy = frame === 1 ? -2 : 0;
  // Faceted floating diamond crystal (REF-04)
  pc.fillPolygon([[11, 3 + dy], [17, 13 + dy], [11, 23 + dy], [5, 13 + dy]], H.crysV[3], H.eVio);
  pc.fillPolygon([[11, 3 + dy], [15, 13 + dy], [11, 18 + dy], [8, 13 + dy]], H.crysC[3], H.eCyan);
  pc.fillPolygon([[11, 6 + dy], [13, 12 + dy], [11, 15 + dy], [9, 12 + dy]], H.white, H.eCyan);
  // Orbiting pixel shards
  pc.fillRect(2, 10 - dy, 2, 3, H.crysC[4], H.eCyan);
  pc.fillRect(18, 14 + dy, 2, 3, H.crysV[4], H.eVio);
  pc.applyOutline(H.out);
  return pc;
}

function drawEchoPhantom(frame) {
  const pc = new PixelCanvas(28, 32);
  const sway = frame === 1 ? 2 : -1;
  // Translucent pale-teal spectral wraith (REF-04)
  pc.fillPolygon([
    [14, 4], [21, 10], [22 + sway, 26], [17, 23], [14 + sway, 29], [10, 24], [6 + sway, 27], [7, 11]
  ], [86, 198, 196, 195], [75, 225, 220, 175]);
  pc.fillEllipse(14, 11, 4, 4, [18, 36, 44, 235]);
  pc.setPixel(13, 11, H.white, H.eCyan);
  pc.setPixel(16, 11, H.white, H.eCyan);
  pc.applyOutline([20, 62, 68, 220]);
  return pc;
}

function drawPhaseWeaver(frame) {
  const pc = new PixelCanvas(34, 34);
  const bob = frame === 1 ? -1 : 0;
  // Dual-cloaked elite knight (ochre-gold + deep violet) wielding twin cyan & violet blades!
  pc.fillPolygon([[13, 10 + bob], [4, 18 + bob], [9, 22 + bob]], V.amber[3]);
  pc.fillPolygon([[19, 10 + bob], [26, 17 + bob], [22, 22 + bob]], H.crysV[2]);
  // Legs & torso
  pc.fillRect(12, 22, 4, 10, H.stone[2]);
  pc.fillRect(18, 22, 4, 10, H.stone[2]);
  pc.fillRect(12, 11 + bob, 10, 12, H.metal[2]);
  pc.fillRect(14, 12 + bob, 6, 10, H.metal[3]);
  // Hooded helm
  pc.fillPolygon([[13, 4 + bob], [21, 4 + bob], [22, 11 + bob], [12, 11 + bob]], V.amber[3]);
  pc.fillRect(15, 7 + bob, 5, 3, H.out);
  pc.setPixel(18, 8 + bob, H.crysC[4], H.eCyan);
  // Twin dimensional blades!
  pc.drawLine(11, 18 + bob, 3, 25 + bob, H.crysC[4], H.eCyan, 2);
  pc.drawLine(23, 18 + bob, 31, 25 + bob, H.crysV[4], H.eVio, 2);
  pc.applyOutline(H.out);
  return pc;
}

// --- BOSS 1: THE TWIN SENTINEL (68x68, Sculpted Tapered Colossus — REF-04!) ---
function drawTwinSentinel(reality, frame) {
  const pc = new PixelCanvas(68, 68);
  const bob = frame === 1 ? -2 : 0;
  const cx = 34;

  if (reality === 0) {
    // VERDANT: Sculpted gilded bronze & moss horned colossus with towering halberd + carved shield
    pc.drawLine(11, 8 + bob, 11, 64, V.wood[2], null, 2);
    pc.fillPolygon([[10, 7 + bob], [2, 16 + bob], [7, 27 + bob], [12, 22 + bob]], V.brass[3]);
    pc.drawLine(4, 16 + bob, 8, 25 + bob, V.brass[4], [180, 140, 45, 130]);
    pc.fillPolygon([[11, 2 + bob], [14, 10 + bob], [8, 10 + bob]], V.brass[4]);

    // Tapered armored greaves & knee plates (organic silhouette!)
    pc.fillPolygon([[23, 42], [31, 42], [29, 63], [21, 63]], V.brass[2]);
    pc.fillPolygon([[37, 42], [45, 42], [47, 63], [39, 63]], V.brass[2]);
    pc.fillRect(24, 44, 4, 15, V.brass[3]);
    pc.fillRect(39, 44, 4, 15, V.brass[3]);
    pc.fillRect(20, 61, 9, 4, V.brass[1]);
    pc.fillRect(39, 61, 9, 4, V.brass[1]);

    // Sculpted V-tapered armored torso + layered waist plates + draped emerald moss
    pc.fillPolygon([[20, 19 + bob], [48, 19 + bob], [44, 43 + bob], [24, 43 + bob]], V.brass[2]);
    pc.fillPolygon([[24, 21 + bob], [44, 21 + bob], [41, 39 + bob], [27, 39 + bob]], V.brass[3]);
    pc.fillPolygon([[30, 35 + bob], [38, 35 + bob], [36, 52 + bob], [32, 52 + bob]], V.stone[3]);
    // Curved sculpted shoulder pauldrons draped with moss
    pc.fillEllipse(19, 24 + bob, 7, 6, V.brass[2]);
    pc.fillEllipse(49, 24 + bob, 7, 6, V.brass[2]);
    pc.fillCluster(19, 21 + bob, 7, 5, V.moss, 71);
    pc.fillCluster(49, 21 + bob, 7, 5, V.moss, 83);
    pc.fillCluster(34, 23 + bob, 9, 3, V.moss, 97);

    // Sculpted horned helmet with crisp visor slit
    pc.fillPolygon([[28, 10 + bob], [40, 10 + bob], [39, 21 + bob], [29, 21 + bob]], V.brass[3]);
    pc.fillRect(30, 11 + bob, 8, 4, V.brass[4]);
    pc.drawLine(28, 13 + bob, 22, 9 + bob, V.brass[3], null, 3);
    pc.drawLine(22, 9 + bob, 21, 4 + bob, V.brass[4], null, 2);
    pc.drawLine(40, 13 + bob, 46, 9 + bob, V.brass[3], null, 3);
    pc.drawLine(46, 9 + bob, 47, 4 + bob, V.brass[4], null, 2);
    pc.fillRect(31, 14 + bob, 6, 4, V.out);
    pc.fillRect(33, 15 + bob, 2, 2, H.eGold, [215, 165, 55, 180]);

    // Monumental kite shield (right side)
    pc.fillPolygon([[48, 22 + bob], [63, 27 + bob], [61, 51 + bob], [51, 58 + bob], [47, 42 + bob]], V.stone[3]);
    pc.fillPolygon([[51, 27 + bob], [59, 30 + bob], [58, 47 + bob], [52, 52 + bob]], V.brass[3]);
    pc.drawLine(54, 25 + bob, 54, 53 + bob, V.brass[4]);
    pc.applyOutline(V.out);
  } else {
    // HOLLOW: Hovering sculpted charcoal armor plates orbiting a richly colored cyan-violet core (NO white blowout!)
    const spread = frame === 1 ? 2 : 0;
    pc.drawLine(11, 8 + bob, 11, 64, H.metal[1], null, 2);
    pc.fillPolygon([[10, 7 + bob], [2, 16 + bob], [7, 27 + bob], [12, 22 + bob]], H.metal[2]);
    pc.drawLine(4, 16 + bob, 8, 25 + bob, H.crysC[3], [60, 170, 210, 140]);

    // Tapered floating leg plates
    pc.fillPolygon([[22 - spread, 44], [30 - spread, 44], [28 - spread, 63], [21 - spread, 63]], H.stone[2]);
    pc.fillPolygon([[38 + spread, 44], [46 + spread, 44], [47 + spread, 63], [40 + spread, 63]], H.stone[2]);
    pc.fillRect(24 - spread, 46, 3, 12, H.stone[3]);
    pc.fillRect(41 + spread, 46, 3, 12, H.stone[3]);

    // Curved split torso & floating pauldrons framing the exposed core!
    pc.fillPolygon([[16 - spread, 20 + bob], [27 - spread, 22 + bob], [26 - spread, 41 + bob], [18 - spread, 38 + bob]], H.stone[2]);
    pc.fillPolygon([[41 + spread, 22 + bob], [52 + spread, 20 + bob], [50 + spread, 38 + bob], [42 + spread, 41 + bob]], H.stone[2]);
    pc.fillEllipse(17 - spread, 22 + bob, 6, 5, H.stone[3]);
    pc.fillEllipse(51 + spread, 22 + bob, 6, 5, H.stone[3]);

    // Richly shaded faceted Violet/Cyan Reactor Core (controlled emissive so facets stay razor crisp!)
    pc.fillPolygon([[cx, 22 + bob], [cx + 8, 32 + bob], [cx, 42 + bob], [cx - 8, 32 + bob]], H.crysV[2], [105, 42, 165, 130]);
    pc.fillPolygon([[cx, 25 + bob], [cx + 5, 32 + bob], [cx, 39 + bob], [cx - 5, 32 + bob]], H.crysC[3], [52, 175, 220, 160]);
    pc.fillPolygon([[cx, 28 + bob], [cx + 2, 32 + bob], [cx, 36 + bob], [cx - 2, 32 + bob]], H.crysC[4], [120, 220, 255, 180]);

    // Crisp lightning tendrils bridging armor gaps
    pc.drawLine(cx - 6, 29 + bob, 20 - spread, 24 + bob, H.crysC[3], [60, 185, 225, 140]);
    pc.drawLine(cx + 6, 29 + bob, 48 + spread, 24 + bob, H.crysV[4], [140, 65, 210, 140]);
    pc.drawLine(cx - 4, 38 + bob, 26 - spread, 46, H.crysV[3], [125, 55, 195, 130]);
    pc.drawLine(cx + 4, 38 + bob, 42 + spread, 46, H.crysC[3], [60, 185, 225, 130]);

    // Sculpted horned cracked helm
    pc.fillPolygon([[28, 9 + bob], [40, 9 + bob], [39, 20 + bob], [29, 20 + bob]], H.stone[3]);
    pc.drawLine(28, 12 + bob, 22, 8 + bob, H.stone[3], null, 3);
    pc.drawLine(22, 8 + bob, 21, 3 + bob, H.stone[4], null, 2);
    pc.drawLine(40, 12 + bob, 46, 8 + bob, H.stone[3], null, 3);
    pc.drawLine(46, 8 + bob, 47, 3 + bob, H.stone[4], null, 2);
    pc.fillRect(32, 13 + bob, 4, 4, H.crysV[4], [150, 70, 235, 175]);

    // Splintered floating shield chunks
    pc.fillPolygon([[49 + spread, 24 + bob], [60 + spread, 28 + bob], [57 + spread, 37 + bob], [49 + spread, 35 + bob]], H.stone[2]);
    pc.fillPolygon([[52 + spread, 42 + bob], [63 + spread, 45 + bob], [58 + spread, 56 + bob], [50 + spread, 52 + bob]], H.stone[2]);
    pc.drawLine(53 + spread, 36 + bob, 55 + spread, 43 + bob, H.crysC[3], [60, 185, 225, 140]);
    pc.applyOutline(H.out);
  }
  return pc;
}

// --- FINAL BOSS: THE FRACTURED ARCHITECT (84x84, Sculpted Dual-Reality Deity — REF-04!) ---
function drawFracturedArchitect(phase, frame) {
  const pc = new PixelCanvas(84, 84);
  const cx = 42;
  const hover = frame === 1 ? -3 : 0;

  // Monumental concentric brass & violet astrolabe halo behind head (dark outlined, subtle glow!)
  pc.drawRing(cx, 25 + hover, 19, 16, V.brass, 31, [110, 82, 24, 90]);
  pc.drawRing(cx - 21, 32 + hover, 10, 8, V.brass, 37);
  pc.drawRing(cx + 22, 32 + hover, 11, 9, H.crysV, 41, [120, 48, 190, 125]);

  // LEFT HALF: Flowing gilded sandstone & amber scholarly robes (Verdant half)
  pc.fillPolygon([
    [cx, 24 + hover], [cx - 14, 34 + hover], [cx - 25, 63 + hover], [cx - 13, 66 + hover], [cx - 9, 75 + hover], [cx, 69 + hover]
  ], V.brass[1]);
  pc.fillPolygon([
    [cx, 25 + hover], [cx - 11, 35 + hover], [cx - 16, 61 + hover], [cx - 5, 70 + hover], [cx, 66 + hover]
  ], V.brass[2]);
  pc.fillPolygon([
    [cx - 1, 27 + hover], [cx - 8, 36 + hover], [cx - 11, 56 + hover], [cx - 1, 58 + hover]
  ], V.brass[3]);
  pc.drawLine(cx - 3, 29 + hover, cx - 8, 59 + hover, V.brass[4]);
  // Outstretched scholarly hand
  pc.drawLine(cx - 10, 36 + hover, cx - 23, 44 + hover, V.brass[2], null, 4);
  pc.drawLine(cx - 10, 35 + hover, cx - 22, 43 + hover, V.brass[3], null, 2);
  pc.fillEllipse(cx - 25, 45 + hover, 3, 2, V.brass[4], [190, 145, 50, 125]);

  // RIGHT HALF: Dark indigo astral core shattering into richly colored cyan & crimson facets! (ZERO white washout!)
  pc.fillPolygon([
    [cx, 24 + hover], [cx + 12, 33 + hover], [cx + 10, 56 + hover], [cx, 69 + hover]
  ], H.stone[1]);
  // Faceted crimson & cyan crystal wings erupting outward with dark outlines separating them!
  pc.fillPolygon([[cx + 5, 32 + hover], [cx + 22, 21 + hover], [cx + 15, 39 + hover]], H.crim[2], [140, 36, 72, 115]);
  pc.drawLine(cx + 8, 31 + hover, cx + 21, 22 + hover, H.crim[4]);
  pc.fillPolygon([[cx + 6, 40 + hover], [cx + 25, 45 + hover], [cx + 13, 54 + hover]], H.crysC[2], [42, 140, 180, 125]);
  pc.drawLine(cx + 8, 41 + hover, cx + 23, 45 + hover, H.crysC[4]);
  pc.fillPolygon([[cx + 5, 54 + hover], [cx + 19, 66 + hover], [cx + 8, 69 + hover]], H.crysV[2], [115, 42, 175, 120]);
  // Orbiting detached crystal shards
  const s = frame === 1 ? 2 : 0;
  pc.fillPolygon([[cx + 25 + s, 35 + hover], [cx + 31 + s, 32 + hover], [cx + 28 + s, 40 + hover]], H.crysC[3], [50, 165, 200, 130]);
  pc.fillPolygon([[cx + 21 - s, 55 + hover], [cx + 28 - s, 58 + hover], [cx + 23 - s, 64 + hover]], H.crim[3], [160, 42, 85, 130]);

  // Split Hooded Head (Crisp shadow interior & twin glowing eyes!)
  pc.fillPolygon([[cx, 12 + hover], [cx - 9, 27 + hover], [cx, 30 + hover]], V.brass[3]);
  pc.fillPolygon([[cx, 12 + hover], [cx + 9, 27 + hover], [cx, 30 + hover]], H.crysV[2]);
  pc.fillRect(cx - 4, 20 + hover, 8, 7, H.out);
  pc.setPixel(cx - 2, 23 + hover, V.brass[4], [220, 175, 65, 180]);
  pc.setPixel(cx + 2, 23 + hover, H.crysC[4], [70, 210, 240, 180]);

  // Central Dimensional Heart (distinct colored gemstone!)
  const coreR = phase >= 2 ? 5 : 4;
  pc.fillPolygon([[cx, 33 + hover], [cx + coreR, 38 + hover], [cx, 44 + hover], [cx - coreR, 38 + hover]],
    phase === 2 ? H.crim[3] : H.crysV[3],
    phase === 2 ? [190, 45, 95, 165] : [115, 55, 200, 160]
  );
  pc.setPixel(cx, 38 + hover, H.crysC[4], [85, 215, 245, 185]);

  pc.applyOutline(H.out);
  return pc;
}

export function generateEntityAtlasSprites(atlas, alloc) {
  const sprites = {};
  const add = (key, pc) => {
    const slot = alloc(pc.width, pc.height);
    atlas.blit(pc, slot.x, slot.y);
    sprites[key] = slot;
  };

  for (let f = 0; f < 2; f++) {
    add(`enemy_moss_strider_${f}`, drawMossStrider(f));
    add(`enemy_ash_stalker_${f}`, drawAshStalker(f));
    add(`enemy_grove_sentinel_${f}`, drawGroveSentinel(f));
    add(`enemy_shattered_husk_${f}`, drawShatteredHusk(f));
    add(`enemy_amber_wasp_${f}`, drawAmberWasp(f));
    add(`enemy_rift_wisp_${f}`, drawRiftWisp(f));
    add(`enemy_echo_phantom_${f}`, drawEchoPhantom(f));
    add(`enemy_phase_weaver_${f}`, drawPhaseWeaver(f));
    add(`boss_sentinel_v_${f}`, drawTwinSentinel(0, f));
    add(`boss_sentinel_h_${f}`, drawTwinSentinel(1, f));
    add(`boss_architect_p0_${f}`, drawFracturedArchitect(0, f));
    add(`boss_architect_p1_${f}`, drawFracturedArchitect(1, f));
    add(`boss_architect_p2_${f}`, drawFracturedArchitect(2, f));
  }

  return sprites;
}
