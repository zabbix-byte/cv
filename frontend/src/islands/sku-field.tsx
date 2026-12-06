// The hero field: dots drawn with a single points shader. They open as a night sky, then fall
// into rows of an ERP export above the name; in the story chapter they move beside the text and follow its
// stage (0..3) from an event:
//   0 rows arriving from the ERP, 1 the warehouses (160 columns of stock),
//   2 a forecast per product (a curve, highlighted where it predicts), 3 a purchase order whose
//   total the highlighter marks for approval.
// Decorative only (aria-hidden). Desktop with a fine pointer; others keep the CSS poster.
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

/** Where the field sits, in clip space (x0, y0, x1, y1), and how visible it should be. */
function layoutTarget(): { rect: [number, number, number, number]; fade: number } {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const cx = (x: number) => (x / vw) * 2 - 1;
  const cy = (y: number) => 1 - (y / vh) * 2;
  const hero = document.querySelector(".hero")?.getBoundingClientRect();
  const name = document.querySelector(".hero__name")?.getBoundingClientRect();
  const chapter = document.querySelector(".chapter")?.getBoundingClientRect();
  const steps = document.querySelector(".chapter__steps")?.getBoundingClientRect();
  const header = document.querySelector(".site-header")?.getBoundingClientRect();
  if (!hero || !name || !chapter || !steps) return { rect: [0, -0.7, 0.9, 0.7], fade: 0 };

  // Hero: the band between the header and the name, as wide as the page column.
  const top = Math.max(header?.bottom ?? 0, hero.top) + 24;
  const bottom = name.top - 28;
  const heroRect: [number, number, number, number] = [cx(name.left), cy(bottom), cx(Math.min(vw - 48, hero.right)), cy(top)];

  // Chapter: right of the steps, vertically centred.
  const left = Math.max(steps.right + 64, vw * 0.52);
  const chapterRect: [number, number, number, number] = [cx(left), -0.62, cx(vw - Math.max(48, vw * 0.06)), 0.62];

  // Blend as the chapter rises into view; fade out between the two so the profile text stays clean.
  const t = Math.min(1, Math.max(0, 1 - chapter.top / vh));
  const e = t * t * (3 - 2 * t);
  const rect = heroRect.map((v, i) => v + (chapterRect[i] - v) * e) as [number, number, number, number];
  const heroFade = Math.min(1, Math.max(0, (hero.bottom - vh * 0.35) / (vh * 0.35)));
  const chapterFade = Math.min(1, Math.max(0, (vh * 0.5 - chapter.top) / (vh * 0.4)));
  const leaving = Math.min(1, Math.max(0, chapter.bottom / (vh * 0.6)));
  return { rect, fade: Math.max(heroFade, chapterFade * leaving) };
}

const STAGE_GLSL = /* glsl */ `
  uniform float uStage;
  uniform float uAspect;
  uniform vec4 uRect;
  // uv 0..1 inside the field's rectangle (clip space), set from the layout every frame.
  vec2 toClip(vec2 uv) {
    return mix(uRect.xy, uRect.zw, uv);
  }
  float hash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
  // Sales history then forecast: a seasonal curve with a slight trend.
  float curve(float t) {
    return 0.5 + 0.17 * sin(t * 12.566 + 0.6) * (0.7 + 0.3 * t) + 0.14 * (t - 0.5);
  }
`;

const pointsVertex = /* glsl */ `
  attribute vec4 aRand;
  uniform float uTime;
  uniform float uIntro;
  uniform float uDpr;
  uniform vec2 uPointer;
  varying float vAlpha;
  varying float vBand;
  ${STAGE_GLSL}

  void main() {
    vec4 r = aRand;

    // 0: rows of an ERP export, word-like runs of dots with gaps between fields.
    float row0 = floor(r.z * 26.0);
    float cells = 7.0 + floor(hash(row0 + 1.0) * 5.0);
    float cell = floor(r.x * cells);
    float fill = 0.35 + 0.55 * hash(row0 * 13.0 + cell);
    float x0 = (cell + r.y * fill) / cells;
    vec2 rows = vec2(x0, 1.0 - (row0 + 0.5) / 26.0 + (r.w - 0.5) * 0.006);

    // Before the rows: a night sky. A few stars, most dots dark, then the night's data falls
    // into rows from the top one down, each dot on a slight curve.
    float id = hash(r.x * 91.7 + r.y * 13.1 + r.w * 47.3);
    vec2 sky = vec2(fract(r.x * 7.13 + r.w * 3.71), fract(r.z * 5.29 + r.y * 2.31));
    sky = vec2(sky.x * 1.04 - 0.02, sky.y * 1.12 - 0.02);
    float lag = row0 / 26.0 * 0.24 + r.w * 0.08;
    float fall = smoothstep(0.32 + lag, 0.68 + lag, uIntro);
    vec2 path = mix(sky, rows, fall);
    vec2 across = normalize(vec2(rows.y - sky.y, sky.x - rows.x) + 1e-5);
    path += across * sin(fall * 3.1416) * 0.06 * (r.y - 0.5);
    float twinkle = 0.55 + 0.45 * sin(uTime * (1.2 + r.w * 2.4) + r.y * 6.283);
    float star = id < 0.004 ? 0.95 * twinkle : id < 0.03 ? 0.3 * twinkle : 0.0;
    float big = step(id, 0.004) * (1.0 - fall);
    vec2 l0 = path;

    // 1: 160 warehouses, each a column of stock.
    float col = floor(r.z * 160.0);
    float height = 0.12 + 0.88 * pow(hash(col + 3.0), 1.4);
    vec2 l1 = vec2((col + 0.5) / 160.0 + (r.y - 0.5) * 0.002, r.w * height);

    // 2: history scattered around the curve, the forecast tight on it.
    float t = r.x;
    float fut = step(0.66, t);
    float spread = mix(0.075, 0.018, fut);
    vec2 l2 = vec2(t, curve(t) + (r.y - 0.5) * 2.0 * spread * (0.4 + r.w));

    // 3: a purchase order: item, quantity and amount per line, and a total at the bottom.
    float row3 = floor(r.z * 13.0);
    float isTotal = step(12.0, row3);
    float which = r.y;
    float item = 0.12 + 0.42 * hash(row3 + 11.0);
    float x3 = which < 0.6 ? (which / 0.6) * item
             : which < 0.8 ? 0.66 + ((which - 0.6) / 0.2) * 0.08
             : 0.82 + ((which - 0.8) / 0.2) * 0.18;
    x3 = mix(x3, which < 0.5 ? (which / 0.5) * 0.2 : 0.82 + ((which - 0.5) / 0.5) * 0.18, isTotal);
    float y3 = 0.94 - row3 * 0.068 - isTotal * 0.04;
    vec2 l3 = vec2(x3, y3 + (r.w - 0.5) * 0.008);

    float d = r.w * 0.3;
    float s1 = smoothstep(0.0, 1.0, clamp(uStage * 1.3 - d, 0.0, 1.0));
    float s2 = smoothstep(0.0, 1.0, clamp((uStage - 1.0) * 1.3 - d, 0.0, 1.0));
    float s3 = smoothstep(0.0, 1.0, clamp((uStage - 2.0) * 1.3 - d, 0.0, 1.0));
    vec2 uv = mix(mix(mix(l0, l1, s1), l2, s2), l3, s3);
    vec2 clip = toClip(uv);

    // The cursor parts the dots, like a pen pressed on paper.
    vec2 dp = (clip - uPointer) * vec2(uAspect, 1.0);
    float near = exp(-dot(dp, dp) / 0.01);
    clip += normalize(dp + 1e-5) / vec2(uAspect, 1.0) * near * 0.05;

    float settled = max(s1, max(s2, s3));
    float appear = smoothstep(0.0, 0.1, uIntro);
    float alpha = mix(star, mix(0.34, 0.58, settled), max(fall, settled)) * appear;
    vAlpha = alpha * (1.0 + near * 0.6);
    vBand = s2 * (1.0 - s3) * fut + s3 * isTotal;

    gl_Position = vec4(clip, 0.0, 1.0);
    gl_PointSize = (1.6 + 1.4 * big * (1.0 - settled)) * uDpr;
  }
`;

const pointsFragment = /* glsl */ `
  uniform vec3 uInk;
  uniform vec3 uOnMarker;
  uniform float uFade;
  varying float vAlpha;
  varying float vBand;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float r = length(c);
    if (r > 0.5) discard;
    vec3 color = mix(uInk, uOnMarker, vBand);
    gl_FragColor = vec4(color, vAlpha * uFade * (1.0 - smoothstep(0.32, 0.5, r)));
  }
`;

// The highlighter stroke along the forecast, drawn left to right.
const bandVertex = /* glsl */ `
  varying vec2 vUv;
  ${STAGE_GLSL}
  void main() {
    vUv = uv;
    float t = mix(0.655, 1.0, uv.x);
    vec2 forecast = vec2(t, curve(t) + (uv.y - 0.5) * 0.085);
    vec2 total = vec2(mix(-0.01, 1.01, uv.x), 0.94 - 12.0 * 0.068 - 0.04 + (uv.y - 0.5) * 0.06);
    float s3 = smoothstep(0.0, 1.0, clamp(uStage - 2.0, 0.0, 1.0));
    gl_Position = vec4(toClip(mix(forecast, total, s3)), 0.0, 1.0);
  }
`;

const bandFragment = /* glsl */ `
  uniform vec3 uMarker;
  uniform float uStage;
  uniform float uFade;
  varying vec2 vUv;
  float hash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
  void main() {
    float drawn = clamp((uStage - 1.45) * 1.8, 0.0, 1.0);
    // Between the forecast and the order the stroke lifts, then lands on the total.
    float leave = 1.0 - smoothstep(2.15, 2.45, uStage) * (1.0 - smoothstep(2.6, 2.95, uStage));
    if (vUv.x > drawn) discard;
    // Felt-tip edges: a little ragged, a little lighter at the ends.
    float edge = 0.1 + 0.05 * hash(floor(vUv.x * 160.0));
    float body = smoothstep(0.0, edge, vUv.y) * smoothstep(0.0, edge, 1.0 - vUv.y);
    float ends = smoothstep(0.0, 0.02, vUv.x) * smoothstep(0.0, 0.02, drawn - vUv.x + 0.02);
    gl_FragColor = vec4(uMarker, 0.82 * body * ends * leave * uFade);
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
    marker: readColor("--color-marker", "#F5E663"),
    onMarker: readColor("--color-on-marker", "#11172A"),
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

function Field({ count, shared }: { count: number; shared: Shared }) {
  const colors = useColors();
  const intro = useRef(0);
  const fade = useRef(0);
  const pointer = useRef(new Vector2(4, 4));

  const geometry = useMemo(() => {
    const g = new BufferGeometry();
    const rand = new Float32Array(count * 4);
    for (let i = 0; i < rand.length; i++) rand[i] = Math.random();
    // position is required for the draw count; the shader places every point itself.
    g.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3));
    g.setAttribute("aRand", new BufferAttribute(rand, 4));
    return g;
  }, [count]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uStage: { value: 0 },
      uIntro: { value: 0 },
      uFade: { value: 0 },
      uAspect: { value: 1 },
      uDpr: { value: 1 },
      uPointer: { value: new Vector2(4, 4) },
      uRect: { value: new Vector4(0, -0.7, 0.9, 0.7) },
      uInk: { value: colors.ink },
      uMarker: { value: colors.marker },
      uOnMarker: { value: colors.onMarker },
    }),
    // Colours are updated in place below; the uniforms object stays the same.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useEffect(() => {
    uniforms.uInk.value = colors.ink;
    uniforms.uMarker.value = colors.marker;
    uniforms.uOnMarker.value = colors.onMarker;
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
  const band = useMemo(
    () => ({
      geometry: new PlaneGeometry(1, 1, 120, 1),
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
      band.geometry.dispose();
      band.material.dispose();
    },
    [geometry, pointsMaterial, band],
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const k = 1 - Math.exp(-dt * 5);
    uniforms.uTime.value += dt;
    intro.current = Math.min(1, intro.current + dt / 3.4);
    uniforms.uIntro.value = intro.current;
    const target = layoutTarget();
    uniforms.uRect.value.set(...target.rect);
    fade.current += ((shared.visible ? target.fade : 0) - fade.current) * k;
    uniforms.uFade.value = fade.current;
    uniforms.uStage.value += (shared.stage - uniforms.uStage.value) * k;
    pointer.current.lerp(shared.pointer, 1 - Math.exp(-dt * 10));
    uniforms.uPointer.value.copy(pointer.current);
    uniforms.uAspect.value = state.size.width / Math.max(1, state.size.height);
    uniforms.uDpr.value = state.viewport.dpr;
  });

  return (
    <>
      <mesh geometry={band.geometry} material={band.material} frustumCulled={false} renderOrder={0} />
      <points geometry={geometry} material={pointsMaterial} frustumCulled={false} renderOrder={1} />
    </>
  );
}

function Scene({ shared, onReady, onPause }: { shared: Shared; onReady: () => void; onPause: (paused: boolean) => void }) {
  const [running, setRunning] = useState(true);
  useEffect(() => onPause(!running), [running, onPause]);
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
      <Field count={count} shared={shared} />
    </Canvas>
  );
}

export function mount(el: HTMLElement) {
  let root: Root | null = null;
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
  const start = () => {
    if (root || !canRunField()) return;
    root = createRoot(el);
    root.render(
      <Scene
        shared={shared}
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
    window.removeEventListener(STAGE_EVENT, onStage);
    window.removeEventListener("pointermove", onPointer);
    document.documentElement.removeEventListener("pointerleave", onLeave);
    window.removeEventListener(MODE_EVENT, onMode);
    motionQuery.removeEventListener("change", onMode);
    stop();
  };
}
