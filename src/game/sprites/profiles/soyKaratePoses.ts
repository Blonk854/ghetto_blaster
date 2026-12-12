import { CharacterPose, PoseBuildContext, PoseOverrideMap, lerp } from '../artistTypes';
import { AnimationId, MoveButton, RyuNormalContext } from '../../types';

const buttons: MoveButton[] = ['a1L', 'a1M', 'a1H', 'a2L', 'a2M', 'a2H'];
function normal({ base, f, count }: PoseBuildContext, button: MoveButton, context: RyuNormalContext | 'stand'): CharacterPose {
  const p = { ...base, smear: undefined, handOpenFront: false, handOpenBack: false };
  const tier = button.endsWith('L') ? 0 : button.endsWith('M') ? 1 : 2;
  const punch = button.startsWith('a1');
  const ext = f === 0 ? 0 : f === count - 1 ? 0.15 : 1;
  const air = context === 'jump' || context === 'neutral';
  if (context === 'crouch') {
    p.pelvis = { x: -6, y: -32 }; p.torsoLean = 0.12;
    p.frontFoot = { x: 28, y: 0 }; p.backFoot = { x: -30, y: 0 };
    p.frontHand = { x: 28, y: -65 }; p.backHand = { x: 4, y: -62 };
  }
  if (air) {
    p.groundFeet = false; p.pelvis = { x: 0, y: -62 }; p.torsoLean = 0.04;
    p.frontFoot = { x: 22, y: -17 }; p.backFoot = { x: -20, y: -20 };
    p.frontHand = { x: 30, y: -100 }; p.backHand = { x: 0, y: -98 };
  }
  if (punch) {
    const uppercut = context === 'crouch' && tier === 2;
    const targetY = uppercut ? -111 : context === 'close' ? [-88, -76, -120][tier] : context === 'crouch' ? -62 : context === 'neutral' ? -102 - tier * 5 : air ? -78 - tier * 4 : -88;
    p.frontHand = { x: lerp(p.frontHand.x, uppercut ? 34 : context === 'close' ? [43, 40, 32][tier] : 68 + tier * 3, ext), y: lerp(p.frontHand.y, targetY, ext) };
    p.backHand = { x: -4, y: context === 'crouch' ? -54 : air ? -97 : -73 };
    p.torsoLean += ext * (uppercut ? -0.08 : 0.09);
    p.frontWristTilt = 0;
  } else {
    p.pelvis = { ...p.pelvis, x: p.pelvis.x - 10 * ext };
    p.backHand = { x: 0, y: air ? -104 : context === 'crouch' ? -62 : -91 };
    p.frontHand = { x: 30, y: air ? -104 : context === 'crouch' ? -66 : -98 };
    p.backFoot = { x: -12, y: air ? -22 : 0 };
    const targetY = context === 'crouch' ? -8 : context === 'close' ? -40 - tier * 9 : air ? -38 - tier * 10 : [-40, -68, -96][tier];
    p.frontFoot = { x: lerp(p.frontFoot.x, context === 'close' ? 35 : context === 'neutral' ? 50 : 67, ext), y: lerp(p.frontFoot.y, targetY, ext) };
    p.torsoLean = -0.12 * ext;
    p.frontFootTilt = -0.16 * ext;
  }
  return p;
}

// Source-sheet coordinates registered to the ground shadow. Keep Soy's taller
// head placement in both the idle guard and the advancing stance.
function stancePoint([x, y]: readonly [number, number]) {
  return { x: (x - 24) * 2.08, y: (y - 94) * 2.08 };
}

const idleDrawings = [
  { hip: [20, 49], chest: [21, 29], head: [24, 22], shoulder: [13.5, 25],
    elbow: [15, 35.5], wrist: [22, 32], leadWrist: [30.5, 43.5], knee: [10, 70], leadKnee: [29, 73], ankle: [14.5, 93] },
  { hip: [20, 50], chest: [21.5, 30], head: [24.5, 23], shoulder: [14.3, 27],
    elbow: [16.3, 38], wrist: [24, 34], leadWrist: [31.5, 45], knee: [10.5, 71], leadKnee: [29, 74], ankle: [14.5, 93] },
  { hip: [21, 52], chest: [22.5, 32], head: [25.5, 24], shoulder: [15, 29],
    elbow: [17, 42], wrist: [25, 38], leadWrist: [31, 47.5], knee: [10, 73], leadKnee: [29, 76], ankle: [17, 93] },
] as const;

// Walking (WW), in sheet order. The torso drops on the open step, then rises
// as the rear foot collects and the lead knee comes through.
const walkDrawings = [
  { hip: [22, 53], chest: [24, 35], head: [25.75, 29], shoulder: [16, 34.75],
    elbow: [17.75, 47.25], wrist: [23.25, 45], leadWrist: [31.5, 46.75], knee: [15, 73.5], leadKnee: [30, 70.5],
    ankle: [15, 94], leadAnkle: [34, 94], farShoulder: [32, 35], farElbow: [33, 44], rearShoeWidth: -0.65, leadShoeWidth: 0.78, rearFootTilt: 0, leadFootTilt: 0 },
  { hip: [20.25, 49.75], chest: [22.5, 30.25], head: [24.25, 24], shoulder: [15, 30.25],
    elbow: [16, 43], wrist: [21.75, 40.5], leadWrist: [32.75, 45.5], knee: [13.25, 70.5], leadKnee: [27.5, 72.25],
    ankle: [20.25, 92], leadAnkle: [34, 94], farShoulder: [30.5, 31.5], farElbow: [32, 42], rearShoeWidth: -0.62, leadShoeWidth: 0.62, rearFootTilt: -0.36, leadFootTilt: 0 },
  { hip: [21.25, 49.5], chest: [24, 30], head: [26, 24], shoulder: [15.5, 30.5],
    elbow: [15.25, 42.75], wrist: [20.75, 42], leadWrist: [34.75, 45], knee: [15.75, 72.5], leadKnee: [30.75, 72.25],
    ankle: [16, 92.5], leadAnkle: [28.75, 94], farShoulder: [31.5, 31], farElbow: [33, 41], rearShoeWidth: 0.52, leadShoeWidth: 0.55, rearFootTilt: -0.21, leadFootTilt: 0.12 },
  { hip: [19.75, 48.75], chest: [23.25, 28.5], head: [27.25, 23], shoulder: [16.25, 29.25],
    elbow: [14.5, 41.5], wrist: [20, 42], leadWrist: [38.75, 43.75], knee: [17, 72], leadKnee: [32, 69.75],
    ankle: [12.25, 94], leadAnkle: [23.5, 92], farShoulder: [32, 29.75], farElbow: [32.5, 40.75], blendFarKnee: true, rearShoeWidth: 0.51, leadShoeWidth: 0.59, rearFootTilt: -0.12, leadFootTilt: 0.32 },
  { hip: [23.5, 49.25], chest: [25.25, 30], head: [28.75, 24], shoulder: [18.25, 30.5],
    elbow: [17.75, 42.25], wrist: [22.75, 41.75], leadWrist: [38.75, 45.25], knee: [16, 71], leadKnee: [35.25, 68.75],
    ankle: [11.75, 94], leadAnkle: [28.75, 92], farShoulder: [33.5, 31], farElbow: [35.25, 41.5], blendFarKnee: true, rearShoeWidth: -0.60, leadShoeWidth: 0.65, rearFootTilt: -0.15, leadFootTilt: 0.16 },
] as const;

// Crouching (WW) starts with the exact first walking drawing. The second
// drawing rests the camera-near knee on the floor and raises the far knee.
const crouchDrawing = {
  hip: [21.5, 76.5], chest: [25, 56.5], head: [27, 49], shoulder: [20.3, 55.5],
  elbow: [22, 69.5], wrist: [28, 63.5], leadWrist: [38.3, 58.8],
  knee: [27, 90.7], leadKnee: [39.2, 74],
  ankle: [12.5, 91], leadAnkle: [33.5, 94],
  farShoulder: [32.5, 56], farElbow: [36.5, 69.3],
  blendFarKnee: true, tuckNearShin: true,
  rearShoeWidth: 0.66, leadShoeWidth: 0.78, rearFootTilt: 0.92, leadFootTilt: 0,
} as const;

const crouchJabExtended = {
  ...crouchDrawing,
  // The WW contact cel shifts the crown two source pixels forward over the planted legs.
  head: [29, 49], chest: [26, 56.5], shoulder: [21.3, 55.5],
  elbow: [23, 69.5], wrist: [29, 63.5],
  farShoulder: [33.5, 56], farElbow: [44, 57], leadWrist: [55, 55.5],
} as const;

// Blocking (WW): brace on the rear leg, with the far forearm at the
// temple and the near forearm crossing the upper chest.
const standingBlock = {
  leadHandOverHead: true,
  hip: [19.8, 53], chest: [17.5, 34], head: [18.8, 25.5], shoulder: [11, 38],
  elbow: [11, 47], wrist: [18.2, 41.3], leadWrist: [29.2, 18.2],
  farShoulder: [25.5, 34.7], farElbow: [34.7, 29.8],
  knee: [9, 72.5], leadKnee: [26.8, 77.5], ankle: [15.5, 94], leadAnkle: [36, 94],
  rearShoeWidth: -0.82, leadShoeWidth: 0.72, rearFootTilt: 0, leadFootTilt: 0,
} as const;

const crouchingBlock = {
  ...crouchDrawing,
  leadHandOverHead: true,
  hip: [22.5, 75.3], chest: [20.2, 55], head: [21.5, 46.5], shoulder: [13.7, 59],
  elbow: [13.7, 68], wrist: [20.9, 62.3], leadWrist: [31.9, 39.2],
  farShoulder: [28.2, 55.7], farElbow: [37.4, 50.8],
  knee: [24, 90.7], leadKnee: [35.5, 73], ankle: [13.5, 91], leadAnkle: [32.4, 94],
} as const;

// The two distinct drawings in Light Punch (WW) share the planted lower body.
const jabGuard = {
  ...idleDrawings[0],
  shoulder: [14, 27], elbow: [14, 42], wrist: [16.2, 32.5],
  farShoulder: [29.5, 32.5], farElbow: [34, 45], leadWrist: [37.1, 36.2],
  leadAnkle: [35.5, 94], rearShoeWidth: -0.65, leadShoeWidth: 0.88, rearFootTilt: 0, leadFootTilt: 0,
} as const;
const jabExtended = {
  ...jabGuard, farElbow: [41.8, 34.3], leadWrist: [51.1, 34.1],
} as const;

// In the shared strong/fierce strip the rear hand punches across the body.
const straightChamber = {
  ...jabGuard, hip: [29, 47], chest: [29.8, 28.5], head: [32, 18],
  shoulder: [21.5, 28], elbow: [20, 39], wrist: [28, 36],
  farShoulder: [35.5, 30.5], farElbow: [40.5, 45], leadWrist: [41, 36.5],
  knee: [19, 69], leadKnee: [42, 71], ankle: [12.5, 93], leadAnkle: [41, 94],
  rearShoeWidth: 0.55, leadShoeWidth: 0.90,
} as const;
const straightImpact = {
  ...straightChamber, hip: [30.5, 47.5], chest: [35.5, 28.5], head: [36, 18],
  shoulder: [41.5, 28.5], elbow: [52, 31.5], wrist: [64.5, 31.5],
  farShoulder: [25, 30], farElbow: [21.5, 43], leadWrist: [28, 40],
  knee: [22.5, 72], leadKnee: [44, 69], ankle: [14, 90.8], leadAnkle: [41.5, 94],
  rearFootTilt: 0.8,
} as const;
const straightDrawings = [jabGuard, straightChamber, straightImpact, straightChamber, jabGuard] as const;

type StanceDrawing = typeof idleDrawings[number] | typeof walkDrawings[number] |
  typeof crouchDrawing | typeof crouchJabExtended | typeof standingBlock | typeof crouchingBlock | typeof jabGuard | typeof jabExtended | typeof straightDrawings[number];

function stancePose(base: CharacterPose, drawing: StanceDrawing): CharacterPose {
  const detail = 'leadAnkle' in drawing ? drawing : undefined;
  return {
    ...base,
    pelvis: stancePoint(drawing.hip),
    torsoLean: 0.1,
    headTilt: 0.12,
    backShoeScaleX: detail?.rearShoeWidth ?? -0.65,
    frontShoeScaleX: detail?.leadShoeWidth,
    lightFarSleeve: !!detail,
    leadHandOverHead: 'leadHandOverHead' in drawing,
    blendFarKnee: 'blendFarKnee' in drawing,
    tuckNearShin: 'tuckNearShin' in drawing,
    backFootTilt: detail?.rearFootTilt,
    frontFootTilt: detail?.leadFootTilt,
    backHand: stancePoint(drawing.wrist),
    frontHand: stancePoint(drawing.leadWrist),
    backFoot: stancePoint(drawing.ankle),
    frontFoot: stancePoint(detail?.leadAnkle ?? [35.5, 94]),
    projectedJoints: {
      chest: stancePoint(drawing.chest),
      head: stancePoint(drawing.head),
      nearShoulder: stancePoint(drawing.shoulder),
      farShoulder: stancePoint(detail?.farShoulder ?? [29, drawing.shoulder[1] + 3]),
      nearElbow: stancePoint(drawing.elbow),
      farElbow: stancePoint(detail?.farElbow ?? [28.5, drawing.leadWrist[1] - 4]),
      nearKnee: stancePoint(drawing.knee),
      farKnee: stancePoint(drawing.leadKnee),
    },
  };
}

export const soyKaratePoses: PoseOverrideMap = {
  idle: ({ base, f }) => stancePose(base, idleDrawings[f === 3 ? 1 : f]),
  walkForward: ({ base, f }) => stancePose(base, walkDrawings[f]),
  blockStand: ({ base }) => stancePose(base, standingBlock),
  blockCrouch: ({ base }) => stancePose(base, crouchingBlock),
  // Fallback and rig overlay follow the planted rear shoe and the two stages of the front-foot lift.
  closeAbdomenHit: ({ base, f }) => ({
    ...base,
    pelvis: { x: [-33, -35, -37, -8][f], y: -51 },
    torsoLean: [0.37, 0.47, 0.9, 0.28][f],
    headTilt: [0.12, 0.38, 1.03, 0.14][f],
    backHand: { x: [-18, -20, -22, 5][f], y: f === 3 ? -85 : -64 },
    frontHand: { x: [21, 24, 34, 44][f], y: [-68, -79, -101, -77][f] },
    handOpenFront: true,
    frontWristTilt: [1.1, 1.2, -0.85, -0.14][f],
    backFoot: { x: -48, y: 0 },
    frontFoot: { x: [7, 9, 12, 34][f], y: [0, -16, -29, 0][f] },
    frontFootTilt: [0, 0.26, -0.56, 0][f],
    expression: 'hurt',
  }),
  // The far hand rises as the head recoils and the lead leg straightens.
  closeHeadHit: ({ base, f }) => ({
    ...base,
    pelvis: { x: [-32, -34, -34][f], y: -86 },
    torsoLean: [-0.16, -0.32, -0.5][f],
    headTilt: [0.18, -0.22, -0.46][f],
    backHand: { x: [-24, -33, -39][f], y: [-96, -89, -86][f] },
    frontHand: { x: [0, -4, -27][f], y: [-133, -148, -163][f] },
    handOpenFront: f === 2,
    backFoot: { x: -51, y: 0 },
    frontFoot: { x: [3, 6, 20][f], y: 0 },
    backShoeScaleX: -0.65,
    lightFarSleeve: true,
    projectedJoints: {
      chest: { x: [-35, -48, -57][f], y: -130 },
      head: { x: [-50, -58, -69][f], y: -151 },
      nearShoulder: { x: [-59, -66, -75][f], y: [-129, -126, -123][f] },
      farShoulder: { x: [-18, -24, -36][f], y: -132 },
      nearElbow: { x: [-48, -51, -60][f], y: [-103, -99, -97][f] },
      farElbow: { x: [-7, -1, -14][f], y: [-110, -122, -144][f] },
      nearKnee: { x: [-41, -35, -31][f], y: -47 },
      farKnee: { x: [5, 6, 2][f], y: [-54, -52, -47][f] },
    },
    expression: 'hurt',
  }),
  crouchDown: ({ base, f }) => stancePose(base, f === 0 ? walkDrawings[0] : crouchDrawing),
  crouchIdle: ({ base }) => stancePose(base, crouchDrawing),
  // Keep the kneeling stance under the recoil in the rig overlay and fallback.
  crouchingHit: ({ base, f }) => ({
    ...stancePose(base, crouchDrawing),
    pelvis: { x: 5, y: -42 },
    torsoLean: f === 0 ? -0.21 : -0.48,
    headTilt: f === 0 ? 0.17 : -0.32,
    backHand: { x: 14, y: -56 },
    frontHand: f === 0 ? { x: 49, y: -92 } : { x: 34, y: -110 },
    projectedJoints: {
      chest: { x: f === 0 ? -3 : -13, y: -81 },
      head: { x: f === 0 ? -5 : -19, y: -106 },
      nearShoulder: f === 0 ? { x: -25, y: -76 } : { x: -33, y: -72 },
      farShoulder: f === 0 ? { x: 17, y: -84 } : { x: 8, y: -88 },
      nearElbow: { x: f === 0 ? -14 : -19, y: -55 },
      farElbow: f === 0 ? { x: 35, y: -68 } : { x: 34, y: -84 },
      nearKnee: stancePoint(crouchDrawing.knee),
      farKnee: stancePoint(crouchDrawing.leadKnee),
    },
    expression: 'hurt',
  }),
  crouchUp: ({ base, f }) => stancePose(base, f === 0 ? crouchDrawing : walkDrawings[0]),
};
for (const context of ['close', 'crouch', 'jump', 'neutral'] as const) {
  for (const button of buttons) soyKaratePoses[`ryu_${context}_${button}`] = ctx => normal(ctx, button, context);
}
for (const id of ['ryu_crouch_a1L', 'ryu_crouch_a1M'] as const) {
  soyKaratePoses[id] = ({ base, f }) => stancePose(base, f === 1 ? crouchJabExtended : crouchDrawing);
}
const standing: AnimationId[] = ['attack1L', 'attack1M', 'attack1H', 'attack2L', 'attack2M', 'attack2H'];
standing.forEach((id, i) => {
  if (id === 'attack1L') {
    soyKaratePoses[id] = ({ base, f }) => stancePose(base, f === 1 ? jabExtended : jabGuard);
  } else if (id === 'attack1M' || id === 'attack1H') {
    soyKaratePoses[id] = ({ base, f }) => stancePose(base, straightDrawings[f]);
  } else {
    soyKaratePoses[id] = ctx => normal(ctx, buttons[i], 'stand');
  }
});
soyKaratePoses.crouchAttack1 = ctx => normal(ctx, 'a1L', 'crouch');
soyKaratePoses.crouchAttack2 = ctx => normal(ctx, 'a2H', 'crouch');
soyKaratePoses.airAttack1 = ctx => normal(ctx, 'a1H', 'jump');
soyKaratePoses.airAttack2 = ctx => normal(ctx, 'a2H', 'jump');

soyKaratePoses.special1 = ({ base, f }) => {
  const release = f === 2;
  return { ...base, pelvis: { x: [-25, -8, 10][f], y: [-50, -45, -42][f] },
    torsoLean: [0.18, 0.12, 0.42][f], chestTurn: [0.25, 0.55, -0.6][f],
    frontHand: { x: [-10, -33, 84][f], y: [-87, -70, -88][f] },
    backHand: { x: [-43, -32, 82][f], y: [-67, -53, -74][f] },
    frontFoot: { x: 55, y: 0 }, backFoot: { x: -59, y: 0 },
    handOpenFront: true, handOpenBack: true, openHandWorldAligned: release,
    expression: release ? 'shout' : 'fierce', smear: undefined };
};
soyKaratePoses.special2 = ({ base, f }) => {
  // Keep the rig overlay and fallback in the same order as the painted cells.
  if (f < 3) return { ...base, pelvis: { x: -9, y: -43 }, torsoLean: f === 0 ? 0.02 : -0.32,
    chestTurn: f === 0 ? 0.25 : -0.7, backFoot: { x: -39, y: 0 }, frontFoot: { x: 43, y: 0 } };
  const [x, y] = [[12, -33], [-10, -57], [75, -57], [8, -57], [-75, -57],
    [52, -24], [-52, -24], [-12, -17]][f - 3];
  return { ...base, groundFeet: false, pelvis: { x: -8, y: -58 }, torsoLean: 0,
    chestTurn: [-0.7, -0.7, 0.35, 0.7, -0.35, 0.5, -0.35, -0.7][f - 3],
    frontHand: { x: 23, y: -101 }, backHand: { x: -13, y: -98 },
    frontFoot: { x, y }, backFoot: { x: -8, y: -8 },
    frontFootTilt: -0.1, handOpenFront: false, handOpenBack: false, expression: 'shout', smear: undefined };
};
soyKaratePoses.special3 = ({ base, f }) => {
  const air = f >= 3 && f <= 8;
  const dip = f < 2 || f === 10;
  const [x, y] = [[12,-54], [15,-52], [40,-90], [25,-135], [-6,-135], [-15,-133],
    [-23,-130], [-24,-130], [-26,-122], [-26,-101], [12,-78], [14,-87]][f];
  return { ...base, groundFeet: !air, pelvis: { x: f === 3 ? 10 : 0, y: air ? -58 : dip ? -34 : -46 },
    torsoLean: dip ? 0.2 : 0, chestTurn: [0.3,-0.3,-0.6,-0.7,-0.4,0,0.4,0.6,0.7,0.7,0.5,0.3][f],
    frontHand: { x, y }, backHand: { x: f >= 2 && f <= 5 ? -19 : 27, y: -61 },
    frontFoot: { x: air && f >= 6 ? -13 : 29, y: air ? -26 : 0 },
    backFoot: { x: air ? (f >= 6 ? 13 : -6) : -30, y: air ? -6 : 0 }, frontWristTilt: 0,
    handOpenFront: false, handOpenBack: false, expression: air ? 'shout' : 'fierce', smear: undefined };
};
for (const anim of ['shoulderThrow', 'hipThrow'] as const) soyKaratePoses[anim] = ({ base, f }) => ({
  ...base, pelvis: { x: 0, y: anim === 'hipThrow' ? -40 : -47 }, torsoLean: f < 2 ? -0.1 : 0.52,
  frontHand: { x: f < 2 ? 45 : f === 2 ? 14 : 62, y: f < 2 ? -98 : f === 2 ? -126 : -70 },
  backHand: { x: f < 2 ? 30 : f === 2 ? 0 : 45, y: f < 2 ? -90 : f === 2 ? -116 : -67 },
  handOpenFront: f === 0, handOpenBack: f === 0, expression: 'fierce', smear: undefined,
});
