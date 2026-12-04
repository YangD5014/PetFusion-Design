/* 首页 / 健康页 Hero · Luna 3D 小模型
 * 把 Labrador_Toon_flat.glb 嵌进原来图片的位置：透明背景 + 固定 3/4 朝向 + Idle 动画。
 * 用法：给容器加 [data-luna3d]。
 */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const MODEL_URL = "https://cdn.jsdelivr.net/gh/YangD5014/PetFusion-Design@main/assets/Labrador_Toon_flat.glb";
const FALLBACK_IMG =
  "https://cdn.jsdelivr.net/gh/YangD5014/PetFusion-Design@main/assets/images/pet_card_background.jpg";

document.querySelectorAll("[data-luna3d]").forEach((host) => {
  init(host).catch((err) => {
    console.warn("[luna3d] 3D 模型加载失败，回退为图片：", err);
    host.classList.add("is-fallback");
    host.style.backgroundImage = `url("${FALLBACK_IMG}")`;
  });
});

async function init(host) {
  const rect = host.getBoundingClientRect();
  const width = Math.max(1, Math.round(rect.width || 132));
  const height = Math.max(1, Math.round(rect.height || 124));

  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height, false);
  renderer.setClearAlpha(0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, width / height, 0.01, 200);

  // 模型是 unlit 卡通材质，灯光只用于兜底
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9d8ef5, 2.2));
  const key = new THREE.DirectionalLight(0xffffff, 1.4);
  key.position.set(2.5, 4, 3);
  scene.add(key);

  const pivot = new THREE.Group();
  scene.add(pivot);

  const gltf = await new GLTFLoader().loadAsync(MODEL_URL);
  const model = gltf.scene;

  // 统一尺寸：最大边缩到 1.35 个世界单位
  model.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(model);
  const rawSize = box.getSize(new THREE.Vector3());
  const scale = 1.35 / Math.max(rawSize.x, rawSize.y, rawSize.z);
  model.scale.setScalar(scale);

  // 重新居中
  model.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(model);
  const center = box.getCenter(new THREE.Vector3());
  model.position.sub(center);
  model.updateMatrixWorld(true);
  pivot.add(model);

  // 相机按包围球取景
  box = new THREE.Box3().setFromObject(model);
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  const vFov = THREE.MathUtils.degToRad(camera.fov);
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
  const dist = (sphere.radius / Math.sin(Math.min(vFov, hFov) / 2)) * 0.9;
  camera.position.set(0, sphere.radius * 0.1, dist);
  camera.lookAt(0, 0, 0);

  // 用 head 骨骼判断朝向，让脸朝镜头并保持 3/4 侧脸
  let head = null;
  model.traverse((o) => {
    if (!head && /^head$/i.test(o.name)) head = o;
  });
  let baseYaw = 0.6;
  if (head) {
    const hp = new THREE.Vector3();
    head.getWorldPosition(hp);
    const dir = hp.sub(center);
    dir.y = 0;
    if (dir.lengthSq() > 1e-6) baseYaw = -Math.atan2(dir.x, dir.z) + 0.6;
  }
  pivot.rotation.y = baseYaw;

  // 播放 Idle 动画（朝向固定，只播骨骼动作）
  let mixer = null;
  let clipName = "none";
  if (gltf.animations && gltf.animations.length) {
    mixer = new THREE.AnimationMixer(model);
    const clip =
      gltf.animations.find((c) => /^idle$/i.test(c.name)) ||
      gltf.animations.find((c) => /idle/i.test(c.name)) ||
      gltf.animations[0];
    clipName = clip.name;
    mixer.clipAction(clip).play();
  }

  const clock = new THREE.Clock();
  let running = true;

  function frame() {
    if (!running) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    if (mixer) mixer.update(dt);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  frame();

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      running = false;
    } else if (!running) {
      running = true;
      clock.getDelta();
      frame();
    }
  });

  window.addEventListener("resize", () => {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
  });

  window.__luna = window.__luna || [];
  window.__luna.push({
    rawSize: rawSize.toArray().map((n) => +n.toFixed(3)),
    scale: +scale.toFixed(4),
    radius: +sphere.radius.toFixed(3),
    cameraDistance: +dist.toFixed(3),
    pose: "idle",
    clip: clipName,
    baseYaw: +baseYaw.toFixed(3),
    canvas: [width, height],
  });
}
