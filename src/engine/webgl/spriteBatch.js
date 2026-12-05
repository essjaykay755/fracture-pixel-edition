// Zero-GC Pre-Allocated Dynamic WebGL 2 Sprite & Tile Batch Renderer.
// Supports flipped sprites, rotated landmarks, tinted overlays, hit flashes,
// emissive boost, solid pixel rects, and crisp 5x7 bitmap pixel typography!

const MAX_QUADS = 8192;
const FLOATS_PER_VERT = 10; // x, y, u, v, r, g, b, a, flash, emisBoost
const VERTS_PER_QUAD = 4;
const INDICES_PER_QUAD = 6;

export class SpriteBatch {
  constructor(gl) {
    this.gl = gl;
    this.quadCount = 0;
    this.verts = new Float32Array(MAX_QUADS * VERTS_PER_QUAD * FLOATS_PER_VERT);

    const indices = new Uint16Array(MAX_QUADS * INDICES_PER_QUAD);
    for (let i = 0; i < MAX_QUADS; i++) {
      const vi = i * 4;
      const ii = i * 6;
      indices[ii]     = vi;
      indices[ii + 1] = vi + 1;
      indices[ii + 2] = vi + 2;
      indices[ii + 3] = vi;
      indices[ii + 4] = vi + 2;
      indices[ii + 5] = vi + 3;
    }

    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);

    this.vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    gl.bufferData(gl.ARRAY_BUFFER, this.verts.byteLength, gl.DYNAMIC_DRAW);

    this.ibo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

    const stride = FLOATS_PER_VERT * 4;
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, stride, 0);        // aPos
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, stride, 8);        // aUv
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 4, gl.FLOAT, false, stride, 16);       // aColor
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 2, gl.FLOAT, false, stride, 32);       // aFlags

    gl.bindVertexArray(null);
  }

  begin() {
    this.quadCount = 0;
  }

  draw(slot, x, y, w = slot.w, h = slot.h, opts = null) {
    if (!slot || this.quadCount >= MAX_QUADS) return;
    let flipX = false, flipY = false;
    let r = 1, g = 1, b = 1, a = 1;
    let flash = 0, emisBoost = 0, rot = 0;

    if (opts) {
      flipX = !!opts.flipX;
      flipY = !!opts.flipY;
      if (opts.r !== undefined) r = opts.r;
      if (opts.g !== undefined) g = opts.g;
      if (opts.b !== undefined) b = opts.b;
      if (opts.a !== undefined) a = opts.a;
      if (opts.flash) flash = opts.flash;
      if (opts.emisBoost) emisBoost = opts.emisBoost;
      if (opts.rot) rot = opts.rot;
    }

    const u0 = flipX ? slot.u1 : slot.u0;
    const u1 = flipX ? slot.u0 : slot.u1;
    const v0 = flipY ? slot.v1 : slot.v0;
    const v1 = flipY ? slot.v0 : slot.v1;

    let x0, y0, x1, y1, x2, y2, x3, y3;
    if (rot === 0) {
      const px = Math.round(x);
      const py = Math.round(y);
      x0 = px;     y0 = py;
      x1 = px + w; y1 = py;
      x2 = px + w; y2 = py + h;
      x3 = px;     y3 = py + h;
    } else {
      const cx = x + w * 0.5;
      const cy = y + h * 0.5;
      const hw = w * 0.5;
      const hh = h * 0.5;
      const c = Math.cos(rot);
      const s = Math.sin(rot);
      x0 = cx - hw * c + hh * s; y0 = cy - hw * s - hh * c;
      x1 = cx + hw * c + hh * s; y1 = cy + hw * s - hh * c;
      x2 = cx + hw * c - hh * s; y2 = cy + hw * s + hh * c;
      x3 = cx - hw * c - hh * s; y3 = cy - hw * s + hh * c;
    }

    let o = this.quadCount * VERTS_PER_QUAD * FLOATS_PER_VERT;
    const v = this.verts;
    // Top-left
    v[o++] = x0; v[o++] = y0; v[o++] = u0; v[o++] = v0; v[o++] = r; v[o++] = g; v[o++] = b; v[o++] = a; v[o++] = flash; v[o++] = emisBoost;
    // Top-right
    v[o++] = x1; v[o++] = y1; v[o++] = u1; v[o++] = v0; v[o++] = r; v[o++] = g; v[o++] = b; v[o++] = a; v[o++] = flash; v[o++] = emisBoost;
    // Bottom-right
    v[o++] = x2; v[o++] = y2; v[o++] = u1; v[o++] = v1; v[o++] = r; v[o++] = g; v[o++] = b; v[o++] = a; v[o++] = flash; v[o++] = emisBoost;
    // Bottom-left
    v[o++] = x3; v[o++] = y3; v[o++] = u0; v[o++] = v1; v[o++] = r; v[o++] = g; v[o++] = b; v[o++] = a; v[o++] = flash; v[o++] = emisBoost;

    this.quadCount++;
  }

  drawRect(pxSlot, x, y, w, h, r, g, b, a = 1, emisBoost = 0) {
    this.draw(pxSlot, x, y, w, h, { r, g, b, a, emisBoost });
  }

  drawText(font, text, x, y, scale = 1, r = 1, g = 1, b = 1, a = 1, shadow = true, emisBoost = 0) {
    const str = String(text).replace(/[—–]/g, '-').toUpperCase();
    const adv = 6 * scale;
    let cx = Math.round(x);
    const cy = Math.round(y);
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      const glyph = font[ch] || font[' '];
      if (glyph && ch !== ' ') {
        if (shadow) {
          this.draw(glyph, cx + scale, cy + scale, 5 * scale, 7 * scale, { r: 0.05, g: 0.06, b: 0.1, a: a * 0.85 });
        }
        this.draw(glyph, cx, cy, 5 * scale, 7 * scale, { r, g, b, a, emisBoost });
      }
      cx += adv;
    }
  }

  measureText(text, scale = 1) {
    return Math.max(0, String(text).length * 6 * scale - scale);
  }

  flush() {
    if (this.quadCount === 0) return;
    const gl = this.gl;
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.verts.subarray(0, this.quadCount * VERTS_PER_QUAD * FLOATS_PER_VERT));
    gl.drawElements(gl.TRIANGLES, this.quadCount * INDICES_PER_QUAD, gl.UNSIGNED_SHORT, 0);
    gl.bindVertexArray(null);
    this.quadCount = 0;
  }
}
