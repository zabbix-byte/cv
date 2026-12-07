// The hero field: dots drawn with a single points shader. They open as a night sky, then the
// portrait prints itself out of them, one halftone dot per cell, from the top down, and they fade
// as the hero scrolls away. (The chapter after it has ink drawings instead: pages/home.ts.)
// Decorative only (aria-hidden). Desktop with a fine pointer; others keep the CSS halftone.
import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { BufferAttribute, BufferGeometry, ShaderMaterial, Vector2, Vector3, Vector4 } from "three";
import { canRunField } from "../core/env";
import { MODE_EVENT } from "../core/mode";

type Shared = {
  pointer: Vector2;
  visible: boolean;
};

/** Halftone cells of the portrait: (x, y, light tone, dark tone) per cell with ink in either
 * theme, x and y in 0..1. Dark mode prints the light, not the shadows (build_portrait.py). */
type Portrait = { cols: number; cells: Float32Array };

type Rect = [number, number, number, number];

/** Where things sit, in clip space (x0, y0, x1, y1), and how much of the hero is left on screen. */
function layoutTarget(): {
  sky: Rect;
  skyDensity: number;
  portrait: Rect;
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
  const header = q(".site-header");
  const photo = q(".halftone");
  const none: Rect = [0, -0.7, 0.9, 0.7];
  if (!hero || !name) return { sky: none, skyDensity: 1, portrait: none, fade: 0, cellPx: 4 };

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

  // Gone before the hero is, so the text after it stays clean.
  const fade = Math.min(1, Math.max(0, (hero.bottom - vh * 0.3) / (vh * 0.35)));
  // Stars per area as on a full-screen hero (a band about 900 x 270 px); fewer in a smaller band.
  const skyArea = ((sky[2] - sky[0]) * vw * (sky[3] - sky[1]) * vh) / 4;
  const skyDensity = Math.min(1, Math.max(0.12, skyArea / 245_000));
  return {
    sky,
    skyDensity,
    portrait,
    fade,
    cellPx: photo && photo.width > 0 ? photo.width : 0,
  };
}

const pointsVertex = /* glsl */ `
  attribute vec4 aRand;
  attribute vec4 aPortrait;
  uniform float uTime;
  uniform float uIntro;
  uniform float uDpr;
  uniform float uCellPx;
  uniform float uAspect;
  uniform vec2 uPointer;
  uniform vec4 uRectSky;
  uniform float uSkyDensity;
  uniform vec4 uRectPortrait;
  uniform float uDark;
  varying float vAlpha;
  float hash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
  vec2 toClip(vec2 uv, vec4 rect) { return mix(rect.xy, rect.zw, uv); }

  void main() {
    vec4 r = aRand;

    // A night sky, then the portrait develops out of it from the top down.
    float id = hash(r.x * 91.7 + r.y * 13.1 + r.w * 47.3);
    vec2 sky = vec2(fract(r.x * 7.13 + r.w * 3.71), fract(r.z * 5.29 + r.y * 2.31));
    vec2 skyClip = toClip(sky, uRectSky);
    float inPhoto = step(0.0, aPortrait.z);
    float tone = mix(aPortrait.z, aPortrait.w, uDark);
    float lag = (1.0 - aPortrait.y) * 0.25 + r.w * 0.1;
    float fall = inPhoto * smoothstep(0.3 + lag, 0.62 + lag, uIntro);
    vec2 photoClip = toClip(aPortrait.xy, uRectPortrait);
    vec2 across = normalize(vec2(photoClip.y - skyClip.y, skyClip.x - photoClip.x) + 1e-5);
    vec2 clip = mix(skyClip, photoClip, fall) + across * sin(fall * 3.1416) * 0.05 * (r.y - 0.5);
    float twinkle = 0.55 + 0.45 * sin(uTime * (1.2 + r.w * 2.4) + r.y * 6.283);
    // uSkyDensity thins the stars out when the band is small, so the sky keeps one density.
    float star = id < 0.005 * uSkyDensity ? 0.95 * twinkle : id < 0.035 * uSkyDensity ? 0.3 * twinkle : 0.0;
    // A cell inked only in the other theme falls in with the rest but prints nothing.
    float alpha = mix(star, tone > 0.04 ? 0.92 : 0.0, fall);
    float size = mix(id < 0.005 ? 3.0 : 1.6, uCellPx * sqrt(max(tone, 0.0)) * 1.15, fall);

    // The cursor parts the dots, like a pen pressed on paper.
    vec2 dp = (clip - uPointer) * vec2(uAspect, 1.0);
    float near = exp(-dot(dp, dp) / 0.01);
    clip += normalize(dp + 1e-5) / vec2(uAspect, 1.0) * near * 0.05;

    vAlpha = alpha * smoothstep(0.0, 0.1, uIntro) * (1.0 + near * 0.6);
    gl_Position = vec4(clip, 0.0, 1.0);
    gl_PointSize = size * uDpr;
  }
`;

const pointsFragment = /* glsl */ `
  uniform vec3 uInk;
  uniform float uFade;
  varying float vAlpha;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float r = length(c);
    if (r > 0.5) discard;
    gl_FragColor = vec4(uInk, vAlpha * uFade * (1.0 - smoothstep(0.36, 0.5, r)));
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
      uIntro: { value: 0 },
      uFade: { value: 0 },
      uAspect: { value: 1 },
      uDpr: { value: 1 },
      uCellPx: { value: 4 },
      uPointer: { value: new Vector2(4, 4) },
      uRectSky: { value: new Vector4(0, -0.7, 0.9, 0.7) },
      uSkyDensity: { value: 1 },
      uRectPortrait: { value: new Vector4(0, -0.7, 0.9, 0.7) },
      uDark: { value: colors.dark ? 1 : 0 },
      uInk: { value: colors.ink },
    }),
    // Colours are updated in place below; the uniforms object stays the same.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useEffect(() => {
    uniforms.uInk.value = colors.ink;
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
  useEffect(
    () => () => {
      geometry.dispose();
      pointsMaterial.dispose();
    },
    [geometry, pointsMaterial],
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const k = 1 - Math.exp(-dt * 5);
    uniforms.uTime.value += dt;
    intro.current = Math.min(1, intro.current + dt / 3.4);
    uniforms.uIntro.value = intro.current;

    const target = layoutTarget();
    uniforms.uRectSky.value.set(...target.sky);
    uniforms.uSkyDensity.value = target.skyDensity;
    uniforms.uRectPortrait.value.set(...target.portrait);
    uniforms.uCellPx.value = portrait && target.cellPx ? target.cellPx / portrait.cols : 4;
    fade.current += ((shared.visible ? target.fade : 0) - fade.current) * k;
    uniforms.uFade.value = fade.current;

    pointer.current.lerp(shared.pointer, 1 - Math.exp(-dt * 10));
    uniforms.uPointer.value.copy(pointer.current);
    uniforms.uAspect.value = state.size.width / Math.max(1, state.size.height);
    uniforms.uDpr.value = state.viewport.dpr;
  });

  return (
    <points geometry={geometry} material={pointsMaterial} frustumCulled={false} />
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

  // Stop drawing once the hero is off screen.
  useEffect(() => {
    const hero = document.querySelector(".hero");
    if (!hero) return;
    const io = new IntersectionObserver(([entry]) => {
      shared.visible = entry.isIntersecting;
      if (shared.visible) setRunning(true);
      // Keep drawing long enough for the fade-out to finish before the loop stops.
      else window.setTimeout(() => !shared.visible && setRunning(false), 1800);
    });
    io.observe(hero);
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
  const shared: Shared = { pointer: new Vector2(4, 4), visible: true };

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

  window.addEventListener("pointermove", onPointer, { passive: true });
  document.documentElement.addEventListener("pointerleave", onLeave);
  window.addEventListener(MODE_EVENT, onMode);
  motionQuery.addEventListener("change", onMode);
  start();

  return () => {
    disposed = true;
    window.removeEventListener("pointermove", onPointer);
    document.documentElement.removeEventListener("pointerleave", onLeave);
    window.removeEventListener(MODE_EVENT, onMode);
    motionQuery.removeEventListener("change", onMode);
    stop();
  };
}
