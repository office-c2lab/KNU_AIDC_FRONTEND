import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { cloneEquipmentModel, getModelLibrary } from '../digital-twin/scene/modelLibrary.js';
import { animateRackMechanism } from '../digital-twin/scene/systems/rackMechanism.js';

// Racks can be worked on here (and only here): click the door to open or close it, click a
// tray behind an open door to slide it out, and click the raised KVM screen to connect.
export function createEquipmentPreview(host, { onOpenTerminal } = {}) {
  const canvas = document.createElement('canvas');
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', '설비 3D 모델. 드래그로 회전, 휠로 확대');
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  host.appendChild(canvas);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.5;
  let library;
  try {
    library = getModelLibrary();
  } catch (error) {
    renderer.dispose();
    canvas.remove();
    throw error;
  }
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.01, 200);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  scene.add(new THREE.HemisphereLight(0xdbeeff, 0x15253e, 3));
  const key = new THREE.DirectionalLight(0xe4f5ff, 3);
  key.position.set(5, 9, 12);
  scene.add(key);
  const edge = new THREE.DirectionalLight(0x83b9ff, 2);
  edge.position.set(-8, 5, -9);
  scene.add(edge);
  let model;
  let rack = null; // { hinge, drawers, open }
  const clock = new THREE.Clock();
  const raycaster = new THREE.Raycaster();
  let radius = 1;
  let disposed = false;
  let frame;
  const resize = () => {
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };
  const fit = () => {
    const vertical = THREE.MathUtils.degToRad(camera.fov);
    const horizontal = 2 * Math.atan(Math.tan(vertical / 2) * camera.aspect);
    const direction = new THREE.Vector3(0.7, 0.38, 1).normalize();
    const initialDistance = radius * 4;
    camera.position.copy(direction.clone().multiplyScalar(initialDistance));
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(model, true);
    let distance = radius;
    for (const x of [bounds.min.x, bounds.max.x])
      for (const y of [bounds.min.y, bounds.max.y])
        for (const z of [bounds.min.z, bounds.max.z]) {
          const point = new THREE.Vector3(x, y, z).applyMatrix4(camera.matrixWorldInverse);
          distance = Math.max(
            distance,
            point.z +
              initialDistance +
              1.12 *
                Math.max(
                  Math.abs(point.x) / Math.tan(horizontal / 2),
                  Math.abs(point.y) / Math.tan(vertical / 2)
                )
          );
        }
    camera.position.copy(direction.multiplyScalar(distance));
    controls.target.set(0, 0, 0);
    controls.minDistance = Math.min(radius * 1.3, distance * 0.8);
    controls.maxDistance = distance * 2.5;
    controls.update();
  };
  const observer = new ResizeObserver(() => {
    resize();
    if (model) fit();
  });
  observer.observe(canvas);
  const findRackControl = event => {
    if (!rack) return null;
    const rect = canvas.getBoundingClientRect();
    raycaster.setFromCamera(
      new THREE.Vector2(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1
      ),
      camera
    );
    const hit = raycaster.intersectObject(model, true)[0];
    for (let node = hit?.object; node && node !== model; node = node.parent) {
      if (node.userData.terminalRackId && Math.abs(node.rotation.x) < 0.2)
        return { terminal: node.userData.terminalRackId };
      const drawer = rack.drawers.find(entry => entry.group === node && !entry.screenPivot);
      if (drawer && rack.open) return { drawer };
    }
    return hit ? { door: true } : null;
  };
  let downAt = null;
  const pointerDown = event => {
    if (event.button === 0) downAt = { x: event.clientX, y: event.clientY };
  };
  const pointerUp = event => {
    const start = downAt;
    downAt = null;
    if (!start || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 6) return;
    const control = findRackControl(event);
    if (control?.terminal) onOpenTerminal?.(control.terminal);
    else if (control?.drawer) control.drawer.open = !control.drawer.open;
    else if (control?.door) {
      rack.open = !rack.open;
      if (!rack.open) rack.drawers.forEach(entry => (entry.open = false));
    }
  };
  canvas.addEventListener('pointerdown', pointerDown);
  canvas.addEventListener('pointerup', pointerUp);
  const render = () => {
    if (disposed) return;
    const dt = clock.getDelta();
    if (rack) animateRackMechanism(rack.hinge, rack.drawers, rack.open, dt);
    controls.update();
    renderer.render(scene, camera);
    frame = requestAnimationFrame(render);
  };
  render();
  return {
    modelSource: { layout: library.layout, locations: library.locations },
    setAsset(id) {
      if (model) scene.remove(model);
      model = cloneEquipmentModel(id);
      if (!model) throw new Error(`설비 3D 모델을 찾을 수 없습니다: ${id}`);
      model.position.set(0, 0, 0);
      model.updateWorldMatrix(true, true);
      const bounds = new THREE.Box3().setFromObject(model, true);
      const center = bounds.getCenter(new THREE.Vector3());
      radius = Math.max(bounds.getSize(new THREE.Vector3()).length() / 2, 0.35);
      model.position.sub(center);
      rack = null;
      model.traverse(node => {
        if (node.userData.rackHinge) rack = { hinge: node, drawers: [], open: false };
      });
      if (rack)
        model.traverse(node => {
          if (!node.userData.rackDrawer) return;
          const screenPivot = node.children.find(child => child.userData.terminalRackId);
          rack.drawers.push({ group: node, screenPivot, open: false });
        });
      canvas.style.cursor = rack ? 'pointer' : '';
      scene.add(model);
      resize();
      fit();
      return {
        operable: Boolean(rack),
        terminal: Boolean(rack?.drawers.some(entry => entry.screenPivot)),
      };
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.removeEventListener('pointerdown', pointerDown);
      canvas.removeEventListener('pointerup', pointerUp);
      controls.dispose();
      scene.clear();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
