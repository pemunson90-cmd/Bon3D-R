// Renderer bootstrap: three.js WebGPURenderer with a real WebGPU backend when the browser provides one,
// WebGL2 as a provisional fallback (PDD §8.1, P24). The actual backend is reported, never assumed.
import * as THREE from 'three/webgpu';

export interface GfxInfo {
  backend: 'WebGPU' | 'WebGL2 (fallback)';
  hasNavigatorGpu: boolean;
  secureContext: boolean;
  forcedWebGL: boolean;
  adapter: string;
  three: string;
  note: string;
}

export interface Gfx {
  renderer: THREE.WebGPURenderer;
  info: GfxInfo;
  setScale(renderScale: number, retro: boolean): void;
  resize(): { w: number; h: number };
  onLost: ((msg: string) => void) | null;
}

export async function createGfx(canvas: HTMLCanvasElement, forceWebGL: boolean): Promise<Gfx> {
  const hasGpu = typeof navigator !== 'undefined' && 'gpu' in navigator;
  let adapter = 'unknown', note = '';
  if (hasGpu && !forceWebGL) {
    try {
      const ad = await (navigator as any).gpu.requestAdapter({ powerPreference: 'high-performance' });
      if (ad) {
        const inf = ad.info ?? (ad.requestAdapterInfo ? await ad.requestAdapterInfo() : null);
        if (inf) adapter = [inf.vendor, inf.architecture, inf.device, inf.description].filter(Boolean).join(' ') || 'adapter present';
        else adapter = 'adapter present';
      } else { adapter = 'none'; note = 'navigator.gpu exists but no adapter was returned.'; }
    } catch (e) { adapter = 'error'; note = 'Adapter request failed: ' + (e as Error).message; }
  } else if (!hasGpu) {
    note = window.isSecureContext ? 'This browser does not expose WebGPU (navigator.gpu missing).' : 'Not a secure context: WebGPU needs HTTPS or localhost.';
  }

  const renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL, powerPreference: 'high-performance' } as any);
  await renderer.init();
  const isGpu = !!(renderer.backend as any).isWebGPUBackend;
  if (!isGpu && !forceWebGL && hasGpu && !note) note = 'WebGPU initialisation failed; three.js fell back to WebGL2.';
  if (forceWebGL) note = 'WebGL2 was forced by the ?gl=1 option.';
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;

  const info: GfxInfo = {
    backend: isGpu ? 'WebGPU' : 'WebGL2 (fallback)', hasNavigatorGpu: hasGpu, secureContext: !!window.isSecureContext,
    forcedWebGL: forceWebGL, adapter, three: THREE.REVISION, note,
  };
  let scale = 1, retro = false;
  const gfx: Gfx = {
    renderer, info, onLost: null,
    setScale(s, r) { scale = s; retro = r; gfx.resize(); },
    resize() {
      const w = Math.max(1, canvas.clientWidth || window.innerWidth), h = Math.max(1, canvas.clientHeight || window.innerHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      // retro mode renders at roughly 240p-ish height and lets the browser upscale with hard pixels
      const pr = retro ? Math.min(1, 300 / h) : dpr * scale;
      renderer.setPixelRatio(pr);
      renderer.setSize(w, h, false);
      canvas.style.imageRendering = retro ? 'pixelated' : 'auto';
      return { w, h };
    },
  };
  // three's own handler is what marks the device as lost (render() then returns early); keep it and add ours
  const threeLost = (renderer as any).onDeviceLost?.bind(renderer) as ((inf: unknown) => void) | undefined;
  (renderer as any).onDeviceLost = (inf: any) => {
    try { threeLost?.(inf); } catch { /* reporting only */ }
    const msg = `Graphics device lost (${inf?.api ?? 'gpu'}: ${inf?.message ?? inf?.reason ?? 'unknown'}).`;
    console.error(msg);
    gfx.onLost?.(msg);
  };
  return gfx;
}
