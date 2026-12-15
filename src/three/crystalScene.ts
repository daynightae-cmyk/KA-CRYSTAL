import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  CRYSTAL_MODEL_SPECS,
  CrystalMaterialSet,
  CrystalModelId,
  buildCrystalModelGroup,
} from './crystalModels';
import { kelvinToRgb } from '../utils/logic';

export interface InitCrystalOptions {
  modelId: CrystalModelId;
  withLedBase?: boolean;
  lightOn?: boolean;
  kelvin?: number;
  intensity?: number;
  depth?: number;
  brightness?: number;
  contrast?: number;
  zoom?: number;
  offsetX?: number;
  offsetY?: number;
  photoSource?: ImageBitmap | HTMLImageElement | null;
  showCalibrationLattice?: boolean;
  onFirstFrame?: () => void;
  onContextLost?: () => void;
}

export interface CrystalController {
  updateOptions: (next: Partial<InitCrystalOptions>) => void;
  resize: () => void;
  setPaused: (paused: boolean) => void;
  dispose: () => void;
}

function detectSoftwareGl(): boolean {
  try {
    const testCanvas = document.createElement('canvas');
    const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

/**
 * Generates a custom dimmed 3200K dark-studio environment scene for PMREM reflections
 * so optical crystal reads as shot in a luxury obsidian studio with one warm softbox.
 */
function buildWarmStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new RoomEnvironment();
  // Dim standard white panels and shift toward dark warm studio 3200K
  envScene.traverse((child) => {
    if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshBasicMaterial) {
      child.material.color.multiplyScalar(0.14);
      child.material.color.lerp(new THREE.Color(0xf1dca8), 0.35);
    } else if (child instanceof THREE.Light) {
      child.intensity *= 0.25;
      child.color.setHex(0xffe2b8);
    }
  });

  // Add one dedicated upper-left warm studio softbox & thin right champagne rim strip
  const softboxGeom = new THREE.PlaneGeometry(6, 4);
  const softboxMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0xffe6bd).multiplyScalar(2.4),
    side: THREE.DoubleSide,
  });
  const softbox = new THREE.Mesh(softboxGeom, softboxMat);
  softbox.position.set(-5.5, 5.2, 4.2);
  softbox.lookAt(0, 1, 0);
  envScene.add(softbox);

  const rimGeom = new THREE.PlaneGeometry(0.45, 7);
  const rimMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0xffcf8a).multiplyScalar(3.2),
    side: THREE.DoubleSide,
  });
  const rimStrip = new THREE.Mesh(rimGeom, rimMat);
  rimStrip.position.set(5.4, 2.2, 1.5);
  rimStrip.lookAt(0, 1, 0);
  envScene.add(rimStrip);

  const renderTarget = pmrem.fromScene(envScene, 0.045);
  envScene.dispose();
  pmrem.dispose();
  return renderTarget.texture;
}

/**
 * Generates a soft radial contact shadow texture on canvas (no hard shadow-map artifacts).
 */
function createContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 6, 128, 128, 124);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.85)');
    grad.addColorStop(0.45, 'rgba(0, 0, 0, 0.42)');
    grad.addColorStop(0.78, 'rgba(0, 0, 0, 0.12)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds volumetric ~36k-40k subsurface laser point-cloud BufferGeometry inside spec.innerBox.
 */
function buildPointCloudGeometry(params: {
  modelId: CrystalModelId;
  pedestalOffsetY: number;
  photoSource: ImageBitmap | HTMLImageElement | null;
  depth: number;
  brightness: number;
  contrast: number;
  zoom: number;
  offsetX: number;
  offsetY: number;
  showCalibrationLattice: boolean;
}): THREE.BufferGeometry {
  const spec = CRYSTAL_MODEL_SPECS[params.modelId];
  const box = spec.innerBox;
  const geom = new THREE.BufferGeometry();

  if (!spec.supportsEngraving || (!params.photoSource && !params.showCalibrationLattice)) {
    geom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3));
    geom.setAttribute('aLum', new THREE.BufferAttribute(new Float32Array(0), 1));
    geom.setAttribute('aPhase', new THREE.BufferAttribute(new Float32Array(0), 1));
    return geom;
  }

  const positions: number[] = [];
  const lums: number[] = [];
  const phases: number[] = [];

  if (params.photoSource) {
    const grid = 196; // 196 x 196 = 38,416 points budget
    const c = document.createElement('canvas');
    c.width = grid;
    c.height = grid;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (ctx) {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, grid, grid);

      const iw = params.photoSource.width;
      const ih = params.photoSource.height;
      const baseScale = Math.max(grid / iw, grid / ih);
      const drawW = iw * baseScale * params.zoom;
      const drawH = ih * baseScale * params.zoom;
      const normOx = (params.offsetX / 800) * grid;
      const normOy = (params.offsetY / 800) * grid;
      const dx = (grid - drawW) / 2 + normOx;
      const dy = (grid - drawH) / 2 + normOy;

      ctx.filter = `grayscale(100%) contrast(${105 + params.contrast + params.depth * 0.25}%) brightness(${100 + params.brightness}%)`;
      ctx.drawImage(params.photoSource, dx, dy, drawW, drawH);

      const pixels = ctx.getImageData(0, 0, grid, grid).data;
      const depthScale = (params.depth / 100) * box.depth;

      for (let py = 0; py < grid; py++) {
        for (let px = 0; px < grid; px++) {
          const i = (py * grid + px) * 4;
          const lum = (pixels[i] * 0.299 + pixels[i + 1] * 0.587 + pixels[i + 2] * 0.114) / 255;
          if (lum < 0.08) continue;

          // Map normalized image coords inside crystal core
          const u = px / (grid - 1) - 0.5;
          const v = 0.5 - py / (grid - 1);

          // Deterministic subtle hash to eliminate rigid grid moire
          const h1 = Math.sin(px * 12.9898 + py * 78.233) * 43758.5453;
          const jit = h1 - Math.floor(h1);

          // For heart shape clip to smooth parametric heart silhouette
          if (params.modelId === 'heart') {
            const hx = u * 2.35;
            const hy = (v + 0.05) * 2.45;
            const hVal = Math.pow(hx * hx + hy * hy - 1, 3) - hx * hx * Math.pow(hy, 3);
            if (hVal > 0.08) continue;
          }

          const x = u * box.width + (jit - 0.5) * 0.004;
          const y = box.centerY + params.pedestalOffsetY + v * box.height + (jit - 0.5) * 0.004;
          // Volumetric relief: brighter areas sit subtly forward while maintaining Z cloud thickness
          const z = (lum - 0.48) * depthScale + (jit - 0.5) * depthScale * 0.32;

          positions.push(x, y, z);
          lums.push(Math.min(1, lum * 1.12));
          phases.push(jit * Math.PI * 2);
        }
      }
    }
  } else if (params.showCalibrationLattice) {
    // Architectural volumetric 3D geometric Light Seam point cloud (no fake family faces!)
    const total = 14000;
    for (let i = 0; i < total; i++) {
      const t = i / total;
      const h1 = Math.sin(i * 12.9898) * 43758.5453;
      const jx = h1 - Math.floor(h1) - 0.5;
      const h2 = Math.sin(i * 41.231 + 3.1) * 29432.12;
      const jy = h2 - Math.floor(h2) - 0.5;
      const h3 = Math.sin(i * 93.17 + 7.7) * 18721.45;
      const jz = h3 - Math.floor(h3) - 0.5;

      // Rhombus + central memory axis + soft halo cloud inside optical crystal
      const angle = t * Math.PI * 2 * 18;
      const rx = Math.sin(angle) * box.width * 0.34 * (0.35 + (i % 5) * 0.16);
      const ry = Math.cos(angle * 0.5) * box.height * 0.36;
      const x = rx + jx * 0.05;
      const y = box.centerY + params.pedestalOffsetY + ry + jy * 0.05;
      const z = jz * box.depth * 0.65;

      const distCenter = Math.hypot(rx / (box.width * 0.5), ry / (box.height * 0.5));
      const lum = Math.max(0.2, 0.95 - distCenter * 0.65);

      positions.push(x, y, z);
      lums.push(lum);
      phases.push((jx + 0.5) * Math.PI * 2);
    }
  }

  geom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(positions), 3));
  geom.setAttribute('aLum', new THREE.BufferAttribute(new Float32Array(lums), 1));
  geom.setAttribute('aPhase', new THREE.BufferAttribute(new Float32Array(phases), 1));
  geom.computeBoundingSphere();
  return geom;
}

const VERT_POINT_SHADER = `
  attribute float aLum;
  attribute float aPhase;
  uniform float uPixelRatio;
  uniform float uPointSize;
  uniform float uTime;
  varying float vLum;
  varying float vSpark;

  void main() {
    vLum = aLum;
    vSpark = 0.88 + 0.12 * sin(uTime * 1.4 + aPhase);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPos;
    float dist = max(0.8, -mvPos.z);
    gl_PointSize = clamp((uPointSize * uPixelRatio * (0.75 + aLum * 0.7)) / dist, 1.0, 5.5);
  }
`;

const FRAG_POINT_SHADER = `
  uniform vec3 uTint;
  uniform vec3 uLedGlow;
  uniform float uAlphaScale;
  varying float vLum;
  varying float vSpark;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;
    float radial = smoothstep(0.5, 0.05, d);
    vec3 col = mix(uTint, uLedGlow, 0.25);
    gl_FragColor = vec4(col * vSpark, radial * vLum * uAlphaScale);
  }
`;

// Reusable module-scoped helpers for 0 GC inside animation tick
const _targetTilt = new THREE.Vector2(0, 0);

export function initCrystal(
  canvasEl: HTMLCanvasElement,
  initialOptions: InitCrystalOptions
): CrystalController {
  const isSoftwareGl = detectSoftwareGl();
  let state: Required<Omit<InitCrystalOptions, 'onFirstFrame' | 'onContextLost'>> = {
    modelId: initialOptions.modelId,
    withLedBase: initialOptions.withLedBase ?? true,
    lightOn: initialOptions.lightOn ?? true,
    kelvin: initialOptions.kelvin ?? 3200,
    intensity: initialOptions.intensity ?? 70,
    depth: initialOptions.depth ?? 55,
    brightness: initialOptions.brightness ?? 0,
    contrast: initialOptions.contrast ?? 0,
    zoom: initialOptions.zoom ?? 1,
    offsetX: initialOptions.offsetX ?? 0,
    offsetY: initialOptions.offsetY ?? 0,
    photoSource: initialOptions.photoSource ?? null,
    showCalibrationLattice: initialOptions.showCalibrationLattice ?? false,
  };

  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const renderer = new THREE.WebGLRenderer({
    canvas: canvasEl,
    antialias: !isSoftwareGl,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  scene.background = null;

  const width = Math.max(1, canvasEl.clientWidth || canvasEl.width || 600);
  const height = Math.max(1, canvasEl.clientHeight || canvasEl.height || 600);
  renderer.setSize(width, height, false);

  // Camera: 35-50mm feel (fov 32), three-quarter low angle looking at piece's upper third
  const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 30);
  camera.position.set(1.35, 1.32, 3.65);

  const envTex = buildWarmStudioEnvironment(renderer);
  scene.environment = envTex;

  // Lighting rig: warm RectAreaLight upper-left (GPU only) + warm Directional key + rim strip + 8% cool fill
  if (!isSoftwareGl) {
    RectAreaLightUniformsLib.init();
    const softboxLight = new THREE.RectAreaLight(0xffe2b8, 3.6, 2.8, 2.2);
    softboxLight.position.set(-2.6, 2.8, 2.4);
    softboxLight.lookAt(0, 0.75, 0);
    scene.add(softboxLight);
  }

  const keyLight = new THREE.DirectionalLight(0xffe2b8, isSoftwareGl ? 2.1 : 1.5);
  keyLight.position.set(-2.4, 3.2, 2.6);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xffcf8a, 2.2);
  rimLight.position.set(2.8, 1.6, -1.2);
  scene.add(rimLight);

  // Cool low fill at 8% + gentle warm upwash when LED base active
  const coolFill = new THREE.DirectionalLight(0xdfe9ff, 0.24);
  coolFill.position.set(1.5, -0.8, 2.2);
  scene.add(coolFill);

  const hemiLight = new THREE.HemisphereLight(0xdfe9ff, 0x050506, 0.16);
  scene.add(hemiLight);

  const basePointLight = new THREE.PointLight(0xffcf8a, 1.4, 3.2, 2.0);
  basePointLight.position.set(0, 0.2, 0.35);
  scene.add(basePointLight);

  // Physical Materials — crisp colourless optical K9 glass
  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: isSoftwareGl ? 0xe4ebf2 : 0xffffff,
    metalness: 0.0,
    roughness: 0.02,
    ior: 1.52,
    thickness: 0.55,
    transmission: isSoftwareGl ? 0 : 0.96,
    transparent: true,
    opacity: isSoftwareGl ? 0.14 : 1.0,
    clearcoat: 0.75,
    clearcoatRoughness: 0.03,
    specularIntensity: 1.0,
    specularColor: new THREE.Color(0xffe9c4),
    attenuationColor: new THREE.Color(0xf1dca8),
    attenuationDistance: 1.35,
    envMapIntensity: isSoftwareGl ? 1.65 : 1.15,
    side: THREE.FrontSide,
    depthWrite: false,
  });
  // Optional optical dispersion if supported by runtime Three.js build
  if ('dispersion' in crystalMat) {
    (crystalMat as unknown as { dispersion: number }).dispersion = 0.02;
  }

  const arrisMat = new THREE.LineBasicMaterial({
    color: 0xf1dca8,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
  });

  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xc8a96a,
    metalness: 0.92,
    roughness: 0.24,
    clearcoat: 0.15,
    envMapIntensity: 1.25,
  });
  if ('anisotropy' in goldMat) {
    (goldMat as unknown as { anisotropy: number }).anisotropy = 0.72;
  }

  const matteBlackMat = new THREE.MeshStandardMaterial({
    color: 0x0b0b0d,
    metalness: 0.08,
    roughness: 0.82,
    envMapIntensity: 0.6,
  });

  const ledDiffuserMat = new THREE.MeshStandardMaterial({
    color: 0xf1dca8,
    emissive: 0xf1dca8,
    emissiveIntensity: 0.9,
    roughness: 0.3,
    metalness: 0.1,
  });

  const materials: CrystalMaterialSet = {
    crystal: crystalMat,
    arris: arrisMat,
    goldMetal: goldMat,
    matteBlackBox: matteBlackMat,
    ledDiffuser: ledDiffuserMat,
  };

  // Contact Shadow Plane (single draw call beneath pedestal)
  const shadowTex = createContactShadowTexture();
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.3, 2.3),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.001;
  scene.add(shadowPlane);

  // Main assembly pivot at bottom center
  const heroGroup = new THREE.Group();
  scene.add(heroGroup);

  const initialKelvin = kelvinToRgb(state.kelvin);
  const pointMat = new THREE.ShaderMaterial({
    uniforms: {
      uTint: { value: new THREE.Color(0xffe9c4) },
      uLedGlow: { value: new THREE.Color(initialKelvin.r / 255, initialKelvin.g / 255, initialKelvin.b / 255) },
      uPixelRatio: { value: renderer.getPixelRatio() },
      uPointSize: { value: 2.3 },
      uTime: { value: 0 },
      uAlphaScale: { value: state.lightOn ? 0.55 + (state.intensity / 100) * 0.35 : 0.48 },
    },
    vertexShader: VERT_POINT_SHADER,
    fragmentShader: FRAG_POINT_SHADER,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  let modelRoot: THREE.Group | null = null;
  let pointsObj: THREE.Points | null = null;
  let pedestalOffsetY = 0;

  const _box = new THREE.Box3();
  const _size = new THREE.Vector3();
  const _center = new THREE.Vector3();

  const frameCameraForModel = () => {
    if (!modelRoot) return;
    _box.setFromObject(modelRoot);
    _box.getSize(_size);
    _box.getCenter(_center);

    const vFov = (camera.fov * Math.PI) / 180;
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * Math.max(0.6, camera.aspect));
    const fitHeightDist = (_size.y * 0.5) / Math.tan(vFov / 2);
    const fitWidthDist = (_size.x * 0.5) / Math.tan(hFov / 2);
    const camDist = Math.max(fitHeightDist, fitWidthDist, 0.72) * 1.48 + _size.z * 0.45;

    camera.position.set(camDist * 0.28, _center.y + _size.y * 0.14, camDist);
    camera.lookAt(0, _center.y, 0);
  };

  const rebuildModel = () => {
    if (modelRoot) {
      modelRoot.traverse((child) => {
        if (child instanceof THREE.Mesh || child instanceof THREE.LineSegments) {
          child.geometry.dispose();
        }
      });
      heroGroup.remove(modelRoot);
    }

    const { r, g, b } = kelvinToRgb(state.kelvin);
    const hex = (r << 16) | (g << 8) | b;

    const built = buildCrystalModelGroup(state.modelId, materials, {
      withLedBase: state.withLedBase,
      lightOn: state.lightOn,
      kelvinHex: hex,
    });
    modelRoot = built.root;
    pedestalOffsetY = built.pedestalOffsetY;
    heroGroup.add(modelRoot);
    frameCameraForModel();
  };

  const rebuildPointCloud = () => {
    if (pointsObj) {
      pointsObj.geometry.dispose();
      heroGroup.remove(pointsObj);
      pointsObj = null;
    }

    const ptGeom = buildPointCloudGeometry({
      modelId: state.modelId,
      pedestalOffsetY,
      photoSource: state.photoSource,
      depth: state.depth,
      brightness: state.brightness,
      contrast: state.contrast,
      zoom: state.zoom,
      offsetX: state.offsetX,
      offsetY: state.offsetY,
      showCalibrationLattice: state.showCalibrationLattice,
    });

    if (ptGeom.attributes.position && ptGeom.attributes.position.count > 0) {
      pointsObj = new THREE.Points(ptGeom, pointMat);
      pointsObj.renderOrder = 1;
      heroGroup.add(pointsObj);
    } else {
      ptGeom.dispose();
    }
  };

  const syncLightState = () => {
    const { r, g, b } = kelvinToRgb(state.kelvin);
    const hex = (r << 16) | (g << 8) | b;
    const normI = state.lightOn ? state.intensity / 100 : 0;

    ledDiffuserMat.color.setHex(state.lightOn ? hex : 0x1a1a1d);
    ledDiffuserMat.emissive.setHex(state.lightOn ? hex : 0x000000);
    ledDiffuserMat.emissiveIntensity = normI * 0.58;

    basePointLight.color.setHex(hex);
    basePointLight.intensity = normI * 2.1;

    pointMat.uniforms.uLedGlow.value.setRGB(r / 255, g / 255, b / 255);
    pointMat.uniforms.uAlphaScale.value = state.lightOn ? 0.5 + normI * 0.42 : 0.44;
  };

  rebuildModel();
  rebuildPointCloud();
  syncLightState();

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  // Pointer & Visibility tracking
  const onPointerMove = (e: PointerEvent) => {
    if (reducedMotion) return;
    const rect = canvasEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    // Damped 2.5 degree tilt
    _targetTilt.set(ny * 0.044, nx * 0.044);
  };

  const onPointerLeave = () => {
    _targetTilt.set(0, 0);
  };

  canvasEl.addEventListener('pointermove', onPointerMove, { passive: true });
  canvasEl.addEventListener('pointerleave', onPointerLeave, { passive: true });

  const handleContextLost = (e: Event) => {
    e.preventDefault();
    disposed = true;
    stopLoop();
    initialOptions.onContextLost?.();
  };
  canvasEl.addEventListener('webglcontextlost', handleContextLost);

  let disposed = false;
  let paused = false;
  let firstFrameFired = false;
  let rafId = 0;
  let swTimerId = 0;
  let lastTime = performance.now();
  let elapsed = 0;

  function afterDraw(cb: () => void) {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed || paused) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          swTimerId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          swTimerId = window.setTimeout(cb, 80);
        }
      };
      swTimerId = window.setTimeout(poll, 5);
    } else {
      swTimerId = window.setTimeout(cb, 80);
    }
  }

  function stopLoop() {
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (swTimerId) {
      window.clearTimeout(swTimerId);
      swTimerId = 0;
    }
  }

  function tick() {
    if (disposed || paused || document.hidden) return;

    const now = performance.now();
    const dt = Math.min(0.1, (now - lastTime) / 1000);
    lastTime = now;

    if (!reducedMotion) {
      elapsed += dt;
      // Subtle slow rotation <= 0.045 rad/s around Y + damped 2.5-deg pointer tilt
      const idleYaw = Math.sin(elapsed * 0.25) * 0.18 + elapsed * 0.032;
      heroGroup.rotation.y = THREE.MathUtils.damp(
        heroGroup.rotation.y,
        idleYaw + _targetTilt.y,
        4.2,
        dt
      );
      heroGroup.rotation.x = THREE.MathUtils.damp(
        heroGroup.rotation.x,
        _targetTilt.x,
        4.2,
        dt
      );
    } else {
      heroGroup.rotation.set(0, 0.28, 0);
    }

    pointMat.uniforms.uTime.value = elapsed;
    renderer.render(scene, camera);

    if (!firstFrameFired) {
      firstFrameFired = true;
      initialOptions.onFirstFrame?.();
    }

    if (reducedMotion) {
      // Static three-quarter view when prefers-reduced-motion is active
      return;
    }

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      rafId = window.requestAnimationFrame(tick);
    }
  }

  const onVisibilityChange = () => {
    if (document.hidden) {
      stopLoop();
    } else if (!disposed && !paused) {
      lastTime = performance.now();
      tick();
    }
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  // Start initial frame
  tick();

  return {
    updateOptions(next) {
      if (disposed) return;
      const modelChanged =
        (next.modelId !== undefined && next.modelId !== state.modelId) ||
        (next.withLedBase !== undefined && next.withLedBase !== state.withLedBase);
      const cloudChanged =
        modelChanged ||
        next.photoSource !== undefined ||
        (next.depth !== undefined && next.depth !== state.depth) ||
        (next.brightness !== undefined && next.brightness !== state.brightness) ||
        (next.contrast !== undefined && next.contrast !== state.contrast) ||
        (next.zoom !== undefined && next.zoom !== state.zoom) ||
        (next.offsetX !== undefined && next.offsetX !== state.offsetX) ||
        (next.offsetY !== undefined && next.offsetY !== state.offsetY) ||
        (next.showCalibrationLattice !== undefined &&
          next.showCalibrationLattice !== state.showCalibrationLattice);

      state = { ...state, ...next };

      if (modelChanged) {
        rebuildModel();
      }
      if (cloudChanged) {
        rebuildPointCloud();
      }
      syncLightState();
      renderer.render(scene, camera);
    },

    resize() {
      if (disposed) return;
      const w = Math.max(1, canvasEl.clientWidth || 600);
      const h = Math.max(1, canvasEl.clientHeight || 600);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      frameCameraForModel();
      pointMat.uniforms.uPixelRatio.value = renderer.getPixelRatio();
      if (reducedMotion) renderer.render(scene, camera);
    },

    setPaused(nextPaused: boolean) {
      if (disposed || paused === nextPaused) return;
      paused = nextPaused;
      if (paused) {
        stopLoop();
      } else {
        lastTime = performance.now();
        tick();
      }
    },

    dispose() {
      if (disposed) return;
      disposed = true;
      stopLoop();
      canvasEl.removeEventListener('pointermove', onPointerMove);
      canvasEl.removeEventListener('pointerleave', onPointerLeave);
      canvasEl.removeEventListener('webglcontextlost', handleContextLost);
      document.removeEventListener('visibilitychange', onVisibilityChange);

      if (modelRoot) {
        modelRoot.traverse((child) => {
          if (child instanceof THREE.Mesh || child instanceof THREE.LineSegments) {
            child.geometry.dispose();
          }
        });
      }
      if (pointsObj) pointsObj.geometry.dispose();
      shadowPlane.geometry.dispose();
      (shadowPlane.material as THREE.MeshBasicMaterial).dispose();
      shadowTex.dispose();

      crystalMat.dispose();
      arrisMat.dispose();
      goldMat.dispose();
      matteBlackMat.dispose();
      ledDiffuserMat.dispose();
      pointMat.dispose();
      envTex.dispose();
      renderer.dispose();
    },
  };
}
