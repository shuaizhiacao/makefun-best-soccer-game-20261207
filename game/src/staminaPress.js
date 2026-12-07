// Stamina drain while sprinting or pressing, and recovery when a player jogs.
import { PLAYER } from './config.js';

export function stepStamina(player, dt, sprinting, pressing) {
  player.sprinting = sprinting && player.stamina > 4;
  player.pressing = pressing;
  let drain = 0;
  if (player.sprinting) drain += PLAYER.staminaDrain;
  if (pressing) drain += PLAYER.staminaDrain * 0.45;
  if (drain > 0) player.stamina = Math.max(0, player.stamina - drain * dt);
  else player.stamina = Math.min(PLAYER.staminaMax, player.stamina + PLAYER.staminaRecover * dt);
}

/** Speed scale from remaining stamina. Empty legs still jog, they just cannot sprint. */
export function paceScale(player) {
  if (player.stamina < 8) return 0.72;
  if (player.sprinting) return PLAYER.sprint / PLAYER.speed;
  return 1;
}

export function canSprint(player) {
  return player.stamina > 8;
}
