// Cinematic Pixel-Snapped 2D Camera System for FRACTURE.
// Supports horizontal look-ahead, vertical dead zones, room boundaries,
// panoramic vista offsets, restrained directional impact shake, and continuity across shifts!

import { LOGICAL_H, LOGICAL_W } from './constants.js';
import { clamp, lerp } from '../engine/math.js';

export class GameCamera {
  constructor() {
    this.x = 0;
    this.y = 0;
    this.lookAheadX = 0;
    this.vistaOffsetX = 0;
    this.vistaOffsetY = 0;
    this.shakeTime = 0;
    this.shakeDur = 0.01;
    this.shakeMag = 0;
    this.shakeDirX = 0;
    this.shakeDirY = 0;
    this.renderX = 0;
    this.renderY = 0;
  }

  snapTo(targetX, targetY, roomW, roomH) {
    this.x = clamp(targetX - LOGICAL_W * 0.5, 0, Math.max(0, roomW - LOGICAL_W));
    this.y = clamp(targetY - LOGICAL_H * 0.54, 0, Math.max(0, roomH - LOGICAL_H));
    this.lookAheadX = 0;
    this.vistaOffsetX = 0;
    this.vistaOffsetY = 0;
    this.renderX = Math.round(this.x);
    this.renderY = Math.round(this.y);
  }

  addShake(mag, dur = 0.14, dirX = 0, dirY = 0, reduced = false) {
    const scale = reduced ? 0.25 : 1.0;
    const m = mag * scale;
    if (m >= this.shakeMag || this.shakeTime <= 0) {
      this.shakeMag = m;
      this.shakeDur = Math.max(0.04, dur);
      this.shakeTime = this.shakeDur;
      this.shakeDirX = dirX;
      this.shakeDirY = dirY;
    }
  }

  update(dt, player, room, reducedShake = false) {
    const roomW = room.cols * 16;
    const roomH = room.rows * 16;

    // Horizontal look-ahead in facing direction
    const desiredLook = player.facing * 44;
    this.lookAheadX = lerp(this.lookAheadX, desiredLook, clamp(dt * 4.5, 0, 1));

    // Check panoramic vista triggers (e.g., Observatory overlook, City Promenade overlook!)
    let targetVistaX = 0;
    let targetVistaY = 0;
    if (room.vistas) {
      const px = player.x + player.w * 0.5;
      const py = player.y + player.h * 0.5;
      for (const v of room.vistas) {
        if (px >= v.x && px <= v.x + v.w && py >= v.y && py <= v.y + v.h) {
          targetVistaX = v.offsetX || 0;
          targetVistaY = v.offsetY || 0;
          break;
        }
      }
    }
    this.vistaOffsetX = lerp(this.vistaOffsetX, targetVistaX, clamp(dt * 2.2, 0, 1));
    this.vistaOffsetY = lerp(this.vistaOffsetY, targetVistaY, clamp(dt * 2.2, 0, 1));

    const goalX = clamp(
      player.x + player.w * 0.5 + this.lookAheadX + this.vistaOffsetX - LOGICAL_W * 0.5,
      0,
      Math.max(0, roomW - LOGICAL_W)
    );

    // Gentle vertical deadzone so tiny hops don't jitter the horizon
    const centerY = this.y + LOGICAL_H * 0.54;
    const pCenterY = player.y + player.h * 0.5 + this.vistaOffsetY;
    let goalY = this.y;
    const deadzone = 26;
    if (Math.abs(pCenterY - centerY) > deadzone) {
      goalY = pCenterY - Math.sign(pCenterY - centerY) * deadzone - LOGICAL_H * 0.54;
    }
    goalY = clamp(goalY, 0, Math.max(0, roomH - LOGICAL_H));

    this.x = lerp(this.x, goalX, clamp(dt * 7.5, 0, 1));
    this.y = lerp(this.y, goalY, clamp(dt * 6.0, 0, 1));

    let sx = 0;
    let sy = 0;
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      const t = this.shakeTime / this.shakeDur;
      const amp = this.shakeMag * t * (reducedShake ? 0.25 : 1.0);
      sx = (Math.random() * 2 - 1) * amp + this.shakeDirX * amp * 0.6;
      sy = (Math.random() * 2 - 1) * amp + this.shakeDirY * amp * 0.6;
    }

    // Strict logical pixel-grid snapping (eliminates shimmer & preserves pixel art!)
    this.renderX = Math.round(clamp(this.x + sx, 0, Math.max(0, roomW - LOGICAL_W)));
    this.renderY = Math.round(clamp(this.y + sy, 0, Math.max(0, roomH - LOGICAL_H)));
  }
}
