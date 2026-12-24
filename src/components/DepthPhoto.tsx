"use client";

import { useEffect, useRef } from "react";

/*
 * A 2.5D depth photo (the effect from PulseCraft's Nisala, taken further): a
 * photo plus a depth map (bright = near). As you scroll through the section the
 * near parts (the flower) zoom toward you while the far parts barely move; the
 * mouse, or tilting a phone where the browser allows it, shifts near against
 * far so you seem to look around the flower. The flower's landing spot is moved
 * and scaled by the same maths, so the travelling bee stays seated on it.
 */

const VS = "attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;v.y=1.-v.y;gl_Position=vec4(a,0.,1.);}";
// Parallax occlusion: march from near to far and take the first layer the depth map
// says is there, so the growing flower covers the pond around it.
const FS = `precision mediump float;varying vec2 v;
uniform sampler2D img,dep;uniform vec2 base,span,c,off;uniform float z,g,mir;
vec2 tex(vec2 d){return vec2(mix(d.x,1.-d.x,mir),d.y);}
vec2 at(vec2 d,float L){vec2 q=c+(d-c)/(1.+z*L);return q-off*(L-.45);}
void main(){
  vec2 d=base+v*span;
  d=c+(d-c)/(1.+g);
  vec2 hit=at(d,0.);float prevL=1.;vec2 prevQ=at(d,1.);float prevGap=texture2D(dep,tex(prevQ)).r-1.;
  for(int i=1;i<=12;i++){
    float L=1.-float(i)/12.;
    vec2 q=at(d,L);float gap=texture2D(dep,tex(q)).r-L;
    if(gap>=0.){float t=prevGap/(prevGap-gap);hit=mix(prevQ,q,clamp(t,0.,1.));break;}
    prevL=L;prevQ=q;prevGap=gap;
  }
  gl_FragColor=texture2D(img,tex(clamp(hit,0.,1.)));
}`;

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

type Props = {
  src: string;
  depth: string;
  width: number;
  height: number;
  position: [number, number];
  positionNarrow?: [number, number];
  mirror?: boolean;
  /** The bee's landing point and size (fractions of the picture). */
  spot: { x: number; y: number; size: number };
  /** The flower's centre, which the zoom pushes in on (defaults to the landing point). */
  center?: [number, number];
  /** How near the landing point is in the depth map (0 far … 1 near). */
  spotDepth?: number;
  /** The section, to measure scroll progress through it. */
  section: React.RefObject<HTMLElement | null>;
  /** The landing-spot element, moved and scaled with the flower. */
  spotEl: React.RefObject<HTMLSpanElement | null>;
  /** Hides the plain photo once the depth version is drawing. */
  onReady: () => void;
};

export function DepthPhoto(p: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    const sec = p.section.current;
    if (!cv || !sec) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(pointer: fine)").matches;
    const gl = cv.getContext("webgl", { alpha: false, antialias: false, premultipliedAlpha: false });
    if (!gl) return;
    let alive = true;
    let raf = 0;
    const load = (src: string) =>
      new Promise<HTMLImageElement>((ok, no) => {
        const i = new Image();
        i.decoding = "async";
        i.onload = () => ok(i);
        i.onerror = no;
        i.src = src;
      });
    const cleanup: (() => void)[] = [];
    Promise.all([load(p.src), load(p.depth)])
      .then(([im, dm]) => {
        if (!alive) return;
        const sh = (t: number, s: string) => {
          const o = gl.createShader(t)!;
          gl.shaderSource(o, s);
          gl.compileShader(o);
          return o;
        };
        const pr = gl.createProgram()!;
        gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS));
        gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
        gl.linkProgram(pr);
        if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
        gl.useProgram(pr);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        const a = gl.getAttribLocation(pr, "a");
        gl.enableVertexAttribArray(a);
        gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
        [im, dm].forEach((src, i) => {
          gl.activeTexture(gl.TEXTURE0 + i);
          gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        });
        const U = (n: string) => gl.getUniformLocation(pr, n);
        gl.uniform1i(U("img"), 0);
        gl.uniform1i(U("dep"), 1);
        const uBase = U("base"),
          uSpan = U("span"),
          uC = U("c"),
          uOff = U("off"),
          uZ = U("z"),
          uG = U("g"),
          uMir = U("mir");
        gl.uniform1f(uMir, p.mirror ? 1 : 0);

        // Cover geometry (as CSS object-fit: cover with object-position), in displayed-picture fractions.
        const geo = { w: 1, h: 1, dw: 1, dh: 1, ox: 0, oy: 0 };
        const size = () => {
          const w = cv.clientWidth;
          const h = cv.clientHeight;
          if (!w || !h) return;
          const dpr = Math.min(1.5, window.devicePixelRatio || 1);
          cv.width = Math.round(w * dpr);
          cv.height = Math.round(h * dpr);
          gl.viewport(0, 0, cv.width, cv.height);
          const [px, py] = window.innerWidth < 760 && p.positionNarrow ? p.positionNarrow : p.position;
          const s = Math.max(w / p.width, h / p.height);
          geo.w = w;
          geo.h = h;
          geo.dw = p.width * s;
          geo.dh = p.height * s;
          geo.ox = (w - geo.dw) * px;
          geo.oy = (h - geo.dh) * py;
          gl.uniform2f(uBase, -geo.ox / geo.dw, -geo.oy / geo.dh);
          gl.uniform2f(uSpan, w / geo.dw, h / geo.dh);
        };
        size();
        const ro = new ResizeObserver(size);
        ro.observe(cv);
        cleanup.push(() => ro.disconnect());

        const [ccx, ccy] = p.center ?? [p.spot.x, p.spot.y];
        const cx = p.mirror ? 1 - ccx : ccx;
        const cy = ccy;
        gl.uniform2f(uC, cx, cy);
        const sx0 = p.mirror ? 1 - p.spot.x : p.spot.x;
        const sy0 = p.spot.y;
        const L = p.spotDepth ?? 0.9;

        // Look-around input: mouse on desktop; the phone's tilt where allowed; a gentle drift otherwise.
        let tx = 0,
          ty = 0,
          x = 0,
          y = 0,
          tilt = false;
        const onMove = (e: PointerEvent) => {
          tx = e.clientX / window.innerWidth - 0.5;
          ty = e.clientY / window.innerHeight - 0.5;
        };
        const onTilt = (e: DeviceOrientationEvent) => {
          if (e.gamma == null || e.beta == null) return;
          tilt = true;
          tx = clamp(e.gamma / 30, -0.5, 0.5);
          ty = clamp((e.beta - 45) / 30, -0.5, 0.5);
        };
        if (!reduce) {
          if (fine) window.addEventListener("pointermove", onMove, { passive: true });
          else window.addEventListener("deviceorientation", onTilt, { passive: true });
        }
        cleanup.push(() => {
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("deviceorientation", onTilt);
        });

        let visible = false;
        let first = true;
        const draw = () => {
          raf = 0;
          if (!alive || !visible) return;
          const r = sec.getBoundingClientRect();
          const vh = window.innerHeight;
          // 0 as the section's top enters the bottom of the screen … 1 as its bottom leaves the top.
          const prog = reduce ? 0.5 : clamp((vh - r.top) / (vh + r.height));
          const z = reduce ? 0.2 : 0.55 * smooth(0.2, 0.62, prog);
          const g = reduce ? 0 : 0.05 * prog;
          if (!fine && !tilt && !reduce) {
            tx = Math.sin(performance.now() / 2600) * 0.35;
            ty = prog - 0.5;
          }
          x += (tx - x) * 0.08;
          y += (ty - y) * 0.08;
          const ox = -x * 0.045;
          const oy = -y * 0.035;
          gl.uniform1f(uZ, z);
          gl.uniform1f(uG, g);
          gl.uniform2f(uOff, ox, oy);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
          if (first) {
            first = false;
            p.onReady();
          }
          // Where the flower's centre is drawn now, and how big: move the bee's spot there.
          const spot = p.spotEl.current;
          if (spot) {
            // Invert the shader for the landing point (at depth L), including the global zoom g:
            // the shader samples q = c + (D - c)/(1 + zL) - off(L - .45), so a point s is drawn at
            // D = c + (s - c + off(L - .45))(1 + zL), then scaled about c by (1 + g).
            const k = 1 + z * L;
            const dX = cx + (sx0 - cx + ox * (L - 0.45)) * k;
            const dY = cy + (sy0 - cy + oy * (L - 0.45)) * k;
            const sX = cx + (dX - cx) * (1 + g);
            const sY = cy + (dY - cy) * (1 + g);
            const left = geo.ox + sX * geo.dw;
            const top = geo.oy + sY * geo.dh;
            const sz = p.spot.size * geo.dw * k * (1 + g);
            spot.style.left = `${left - sz / 2}px`;
            spot.style.top = `${top - sz / 2}px`;
            spot.style.width = spot.style.height = `${sz}px`;
          }
          raf = requestAnimationFrame(draw);
        };
        const io = new IntersectionObserver(
          ([e]) => {
            visible = e.isIntersecting;
            if (visible && !raf) raf = requestAnimationFrame(draw);
          },
          { rootMargin: "200px 0px" },
        );
        io.observe(sec);
        cleanup.push(() => io.disconnect());
      })
      .catch(() => {
        /* depth map missing: the plain photo stays */
      });
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      cleanup.forEach((f) => f());
    };
    // Set up once per photo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.src, p.depth]);
  return <canvas ref={ref} className="depth-canvas" aria-hidden />;
}
