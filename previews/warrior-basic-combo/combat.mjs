// Local review simulation. A real game server must resolve damage separately.
export const ATTACKS = [
  { name: 'ฟันขวาง', contact: .105, swing: .075, damage: 18, range: 165, push: 12, stop: .026, lunge: 13 },
  { name: 'ตวัดขึ้น', contact: .330, swing: .293, damage: 24, range: 169, push: 17, stop: .032, lunge: 17 },
  { name: 'ฟันลง', contact: .625, swing: .582, damage: 36, range: 194, push: 48, stop: .056, lunge: 33 },
];
const END = .93;
const RUN_SPEED = 315;
const RUN_DISTANCE = 214;
const clamp = (value, low, high) => Math.max(low, Math.min(value, high));
export const smooth = t => {
  const u = clamp(t, 0, 1);
  return u * u * (3 - 2 * u);
};

export class Arena {
  constructor() { this.reset(); }

  reset(side = 1) {
    this.time = 0;
    this.player = { x: side > 0 ? 375 : 665, facing: side, phase: 0, idle: 0, moving: false };
    this.enemy = { x: side > 0 ? 516 : 524, hp: 132, maxHp: 132, deadAt: null, lastHit: -10, knockback: 0 };
    this.action = null;
    this.events = [];
    this.freeze = 0;
    this.hits = 0;
  }

  attack() {
    if (this.action) return false;
    this.player.moving = false;
    this.player.phase = 0;
    this.player.idle = 0;
    this.action = { t: 0, swing: 0, hit: 0, distance: 0, facing: this.player.facing };
    return true;
  }

  step(dt, direction = 0) {
    this.time += dt;
    if (this.freeze > 0) {
      const frozen = Math.min(dt, this.freeze);
      this.freeze -= frozen;
      dt -= frozen;
      if (dt <= 0) return;
    }

    const player = this.player;
    const enemy = this.enemy;
    const shift = enemy.knockback * (1 - Math.exp(-18 * dt));
    enemy.x = clamp(enemy.x + shift, 75, 965);
    enemy.knockback -= shift;

    if (!this.action) {
      if (direction) player.facing = Math.sign(direction);
      const from = player.x;
      let to = clamp(from + Math.sign(direction) * RUN_SPEED * dt, 80, 960);
      if (enemy.hp > 0 && (enemy.x - from) * direction > 0) {
        const room = Math.max(0, Math.abs(enemy.x - from) - 86);
        to = from + Math.sign(direction) * Math.min(room, Math.abs(to - from));
      }
      player.x = to;
      const distance = Math.abs(to - from);
      player.moving = distance > .001;
      player.phase = player.moving ? (player.phase + distance / RUN_DISTANCE) % 1 : 0;
      player.idle = player.moving ? 0 : player.idle + dt;
      return;
    }

    const a = this.action;
    a.t += dt;
    const lunge = ATTACKS.reduce((total, hit) =>
      total + hit.lunge * smooth((a.t - hit.swing + .025) / .085), 0);
    const gap = (enemy.x - player.x) * a.facing;
    const room = enemy.hp > 0 && gap > 0 ? Math.max(0, gap - 86) : 90;
    player.x = clamp(player.x + a.facing * Math.min(room, lunge - a.distance), 80, 960);
    a.distance = lunge;

    while (ATTACKS[a.swing] && a.t >= ATTACKS[a.swing].swing) {
      const index = a.swing++;
      this.events.push({ type: 'swing', index, facing: a.facing, x: player.x, time: this.time });
    }
    while (ATTACKS[a.hit] && a.t >= ATTACKS[a.hit].contact) {
      const index = a.hit++;
      const strike = ATTACKS[index];
      const distance = (enemy.x - player.x) * a.facing;
      if (enemy.hp > 0 && distance > 0 && distance <= strike.range) {
        const damage = Math.min(strike.damage, enemy.hp);
        enemy.hp -= damage;
        enemy.lastHit = this.time;
        enemy.knockback = a.facing * strike.push;
        this.freeze = Math.max(this.freeze, strike.stop);
        this.hits++;
        this.events.push({ type: 'hit', index, x: enemy.x, facing: a.facing, damage, hp: enemy.hp, time: this.time });
        if (enemy.hp === 0) enemy.deadAt = this.time;
      } else {
        this.events.push({ type: 'miss', index, time: this.time });
      }
    }
    if (a.t >= END) this.action = null;
  }

  drain() { return this.events.splice(0); }
}

export class HealthDisplay {
  constructor(hp) {
    this.fill = this.trail = this.goal = hp;
    this.startFill = this.startTrail = hp;
    this.changedAt = -10;
  }

  update(time) {
    const elapsed = time - this.changedAt;
    this.fill = this.startFill + (this.goal - this.startFill) * smooth(elapsed / .20);
    this.trail = Math.max(this.fill, this.startTrail + (this.goal - this.startTrail) * smooth((elapsed - .15) / .58));
  }

  hit(hp, time) {
    this.update(time);
    this.startFill = this.fill;
    this.startTrail = this.trail;
    this.goal = hp;
    this.changedAt = time;
  }
}
