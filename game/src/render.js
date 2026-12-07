// Drawing only. The 1280x720 quarry is scaled to the window. HUD score and clock stay large
// so they remain readable when a cover frame is fitted into 768x480.
import { FIELD, FONT, FONT_DISPLAY, PALETTE, PITCH, TEAMS } from './config.js';
import { ballIsRising } from './ball.js';
import { formatClock, scoreLine } from './scoreclock.js';
import { teamMeta } from './teams.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_FULLTIME = 'fulltime';

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(window.innerWidth * ratio));
    const height = Math.max(1, Math.round(window.innerHeight * ratio));
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, font) {
    context.font = `${size}px ${font || FONT}`;
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  function drawQuarry() {
    const sky = context.createLinearGradient(0, 0, 0, FIELD.height);
    sky.addColorStop(0, PALETTE.skyDeep);
    sky.addColorStop(0.45, PALETTE.sky);
    sky.addColorStop(1, '#d5c7ae');
    context.fillStyle = sky;
    context.fillRect(0, 0, FIELD.width, FIELD.height);

    // Bowl walls: stacked limestone benches, not a harbor or lantern skyline.
    context.fillStyle = PALETTE.cliffShadow;
    context.beginPath();
    context.moveTo(0, 70);
    context.lineTo(70, 150);
    context.lineTo(40, 250);
    context.lineTo(0, 250);
    context.fill();
    context.beginPath();
    context.moveTo(FIELD.width, 64);
    context.lineTo(FIELD.width - 80, 150);
    context.lineTo(FIELD.width - 36, 250);
    context.lineTo(FIELD.width, 250);
    context.fill();

    context.fillStyle = PALETTE.cliff;
    context.beginPath();
    context.moveTo(0, 250);
    context.lineTo(78, 168);
    context.lineTo(150, 210);
    context.lineTo(220, 150);
    context.lineTo(FIELD.width - 220, 146);
    context.lineTo(FIELD.width - 140, 206);
    context.lineTo(FIELD.width - 70, 160);
    context.lineTo(FIELD.width, 248);
    context.lineTo(FIELD.width, FIELD.height);
    context.lineTo(0, FIELD.height);
    context.fill();

    // Cut strata.
    context.strokeStyle = 'rgba(90, 72, 48, 0.35)';
    context.lineWidth = 3;
    for (let band = 0; band < 5; band += 1) {
      const y = 250 + band * 28;
      context.beginPath();
      context.moveTo(0, y);
      context.quadraticCurveTo(FIELD.width / 2, y + 18, FIELD.width, y - 6);
      context.stroke();
    }
  }

  function drawTerrace(crowd, time) {
    // Stands sit in the stone margin, clear of the pitch fill.
    const leftX = 4;
    const rightX = FIELD.width - 70;
    const standW = 66;
    context.fillStyle = PALETTE.terrace;
    context.fillRect(leftX, 250, standW, 210);
    context.fillRect(rightX, 250, standW, 210);
    context.strokeStyle = 'rgba(70, 54, 34, 0.45)';
    context.lineWidth = 2;
    for (let step = 0; step < 5; step += 1) {
      context.strokeRect(leftX + 3, 258 + step * 38, standW - 6, 30);
      context.strokeRect(rightX + 3, 258 + step * 38, standW - 6, 30);
    }

    const people = crowd.people;
    for (let index = 0; index < people.length; index += 1) {
      const person = people[index];
      const baseX = person.side === 0 ? leftX + 10 : rightX + 10;
      const col = Math.floor(person.slot / 3);
      const x = baseX + (col % 3) * 20;
      const y = 276 + person.row * 38 - person.lean * 10 - Math.sin(person.phase) * (1.5 + crowd.heat * 4);
      const shirt = person.tint > 0.55 ? '#6d5340' : person.tint > 0.28 ? '#8d9aa0' : '#c46a3a';
      context.fillStyle = shirt;
      context.fillRect(x, y, 10, 14);
      context.fillStyle = '#e6d2b8';
      context.beginPath();
      context.arc(x + 5, y - 4, 4.2, 0, Math.PI * 2);
      context.fill();
      if (person.arm > 0.05) {
        context.strokeStyle = '#e6d2b8';
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(x + 5, y + 3);
        context.lineTo(x + 5 + (person.side === 0 ? 8 : -8), y - 14 * person.arm);
        context.stroke();
      }
    }

    if (crowd.burst > 0.05) {
      context.fillStyle = `rgba(244, 236, 214, ${0.7 * crowd.burst})`;
      for (let puff = 0; puff < 6; puff += 1) {
        const px = (puff < 3 ? leftX + 18 : rightX + 18) + (puff % 3) * 16;
        const py = 214 - crowd.burst * 28 - (puff % 3) * 12;
        context.beginPath();
        context.arc(px, py, 8 + crowd.burst * 8, 0, Math.PI * 2);
        context.fill();
      }
    }
    void time;
  }

  function drawPitch() {
    context.fillStyle = '#9a8668';
    context.fillRect(PITCH.x - 18, PITCH.y - 16, PITCH.width + 36, PITCH.height + 32);

    for (let stripe = 0; stripe < 8; stripe += 1) {
      context.fillStyle = stripe % 2 === 0 ? PALETTE.pitch : PALETTE.pitchStripe;
      context.fillRect(PITCH.x, PITCH.y + stripe * (PITCH.height / 8), PITCH.width, PITCH.height / 8 + 0.5);
    }

    context.strokeStyle = PALETTE.line;
    context.lineWidth = 3;
    context.strokeRect(PITCH.x, PITCH.y, PITCH.width, PITCH.height);
    const mid = PITCH.x + PITCH.width / 2;
    context.beginPath();
    context.moveTo(mid, PITCH.y);
    context.lineTo(mid, PITCH.y + PITCH.height);
    context.stroke();
    context.beginPath();
    context.arc(mid, PITCH.y + PITCH.height / 2, 62, 0, Math.PI * 2);
    context.stroke();
    context.beginPath();
    context.arc(mid, PITCH.y + PITCH.height / 2, 4, 0, Math.PI * 2);
    context.fillStyle = PALETTE.line;
    context.fill();

    // Penalty areas and six-yard boxes, both ends.
    const boxW = 150;
    const boxH = 230;
    const sixW = 62;
    const sixH = 130;
    const cy = PITCH.y + PITCH.height / 2;
    context.strokeRect(PITCH.x, cy - boxH / 2, boxW, boxH);
    context.strokeRect(PITCH.x + PITCH.width - boxW, cy - boxH / 2, boxW, boxH);
    context.strokeRect(PITCH.x, cy - sixH / 2, sixW, sixH);
    context.strokeRect(PITCH.x + PITCH.width - sixW, cy - sixH / 2, sixW, sixH);

    drawGoal(PITCH.x - PITCH.goalWidth, cy - PITCH.goalDepth / 2, TEAMS.away);
    drawGoal(PITCH.x + PITCH.width, cy - PITCH.goalDepth / 2, TEAMS.home);
  }

  function drawGoal(x, y, attacking) {
    context.fillStyle = 'rgba(28, 24, 20, 0.18)';
    context.fillRect(x, y, PITCH.goalWidth, PITCH.goalDepth);
    context.strokeStyle = attacking.kit;
    context.lineWidth = 5;
    context.strokeRect(x, y, PITCH.goalWidth, PITCH.goalDepth);
    context.strokeStyle = 'rgba(244, 239, 228, 0.55)';
    context.lineWidth = 1.5;
    for (let net = 1; net < 5; net += 1) {
      const gy = y + (PITCH.goalDepth / 5) * net;
      context.beginPath();
      context.moveTo(x, gy);
      context.lineTo(x + PITCH.goalWidth, gy);
      context.stroke();
    }
  }

  function drawPlayer(player) {
    const meta = teamMeta(player.side);
    const bob = player.celebrate > 0 ? Math.sin(player.celebrate * 18) * 4 : 0;
    context.save();
    context.translate(player.x, player.y + bob);
    context.fillStyle = 'rgba(40, 30, 18, 0.28)';
    context.beginPath();
    context.ellipse(0, 12, 13, 5, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = meta.kit;
    context.beginPath();
    context.arc(0, 0, 15, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = meta.trim;
    context.fillRect(-7, -3, 14, 5);
    context.fillStyle = meta.kitDark;
    context.fillRect(-8, 4, 16, 7);
    // Facing tick so a still frame shows which way a runner is shaped.
    context.fillStyle = PALETTE.hudText;
    context.fillRect(player.facing * 8, -2, 6, 4);
    context.fillStyle = '#1c1814';
    context.font = `11px ${FONT_DISPLAY}`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(String(player.number), 0, -1);
    if (player.pressing) {
      context.strokeStyle = PALETTE.danger;
      context.lineWidth = 3;
      context.beginPath();
      context.arc(0, 0, 22, 0, Math.PI * 2);
      context.stroke();
    }
    if (player.human) {
      context.strokeStyle = PALETTE.whistle;
      context.lineWidth = 2;
      context.beginPath();
      context.arc(0, 0, 19, -0.4, 2.2);
      context.stroke();
    }
    context.restore();
    if (player.pressing) {
      context.fillStyle = PALETTE.danger;
      context.font = `13px ${FONT_DISPLAY}`;
      context.textAlign = 'center';
      context.textBaseline = 'alphabetic';
      context.fillText('PRESS', player.x, player.y - 38);
    }

    // Stamina bar over every outfield player so a still frame proves the system.
    if (player.role !== 'keeper') {
      const w = 34;
      const h = 7;
      const x = player.x - w / 2;
      const y = player.y - 32;
      context.fillStyle = 'rgba(28, 24, 20, 0.88)';
      context.fillRect(x - 1, y - 1, w + 2, h + 2);
      const ratio = Math.max(0.04, player.stamina / 100);
      context.fillStyle = ratio < 0.28 ? '#e24b32' : ratio < 0.55 ? '#f2c14e' : '#7dcea0';
      context.fillRect(x, y, w * ratio, h);
    }
  }

  function drawBall(ball) {
    const rise = ball.z;
    // Trail proves a pass is travelling, not glued to a foot.
    for (let index = ball.trail.length - 1; index >= 1; index -= 1) {
      const crumb = ball.trail[index];
      const alpha = 0.28 + (1 - index / ball.trail.length) * 0.55;
      context.fillStyle = `rgba(247, 244, 238, ${alpha})`;
      context.beginPath();
      context.arc(crumb.x, crumb.y - crumb.z * 0.85, 5.5, 0, Math.PI * 2);
      context.fill();
    }
    const y = ball.y - rise * 0.85;
    const drawnRadius = 11 + Math.min(14, rise * 0.12);
    context.fillStyle = 'rgba(40, 30, 18, 0.35)';
    context.beginPath();
    context.ellipse(ball.x, ball.y + 9, Math.max(6, 11 - rise * 0.05), 3.2, 0, 0, Math.PI * 2);
    context.fill();
    if (rise > 8) {
      context.strokeStyle = PALETTE.whistle;
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(ball.x, ball.y + 4);
      context.lineTo(ball.x, y + drawnRadius + 2);
      context.stroke();
    }
    context.fillStyle = PALETTE.ball;
    context.beginPath();
    context.arc(ball.x, y, drawnRadius, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = 'rgba(28, 24, 20, 0.35)';
    context.lineWidth = 2;
    context.stroke();
    context.strokeStyle = PALETTE.ballSeam;
    context.lineWidth = 1.6;
    context.beginPath();
    context.arc(ball.x, y, 11, 0.4, 2.4);
    context.stroke();
    context.beginPath();
    context.moveTo(ball.x - 6, y - 2);
    context.lineTo(ball.x + 5, y + 3);
    context.stroke();
    if (ballIsRising(ball)) {
      context.strokeStyle = PALETTE.whistle;
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(ball.x, y + 12);
      context.lineTo(ball.x, y + 12 + Math.min(18, rise * 0.15));
      context.stroke();
    }
  }

  function drawHud(state) {
    const clock = state.clock;
    // Two clear rows: names + clock, then the score. Sized so both stay apart at 768x480.
    context.fillStyle = PALETTE.hud;
    roundRect(340, 8, 600, 108, 8);
    context.fill();
    context.fillStyle = TEAMS.home.kit;
    context.fillRect(340, 8, 12, 108);
    context.fillStyle = TEAMS.away.kit;
    context.fillRect(928, 8, 12, 108);

    context.textBaseline = 'alphabetic';
    text('OCHRE RAMS', 364, 40, 20, TEAMS.home.trim, 'left', FONT_DISPLAY);
    text('TEAL JACKDAWS', 916, 40, 20, TEAMS.away.trim, 'right', FONT_DISPLAY);
    text(formatClock(clock.remaining), FIELD.width / 2, 40, 28, PALETTE.whistle, 'center', FONT_DISPLAY);
    text(scoreLine(clock), FIELD.width / 2, 102, 52, PALETTE.hudText, 'center', FONT_DISPLAY);

    text('QUARRY WHISTLE', 16, 36, 26, '#1c1814', 'left', FONT_DISPLAY);
    text('LIMESTONE SCRATCH', 16, 58, 14, '#3a2e22', 'left', FONT);

    if (state.goalFlash > 0) {
      context.fillStyle = `rgba(28, 24, 20, ${0.72 * Math.min(1, state.goalFlash)})`;
      roundRect(430, 128, 420, 86, 8);
      context.fill();
      text('GOAL', FIELD.width / 2, 176, 40, PALETTE.whistle, 'center', FONT_DISPLAY);
      text(state.message, FIELD.width / 2, 202, 20, PALETTE.hudText, 'center', FONT);
    }
  }

  function drawHelp() {
    text('WASD move   Shift sprint   J / click pass   K / right-click shoot', FIELD.width / 2, FIELD.height - 18, 16, PALETTE.hud, 'center', FONT);
  }

  function drawPanel(title, lines, prompt) {
    context.fillStyle = 'rgba(28, 24, 20, 0.88)';
    roundRect(250, 180, 780, 360, 14);
    context.fill();
    text(title, FIELD.width / 2, 250, 54, PALETTE.hudText, 'center', FONT_DISPLAY);
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, 310 + index * 34, 24, PALETTE.hudMuted, 'center', FONT);
    }
    text(prompt, FIELD.width / 2, 500, 26, PALETTE.whistle, 'center', FONT);
  }

  function draw(state, screen) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = '#6d624f';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);

    drawQuarry();
    drawTerrace(state.crowd, state.clock.remaining);
    drawPitch();

    const ordered = state.players.slice().sort((a, b) => a.y - b.y);
    for (let index = 0; index < ordered.length; index += 1) drawPlayer(ordered[index]);
    drawBall(state.ball);
    drawHud(state);

    if (screen === SCREEN_TITLE) {
      drawPanel('QUARRY WHISTLE', [
        'Five-a-side in the limestone bowl.',
        'Ochre Rams versus Teal Jackdaws. Ninety seconds.',
        'Shape the pass. Press when the legs allow. Shoot to rise.',
      ], 'Press Space or click to kick off');
    } else if (screen === SCREEN_PAUSED) {
      drawPanel('HELD', ['The quarry waits.', 'Stamina will not drain while the whistle is pocketed.'], 'Press P to resume');
    } else if (screen === SCREEN_FULLTIME) {
      const home = state.clock.home;
      const away = state.clock.away;
      const result = home === away ? 'DRAWN SCRATCH' : home > away ? 'OCHRE RAMS TAKE THE BOWL' : 'TEAL JACKDAWS TAKE THE BOWL';
      drawPanel('FINAL WHISTLE', [scoreLine(state.clock), result, 'Ninety seconds on the limestone.'], 'Press Space or click to play again');
    } else {
      drawHelp();
    }
  }

  function fieldPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const px = (clientX - rect.left) * (canvas.width / rect.width);
    const py = (clientY - rect.top) * (canvas.height / rect.height);
    return {
      x: (px - view.x) / view.scale,
      y: (py - view.y) / view.scale,
    };
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, fieldPoint, resize };
}
