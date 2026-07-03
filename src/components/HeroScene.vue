<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as THREE from 'three'
import { useSettingsStore } from '@/stores/settings'

/**
 * 首页 WebGL 场景:暖色丝绸波浪(柔和 + 高级,抽象不具象)。
 * - GPU 顶点波场:多向正弦叠加,法线在顶点着色器内有限差分求出,实时光照出丝绸光泽
 * - 鼠标交互:指针划过水面般泛起涟漪(径向衰减波)
 * - 滚动驱动:波幅/翻滚角随四幕变化,配合相机视差,形成运镜
 * - 稀薄暖色粒子雾提供纵深
 * 降级与自愈:reduced-motion / 关闭动态效果 / 低内存 → 不挂载;
 * WebGL 失败或上下文丢失 → 自动回退静态版式。
 */
const settings = useSettingsStore()
const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
const prefersReduced = ref(reducedQuery.matches)
const lowPower =
  typeof (navigator as { deviceMemory?: number }).deviceMemory === 'number' &&
  (navigator as { deviceMemory?: number }).deviceMemory! < 4
const glFailed = ref(false)

const enabled = computed(
  () => settings.dynamicBg && !prefersReduced.value && !lowPower && !glFailed.value,
)

const host = ref<HTMLDivElement | null>(null)

let renderer: THREE.WebGLRenderer | null = null
let scene: THREE.Scene | null = null
let camera: THREE.PerspectiveCamera | null = null
let silk: THREE.Mesh | null = null
let silkUniforms: Record<string, THREE.IUniform> | null = null
let mist: THREE.Points | null = null
let mistUniforms: Record<string, THREE.IUniform> | null = null
let clock: THREE.Clock | null = null
let rafId = 0
const disposables: Array<{ dispose(): void }> = []

const pointerTarget = new THREE.Vector2(0, 0.1)
const pointerCur = new THREE.Vector2(0, 0.1)
let scrollTarget = 0
let scrollCur = 0

/** 四幕编排:波幅 / 翻滚角 / 相机高度 */
const ACT_KEYS = [
  { amp: 1.0, roll: 0.0, camY: 0.75 },
  { amp: 0.4, roll: 0.05, camY: 1.15 },
  { amp: 0.8, roll: -0.04, camY: 0.6 },
  { amp: 0.3, roll: 0.08, camY: 1.4 },
]

const SILK_VERT = /* glsl */ `
uniform float uTime;
uniform float uAmp;
uniform vec2 uPointer;
varying vec3 vPos;
varying vec3 vNormal;
varying float vFog;

float waveField(vec2 p, float t) {
  float w = 0.0;
  w += sin(p.x * 0.85 + t * 0.7) * 0.5;
  w += sin(p.y * 1.25 - t * 0.55) * 0.34;
  w += sin((p.x + p.y) * 0.65 + t * 1.0) * 0.3;
  w += sin(p.x * 1.9 - p.y * 1.1 + t * 1.35) * 0.14;
  // 指针涟漪:以光标为圆心的径向波,随距离衰减
  float d = length(p - uPointer);
  w += sin(d * 2.4 - t * 2.6) * exp(-d * 0.5) * 0.85;
  return w * uAmp;
}

void main() {
  vec3 pos = position;
  float t = uTime;
  float h = waveField(pos.xy, t);
  // 有限差分求法线,供丝绸光泽计算
  float e = 0.14;
  float hx = waveField(pos.xy + vec2(e, 0.0), t);
  float hy = waveField(pos.xy + vec2(0.0, e), t);
  pos.z = h;
  vNormal = normalize(vec3(-(hx - h) / e, -(hy - h) / e, 1.0));
  vPos = pos;
  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  vFog = clamp((-mv.z - 5.0) / 13.0, 0.0, 1.0);
  gl_Position = projectionMatrix * mv;
}
`

const SILK_FRAG = /* glsl */ `
precision highp float;
uniform vec3 uLightDir;
varying vec3 vPos;
varying vec3 vNormal;
varying float vFog;

void main() {
  vec3 n = normalize(vNormal);
  vec3 l = normalize(uLightDir);
  float diff = clamp(dot(n, l), 0.0, 1.0);

  // 暖色渐变:波谷焦糖 → 波峰奶油
  vec3 cream = vec3(0.985, 0.96, 0.92);
  vec3 honey = vec3(0.93, 0.77, 0.53);
  vec3 caramel = vec3(0.72, 0.49, 0.28);
  vec3 base = mix(honey, cream, smoothstep(-0.6, 1.1, vPos.z));
  base = mix(base, caramel, smoothstep(0.35, 1.3, -vPos.z));

  vec3 col = base * (0.74 + diff * 0.34);

  // 丝绸高光:锐利的各向异性感条纹
  vec3 h = normalize(l + vec3(0.0, 0.0, 1.0));
  float spec = pow(clamp(dot(n, h), 0.0, 1.0), 64.0) * 0.5;
  col += spec * vec3(1.0, 0.96, 0.88);

  // 远处融入奶油底色
  col = mix(col, vec3(0.98, 0.965, 0.937), vFog);
  gl_FragColor = vec4(col, 1.0);
}
`

const MIST_VERT = /* glsl */ `
uniform float uTime;
uniform float uPixelRatio;
attribute float aRand;
varying float vFade;
void main() {
  vec3 p = position;
  float t = uTime * 0.1 + aRand * 6.2831;
  p.x += 0.5 * sin(t + p.y * 0.6);
  p.y += 0.5 * sin(t * 0.8 + p.z * 0.5);
  p.z += 0.5 * cos(t * 0.7 + p.x * 0.5);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = min((0.9 + aRand * 1.6) * uPixelRatio * (240.0 / -mv.z), 12.0 * uPixelRatio);
  vFade = clamp((-mv.z - 3.5) / 14.0, 0.0, 1.0);
}
`

const MIST_FRAG = /* glsl */ `
precision highp float;
varying float vFade;
void main() {
  float r = length(gl_PointCoord - 0.5);
  float alpha = smoothstep(0.5, 0.18, r);
  vec3 col = mix(vec3(0.72, 0.6, 0.46), vec3(0.98, 0.965, 0.937), vFade);
  gl_FragColor = vec4(col, alpha * (0.3 - vFade * 0.2));
}
`

function track<T extends { dispose(): void }>(x: T): T {
  disposables.push(x)
  return x
}

function buildSilk(): THREE.Mesh {
  const geo = track(new THREE.PlaneGeometry(18, 10, 220, 130))
  silkUniforms = {
    uTime: { value: 0 },
    uAmp: { value: 1 },
    uPointer: { value: new THREE.Vector2(0, 0) },
    uLightDir: { value: new THREE.Vector3(0.5, 0.7, 0.8) },
  }
  const mat = track(
    new THREE.ShaderMaterial({
      uniforms: silkUniforms,
      vertexShader: SILK_VERT,
      fragmentShader: SILK_FRAG,
    }),
  )
  const mesh = new THREE.Mesh(geo, mat)
  mesh.rotation.x = -1.02
  mesh.position.set(0, -0.7, 0)
  return mesh
}

function buildMist(): THREE.Points {
  const COUNT = 7000
  const positions = new Float32Array(COUNT * 3)
  const rands = new Float32Array(COUNT)
  for (let i = 0; i < COUNT; i++) {
    const radius = 3.2 + Math.pow(Math.random(), 0.7) * 5.2
    const theta = Math.random() * Math.PI * 2
    const phi = Math.acos(2 * Math.random() - 1)
    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta)
    positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta) * 0.7
    positions[i * 3 + 2] = radius * Math.cos(phi)
    rands[i] = Math.random()
  }
  const geo = track(new THREE.BufferGeometry())
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geo.setAttribute('aRand', new THREE.BufferAttribute(rands, 1))
  mistUniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio, 1.75) },
  }
  const mat = track(
    new THREE.ShaderMaterial({
      uniforms: mistUniforms,
      vertexShader: MIST_VERT,
      fragmentShader: MIST_FRAG,
      transparent: true,
      depthWrite: false,
    }),
  )
  return new THREE.Points(geo, mat)
}

function onPointerMove(e: PointerEvent): void {
  pointerTarget.set(
    (e.clientX / window.innerWidth) * 2 - 1,
    -(e.clientY / window.innerHeight) * 2 + 1,
  )
}

function onScroll(): void {
  const max = document.documentElement.scrollHeight - window.innerHeight
  scrollTarget = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
}

function onResize(): void {
  if (!renderer || !camera) return
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75))
  if (mistUniforms) mistUniforms.uPixelRatio.value = Math.min(window.devicePixelRatio, 1.75)
}

function sampleActs(t: number): { amp: number; roll: number; camY: number } {
  const segs = ACT_KEYS.length - 1
  const clamped = Math.min(0.9999, Math.max(0, t))
  const seg = Math.floor(clamped * segs)
  const lt = clamped * segs - seg
  const s = lt * lt * (3 - 2 * lt)
  const a = ACT_KEYS[seg]
  const b = ACT_KEYS[seg + 1]
  return {
    amp: a.amp + (b.amp - a.amp) * s,
    roll: a.roll + (b.roll - a.roll) * s,
    camY: a.camY + (b.camY - a.camY) * s,
  }
}

function tick(): void {
  if (!renderer || !scene || !camera || !clock) return
  const t = clock.getElapsedTime()

  scrollCur += (scrollTarget - scrollCur) * 0.06
  pointerCur.lerp(pointerTarget, 0.07)

  const { amp, roll, camY } = sampleActs(scrollCur)

  if (silkUniforms) {
    silkUniforms.uTime.value = t
    silkUniforms.uAmp.value = amp
    // 指针 NDC → 丝绸平面局部坐标(近似映射,涟漪为装饰性交互)
    silkUniforms.uPointer.value.set(pointerCur.x * 7.5, -pointerCur.y * 4.5 - 1.2)
    // 光源缓慢环绕,丝绸高光随之流动
    silkUniforms.uLightDir.value.set(
      Math.cos(t * 0.15) * 0.6 + pointerCur.x * 0.4,
      0.7,
      0.8 + Math.sin(t * 0.15) * 0.2,
    )
  }
  if (silk) silk.rotation.z = roll

  camera.position.set(pointerCur.x * 0.45, camY + pointerCur.y * 0.25, 6.6)
  camera.lookAt(0, -0.15, 0)

  if (mistUniforms) mistUniforms.uTime.value = t
  if (mist) mist.position.y = 0.6 - scrollCur * 1.4

  renderer.render(scene, camera)
  rafId = requestAnimationFrame(tick)
}

function onContextLost(e: Event): void {
  e.preventDefault()
  glFailed.value = true
}

function init(): void {
  if (renderer || !host.value) return
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    })
    renderer.setClearColor(0xfaf6ef, 1)
    renderer.setSize(window.innerWidth, window.innerHeight)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75))
    renderer.domElement.addEventListener('webglcontextlost', onContextLost)
    host.value.appendChild(renderer.domElement)

    scene = new THREE.Scene()

    camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 60)
    camera.position.set(0, 0.75, 6.6)

    silk = buildSilk()
    scene.add(silk)

    mist = buildMist()
    scene.add(mist)

    clock = new THREE.Clock()
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    onScroll()
    rafId = requestAnimationFrame(tick)
  } catch {
    glFailed.value = true
    dispose()
  }
}

function dispose(): void {
  cancelAnimationFrame(rafId)
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onResize)
  disposables.forEach((d) => d.dispose())
  disposables.length = 0
  if (renderer) {
    renderer.domElement.removeEventListener('webglcontextlost', onContextLost)
    renderer.dispose()
    renderer.domElement.remove()
  }
  renderer = null
  scene = null
  camera = null
  silk = null
  silkUniforms = null
  mist = null
  mistUniforms = null
  clock = null
}

function onReducedChange(e: MediaQueryListEvent): void {
  prefersReduced.value = e.matches
}

watch(enabled, (on) => {
  if (on) init()
  else dispose()
})

onMounted(() => {
  reducedQuery.addEventListener('change', onReducedChange)
  if (enabled.value) init()
})

onBeforeUnmount(() => {
  reducedQuery.removeEventListener('change', onReducedChange)
  dispose()
})
</script>

<template>
  <div ref="host" class="scene" :class="{ static: !enabled }" aria-hidden="true"></div>
</template>

<style scoped>
.scene {
  position: fixed;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  background: var(--cream);
}

/* 中上部轻雾:文字区始终可读 */
.scene::after {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: radial-gradient(60% 46% at 50% 40%, rgba(250, 246, 239, 0.42), transparent 74%);
}

.scene.static {
  background:
    radial-gradient(56% 46% at 50% 36%, rgba(193, 121, 63, 0.12), transparent 70%),
    var(--cream);
}

.scene :deep(canvas) {
  display: block;
}
</style>
