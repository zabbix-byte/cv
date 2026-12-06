// The hero field: dots drawn with a single points shader. They open as a night sky, then the
// portrait prints itself out of them, one halftone dot per cell, from the top down. In the story
// chapter they move beside the text and draw one picture per step, from an event (0..3):
//   0 server racks (IBM), 1 a plan with its bars (Inditex), 2 uptime going from failing to
//   steady (the rebuild), 3 a conversation with the AI agent ending in a proposal to approve.
// A highlighter stroke marks the point of each picture once its step settles.
// Decorative only (aria-hidden). Desktop with a fine pointer; others keep the CSS halftone.
import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import {
  BufferAttribute,
  BufferGeometry,
  PlaneGeometry,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
} from "three";
import { canRunField } from "../core/env";
import { MODE_EVENT } from "../core/mode";

const STAGE_EVENT = "sku:stage";

type Shared = {
  stage: number;
  pointer: Vector2;
  visible: boolean;
};

/** Halftone cells of the portrait: (x, y, light tone, dark tone) per cell with ink in either
 * theme, x and y in 0..1. Dark mode prints the light, not the shadows (build_portrait.py). */
type Portrait = { cols: number; cells: Float32Array };

type Rect = [number, number, number, number];

/** Where things sit, in clip space (x0, y0, x1, y1), and how far the page is into the chapter. */
function layoutTarget(): {
  sky: Rect;
  skyDensity: number;
  portrait: Rect;
  chapter: Rect;
  into: number;
  fade: number;
  cellPx: number;
} {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const cx = (x: number) => (x / vw) * 2 - 1;
  const cy = (y: number) => 1 - (y / vh) * 2;
  const box = (l: number, t: number, r: number, b: number): Rect => [cx(l), cy(b), cx(r), cy(t)];
  const q = (sel: string) => document.querySelector(sel)?.getBoundingClientRect();
  const hero = q(".hero");
  const name = q(".hero__name");
  const chapter = q(".chapter");
  const steps = q(".chapter__steps");
  const header = q(".site-header");
  const photo = q(".halftone");
  const none: Rect = [0, -0.7, 0.9, 0.7];
  if (!hero || !name || !chapter || !steps)
    return { sky: none, skyDensity: 1, portrait: none, chapter: none, into: 0, fade: 0, cellPx: 4 };

  const top = Math.max(header?.bottom ?? 0, hero.top) + 16;
  let sky: Rect;
  let portrait: Rect = none;
  if (photo && photo.width > 0) {
    // A patch of night around the photo, kept off the name.
    const pad = photo.width * 0.45;
    sky = box(Math.max(name.right - 40, photo.left - pad), top, Math.min(vw - 16, photo.right + pad), photo.bottom + 24);
    portrait = box(photo.left, photo.top, photo.right, photo.bottom);
  } else {
    // No photo: the band between the header and the name.
    sky = box(name.left, top + 8, Math.min(vw - 48, hero.right), name.top - 28);
  }

  // Chapter: right of the steps, centred on the chapter while it is pinned, and carried by it
  // as it scrolls in and out, so the picture never sits over the sections around it.
  const left = Math.max(steps.right + 64, vw * 0.52);
  const chapterRect = box(left, chapter.top + vh * 0.19, vw - Math.max(48, vw * 0.06), chapter.top + vh * 0.81);

  // How far into the chapter, and fades so the text between the two stays clean.
  // The points are nearly in place by the time the chapter is half up, so none cross the text above.
  const t = Math.min(1, Math.max(0, (vh - chapter.top) / (vh * 0.75)));
  const into = t * t * (3 - 2 * t);
  const heroFade = Math.min(1, Math.max(0, (hero.bottom - vh * 0.3) / (vh * 0.35)));
  const chapterFade = Math.min(1, Math.max(0, (vh * 0.5 - chapter.top) / (vh * 0.4)));
  const leaving = Math.min(1, Math.max(0, chapter.bottom / (vh * 0.6)));
  // Stars per area as on a full-screen hero (a band about 900 x 270 px); fewer in a smaller band.
  const skyArea = ((sky[2] - sky[0]) * vw * (sky[3] - sky[1]) * vh) / 4;
  const skyDensity = Math.min(1, Math.max(0.12, skyArea / 245_000));
  return {
    sky,
    skyDensity,
    portrait,
    chapter: chapterRect,
    into,
    fade: Math.max(heroFade, chapterFade * leaving),
    cellPx: photo && photo.width > 0 ? photo.width : 0,
  };
}

const COMMON_GLSL = /* glsl */ `
  uniform vec4 uRectChapter;
  uniform float uBandStage;
  uniform float uDraw;
  float hash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
  vec2 toClip(vec2 uv, vec4 rect) { return mix(rect.xy, rect.zw, uv); }

  // 0: server racks, 4 racks of 9 units.
  float serverY(float slot) { return 0.915 - slot * 0.105; }
  // 1: a plan, one row of bars per workstream.
  float barStart(float row) { return 0.04 + 0.5 * hash(row * 3.7 + 1.0); }
  float barLen(float row) { return min(0.16 + 0.3 * hash(row * 5.3 + 2.0), 0.97 - barStart(row)); }
  float planY(float row) { return 0.93 - row * 0.078; }
  // 3: a conversation. (x0, x1, y) per line: questions on the right, answers on the left, then
  // the proposal and its two buttons.
  const vec3 CHAT[11] = vec3[11](
    vec3(0.52, 0.96, 0.93),
    vec3(0.04, 0.86, 0.81), vec3(0.04, 0.79, 0.75), vec3(0.04, 0.55, 0.69),
    vec3(0.62, 0.96, 0.57),
    vec3(0.04, 0.88, 0.45), vec3(0.04, 0.81, 0.39), vec3(0.04, 0.64, 0.33),
    vec3(0.04, 0.48, 0.22),
    vec3(0.04, 0.2, 0.11), vec3(0.24, 0.4, 0.11)
  );

  // The highlighter for each picture: (x0, x1, y, height) in the chapter's 0..1 space.
  vec4 bandAt(float k) {
    if (k < 0.5) return vec4(0.0, 0.98, serverY(4.0), 0.085);
    if (k < 1.5) return vec4(barStart(5.0) - 0.02, barStart(5.0) + barLen(5.0) + 0.02, planY(5.0), 0.066);
    if (k < 2.5) return vec4(0.45, 1.0, 0.093, 0.032);
    return vec4(0.02, 0.5, CHAT[8].z, 0.055);
  }

  vec2 perimeter(vec4 b, float p) {
    float w = b.z - b.x;
    float h = b.w - b.y;
    float d = p * 2.0 * (w + h);
    if (d < w) return vec2(b.x + d, b.y);
    d -= w;
    if (d < h) return vec2(b.z, b.y + d);
    d -= h;
    if (d < w) return vec2(b.z - d, b.w);
    d -= w;
    return vec2(b.x, b.w - d);
  }
`;

const pointsVertex = /* glsl */ `
  attribute vec4 aRand;
  attribute vec4 aPortrait;
  uniform float uTime;
  uniform float uIntro;
  uniform float uStage;
  uniform float uInto;
  uniform float uDpr;
  uniform float uCellPx;
  uniform float uAspect;
  uniform vec2 uPointer;
  uniform vec4 uRectSky;
  uniform float uSkyDensity;
  uniform vec4 uRectPortrait;
  uniform float uDark;
  varying float vAlpha;
  varying float vBand;
  ${COMMON_GLSL}

  void main() {
    vec4 r = aRand;

    // ---- Hero: a night sky, then the portrait develops out of it from the top down.
    float id = hash(r.x * 91.7 + r.y * 13.1 + r.w * 47.3);
    vec2 sky = vec2(fract(r.x * 7.13 + r.w * 3.71), fract(r.z * 5.29 + r.y * 2.31));
    vec2 skyClip = toClip(sky, uRectSky);
    float inPhoto = step(0.0, aPortrait.z);
    float tone = mix(aPortrait.z, aPortrait.w, uDark);
    float lag = (1.0 - aPortrait.y) * 0.25 + r.w * 0.1;
    float fall = inPhoto * smoothstep(0.3 + lag, 0.62 + lag, uIntro);
    vec2 photoClip = toClip(aPortrait.xy, uRectPortrait);
    vec2 across = normalize(vec2(photoClip.y - skyClip.y, skyClip.x - photoClip.x) + 1e-5);
    vec2 heroClip = mix(skyClip, photoClip, fall) + across * sin(fall * 3.1416) * 0.05 * (r.y - 0.5);
    float twinkle = 0.55 + 0.45 * sin(uTime * (1.2 + r.w * 2.4) + r.y * 6.283);
    // uSkyDensity thins the stars out when the band is small, so the sky keeps one density.
    float star = id < 0.005 * uSkyDensity ? 0.95 * twinkle : id < 0.035 * uSkyDensity ? 0.3 * twinkle : 0.0;
    // A cell inked only in the other theme falls in with the rest but prints nothing.
    float heroAlpha = mix(star, tone > 0.04 ? 0.92 : 0.0, fall);
    float heroSize = mix(id < 0.005 ? 3.0 : 1.6, uCellPx * sqrt(max(tone, 0.0)) * 1.15, fall);

    // ---- Chapter pictures, in the chapter's 0..1 space.
    // 0: server racks. Outline, vents and two lights per unit; one row is the release going out.
    float unit = floor(r.z * 36.0);
    float rack = floor(unit / 9.0);
    float slot = unit - rack * 9.0;
    float sx = 0.02 + rack * 0.25;
    float sw = 0.21;
    float sy = serverY(slot);
    float sh = 0.07;
    vec2 l0;
    if (r.y < 0.5) {
      l0 = perimeter(vec4(sx, sy - sh * 0.5, sx + sw, sy + sh * 0.5), r.x);
    } else if (r.y < 0.85) {
      l0 = vec2(sx + 0.02 + r.x * sw * 0.55, sy - sh * 0.25 + floor(r.w * 3.0) * sh * 0.25);
    } else {
      l0 = vec2(sx + sw - 0.03 - step(0.5, r.w) * 0.025, sy) + (vec2(r.x, r.w) - 0.5) * 0.008;
    }
    float band0 = 1.0 - step(0.5, abs(slot - 4.0));
    float faint0 = 1.0;

    // 1: a plan. Bars per row (some rows have a second, later one) over faint week lines.
    float row = floor(r.z * 12.0);
    float py = planY(row);
    vec2 l1;
    float band1 = 0.0;
    float faint1 = 1.0;
    if (r.y < 0.86) {
      float spread = (r.y / 0.86 - 0.5) * 0.034;
      float s = barStart(row);
      float s2 = min(0.9, s + barLen(row) + 0.05);
      bool later = hash(row * 9.1) > 0.5 && r.w > 0.72 && s2 < 0.88;
      l1 = later ? vec2(s2 + r.x * min(0.06 + 0.1 * hash(row + 4.0), 0.97 - s2), py + spread)
                 : vec2(s + r.x * barLen(row), py + spread);
      band1 = later ? 0.0 : 1.0 - step(0.5, abs(row - 5.0));
    } else {
      l1 = vec2(floor(r.x * 9.0) / 8.0 * 0.97 + 0.015, r.w * 0.98);
      faint1 = 0.35;
    }

    // 2: uptime, like a status page: one bar per period. Many short bars (outages) on the
    // left, every bar full on the right; the highlighter underlines the steady stretch.
    float bar = floor(r.x * 40.0);
    float outage = step(hash(bar * 7.1 + 3.0), 0.45) * (1.0 - step(18.0, bar));
    float tall = mix(0.78, 0.12, outage);
    // Same density in every bar: dots above a short bar's top are simply not drawn.
    float h2 = r.w * 0.78;
    vec2 l2 = vec2((bar + 0.5) / 40.0 + (r.y - 0.5) * 0.7 / 40.0, 0.12 + min(h2, tall));
    float band2 = 0.0;
    float faint2 = h2 > tall ? 0.0 : 1.0;

    // 3: a conversation, in word-like runs of dots. Buttons are outlines.
    int li = int(floor(r.z * 11.0));
    vec3 line = CHAT[li];
    float lf = float(li);
    vec2 l3;
    if (li >= 9 && r.y < 0.6) {
      l3 = perimeter(vec4(line.x, line.z - 0.03, line.y, line.z + 0.03), r.x);
    } else {
      float x1 = li >= 9 ? line.x + (line.y - line.x) * 0.75 : line.y;
      float x0 = li >= 9 ? line.x + (line.y - line.x) * 0.25 : line.x;
      float cells = li >= 9 ? 1.0 : 4.0 + floor(hash(lf + 1.0) * 4.0);
      float cell = floor(r.x * cells);
      float fill = li >= 9 ? 1.0 : 0.45 + 0.45 * hash(lf * 13.0 + cell);
      l3 = vec2(x0 + (x1 - x0) * (cell + r.y * fill) / cells, line.z + (r.w - 0.5) * 0.022);
    }
    float band3 = li == 8 ? 1.0 : 0.0;

    float d = r.w * 0.3;
    float s1 = smoothstep(0.0, 1.0, clamp(uStage * 1.3 - d, 0.0, 1.0));
    float s2 = smoothstep(0.0, 1.0, clamp((uStage - 1.0) * 1.3 - d, 0.0, 1.0));
    float s3 = smoothstep(0.0, 1.0, clamp((uStage - 2.0) * 1.3 - d, 0.0, 1.0));
    vec2 uv = mix(mix(mix(l0, l1, s1), l2, s2), l3, s3);
    float faint = mix(mix(mix(faint0, faint1, s1), faint2, s2), 1.0, s3);
    vec2 chapterClip = toClip(uv, uRectChapter);

    // Points leave the hero for the chapter a few at a time.
    float c = smoothstep(0.0, 1.0, clamp(uInto * 1.4 - r.w * 0.4, 0.0, 1.0));
    vec2 clip = mix(heroClip, chapterClip, c);

    // The cursor parts the dots, like a pen pressed on paper.
    vec2 dp = (clip - uPointer) * vec2(uAspect, 1.0);
    float near = exp(-dot(dp, dp) / 0.01);
    clip += normalize(dp + 1e-5) / vec2(uAspect, 1.0) * near * 0.05;

    float settled = max(s1, max(s2, s3));
    float chapterAlpha = mix(0.34, 0.58, settled) * faint;
    float appear = smoothstep(0.0, 0.1, uIntro);
    vAlpha = mix(heroAlpha, chapterAlpha, c) * appear * (1.0 + near * 0.6);

    // Dots under the highlighter print dark on it, once the stroke has reached them.
    float k = uBandStage;
    float flag = k < 0.5 ? band0 : k < 1.5 ? band1 : k < 2.5 ? band2 : band3;
    vec4 b = bandAt(k);
    vBand = flag * step(uv.x, mix(b.x, b.y, uDraw)) * step(0.6, c);

    gl_Position = vec4(clip, 0.0, 1.0);
    gl_PointSize = mix(heroSize, 1.6, c) * uDpr;
  }
`;

const pointsFragment = /* glsl */ `
  uniform vec3 uInk;
  uniform vec3 uOnMarker;
  uniform float uFade;
  uniform float uBandAlpha;
  varying float vAlpha;
  varying float vBand;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float r = length(c);
    if (r > 0.5) discard;
    float band = vBand * uBandAlpha;
    vec3 color = mix(uInk, uOnMarker, band);
    gl_FragColor = vec4(color, vAlpha * uFade * (1.0 - smoothstep(0.36, 0.5, r)));
  }
`;

// The highlighter: a straight felt-tip stroke, drawn left to right once a step settles.
const bandVertex = /* glsl */ `
  varying vec2 vUv;
  ${COMMON_GLSL}
  void main() {
    vUv = uv;
    vec4 b = bandAt(uBandStage);
    vec2 p = vec2(mix(b.x, b.y, uv.x), b.z + (uv.y - 0.5) * b.w);
    gl_Position = vec4(toClip(p, uRectChapter), 0.0, 1.0);
  }
`;

const bandFragment = /* glsl */ `
  uniform vec3 uMarker;
  uniform float uDraw;
  uniform float uBandAlpha;
  uniform float uFade;
  varying vec2 vUv;
  float hash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
  void main() {
    if (vUv.x > uDraw) discard;
    // Felt-tip edges: a little ragged, a little lighter at the ends.
    float edge = 0.1 + 0.05 * hash(floor(vUv.x * 160.0));
    float body = smoothstep(0.0, edge, vUv.y) * smoothstep(0.0, edge, 1.0 - vUv.y);
    float ends = smoothstep(0.0, 0.02, vUv.x) * smoothstep(0.0, 0.02, uDraw - vUv.x + 0.02);
    gl_FragColor = vec4(uMarker, 0.82 * body * ends * uBandAlpha * uFade);
  }
`;

function readColor(name: string, fallback: string): Vector3 {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
  const hex = raw.replace("#", "");
  const n = parseInt(hex.length === 3 ? hex.replace(/./g, "$&$&") : hex, 16);
  // Raw sRGB on purpose: the shader writes it straight out, so it matches the CSS colour.
  return new Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

function useColors() {
  const read = () => ({
    ink: readColor("--color-ink", "#1C2541"),
    // One highlighter per step, as on the step numbers (app.css .step).
    markers: [
      readColor("--color-marker", "#F5E663"),
      readColor("--color-marker-pink", "#F7B5D2"),
      readColor("--color-marker-green", "#BDEBA5"),
      readColor("--color-marker-blue", "#AEDCF3"),
    ],
    onMarker: readColor("--color-on-marker", "#11172A"),
    dark: window.matchMedia("(prefers-color-scheme: dark)").matches,
  });
  const [colors, setColors] = useState(read);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const update = () => setColors(read());
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return colors;
}

function Field({ count, shared, portrait }: { count: number; shared: Shared; portrait: Portrait | null }) {
  const colors = useColors();
  const intro = useRef(0);
  const fade = useRef(0);
  const pointer = useRef(new Vector2(4, 4));
  const band = useRef({ stage: 0, since: 0, armed: false });

  const geometry = useMemo(() => {
    const g = new BufferGeometry();
    const rand = new Float32Array(count * 4);
    for (let i = 0; i < rand.length; i++) rand[i] = Math.random();
    // The first points print the portrait, one per inked cell; the rest stay sky.
    const photo = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) photo[i * 4 + 2] = -1;
    if (portrait) photo.set(portrait.cells.subarray(0, Math.min(portrait.cells.length, count * 4)));
    // position is required for the draw count; the shader places every point itself.
    g.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3));
    g.setAttribute("aRand", new BufferAttribute(rand, 4));
    g.setAttribute("aPortrait", new BufferAttribute(photo, 4));
    return g;
  }, [count, portrait]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uStage: { value: 0 },
      uIntro: { value: 0 },
      uInto: { value: 0 },
      uFade: { value: 0 },
      uAspect: { value: 1 },
      uDpr: { value: 1 },
      uCellPx: { value: 4 },
      uDraw: { value: 0 },
      uBandStage: { value: 0 },
      uBandAlpha: { value: 0 },
      uPointer: { value: new Vector2(4, 4) },
      uRectSky: { value: new Vector4(0, -0.7, 0.9, 0.7) },
      uSkyDensity: { value: 1 },
      uRectPortrait: { value: new Vector4(0, -0.7, 0.9, 0.7) },
      uDark: { value: colors.dark ? 1 : 0 },
      uRectChapter: { value: new Vector4(0, -0.7, 0.9, 0.7) },
      uInk: { value: colors.ink },
      uMarker: { value: colors.markers[0].clone() },
      uOnMarker: { value: colors.onMarker },
    }),
    // Colours are updated in place below; the uniforms object stays the same.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useEffect(() => {
    uniforms.uInk.value = colors.ink;
    uniforms.uOnMarker.value = colors.onMarker;
    uniforms.uDark.value = colors.dark ? 1 : 0;
  }, [colors, uniforms]);

  const pointsMaterial = useMemo(
    () =>
      new ShaderMaterial({
        uniforms,
        vertexShader: pointsVertex,
        fragmentShader: pointsFragment,
        transparent: true,
        depthWrite: false,
        depthTest: false,
      }),
    [uniforms],
  );
  const stroke = useMemo(
    () => ({
      geometry: new PlaneGeometry(1, 1, 1, 1),
      material: new ShaderMaterial({
        uniforms,
        vertexShader: bandVertex,
        fragmentShader: bandFragment,
        transparent: true,
        depthWrite: false,
        depthTest: false,
      }),
    }),
    [uniforms],
  );

  useEffect(
    () => () => {
      geometry.dispose();
      pointsMaterial.dispose();
      stroke.geometry.dispose();
      stroke.material.dispose();
    },
    [geometry, pointsMaterial, stroke],
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const k = 1 - Math.exp(-dt * 5);
    const now = (uniforms.uTime.value += dt);
    intro.current = Math.min(1, intro.current + dt / 3.4);
    uniforms.uIntro.value = intro.current;

    const target = layoutTarget();
    uniforms.uRectSky.value.set(...target.sky);
    uniforms.uSkyDensity.value = target.skyDensity;
    uniforms.uRectPortrait.value.set(...target.portrait);
    uniforms.uRectChapter.value.set(...target.chapter);
    uniforms.uInto.value = target.into;
    uniforms.uCellPx.value = portrait && target.cellPx ? target.cellPx / portrait.cols : 4;
    fade.current += ((shared.visible ? target.fade : 0) - fade.current) * k;
    uniforms.uFade.value = fade.current;
    const stage = (uniforms.uStage.value += (shared.stage - uniforms.uStage.value) * k);

    // The highlighter sits on the nearest step. It is drawn once the picture has settled there,
    // and again after every hand-over or a new entry into the chapter.
    const nearest = Math.min(3, Math.max(0, Math.round(stage)));
    const inChapter = target.into > 0.9;
    const off = Math.abs(stage - nearest);
    if (nearest !== band.current.stage || off > 0.3 || !inChapter) {
      band.current.stage = nearest;
      band.current.armed = false;
    }
    if (!band.current.armed && inChapter && off < 0.05) {
      band.current.armed = true;
      band.current.since = now;
    }
    uniforms.uBandStage.value = nearest;
    // The colour changes while the stroke is faded out between steps.
    uniforms.uMarker.value.copy(colors.markers[nearest]);
    uniforms.uDraw.value = band.current.armed ? Math.min(1, Math.max(0, (now - band.current.since - 0.15) / 0.7)) : 0;
    uniforms.uBandAlpha.value = (1 - Math.min(1, Math.max(0, (off - 0.08) / 0.22))) * Math.min(1, Math.max(0, (target.into - 0.7) / 0.25));

    pointer.current.lerp(shared.pointer, 1 - Math.exp(-dt * 10));
    uniforms.uPointer.value.copy(pointer.current);
    uniforms.uAspect.value = state.size.width / Math.max(1, state.size.height);
    uniforms.uDpr.value = state.viewport.dpr;
  });

  return (
    <>
      <mesh geometry={stroke.geometry} material={stroke.material} frustumCulled={false} renderOrder={0} />
      <points geometry={geometry} material={pointsMaterial} frustumCulled={false} renderOrder={1} />
    </>
  );
}

function Scene({
  shared,
  portrait,
  onReady,
  onPause,
}: {
  shared: Shared;
  portrait: Portrait | null;
  onReady: () => void;
  onPause: (paused: boolean) => void;
}) {
  const [running, setRunning] = useState(true);
  // Braces matter: an effect's return value is its cleanup, and onPause's caller returns a boolean.
  useEffect(() => {
    onPause(!running);
  }, [running, onPause]);
  const count = (navigator.hardwareConcurrency ?? 4) >= 8 ? 64_000 : 40_000;

  // Stop drawing once the hero and the chapter are both off screen.
  useEffect(() => {
    const targets = [...document.querySelectorAll(".hero, .chapter")];
    if (!targets.length) return;
    const seen = new Set<Element>();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) seen.add(e.target);
        else seen.delete(e.target);
      }
      shared.visible = seen.size > 0;
      if (shared.visible) setRunning(true);
      // Keep drawing long enough for the fade-out to finish before the loop stops.
      else window.setTimeout(() => !shared.visible && setRunning(false), 1800);
    });
    targets.forEach((t) => io.observe(t));
    return () => io.disconnect();
  }, [shared]);

  return (
    <Canvas
      flat
      dpr={[1, 1.5]}
      frameloop={running ? "always" : "never"}
      gl={{ antialias: false, alpha: true, powerPreference: "high-performance" }}
      onCreated={() => requestAnimationFrame(onReady)}
      aria-hidden="true"
    >
      <Field count={count} shared={shared} portrait={portrait} />
    </Canvas>
  );
}

/** Reads the portrait's tone map: one pixel per halftone cell, dark = more ink, red for light
 * mode and green for dark mode. */
async function loadPortrait(url: string | undefined): Promise<Portrait | null> {
  if (!url) return null;
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const cols = img.naturalWidth;
    const rows = img.naturalHeight;
    const canvas = document.createElement("canvas");
    canvas.width = cols;
    canvas.height = rows;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0);
    const { data } = ctx.getImageData(0, 0, cols, rows);
    const cells: number[] = [];
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const light = 1 - data[(y * cols + x) * 4] / 255;
        const dark = 1 - data[(y * cols + x) * 4 + 1] / 255;
        if (light > 0.04 || dark > 0.04) cells.push((x + 0.5) / cols, 1 - (y + 0.5) / rows, light, dark);
      }
    }
    return { cols, cells: new Float32Array(cells) };
  } catch {
    return null;
  }
}

export function mount(el: HTMLElement) {
  let root: Root | null = null;
  let portrait: Portrait | null = null;
  let disposed = false;
  const shared: Shared = { stage: 0, pointer: new Vector2(4, 4), visible: true };

  const onStage = (e: Event) => {
    shared.stage = (e as CustomEvent<number>).detail;
  };
  const onPointer = (e: PointerEvent) => {
    shared.pointer.set((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1));
  };
  const onLeave = () => shared.pointer.set(4, 4);

  // A stopped loop leaves its last frame on the canvas; hide it until drawing resumes.
  const onPause = (paused: boolean) => el.classList.toggle("is-paused", paused);
  // The portrait's tone map loads once, the first time the field is allowed to run.
  let loading: Promise<void> | null = null;
  let loaded = false;
  const start = () => {
    if (root || disposed || !canRunField()) return;
    if (!loaded) {
      loading ??= loadPortrait(el.dataset.portrait).then((p) => {
        portrait = p;
        loaded = true;
        start();
      });
      return;
    }
    root = createRoot(el);
    root.render(
      <Scene
        shared={shared}
        portrait={portrait}
        onReady={() => {
          el.classList.add("is-ready");
          document.documentElement.classList.add("field-live");
        }}
        onPause={onPause}
      />,
    );
  };
  const stop = () => {
    root?.unmount();
    root = null;
    el.classList.remove("is-ready");
    document.documentElement.classList.remove("field-live");
  };
  const onMode = () => (canRunField() ? start() : stop());
  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  window.addEventListener(STAGE_EVENT, onStage);
  window.addEventListener("pointermove", onPointer, { passive: true });
  document.documentElement.addEventListener("pointerleave", onLeave);
  window.addEventListener(MODE_EVENT, onMode);
  motionQuery.addEventListener("change", onMode);
  start();

  return () => {
    disposed = true;
    window.removeEventListener(STAGE_EVENT, onStage);
    window.removeEventListener("pointermove", onPointer);
    document.documentElement.removeEventListener("pointerleave", onLeave);
    window.removeEventListener(MODE_EVENT, onMode);
    motionQuery.removeEventListener("change", onMode);
    stop();
  };
}
