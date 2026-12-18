import {
  Component,
  ElementRef,
  viewChild,
  input,
  signal,
  effect,
  afterNextRender,
} from "@angular/core";

// Each photograph is projected onto its own depth mesh. Coordinates are
// relative to that camera, not survey measurements of the apartment.
const vertex = `#version 300 es
precision highp float;
uniform highp sampler2D disparity;
uniform vec3 travel;
uniform vec2 crop;
uniform vec2 aim;
out vec2 uv;
void main(){
  ivec2 grid=ivec2(gl_VertexID%240, gl_VertexID/240);
  uv=vec2(grid)/vec2(239.,179.);
  float d=texelFetch(disparity,grid,0).r;
  float z=1./(.23+.77*d);
  vec3 ray=vec3((uv.x-.5)*1.84,(.5-uv.y)*1.38,1.);
  vec3 point=z*ray-travel;
  vec2 projected=point.xy/vec2(.92,.69)-aim*point.z;
  gl_Position=vec4(projected*crop,point.z-1.,point.z);
}`;
const fragment = `#version 300 es
precision highp float;
uniform sampler2D photo;
uniform float opacity;
in vec2 uv;
out vec4 color;
void main(){
  color=vec4(texture(photo,uv).rgb,opacity);
}`;

// Start/end framing centres for the portrait crop, vertical focus,
// horizontal camera rail and forward travel. Look towards each exit.
const path: Record<number, number[]> = {
  1: [0.44, 0.6, 0.54, 0.11, 0.21],
  2: [0.32, 0.57, 0.6, 0.1, 0.15],
  3: [0.38, 0.68, 0.59, 0.09, 0.19],
  4: [0.73, 0.49, 0.56, -0.11, 0.2],
  5: [0.69, 0.34, 0.68, -0.1, 0.17],
  6: [0.64, 0.32, 0.61, -0.08, 0.14],
  7: [0.34, 0.66, 0.55, 0.09, 0.14],
  8: [0.54, 0.4, 0.61, -0.04, 0.22],
  9: [0.73, 0.32, 0.62, -0.1, 0.16],
  10: [0.69, 0.54, 0.57, -0.06, 0.21],
  11: [0.46, 0.57, 0.48, 0.06, 0.17],
  12: [0.67, 0.37, 0.53, -0.09, 0.15],
  13: [0.51, 0.44, 0.55, -0.045, 0.22],
  14: [0.35, 0.72, 0.56, 0.095, 0.15],
  15: [0.35, 0.64, 0.54, 0.09, 0.17],
  20: [0.4, 0.69, 0.52, 0.08, 0.14],
};
type Pair = [WebGLTexture, WebGLTexture];

const smooth = (t: number) => t * t * (3 - 2 * t);
const bounded = (t: number) => Math.max(0, Math.min(1, t));

class Projector {
  private program: WebGLProgram;
  private length = 0;
  private cache = new Map<number, Pair>();
  private pending = new Set<number>();
  private needed: number[] = [];
  private stopped = false;
  constructor(
    private gl: WebGL2RenderingContext,
    private refresh: () => void,
  ) {
    const program = gl.createProgram()!;
    this.program = program;
    for (const [kind, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(kind)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error("WebGL");
    gl.useProgram(program);
    const indices = new Uint16Array(239 * 179 * 6);
    for (let y = 0; y < 179; y++)
      for (let x = 0; x < 239; x++) {
        const n = y * 240 + x;
        indices.set([n, n + 1, n + 240, n + 1, n + 241, n + 240], this.length);
        this.length += 6;
      }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    gl.uniform1i(this.uniform("disparity"), 1);
    gl.uniform1i(this.uniform("photo"), 0);
    gl.enable(gl.DEPTH_TEST);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  }
  private uniform(key: string) {
    return this.gl.getUniformLocation(this.program, key);
  }
  private async prepare(id: number) {
    if (this.cache.has(id) || this.pending.has(id)) return;
    this.pending.add(id);
    try {
      const image = new Image();
      image.src = "/photos/" + id + ".jpg";
      const [bytes] = await Promise.all([
        fetch("/depth/" + id + ".bin").then((r) => r.arrayBuffer()),
        image.decode(),
      ]);
      if (
        this.stopped ||
        !this.needed.includes(id) ||
        bytes.byteLength !== 43200
      )
        return;
      const gl = this.gl;
      const texture = () => {
        const t = gl.createTexture()!;
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        return t;
      };
      const rgb = texture();
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        image,
      );
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_MIN_FILTER,
        gl.LINEAR_MIPMAP_LINEAR,
      );
      const depth = texture();
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.R8,
        240,
        180,
        0,
        gl.RED,
        gl.UNSIGNED_BYTE,
        new Uint8Array(bytes),
      );
      this.cache.set(id, [rgb, depth]);
      this.refresh();
    } catch {
      /* The underlying original photograph remains available. */
    } finally {
      this.pending.delete(id);
    }
  }
  render(
    ids: readonly number[],
    position: number,
    width: number,
    height: number,
  ) {
    const gl = this.gl,
      index = Math.min(ids.length - 1, Math.floor(position));
    const a = ids[index],
      b = ids[index + 1],
      t = bounded(position - index);
    if (this.needed[0] !== a) {
      this.needed = [a, b, ids[index - 1], ids[index + 2]].filter(Boolean);
      for (const [n, pair] of this.cache)
        if (!this.needed.includes(n)) {
          pair.forEach((tex) => gl.deleteTexture(tex));
          this.cache.delete(n);
        }
      this.needed.forEach((n) => void this.prepare(n));
    }
    if (!this.cache.has(a) || gl.isContextLost()) return false;
    gl.viewport(0, 0, width, height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const draw = (id: number, phase: number, opacity: number) => {
      const [rgb, depth] = this.cache.get(id)!;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, rgb);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, depth);
      const [from, to, vertical, rail, dolly] = path[id];
      const k = phase * 0.55 + 0.45 * smooth(phase),
        r = width / height;
      const x = Math.max(1, 4 / 3 / r),
        y = Math.max(1, (r * 3) / 4);
      const px = from + (to - from) * k;
      // Move into the doorway at the four connected thresholds.
      const threshold = [1, 4, 8, 13].includes(id) ? 0.18 * k * k : 0;
      const trim = 0.084 * k + threshold;
      const focusX = (2 * px - 1) * (1 - 1 / x + (0.11 + threshold * 1.6) / x);
      const focusY = (1 - 2 * vertical) * (1 - 1 / y + 0.08 / y);
      gl.uniform2f(this.uniform("crop"), x * (1.09 + trim), y * (1.09 + trim));
      gl.uniform2f(this.uniform("aim"), focusX, focusY);
      gl.uniform3f(
        this.uniform("travel"),
        rail * (k - 0.5),
        0.016 * Math.sin(k * Math.PI),
        k * dolly,
      );
      gl.uniform1f(this.uniform("opacity"), opacity);
      gl.drawElements(gl.TRIANGLES, this.length, gl.UNSIGNED_SHORT, 0);
    };
    gl.disable(gl.BLEND);
    draw(a, (t + 0.19) / 1.19, 1);
    if (t > 0.81 && this.cache.has(b)) {
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.BLEND);
      draw(b, (t - 0.81) / 1.19, smooth((t - 0.81) / 0.19));
    }
    return true;
  }
  destroy() {
    this.stopped = true;
    this.cache.clear();
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}

@Component({
  selector: "ca-depth",
  template:
    '<canvas #screen aria-hidden="true" [class.ready]="ready()"></canvas>',
})
export class DepthStage {
  ids = input.required<readonly number[]>();
  progress = input.required<number>();
  screen = viewChild.required<ElementRef<HTMLCanvasElement>>("screen");
  ready = signal(false);
  private renderer?: Projector;
  private observer?: ResizeObserver;
  private raf = 0;
  private motion = matchMedia("(prefers-reduced-motion: reduce)");
  private cursor = -1;
  private scheduled = false;
  private schedule = () => {
    if (this.scheduled || !this.renderer) return;
    this.scheduled = true;
    this.raf = requestAnimationFrame(() => {
      this.scheduled = false;
      const canvas = this.screen().nativeElement;
      const dpr = Math.min(
        devicePixelRatio,
        2,
        1920 / Math.max(canvas.clientWidth, canvas.clientHeight, 1),
      );
      const w = Math.round(canvas.clientWidth * dpr),
        h = Math.round(canvas.clientHeight * dpr);
      if (!w || !h || this.motion.matches) {
        this.ready.set(false);
        return;
      }
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const destination = this.progress() * this.ids().length;
      const diff = destination - this.cursor;
      if (this.cursor < 0 || Math.abs(diff) > 0.65 || Math.abs(diff) < 0.001)
        this.cursor = destination;
      else {
        this.cursor += diff * 0.32;
        this.schedule();
      }
      this.ready.set(this.renderer!.render(this.ids(), this.cursor, w, h));
    });
  };
  constructor() {
    effect(() => {
      this.progress();
      this.ids();
      this.schedule();
    });
    afterNextRender(() => {
      if (this.motion.matches) return;
      const canvas = this.screen().nativeElement;
      const init = () => {
        const gl = canvas.getContext("webgl2", {
          alpha: false,
          antialias: false,
          powerPreference: "low-power",
        });
        if (!gl) return;
        try {
          this.renderer = new Projector(gl, this.schedule);
          this.schedule();
        } catch {
          this.ready.set(false);
        }
      };
      canvas.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
        this.ready.set(false);
      });
      canvas.addEventListener("webglcontextrestored", init);
      this.observer = new ResizeObserver(this.schedule);
      this.observer.observe(canvas);
      init();
    });
  }
  ngOnDestroy() {
    this.observer?.disconnect();
    cancelAnimationFrame(this.raf);
    this.renderer?.destroy();
  }
}
