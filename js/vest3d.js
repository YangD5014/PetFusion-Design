/* 名片页 Hero · PETA 智能服装 3D 展示
 * 透明背景 canvas，自动居中缩放，缓慢旋转 + 可拖动查看细节。
 * 用法：给容器加 [data-vest3d]。
 */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const MODEL_URL = "https://cdn.jsdelivr.net/gh/YangD5014/PetFusion-Design@main/assets/pet_smart_vest_draco.glb";
const DRACO_PATH = "https://cdn.jsdelivr.net/gh/YangD5014/PetFusion-Design@main/assets/draco/";

document.querySelectorAll("[data-vest3d]").forEach((host) => {
  init(host).catch((err) => {
    console.warn("[vest3d] 模型加载失败：", err);
    host.classList.add("is-fallback");
  });
});

async function init(host) {
  const width = Math.max(1, Math.round(host.clientWidth || 360));
  const height = Math.max(1, Math.round(host.clientHeight || 400));

  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height, false);
  renderer.setClearAlpha(0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(32, width / height, 0.01, 100);

  // 室内环境光照，让织物/PBR 材质有细腻高光
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  scene.add(new THREE.HemisphereLight(0xffffff, 0xd9d0fb, 1.15));
  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(3.5, 6, 4.5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xbfc6ff, 1.3);
  rim.position.set(-4.5, 2.5, -5);
  scene.add(rim);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 1.0;
  controls.minPolarAngle = Math.PI * 0.22;
  controls.maxPolarAngle = Math.PI * 0.64;
  // 允许纵向滑动页面，横向拖动才旋转模型
  renderer.domElement.style.touchAction = "pan-y";

  // 拖动时暂停自动旋转，松手 2.5 秒后继续
  let resumeTimer = 0;
  renderer.domElement.addEventListener("pointerdown", () => {
    controls.autoRotate = false;
    clearTimeout(resumeTimer);
  });
  window.addEventListener("pointerup", () => {
    clearTimeout(resumeTimer);
    resumeTimer = setTimeout(() => {
      controls.autoRotate = true;
    }, 2500);
  });

  const loader = new GLTFLoader();
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath(DRACO_PATH);
  loader.setDRACOLoader(dracoLoader);

  const gltf = await loader.loadAsync(MODEL_URL);
  const model = gltf.scene;

  model.traverse((o) => {
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const mat of mats) {
      if (!mat) continue;
      mat.side = THREE.DoubleSide;
      mat.envMapIntensity = 0.9;
      mat.needsUpdate = true;
    }
  });

  // 统一缩放并居中
  model.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(model);
  const rawSize = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z) || 1;
  const scale = 1.72 / maxDim;
  model.scale.setScalar(scale);
  model.updateMatrixWorld(true);

  box = new THREE.Box3().setFromObject(model);
  const center = box.getCenter(new THREE.Vector3());
  model.position.sub(center);
  model.updateMatrixWorld(true);

  const pivot = new THREE.Group();
  pivot.add(model);
  scene.add(pivot);

  // 相机按包围球取景
  box = new THREE.Box3().setFromObject(model);
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  const vFov = THREE.MathUtils.degToRad(camera.fov);
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
  const fitFov = Math.min(vFov, hFov);
  const dist = (sphere.radius / Math.sin(fitFov / 2)) * 1.06;
  camera.position.set(0, sphere.radius * 0.42, dist);
  controls.target.set(0, 0, 0);
  controls.update();

  const clock = new THREE.Clock();
  let rafId = 0;
  let running = false;

  function frame() {
    if (!running) return;
    rafId = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    pivot.updateMatrixWorld(true);
    controls.update(dt);
    renderer.render(scene, camera);
  }
  function start() {
    if (running) return;
    running = true;
    clock.getDelta();
    frame();
  }
  function stop() {
    running = false;
    cancelAnimationFrame(rafId);
  }

  const ro = new ResizeObserver(() => {
    const w = Math.max(1, host.clientWidth);
    const h = Math.max(1, host.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  });
  ro.observe(host);

  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) start();
        else stop();
      }
    },
    { threshold: 0.01 }
  );
  io.observe(host);

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else start();
  });

  host.classList.add("is-ready");

  window.__vest = window.__vest || [];
  window.__vest.push({
    rawSize: rawSize.toArray().map((n) => +n.toFixed(3)),
    scale: +scale.toFixed(3),
    radius: +sphere.radius.toFixed(3),
    distance: +dist.toFixed(3),
    canvas: [width, height],
    meshes: (() => {
      let n = 0;
      model.traverse((o) => {
        if (o.isMesh) n++;
      });
      return n;
    })(),
  });
}
