// Master Native WebGL 2 Multi-Pass Dual-Reality Renderer for FRACTURE.
// Manages:
// - Procedural Diffuse + Emissive Texture Atlas upload
// - Dual-Reality Offscreen MRT FBOs (640x360 Verdant + Hollow)
// - Universal RGBA8 Jump Flood Algorithm (320x180) 2D Dynamic Lighting & Shadow Pass
// - Signature Fracture Wave, Echo Sight, Convergence & Title Split Compositor
// - Crisp pixel-perfect integer / nearest-neighbor presentation + HUD overlay pass

import { LOGICAL_H, LOGICAL_W } from '../../game/constants.js';
import { PALETTE, regionMtnFloats, regionSkyFloats } from '../../art/palettes.js';
import {
  createFramebuffer,
  createFullscreenVAO,
  createGL2Context,
  createPixelTexture,
  createProgram,
} from './glContext.js';
import {
  COMPOSITE_FS,
  FULLSCREEN_VS,
  JFA_STEP_FS,
  LIGHTING_FS,
  OCCLUDER_SEED_FS,
  PRESENT_FS,
  SKY_FS,
  SPRITE_MRT_FS,
  SPRITE_VS,
} from './shaders.js';
import { SpriteBatch } from './spriteBatch.js';

const SDF_W = LOGICAL_W / 4; // 160 (quarter-res JFA: 5x faster GPU, crisp pixel-locked shadows!)
const SDF_H = LOGICAL_H / 4; // 90
const REGION_INDEX = { observatory: 0, canopy: 1, aqueduct: 2, city: 3, core: 4 };

export class FractureRenderer {
  constructor(canvas, atlasData) {
    this.canvas = canvas;
    this.gl = createGL2Context(canvas);
    this.atlas = atlasData;
    const gl = this.gl;

    // Upload procedural Diffuse & Emissive atlases (NEAREST pixel-crisp!)
    this.diffuseTex = createPixelTexture(gl, atlasData.width, atlasData.height, atlasData.diffuse, gl.NEAREST);
    this.emissiveTex = createPixelTexture(gl, atlasData.width, atlasData.height, atlasData.emissive, gl.NEAREST);

    // Compile all 7 GLSL 300 es shader programs
    this.progSky       = createProgram(gl, FULLSCREEN_VS, SKY_FS);
    this.progSprite    = createProgram(gl, SPRITE_VS, SPRITE_MRT_FS);
    this.progOccSeed   = createProgram(gl, SPRITE_VS, OCCLUDER_SEED_FS);
    this.progJfa       = createProgram(gl, FULLSCREEN_VS, JFA_STEP_FS);
    this.progLight     = createProgram(gl, FULLSCREEN_VS, LIGHTING_FS);
    this.progComposite = createProgram(gl, FULLSCREEN_VS, COMPOSITE_FS);
    this.progPresent   = createProgram(gl, FULLSCREEN_VS, PRESENT_FS);

    this.fsVao = createFullscreenVAO(gl);
    this.batch = new SpriteBatch(gl);

    // Offscreen Framebuffers (640x360 logical pixel resolution)
    this.sceneMrtFbo = createFramebuffer(gl, LOGICAL_W, LOGICAL_H, 2); // [0]=diffuse, [1]=emissive
    this.litVerdant  = createFramebuffer(gl, LOGICAL_W, LOGICAL_H, 1);
    this.litHollow   = createFramebuffer(gl, LOGICAL_W, LOGICAL_H, 1);
    this.compositeFbo= createFramebuffer(gl, LOGICAL_W, LOGICAL_H, 1);

    // Half-res (320x180) JFA Ping-Pong FBOs for pixel-locked 2D dynamic shadows
    this.jfaA = createFramebuffer(gl, SDF_W, SDF_H, 1);
    this.jfaB = createFramebuffer(gl, SDF_W, SDF_H, 1);

    // Pre-allocated uniform arrays (zero per-frame GC!)
    this._lightPosRad = new Float32Array(12 * 4);
    this._lightColInt = new Float32Array(12 * 4);
    // Per-reality SDF caching so stationary camera skips all 7 JFA passes!
    this.sdfCache = [
      { fbo: createFramebuffer(gl, SDF_W, SDF_H, 1), key: '' },
      { fbo: createFramebuffer(gl, SDF_W, SDF_H, 1), key: '' },
    ];

    // Runtime stats for F9 performance profiler
    this.stats = {
      drawCalls: 0,
      dualRendered: false,
      lightsRendered: 0,
    };

    this.resize();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.max(640, Math.floor(window.innerWidth * dpr));
    const ch = Math.max(360, Math.floor(window.innerHeight * dpr));
    if (this.canvas.width !== cw || this.canvas.height !== ch) {
      this.canvas.width = cw;
      this.canvas.height = ch;
    }
    // Calculate crisp integer or exact 16:9 letterboxed viewport
    const scaleX = cw / LOGICAL_W;
    const scaleY = ch / LOGICAL_H;
    const rawScale = Math.min(scaleX, scaleY);
    const intScale = Math.floor(rawScale);
    // Prefer exact integer scaling if it covers at least 78% of the smaller axis; otherwise exact 16:9 nearest
    const useScale = intScale >= 1 && (intScale / rawScale) >= 0.78 ? intScale : rawScale;
    const vw = Math.round(LOGICAL_W * useScale);
    const vh = Math.round(LOGICAL_H * useScale);
    const vx = Math.floor((cw - vw) * 0.5);
    const vy = Math.floor((ch - vh) * 0.5);
    this.viewport = { x: vx, y: vy, w: vw, h: vh, scale: useScale };
  }

  // Render one complete reality (0=Verdant or 1=Hollow) into its lit FBO
  renderReality(reality, params, drawWorldFn, drawOccludersFn) {
    const gl = this.gl;
    const { regionId, camX, camY, time, lightning, lights, shadowQuality } = params;
    const targetLit = reality === 0 ? this.litVerdant : this.litHollow;

    // 1. Bind MRT Scene FBO (Diffuse + Emissive simultaneously)
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sceneMrtFbo.fbo);
    gl.viewport(0, 0, LOGICAL_W, LOGICAL_H);
    gl.disable(gl.BLEND);

    // 1a. Procedural Sky, Mountains & Regional Skyline Pass
    const skyCols = regionSkyFloats(regionId, reality);
    const mtnCols = regionMtnFloats(regionId, reality);
    gl.useProgram(this.progSky.program);
    const su = this.progSky.uniforms;
    gl.uniform2f(su.uResolution, LOGICAL_W, LOGICAL_H);
    gl.uniform2f(su.uCamPos, camX, camY);
    gl.uniform1f(su.uTime, time);
    gl.uniform1i(su.uReality, reality);
    gl.uniform1i(su.uRegion, REGION_INDEX[regionId] ?? 0);
    gl.uniform3fv(su.uSkyTop, skyCols[0]);
    gl.uniform3fv(su.uSkyMid, skyCols[1]);
    gl.uniform3fv(su.uSkyLow, skyCols[2]);
    gl.uniform3fv(su.uMtnFar, mtnCols[0]);
    gl.uniform3fv(su.uMtnMid, mtnCols[1]);
    gl.uniform3fv(su.uMtnNear, mtnCols[2]);
    gl.uniform1f(su.uLightning, reality === 1 ? (lightning || 0) : 0);
    gl.bindVertexArray(this.fsVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.stats.drawCalls++;

    // 1b. Batched World Geometry, Props, Water, Entities & Particles (MRT)
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(this.progSprite.program);
    const spu = this.progSprite.uniforms;
    gl.uniform2f(spu.uResolution, LOGICAL_W, LOGICAL_H);
    gl.uniform2f(spu.uCamOffset, camX, camY);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.diffuseTex);
    gl.uniform1i(spu.uDiffuseAtlas, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.emissiveTex);
    gl.uniform1i(spu.uEmissiveAtlas, 1);

    this.batch.begin();
    drawWorldFn(this.batch, reality);
    this.batch.flush();
    this.stats.drawCalls++;

    // 2. Quarter-Res (160x90) Occluder Seed -> 7-Pass Jump Flood Algorithm 2D SDF (cached when camera static!)
    const shadowSteps = shadowQuality === 0 ? 0 : shadowQuality === 1 ? 6 : 10;
    const cacheEntry = this.sdfCache[reality];
    const cacheKey = `${regionId}_${Math.floor(camX)}_${Math.floor(camY)}_${params.doorHash || 0}`;
    let sdfTex = cacheEntry.fbo.tex;
    if (shadowSteps > 0 && drawOccludersFn && cacheEntry.key !== cacheKey) {
      gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.jfaA.fbo);
      gl.viewport(0, 0, SDF_W, SDF_H);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.useProgram(this.progOccSeed.program);
      gl.uniform2f(this.progOccSeed.uniforms.uResolution, LOGICAL_W, LOGICAL_H);
      gl.uniform2f(this.progOccSeed.uniforms.uCamOffset, camX, camY);
      this.batch.begin();
      drawOccludersFn(this.batch, reality);
      this.batch.flush();
      this.stats.drawCalls++;

      // 7 JFA Ping-Pong passes (step = 64 -> 1; final pass writes straight into reality's cache FBO!)
      gl.useProgram(this.progJfa.program);
      const ju = this.progJfa.uniforms;
      gl.uniform2f(ju.uTexSize, SDF_W, SDF_H);
      gl.uniform1i(ju.uPrev, 0);
      gl.bindVertexArray(this.fsVao);

      let readFbo = this.jfaA;
      let writeFbo = this.jfaB;
      for (let step = 64; step >= 1; step >>= 1) {
        const dest = step === 1 ? cacheEntry.fbo : writeFbo;
        gl.bindFramebuffer(gl.FRAMEBUFFER, dest.fbo);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, readFbo.tex);
        gl.uniform1f(ju.uStep, step);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        this.stats.drawCalls++;
        const tmp = readFbo;
        readFbo = writeFbo;
        writeFbo = tmp;
      }
      cacheEntry.key = cacheKey;
      sdfTex = cacheEntry.fbo.tex;
    }

    // 3. Dynamic 2D Occluded Lighting, Light Shafts, Bayer Shadows & Subtle Emissive Bloom
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, targetLit.fbo);
    gl.viewport(0, 0, LOGICAL_W, LOGICAL_H);
    gl.useProgram(this.progLight.program);
    const lu = this.progLight.uniforms;

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.sceneMrtFbo.textures[0]);
    gl.uniform1i(lu.uColorTex, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.sceneMrtFbo.textures[1]);
    gl.uniform1i(lu.uEmissiveTex, 1);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, sdfTex);
    gl.uniform1i(lu.uSdfTex, 2);

    const pal = reality === 0 ? PALETTE.verdant : PALETTE.hollow;
    const ambBoost = reality === 1 ? (lightning || 0) * 0.25 : 0;
    gl.uniform2f(lu.uResolution, LOGICAL_W, LOGICAL_H);
    gl.uniform2f(lu.uSdfSize, SDF_W, SDF_H);
    gl.uniform3f(lu.uAmbient, pal.ambient[0] + ambBoost, pal.ambient[1] + ambBoost, pal.ambient[2] + ambBoost * 1.15);
    gl.uniform3fv(lu.uDirColor, pal.dirLight);
    gl.uniform1i(lu.uReality, reality);
    gl.uniform1f(lu.uTime, time);
    gl.uniform1i(lu.uShadowSteps, shadowSteps);

    const count = Math.min(12, lights ? lights.length : 0);
    this.stats.lightsRendered += count;
    for (let i = 0; i < count; i++) {
      const l = lights[i];
      const o = i * 4;
      this._lightPosRad[o]     = Math.round(l.x - Math.floor(camX));
      this._lightPosRad[o + 1] = Math.round(l.y - Math.floor(camY));
      this._lightPosRad[o + 2] = l.radius;
      this._lightPosRad[o + 3] = l.shadow === false ? 0 : 1;
      this._lightColInt[o]     = l.r;
      this._lightColInt[o + 1] = l.g;
      this._lightColInt[o + 2] = l.b;
      this._lightColInt[o + 3] = l.intensity ?? 1.0;
    }
    gl.uniform1i(lu.uLightCount, count);
    gl.uniform4fv(lu.uLightPosRad, this._lightPosRad);
    gl.uniform4fv(lu.uLightColInt, this._lightColInt);

    gl.bindVertexArray(this.fsVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.stats.drawCalls++;
  }

  // Composite Verdant & Hollow FBOs via Fracture Wave / Echo / Convergence / Title Split,
  // then draw crisp pixel-art HUD & UI into the 640x360 composite, and present to screen!
  compositeAndPresent(compParams, drawOverlayFn) {
    const gl = this.gl;

    // 1. Dual-Reality Compositor Pass -> compositeFbo (640x360)
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.compositeFbo.fbo);
    gl.viewport(0, 0, LOGICAL_W, LOGICAL_H);
    gl.disable(gl.BLEND);
    gl.useProgram(this.progComposite.program);
    const cu = this.progComposite.uniforms;

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.litVerdant.tex);
    gl.uniform1i(cu.uVerdantTex, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.litHollow.tex);
    gl.uniform1i(cu.uHollowTex, 1);

    gl.uniform2f(cu.uResolution, LOGICAL_W, LOGICAL_H);
    gl.uniform1f(cu.uTime, compParams.time || 0);
    gl.uniform1i(cu.uMode, compParams.mode || 0);
    gl.uniform1i(cu.uActiveReality, compParams.activeReality || 0);
    gl.uniform2f(cu.uOrigin, compParams.originX ?? 320, compParams.originY ?? 180);
    gl.uniform1f(cu.uWaveRadius, compParams.waveRadius || 0);
    gl.uniform1f(cu.uWaveProgress, compParams.waveProgress || 0);
    gl.uniform1f(cu.uEffectRadius, compParams.effectRadius || 0);
    gl.uniform1f(cu.uEffectAlpha, compParams.effectAlpha || 0);
    gl.uniform1f(cu.uReducedDistort, compParams.reducedDistort ? 1.0 : 0.0);
    gl.uniform1f(cu.uDamagePulse, compParams.damagePulse || 0);
    gl.uniform1f(cu.uCoreSeam, compParams.coreSeam || 0);

    gl.bindVertexArray(this.fsVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.stats.drawCalls++;

    // 2. Crisp 640x360 Screen-Space HUD / Map / Menus / Dev Overlay Pass
    if (drawOverlayFn) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(this.progSprite.program);
      const spu = this.progSprite.uniforms;
      gl.uniform2f(spu.uResolution, LOGICAL_W, LOGICAL_H);
      gl.uniform2f(spu.uCamOffset, 0, 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.diffuseTex);
      gl.uniform1i(spu.uDiffuseAtlas, 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.emissiveTex);
      gl.uniform1i(spu.uEmissiveAtlas, 1);

      this.batch.begin();
      drawOverlayFn(this.batch);
      this.batch.flush();
      this.stats.drawCalls++;
    }

    // 3. Present 640x360 composite cleanly onto viewport canvas with black pillar/letterbox
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.disable(gl.BLEND);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0.03, 0.035, 0.055, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    const vp = this.viewport;
    gl.viewport(vp.x, vp.y, vp.w, vp.h);
    gl.useProgram(this.progPresent.program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.compositeFbo.tex);
    gl.uniform1i(this.progPresent.uniforms.uCompositeTex, 0);
    gl.bindVertexArray(this.fsVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.stats.drawCalls++;
  }

  resetStats() {
    this.stats.drawCalls = 0;
    this.stats.dualRendered = false;
    this.stats.lightsRendered = 0;
  }
}
