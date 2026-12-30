// Mission system: five main missions + side missions, objective progression,
// time limits and checkpoints (restart at the mission's last objective).
import { poiPosition } from './layout.js';
import { dist2D } from './math.js';

export const CHECKPOINTS = [
  { x: -150, z: 0 }, { x: 0, z: 150 }, { x: 150, z: 0 }, { x: 150, z: -150 }, { x: 0, z: -150 },
];

export const MISSIONS = [
  {
    id: 'm1_arrival', kind: 'story', reward: 2000,
    title: { en: 'A New Arrival', si: 'අලුත් පැමිණීම' },
    intro: {
      en: 'Kasun Perera has just arrived in Colombo with a tuk-tuk, a dream and very little money. Find your way to the Fort.',
      si: 'කසුන් පෙරේරා කොළඹට ටුක් ටුක් එකක්, සිහිනයක් සහ අල්ප මුදලක් සමඟ පැමිණ තිබේ. කොටුවට යන්න.',
    },
    objectives: [
      { type: 'reach', poi: 'fort', onFoot: true, text: { en: 'Reach the Colombo Fort', si: 'කොළඹ කොටුවට යන්න' } },
    ],
  },
  {
    id: 'm2_taxi', kind: 'taxi', reward: 4000,
    title: { en: 'Taxi Fare', si: 'ටැක්සි ගමන' },
    intro: { en: 'A market trader needs a ride. Pick up the passenger at Pettah Market and take her to the Fort in under two minutes.', si: 'වෙළෙන්දියක් ගමනක් සොයයි. පිට්ටඹරෙන් රැගෙන මිනිත්තු 2 ඇතුළත කොටුවට යන්න.' },
    objectives: [
      { type: 'pickup', poi: 'pettah', needVehicle: true, text: { en: 'Pick up the passenger at Pettah Market (E)', si: 'පිට්ටඹරෙන් මගියා රැගන්න (E)' } },
      { type: 'reach', poi: 'fort', needVehicle: true, timeLimit: 120, text: { en: 'Drive to Colombo Fort in 2 minutes', si: 'මිනිත්තු 2කින් කොටුවට යන්න' } },
    ],
  },
  {
    id: 'm3_delivery', kind: 'delivery', reward: 5000,
    title: { en: 'Medicine Run', si: 'ඖෂධ බෙදාහැරීම' },
    intro: { en: 'A pharmacy courier is sick. Collect the medicine parcel at Pettah Market and deliver it to the General Hospital.', si: 'කුරියර් සේවකයා අසනීපයි. ඖෂධ පාර්සලය රැගෙන රෝහලට බාර දෙන්න.' },
    objectives: [
      { type: 'pickup', poi: 'pettah', onFoot: true, text: { en: 'Collect the parcel at Pettah Market (E)', si: 'පාර්සලය රැගන්න (E)' } },
      { type: 'reach', poi: 'hospital', needVehicle: true, timeLimit: 150, text: { en: 'Deliver to the General Hospital in 2.5 minutes', si: 'මිනිත්තු 2.5කින් රෝහලට බාර දෙන්න' } },
    ],
  },
  {
    id: 'm4_harbour', kind: 'driving', reward: 6000,
    title: { en: 'Harbour Rush', si: 'වරාය වේගය' },
    intro: { en: 'A container ship sails at dawn. Get to Colombo Port before the gates close.', si: 'බෝට්ටුවක් උදෑසන පිටත් වේ. වරායට වේගයෙන් යන්න.' },
    objectives: [
      { type: 'reach', poi: 'port', needVehicle: true, timeLimit: 90, text: { en: 'Reach Colombo Port in 90 seconds', si: 'තත්පර 90කින් වරායට යන්න' } },
    ],
  },
  {
    id: 'm5_gates', kind: 'driving', reward: 8000,
    title: { en: 'Speed Gates', si: 'වේග දොරටු' },
    intro: { en: 'A street-racing promoter wants proof you can drive. Pass all five gates in order.', si: 'වේග දොරටු පහ පිළිවෙලට පසු කරන්න.' },
    objectives: CHECKPOINTS.map((c, i) => ({
      type: 'checkpoint', x: c.x, z: c.z, radius: 12, needVehicle: true,
      timeLimit: 40, // each gate must be reached within 40 s of the previous one
      text: { en: `Gate ${i + 1} of ${CHECKPOINTS.length}`, si: `දොරටුව ${i + 1} / ${CHECKPOINTS.length}` },
    })),
  },
];

export const SIDE_MISSIONS = [
  {
    id: 's1_explorer', kind: 'exploration', reward: 1500,
    title: { en: 'City Explorer', si: 'නගර ගවේෂකයා' },
    intro: { en: 'Visit the city landmarks on foot to learn your way around.', si: 'නගරයේ ස්ථාන කිහිපයක් පයින් බලන්න.' },
    objectives: ['fort', 'pettah', 'hospital', 'police', 'garage', 'fuel', 'park'].map((poi) => ({
      type: 'reach', poi, onFoot: true,
      text: { en: 'Visit a landmark on foot', si: 'ස්ථානයකට පයින් යන්න' },
    })),
  },
];

const ALL = [...MISSIONS, ...SIDE_MISSIONS];
// Note: the side mission above is tracked by the game (visited set), not by MissionTracker.
export function getMission(id) {
  return ALL.find((m) => m.id === id) || null;
}

function targetOf(obj) {
  if (obj.poi) return poiPosition(obj.poi);
  return { x: obj.x, z: obj.z };
}

/**
 * Mission progress tracker. Fully deterministic given the context passed to update().
 * ctx: { x, z, inVehicle, interact (bool, edge-triggered), time (seconds) }
 */
export class MissionTracker {
  constructor(state = {}) {
    this.missionId = state.missionId || MISSIONS[0].id;
    this.objective = Number.isInteger(state.objective) ? state.objective : 0;
    this.objectiveStart = state.objectiveStart ?? 0;
    this.completed = new Set(state.completed || []);
    this.carrying = !!state.carrying;
    this.visited = new Set(state.visited || []);
  }

  get mission() { return getMission(this.missionId); }
  get currentObjective() {
    const m = this.mission;
    return m ? m.objectives[this.objective] || null : null;
  }

  /** Where the player should go now (null when nothing is active). */
  target() {
    const obj = this.currentObjective;
    return obj ? targetOf(obj) : null;
  }

  /** Begin a mission from its start (or from the checkpoint objective). */
  start(missionId, time = 0) {
    this.missionId = missionId;
    this.objective = 0;
    this.objectiveStart = time;
    this.carrying = false;
    return this;
  }

  /** Returns a list of events: {type, ...}. */
  update(ctx) {
    const events = [];
    const obj = this.currentObjective;
    if (!obj) return events;
    const tgt = targetOf(obj);
    const d = dist2D(ctx.x, ctx.z, tgt.x, tgt.z);

    if (obj.timeLimit && ctx.time - this.objectiveStart > obj.timeLimit) {
      events.push({ type: 'failed', reason: 'time' });
      // Checkpoint restart: repeat the current objective.
      this.objectiveStart = ctx.time;
      return events;
    }

    const vehicleOk = !obj.needVehicle || ctx.inVehicle;
    const footOk = !obj.onFoot || !ctx.inVehicle;
    const radius = obj.radius || (obj.poi ? 8 : 10);
    if (d > radius || !vehicleOk || !footOk) return events;

    if (obj.type === 'pickup') {
      if (!ctx.interact) return events;
      this.carrying = true;
    }
    if (obj.type === 'reach' && obj.poi) this.visited.add(obj.poi);
    this.objective += 1;
    this.objectiveStart = ctx.time;
    events.push({ type: 'objective', text: obj.text });

    if (this.objective >= this.mission.objectives.length) {
      this.completed.add(this.missionId);
      events.push({ type: 'complete', missionId: this.missionId, reward: this.mission.reward });
      this.objective = this.mission.objectives.length; // finished
    }
    return events;
  }

  get finished() {
    const m = this.mission;
    return !m || this.objective >= m.objectives.length;
  }

  /** Index of the next main mission to start, or null when story is done. */
  nextMainMissionId() {
    const idx = MISSIONS.findIndex((m) => m.id === this.missionId);
    const next = MISSIONS[idx + 1];
    return next ? next.id : null;
  }

  toJSON() {
    return {
      missionId: this.missionId, objective: this.objective, objectiveStart: this.objectiveStart,
      completed: [...this.completed], carrying: this.carrying, visited: [...this.visited],
    };
  }
}
