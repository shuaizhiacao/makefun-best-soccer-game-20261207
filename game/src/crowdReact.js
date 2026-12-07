// Stone-terrace crowd. They lean and throw dust when a goal lands, then settle.
// Positions are fixed from a seed so screenshots stay stable.

const ROWS = 3;
const PER_SIDE = 18;

export function createCrowd(random) {
  const people = [];
  for (let side = 0; side < 2; side += 1) {
    for (let index = 0; index < PER_SIDE; index += 1) {
      people.push({
        side,
        slot: index,
        row: index % ROWS,
        lean: 0,
        arm: 0,
        tint: random(),
        phase: random() * Math.PI * 2,
      });
    }
  }
  return { people, heat: 0, burst: 0, side: null };
}

export function reactGoal(crowd, scoringSide) {
  crowd.heat = 1;
  crowd.burst = 1;
  crowd.side = scoringSide;
  for (let index = 0; index < crowd.people.length; index += 1) {
    const person = crowd.people[index];
    person.lean = 1;
    person.arm = 1;
  }
}

export function stepCrowd(crowd, dt, matchLive) {
  const settle = matchLive ? 0.55 : 0.25;
  crowd.heat = Math.max(0, crowd.heat - dt * settle);
  crowd.burst = Math.max(0, crowd.burst - dt * 0.35);
  for (let index = 0; index < crowd.people.length; index += 1) {
    const person = crowd.people[index];
    person.lean = Math.max(0, person.lean - dt * 0.7);
    person.arm = Math.max(0, person.arm - dt * 0.85);
    person.phase += dt * (1.4 + crowd.heat * 3);
  }
}
