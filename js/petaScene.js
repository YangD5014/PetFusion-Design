/* PETA 3D 场景 —— 从 11月份 UI 设计/peta-twin_dog.html 抽出的程序化草地场景
 * 天穹 shader + 缓坡地面 + InstancedMesh 短草/花团 + GPU 飘瓣 + 拉布拉多 Idle 动画。
 * 用法：给容器加 [data-peta-scene]（data-quality="hero|screen"，data-controls="true"）。
 */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";

const MODEL_URL = "https://cdn.jsdelivr.net/gh/YangD5014/PetFusion-Design@main/assets/Labrador_Toon_flat_no_outline_draco.glb";
const DRACO_PATH = "https://cdn.jsdelivr.net/gh/YangD5014/PetFusion-Design@main/assets/draco/";

const QUALITY = {
  // 首页/健康页的小卡片：控制实例数量，保持轻量
  hero: { grass: 6000, farGrass: 600, clusters: 30, scatter: 140, airPetals: 280, nearPetals: 26, groundPetals: 150 },
  // 回看页的大屏：接近原场景的密度
  screen: { grass: 24000, farGrass: 2600, clusters: 180, scatter: 660, airPetals: 1300, nearPetals: 70, groundPetals: 520 },
};

export function createPetaScene(mount, options = {}) {
  if (!mount || mount.dataset.petaReady === "1") return null;
  mount.dataset.petaReady = "1";

  const q = QUALITY[options.quality] || QUALITY.hero;
  const CFG = {
    grass: q.grass,
    farGrass: q.farGrass,
    clusters: q.clusters,
    scatter: q.scatter,
    airPetals: q.airPetals,
    nearPetals: q.nearPetals,
    groundPetals: q.groundPetals,
  };

  /* ---------- 数学 / 随机工具 ---------- */
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => t * t * (3 - 2 * t);
  const ss = (a, b, x) => smooth(clamp((x - a) / (b - a), 0, 1));
  const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  function makeRng(seed) {
    return function () {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rand = makeRng(20261116);
  const U = (a, b) => a + (b - a) * rand();
  const G = () => {
    let u = 0, v = 0;
    while (u === 0) u = rand();
    while (v === 0) v = rand();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v);
  };
  const hexVec = (h) => [
    parseInt(h.slice(1, 3), 16) / 255,
    parseInt(h.slice(3, 5), 16) / 255,
    parseInt(h.slice(5, 7), 16) / 255,
  ];

  /* ---------- 渲染器 / 场景 / 相机 ---------- */
  const width = Math.max(1, Math.round(mount.clientWidth || 300));
  const height = Math.max(1, Math.round(mount.clientHeight || 300));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#b9d8f0");
  scene.fog = new THREE.Fog(new THREE.Color("#b9d8f0"), 18, 120);

  const camera = new THREE.PerspectiveCamera(34, width / height, 0.05, 3000);
  camera.position.set(0.4907, 0.1966, -1.4125);
  const LOOK = new THREE.Vector3(-0.1253, 0.1978, 0.023);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  mount.appendChild(renderer.domElement);

  let petalMat = null;

  let controls = null;
  if (options.controls) {
    controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(LOOK);
    controls.enableDamping = true;
    controls.dampingFactor = 0.15;
    controls.autoRotate = false;
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.minDistance = 0.6;
    controls.maxDistance = 24;
    controls.minPolarAngle = 0.15;
    controls.maxPolarAngle = Math.PI / 2 + 0.12;
    controls.update();
  } else {
    camera.lookAt(LOOK);
  }

  /* ---------- 光照 ---------- */
  const hemi = new THREE.HemisphereLight(0xcfe4ff, 0x3b6b22, 1.7);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff4dc, 2.2);
  sun.position.set(-28, 45, -18);
  scene.add(sun);
  const moonLight = new THREE.DirectionalLight(0x9fb8ff, 0);
  scene.add(moonLight);
  const petFill = new THREE.DirectionalLight(0xffffff, 0.85);
  petFill.position.set(-3, 4, -6);
  petFill.target.position.set(0, 0, 0);
  scene.add(petFill, petFill.target);

  const TINT = [];
  const tintMat = (mat) => {
    TINT.push({ mat, base: mat.color.clone() });
    return mat;
  };
  const setSRGB = (color, rgb) => color.setRGB(rgb[0], rgb[1], rgb[2], THREE.SRGBColorSpace);

  const meadow = new THREE.Group();
  meadow.name = "MEADOW";
  scene.add(meadow);

  /* ---------- 天穹 ---------- */
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(0, 0.2, 0.98) },
      uMoonDir: { value: new THREE.Vector3(0, -0.2, 0.98) },
      uZenith: { value: new THREE.Vector3(0.16, 0.44, 0.82) },
      uHorizon: { value: new THREE.Vector3(0.64, 0.82, 0.95) },
      uSunColor: { value: new THREE.Vector3(1.0, 0.98, 0.88) },
      uGlowColor: { value: new THREE.Vector3(1.0, 0.92, 0.68) },
      uCloudCol: { value: new THREE.Vector3(1.0, 1.0, 1.0) },
      uDay: { value: 1 },
      uTwilight: { value: 0 },
      uNight: { value: 0 },
      uSunUp: { value: 1 },
      uMoonUp: { value: 0 },
    },
    vertexShader: `
      varying vec3 vDir;
      void main(){
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform float uTime, uDay, uTwilight, uNight, uSunUp, uMoonUp;
      uniform vec3 uSunDir, uMoonDir, uZenith, uHorizon;
      uniform vec3 uSunColor, uGlowColor, uCloudCol;
      varying vec3 vDir;
      float hash(vec3 p){
        p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }
      float vn(vec3 x){
        vec3 i = floor(x), f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hash(i), hash(i+vec3(1,0,0)), f.x),
                       mix(hash(i+vec3(0,1,0)), hash(i+vec3(1,1,0)), f.x), f.y),
                   mix(mix(hash(i+vec3(0,0,1)), hash(i+vec3(1,0,1)), f.x),
                       mix(hash(i+vec3(0,1,1)), hash(i+vec3(1,1,1)), f.x), f.y), f.z);
      }
      float fbm(vec3 p){
        float s = 0.0, a = 0.5;
        for(int k = 0; k < 5; k++){ s += a * vn(p); p *= 2.03; a *= 0.5; }
        return s;
      }
      void main(){
        vec3 d = normalize(vDir);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 sky = mix(uHorizon, uZenith, pow(h, 0.55));
        sky = mix(sky, uZenith * 0.72, smoothstep(0.55, 1.0, h));

        vec3 cp = d * 3.6 + vec3(uTime * 0.004, 0.0, 0.0);
        float n = fbm(cp);
        float m = fbm(d * 1.15 + vec3(4.2, 1.7, 0.0));
        float cloud = smoothstep(0.42, 0.53, n)
                    * smoothstep(0.26, 0.46, m)
                    * smoothstep(0.01, 0.10, d.y);
        vec3 cc = mix(uCloudCol * vec3(0.55,0.66,0.82), uCloudCol, smoothstep(0.42, 0.68, n));
        cloud *= 1.0 - 0.45 * uNight;
        sky = mix(sky, cc, cloud);

        vec3 sg = d * 260.0;
        vec3 sid = floor(sg), sf = fract(sg) - 0.5;
        float star = smoothstep(0.9974, 1.0, hash(sid))
                   * (1.0 - smoothstep(0.02, 0.34, length(sf)));
        star *= uNight * (1.0 - cloud) * smoothstep(0.02, 0.16, d.y)
              * (0.72 + 0.28 * sin(uTime * 1.7 + hash(sid + 7.0) * 30.0));
        sky += vec3(0.85, 0.90, 1.0) * star * 0.90;

        float sa = acos(clamp(dot(d, normalize(uSunDir)), -1.0, 1.0));
        float core = exp(-sa * sa / (2.0 * 0.052 * 0.052));
        float halo = exp(-sa * sa / (2.0 * 0.175 * 0.175));
        sky += uGlowColor * (core * 0.16 + halo * 0.46 * uTwilight)
               * uSunUp * (1.0 - cloud * 0.55);
        float disc = 1.0 - smoothstep(0.0135, 0.0205, sa);
        sky = mix(sky, uSunColor * 1.08, disc * uSunUp * (1.0 - cloud * 0.35));

        vec3 md = normalize(uMoonDir);
        vec3 tx = normalize(cross(vec3(0.0, 1.0, 0.0), md) + vec3(1e-5));
        vec3 ty = cross(md, tx);
        vec2 q2 = vec2(dot(d, tx), dot(d, ty));
        float mr = length(q2);
        sky += vec3(0.34, 0.46, 0.80) * exp(-mr * mr / (2.0 * 0.075 * 0.075))
               * 0.30 * uMoonUp;
        float moonDisc = 1.0 - smoothstep(0.0110, 0.0150, mr);
        float shadowDisc = 1.0 - smoothstep(0.0105, 0.0145,
                                            length(q2 - vec2(0.0062, 0.0010)));
        float moonLight = moonDisc * (1.0 - 0.88 * shadowDisc);
        sky = mix(sky, vec3(0.96, 0.97, 1.0), moonLight * uMoonUp * 0.95);

        gl_FragColor = vec4(clamp(sky, 0.0, 1.0), 1.0);
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 64, 32), skyMat);
  sky.renderOrder = -1;
  sky.frustumCulled = false;
  meadow.add(sky);

  /* ---------- 缓坡地面 ---------- */
  function groundY(x, z) {
    return 0.06 * Math.sin(x * 0.11) * Math.cos(z * 0.09)
         + 0.02 * Math.sin(x * 0.31 + z * 0.23);
  }

  function buildGround() {
    const g = new THREE.PlaneGeometry(1000, 1000, 150, 150);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    const cols = new Float32Array(p.count * 3);
    const cA = new THREE.Color("#20500f"), cB = new THREE.Color("#4a9022");
    const cC = new THREE.Color("#84bd3c"), cD = new THREE.Color("#b0dc62");
    const tmp = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      p.setY(i, groundY(x, z));
      const n1 = 0.5 + 0.5 * Math.sin(x * 0.32) * Math.cos(z * 0.28);
      const n2 = 0.5 + 0.5 * Math.sin(x * 1.7 + z * 1.1) * Math.cos(z * 2.3 - x * 0.9);
      const t = clamp(0.62 * n1 + 0.38 * n2, 0, 1);
      if (t < 0.5) tmp.copy(cA).lerp(cB, t * 2);
      else tmp.copy(cB).lerp(cC, (t - 0.5) * 2);
      if (n2 > 0.86) tmp.lerp(cD, (n2 - 0.86) * 3.5);
      cols[i * 3] = tmp.r;
      cols[i * 3 + 1] = tmp.g;
      cols[i * 3 + 2] = tmp.b;
    }
    g.setAttribute("color", new THREE.BufferAttribute(cols, 3));
    p.needsUpdate = true;
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(
      g,
      tintMat(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }))
    );
    mesh.frustumCulled = false;
    meadow.add(mesh);
    return mesh;
  }

  /* ---------- 短草 ---------- */
  function buildGrass() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute([
      -0.5, 0, 0, 0.5, 0, 0, 0, 1, -0.1,
    ], 3));
    const root = new THREE.Color("#2a6b14"), tip = new THREE.Color("#a4d64a");
    geo.setAttribute("color", new THREE.Float32BufferAttribute([
      root.r, root.g, root.b, root.r, root.g, root.b, tip.r, tip.g, tip.b,
    ], 3));
    geo.setIndex([0, 1, 2]);
    geo.computeVertexNormals();

    const total = CFG.grass + CFG.farGrass;
    const inst = new THREE.InstancedMesh(
      geo,
      tintMat(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })),
      total
    );
    inst.frustumCulled = false;
    const d = new THREE.Object3D(), col = new THREE.Color();
    for (let i = 0; i < total; i++) {
      let x, z, s;
      if (i < CFG.grass) {
        z = -16 + 36 * Math.pow(rand(), 1.4);
        const hw = 11 + 0.52 * (z + 16);
        x = U(-hw, hw);
        s = U(0.85, 1.12);
      } else {
        z = U(20, 65);
        const hw = 28 + 0.6 * (z - 20);
        x = U(-hw, hw);
        s = U(0.7, 0.95);
      }
      const h = U(0.048, 0.115) * s, w = U(0.008, 0.014) * s;
      d.position.set(x, groundY(x, z), z);
      d.rotation.set(U(-0.28, 0.28), U(0, TAU), U(-0.28, 0.28));
      d.scale.set(w, h, 1);
      d.updateMatrix();
      inst.setMatrixAt(i, d.matrix);
      const t = U(0.7, 1.28);
      inst.setColorAt(i, col.setRGB(t, t, t));
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.instanceColor.needsUpdate = true;
    meadow.add(inst);
    return total;
  }

  /* ---------- 花团 ---------- */
  const FLOWER_HEX = ["#fbf8ec", "#ffd23a", "#ff8faf", "#b583ee", "#ff8f4a", "#9db6ff"];
  const FLOWER_W = [0.24, 0.22, 0.18, 0.16, 0.12, 0.08];
  const FLOWER_COL = FLOWER_HEX.map((h) => new THREE.Color(h));
  const PETAL_HEX = ["#f0ece0", "#f4a8b8", "#f8d472", "#c9a8ec", "#f7b078", "#b8c8f5"];
  const PETAL_COL = PETAL_HEX.map((h) => new THREE.Color(h));
  const PETAL_SRGB = PETAL_HEX.map(hexVec);
  const CENTERS = [];
  const FEATURE = [
    [0.0, 3.5, 1.35, 330], [-4.0, 0.5, 1.1, 230], [4.5, 6.0, 1.2, 260],
    [-8.0, 8.0, 1.0, 190], [8.0, 1.5, 1.05, 220], [-1.0, 10.0, 1.3, 250],
    [2.0, -3.0, 1.0, 200],
  ];
  function weightedIdx() {
    let r = rand(), s = 0;
    for (let i = 0; i < FLOWER_W.length; i++) {
      s += FLOWER_W[i];
      if (r <= s) return i;
    }
    return 0;
  }

  const FLOWER_H = 0.095;
  function flowerGeometries() {
    const pp = [], pi = [], R = 0.03;
    for (let k = 0; k < 5; k++) {
      const a = TAU * k / 5;
      const ux = Math.cos(a), uz = Math.sin(a), vx = -uz, vz = ux;
      const w = R * 0.72, b = pp.length / 3;
      pp.push(ux * 0.004, 0, uz * 0.004);
      pp.push(ux * R - vx * w, 0.007, uz * R - vz * w);
      pp.push(ux * R + vx * w, 0.007, uz * R + vz * w);
      pi.push(b, b + 1, b + 2);
    }
    const petal = new THREE.BufferGeometry();
    petal.setAttribute("position", new THREE.Float32BufferAttribute(pp, 3));
    petal.setIndex(pi);
    petal.computeVertexNormals();

    const cp = [], ci = [], cr = 0.0085;
    for (let k = 0; k < 6; k++) {
      const a0 = TAU * k / 6, a1 = TAU * (k + 1) / 6, b = cp.length / 3;
      cp.push(0, 0.002, 0);
      cp.push(Math.cos(a0) * cr, 0.002, Math.sin(a0) * cr);
      cp.push(Math.cos(a1) * cr, 0.002, Math.sin(a1) * cr);
      ci.push(b, b + 1, b + 2);
    }
    const core = new THREE.BufferGeometry();
    core.setAttribute("position", new THREE.Float32BufferAttribute(cp, 3));
    core.setIndex(ci);
    core.computeVertexNormals();

    const sp = [], si = [], H = FLOWER_H;
    for (const rot of [0, Math.PI / 2]) {
      const dx = Math.cos(rot) * 0.0032, dz = Math.sin(rot) * 0.0032, b = sp.length / 3;
      sp.push(-dx, -H, -dz, dx, -H, dz, dx, 0, dz, -dx, 0, -dz);
      si.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    for (const [ly, side] of [[-H * 0.65, 1], [-H * 0.45, -1]]) {
      const a = side * 1.15, L = 0.028, b = sp.length / 3;
      sp.push(0, ly, 0,
        Math.cos(a) * L, ly + 0.006, Math.sin(a) * L,
        Math.cos(a + 0.7) * L * 0.6, ly + 0.014, Math.sin(a + 0.7) * L * 0.6);
      si.push(b, b + 1, b + 2);
    }
    const stem = new THREE.BufferGeometry();
    stem.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
    stem.setIndex(si);
    stem.computeVertexNormals();
    return { petal, core, stem };
  }

  function buildFlowers() {
    const blooms = [];
    function addBloom(cx, cz, radius, count) {
      CENTERS.push([cx, cz, radius]);
      const dominant = Math.floor(rand() * FLOWER_HEX.length);
      for (let i = 0; i < count; i++) {
        blooms.push({
          x: cx + G() * radius * 0.42,
          z: cz + G() * radius * 0.42,
          s: U(0.8, 1.15),
          c: rand() < 0.72 ? dominant : weightedIdx(),
        });
      }
    }
    for (const v of FEATURE) addBloom(v[0], v[1], v[2], v[3]);
    for (let i = 0; i < CFG.clusters; i++) {
      addBloom(U(-19, 19), -12 + 30 * Math.pow(rand(), 1.45),
        U(0.25, 0.8), Math.floor(U(18, 32)));
    }
    for (let i = 0; i < CFG.scatter; i++) {
      blooms.push({ x: U(-20, 20), z: -14 + 40 * Math.pow(rand(), 1.3), s: 1, c: weightedIdx() });
    }

    const g = flowerGeometries();
    const layers = [
      new THREE.InstancedMesh(g.petal,
        tintMat(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide })), blooms.length),
      new THREE.InstancedMesh(g.core,
        tintMat(new THREE.MeshLambertMaterial({ color: "#ffc93c", side: THREE.DoubleSide })), blooms.length),
      new THREE.InstancedMesh(g.stem,
        tintMat(new THREE.MeshLambertMaterial({ color: "#3f7d24", side: THREE.DoubleSide })), blooms.length),
    ];
    const d = new THREE.Object3D();
    const AX_X = new THREE.Vector3(1, 0, 0), AX_Y = new THREE.Vector3(0, 1, 0);
    const qYaw = new THREE.Quaternion(), qTilt = new THREE.Quaternion();
    for (let i = 0; i < blooms.length; i++) {
      const b = blooms[i];
      d.position.set(b.x, groundY(b.x, b.z) + FLOWER_H * b.s, b.z);
      d.scale.setScalar(b.s);
      qYaw.setFromAxisAngle(AX_Y, U(0, TAU));
      qTilt.setFromAxisAngle(AX_X, U(-0.8, -0.42));
      d.quaternion.copy(qYaw);
      d.updateMatrix();
      layers[2].setMatrixAt(i, d.matrix);
      d.quaternion.copy(qTilt).multiply(qYaw);
      d.updateMatrix();
      layers[0].setMatrixAt(i, d.matrix);
      layers[1].setMatrixAt(i, d.matrix);
      layers[0].setColorAt(i, FLOWER_COL[b.c]);
    }
    for (const L of layers) {
      L.instanceMatrix.needsUpdate = true;
      L.frustumCulled = false;
      meadow.add(L);
    }
    layers[0].instanceColor.needsUpdate = true;
    return blooms.length;
  }

  /* ---------- 落瓣 ---------- */
  function flatPetalGeometry() {
    const outline = [
      [0, -1], [-0.42, -0.56], [-0.64, -0.1], [-0.46, 0.72],
      [0, 0.94], [0.46, 0.72], [0.64, -0.1], [0.42, -0.56],
    ];
    const p = [0, 0, 0], idx = [];
    for (const [u, v] of outline) {
      p.push(u * 0.66, 0.04 * (1 - Math.abs(u)), (v + 1) * 0.5 - 0.5);
    }
    for (let k = 0; k < 8; k++) idx.push(0, 1 + k, 1 + ((k + 1) % 8));
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }

  function buildGroundPetals() {
    const inst = new THREE.InstancedMesh(
      flatPetalGeometry(),
      tintMat(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide })),
      CFG.groundPetals
    );
    inst.frustumCulled = false;
    const d = new THREE.Object3D();
    for (let i = 0; i < CFG.groundPetals; i++) {
      let x, z;
      if (rand() < 0.7 && CENTERS.length) {
        const c = CENTERS[Math.floor(rand() * CENTERS.length)];
        x = c[0] + G() * 1.4;
        z = c[1] + G() * 1.6;
      } else {
        x = U(-18, 18);
        z = U(-12, 22);
      }
      const size = U(0.014, 0.028);
      d.position.set(x, groundY(x, z) + 0.006, z);
      d.rotation.set(U(-0.18, 0.18), U(0, TAU), U(-0.18, 0.18));
      d.scale.setScalar(size);
      d.updateMatrix();
      inst.setMatrixAt(i, d.matrix);
      inst.setColorAt(i, PETAL_COL[Math.floor(rand() * PETAL_COL.length)]);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.instanceColor.needsUpdate = true;
    meadow.add(inst);
    return CFG.groundPetals;
  }

  /* ---------- 空中飘瓣 ---------- */
  const petalPointsMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: renderer.getPixelRatio() },
      uFogColor: { value: new THREE.Vector3(0.72, 0.85, 0.94) },
      uTint: { value: new THREE.Vector3(1, 1, 1) },
    },
    vertexShader: `
      uniform float uTime, uPixelRatio;
      attribute vec3 aColor;
      attribute float aPhase, aSpeed, aSize, aSpin;
      varying vec3 vColor;
      varying float vSpin, vFog;
      void main(){
        vec3 p = position;
        p.y = 0.18 + mod(p.y - 0.18 - (uTime * aSpeed + aPhase), 5.0);
        p.x += sin(uTime * 0.75 + aPhase * 4.0) * 0.30;
        p.z += cos(uTime * 0.55 + aPhase * 3.0) * 0.22;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float depth = -mv.z;
        gl_PointSize = clamp(aSize * 1200.0 * uPixelRatio / max(depth, 0.5),
                             1.0, 70.0 * uPixelRatio);
        gl_Position = projectionMatrix * mv;
        vColor = aColor; vSpin = aSpin;
        vFog = smoothstep(18.0, 120.0, depth);
      }`,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uFogColor, uTint;
      varying vec3 vColor;
      varying float vSpin, vFog;
      void main(){
        vec2 uv = gl_PointCoord * 2.0 - 1.0;
        float a = vSpin + uTime * 0.30;
        float ca = cos(a), sa = sin(a);
        uv = mat2(ca, -sa, sa, ca) * uv;
        float w = mix(0.20, 1.0, smoothstep(-1.0, 0.20, uv.y));
        float r = length(vec2(uv.x / (0.88 * w), uv.y * 0.92));
        if (r > 1.0) discard;
        float shade = 0.84 + 0.16 * smoothstep(-1.0, 1.0, uv.y);
        vec3 c = vColor * shade * uTint;
        c = mix(c, uFogColor, vFog);
        float alpha = 1.0 - smoothstep(0.84, 1.0, r);
        gl_FragColor = vec4(c, alpha);
      }`,
  });
  petalMat = petalPointsMat;

  function buildAirPetals() {
    const N = CFG.airPetals + CFG.nearPetals;
    const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
    const ph = new Float32Array(N), sp = new Float32Array(N);
    const sz = new Float32Array(N), rot = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      let x, z, y, size;
      const near = i >= CFG.airPetals;
      if (!near) {
        if (rand() < 0.4 && CENTERS.length) {
          const c = CENTERS[Math.floor(rand() * CENTERS.length)];
          x = c[0] + G() * 2.2;
          z = c[1] + G() * 2.8;
        } else {
          x = U(-13, 13);
          z = U(-7, 19);
        }
        y = groundY(x, z) + U(0.25, 4.6);
        size = U(0.02, 0.04) * (Math.hypot(x, z + 9) < 14 ? 1 : 0.72);
      } else {
        x = U(-6, 6);
        z = U(-4, 8);
        y = groundY(x, z) + U(0.5, 3.0);
        size = U(0.022, 0.032);
      }
      if (Math.hypot(x, z + 9, y - 1.35) < 4) size *= 0.45;
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
      const cv = PETAL_SRGB[Math.floor(rand() * PETAL_SRGB.length)];
      col[i * 3] = cv[0];
      col[i * 3 + 1] = cv[1];
      col[i * 3 + 2] = cv[2];
      ph[i] = U(0, 5);
      sp[i] = U(0.18, 0.62);
      sz[i] = size;
      rot[i] = U(0, TAU);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
    g.setAttribute("aPhase", new THREE.BufferAttribute(ph, 1));
    g.setAttribute("aSpeed", new THREE.BufferAttribute(sp, 1));
    g.setAttribute("aSize", new THREE.BufferAttribute(sz, 1));
    g.setAttribute("aSpin", new THREE.BufferAttribute(rot, 1));
    const pts = new THREE.Points(g, petalPointsMat);
    pts.frustumCulled = false;
    meadow.add(pts);
    return N;
  }

  buildGround();
  buildGrass();
  buildFlowers();
  buildGroundPetals();
  buildAirPetals();

  /* ---------- 昼夜（固定白天 10:30） ---------- */
  const TIME = { hour: options.hour ?? 10.5 };
  const PAL = {
    dayZen: [0.16, 0.44, 0.82], twZen: [0.34, 0.34, 0.62], nightZen: [0.025, 0.045, 0.13],
    dayHor: [0.64, 0.82, 0.95], twHor: [0.98, 0.58, 0.34], nightHor: [0.11, 0.16, 0.29],
    dayCloud: [1.0, 1.0, 1.0], twCloud: [1.0, 0.78, 0.6], nightCloud: [0.26, 0.31, 0.46],
  };
  const sunDir = new THREE.Vector3(), moonDir = new THREE.Vector3();
  const _tint = new THREE.Color();
  function arcDir(theta, out) {
    return out.set(-0.34 * Math.cos(theta), 0.165 * Math.sin(theta), 0.8).normalize();
  }

  function setTime(hour) {
    TIME.hour = ((hour % 24) + 24) % 24;
    const theta = Math.PI * (TIME.hour - 6) / 12;
    arcDir(theta, sunDir);
    arcDir(theta + Math.PI, moonDir);
    const sunAlt = Math.asin(clamp(sunDir.y, -1, 1)) * 180 / Math.PI;
    const moonAlt = Math.asin(clamp(moonDir.y, -1, 1)) * 180 / Math.PI;
    const day = ss(-4, 9, sunAlt);
    const tw = ss(-7, 0, sunAlt) * (1 - ss(2, 8, sunAlt));
    const night = 1 - ss(-6, 3, sunAlt);
    const sunUp = ss(-1.2, 0.8, sunAlt), moonUp = ss(-1.2, 0.8, moonAlt);
    const dawn = TIME.hour < 12 ? 1 : 0;

    const twH = mix3(PAL.twHor, [0.94, 0.62, 0.56], dawn * 0.7);
    const twZ = mix3(PAL.twZen, [0.36, 0.32, 0.58], dawn * 0.5);
    const zen = mix3(mix3(PAL.nightZen, PAL.dayZen, day), twZ, tw);
    const hor = mix3(mix3(PAL.nightHor, PAL.dayHor, day), twH, tw);
    const cloud = mix3(mix3(PAL.nightCloud, PAL.dayCloud, day), PAL.twCloud, tw);
    const su = skyMat.uniforms;
    su.uZenith.value.set(zen[0], zen[1], zen[2]);
    su.uHorizon.value.set(hor[0], hor[1], hor[2]);
    su.uCloudCol.value.set(cloud[0], cloud[1], cloud[2]);
    su.uSunDir.value.copy(sunDir);
    su.uMoonDir.value.copy(moonDir);
    su.uSunColor.value.set(...mix3([1.0, 0.98, 0.88], [1.0, 0.62, 0.3], tw));
    su.uGlowColor.value.set(...mix3([1.0, 0.92, 0.68], [1.0, 0.45, 0.18], tw));
    su.uDay.value = day;
    su.uTwilight.value = tw;
    su.uNight.value = night;
    su.uSunUp.value = sunUp;
    su.uMoonUp.value = moonUp;
    setSRGB(scene.fog.color, hor);
    scene.background.copy(scene.fog.color);
    petalMat.uniforms.uFogColor.value.set(hor[0], hor[1], hor[2]);

    const bright = clamp(day + tw * 0.9, 0, 1);
    const tint = mix3(mix3([0.32, 0.4, 0.6], [1, 1, 1], bright),
      [1.0, 0.9, 0.78], tw * 0.3);
    _tint.setRGB(tint[0], tint[1], tint[2]);
    for (const r of TINT) r.mat.color.copy(r.base).multiply(_tint);
    petalMat.uniforms.uTint.value.set(tint[0], tint[1], tint[2]);

    sun.position.copy(sunDir).multiplyScalar(60);
    setSRGB(sun.color, mix3([1.0, 0.97, 0.88], [1.0, 0.55, 0.28], tw));
    sun.intensity = (2.2 * day + 0.7 * tw) * sunUp;
    moonLight.position.copy(moonDir).multiplyScalar(60);
    moonLight.intensity = 0.65 * moonUp * night;
    hemi.intensity = lerp(0.8, 1.7, day) + 0.35 * tw;
    setSRGB(hemi.color, mix3([0.26, 0.34, 0.58], [0.81, 0.89, 1.0], day));
    setSRGB(hemi.groundColor, mix3([0.1, 0.15, 0.22], [0.23, 0.42, 0.13], day));
  }
  setTime(TIME.hour);

  /* ---------- 宠物 ---------- */
  const PET_H = 0.5;
  const PET_YAW = Math.PI;
  let modelRoot = null;
  let mixer = null;

  function petWorldBox(root) {
    root.updateMatrixWorld(true);
    const box = new THREE.Box3();
    const v = new THREE.Vector3();
    root.traverse((o) => {
      if (!o.isMesh || !o.visible || o.userData.widget) return;
      if (!o.geometry || !o.geometry.attributes.position) return;
      const pos = o.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
        box.expandByPoint(v);
      }
    });
    return box;
  }

  let ready = false;
  const loader = new GLTFLoader();
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath(DRACO_PATH);
  loader.setDRACOLoader(dracoLoader);

  loader.load(MODEL_URL, (gltf) => {
    modelRoot = gltf.scene;
    modelRoot.visible = true;
    scene.add(modelRoot);
    modelRoot.rotation.y = PET_YAW;

    let box = petWorldBox(modelRoot);
    let size = box.getSize(new THREE.Vector3());
    const s = PET_H / Math.max(size.y, 1e-4);
    modelRoot.scale.setScalar(s);
    modelRoot.position.set(0, 0, 0);
    box = petWorldBox(modelRoot);
    modelRoot.position.y += groundY(0, 0) - box.min.y;
    modelRoot.updateMatrixWorld(true);

    modelRoot.traverse((o) => {
      if (o.name && o.name.startsWith("WGT")) o.visible = false;
      if (!o.isMesh || !o.material) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) tintMat(m);
    });
    setTime(TIME.hour);

    mixer = new THREE.AnimationMixer(modelRoot);
    const clips = gltf.animations || [];
    const idle = clips.find((c) => c.name === "Idle") || clips.find((c) => /idle/i.test(c.name)) || clips[0];
    if (idle) mixer.clipAction(idle).play();

    ready = true;
    mount.classList.add("is-ready");
    if (window.__petaScenes) {
      const rec = window.__petaScenes.find((x) => x.mount === mount);
      if (rec) {
        rec.ready = true;
        rec.clip = idle ? idle.name : "none";
      }
    }
  }, undefined, (err) => {
    console.warn("[petaScene] 模型加载失败：", err);
  });

  /* ---------- 尺寸 ---------- */
  const ro = new ResizeObserver(() => {
    const w = Math.max(1, mount.clientWidth);
    const h = Math.max(1, mount.clientHeight);
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    petalMat.uniforms.uPixelRatio.value = renderer.getPixelRatio();
  });
  ro.observe(mount);

  /* ---------- 渲染循环 ---------- */
  let rafId = 0;
  let lastNow = performance.now();
  let sceneT = 0;
  let running = false;

  function loop(now) {
    if (!running) return;
    rafId = requestAnimationFrame(loop);
    const dt = Math.min((now - lastNow) / 1000, 0.05);
    lastNow = now;
    sceneT += dt;
    skyMat.uniforms.uTime.value = sceneT;
    petalMat.uniforms.uTime.value = sceneT;
    if (mixer) mixer.update(dt);
    if (controls) controls.update();
    renderer.render(scene, camera);
  }
  function start() {
    if (running) return;
    running = true;
    lastNow = performance.now();
    rafId = requestAnimationFrame(loop);
  }
  function stop() {
    running = false;
    cancelAnimationFrame(rafId);
  }
  function onVisibility() {
    if (document.hidden) stop();
    else start();
  }
  document.addEventListener("visibilitychange", onVisibility);
  if (!document.hidden) start();

  /* ---------- 调试 / 清理 ---------- */
  window.__petaScenes = window.__petaScenes || [];
  window.__petaScenes.push({ mount, quality: options.quality || "hero", ready: false, clip: "none" });

  function dispose() {
    stop();
    ro.disconnect();
    document.removeEventListener("visibilitychange", onVisibility);
    if (controls) controls.dispose();
    renderer.dispose();
    if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
    mount.dataset.petaReady = "";
    window.__petaScenes = (window.__petaScenes || []).filter((x) => x.mount !== mount);
  }

  return { scene, camera, renderer, controls, dispose };
}

/* 自动初始化页面上所有 [data-peta-scene] 容器 */
function autoInit() {
  document.querySelectorAll("[data-peta-scene]").forEach((el) => {
    createPetaScene(el, {
      quality: el.dataset.quality || "hero",
      controls: el.dataset.controls === "true",
      hour: el.dataset.hour ? Number(el.dataset.hour) : 10.5,
    });
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", autoInit, { once: true });
} else {
  autoInit();
}
