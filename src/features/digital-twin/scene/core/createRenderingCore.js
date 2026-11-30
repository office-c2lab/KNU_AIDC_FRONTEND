import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { assertContext } from './assertContext.js';

export function createRenderingCore({ THREE, OrbitControls, host, root, zones, getHighQuality }) {
  assertContext(
    { THREE, OrbitControls, host, root, zones, getHighQuality },
    ['THREE', 'OrbitControls', 'host', 'root', 'zones', 'getHighQuality'],
    'createRenderingCore'
  );
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  const maxRenderPixels = 7_000_000;

  function applyRenderQuality(w = host.clientWidth, h = host.clientHeight) {
    if (!w || !h) return;

    const highQuality = getHighQuality();
    const nativeDpr = window.devicePixelRatio || 1;
    const displayScale = host.getBoundingClientRect().width / w || 1;
    // Avoid forced supersampling on standard 1x displays. A 1.6 minimum made
    // the whole scene render 2.56x as many pixels without a useful visual gain.
    // Logical sizes grow when the UI is compacted; render for the physical screen,
    // not that enlarged layout, to avoid extra supersampling on laptops.
    const requestedDpr =
      (highQuality ? Math.min(nativeDpr, 1.5) : Math.min(nativeDpr, 1)) * displayScale;
    const budgetDpr = Math.sqrt(maxRenderPixels / (w * h));
    const chosenDpr = Math.max(0.75 * displayScale, Math.min(requestedDpr, budgetDpr));

    renderer.setPixelRatio(chosenDpr);
    renderer.setSize(w, h, false);
  }

  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const horizon = 0xb9d9e7;
  renderer.setClearColor(horizon, 1);
  host.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 256;
  skyCanvas.height = 128;
  const skyContext = skyCanvas.getContext('2d');
  const skyGradient = skyContext.createLinearGradient(0, 0, 0, skyCanvas.height);
  skyGradient.addColorStop(0, '#4e8ac0');
  skyGradient.addColorStop(0.36, '#87b9d8');
  skyGradient.addColorStop(0.5, '#' + horizon.toString(16));
  skyGradient.addColorStop(1, '#a1ad9d');
  skyContext.fillStyle = skyGradient;
  skyContext.fillRect(0, 0, skyCanvas.width, skyCanvas.height);
  const sky = new THREE.CanvasTexture(skyCanvas);
  sky.colorSpace = THREE.SRGBColorSpace;
  sky.mapping = THREE.EquirectangularReflectionMapping;
  scene.background = sky;
  // Keep glazing and planting crisp at campus distances; soften only the distant horizon.
  scene.fog = new THREE.Fog(horizon, 110, 245);
  const studio = new RoomEnvironment();
  const filter = new THREE.PMREMGenerator(renderer);
  const reflections = filter.fromScene(studio, 0.035);
  scene.environment = reflections.texture;
  scene.environmentIntensity = 0.48;
  studio.dispose();
  filter.dispose();

  const camera = new THREE.PerspectiveCamera(
    zones.overview.fov,
    Math.max(1, host.clientWidth) / Math.max(1, host.clientHeight),
    0.1,
    260
  );
  camera.position.set(...zones.overview.position);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(...zones.overview.target);
  controls.enableDamping = true;
  controls.dampingFactor = 0.085;
  controls.minDistance = 4;
  controls.maxDistance = 145;
  controls.maxPolarAngle = Math.PI * 0.48;
  controls.autoRotateSpeed = 0.45;
  controls.screenSpacePanning = true;
  controls.update();

  scene.add(new THREE.HemisphereLight(0xd7ecff, 0xb5a591, 1.28));
  const keyLight = new THREE.DirectionalLight(0xfff1db, 2.45);
  keyLight.position.set(-32, 38, 25);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.radius = 1.25;
  keyLight.shadow.camera.left = -38;
  keyLight.shadow.camera.right = 38;
  keyLight.shadow.camera.top = 32;
  keyLight.shadow.camera.bottom = -32;
  keyLight.shadow.bias = -0.00012;
  scene.add(keyLight);

  const edgeLight = new THREE.DirectionalLight(0xc0e2ff, 1.06);
  edgeLight.position.set(14, 17, -22);
  scene.add(edgeLight);

  let exteriorReflections;
  function captureExterior(landscape) {
    const surroundings = new THREE.Scene();
    surroundings.background = scene.background;
    surroundings.fog = scene.fog;
    surroundings.environment = scene.environment;
    surroundings.environmentIntensity = scene.environmentIntensity;
    for (const child of scene.children) {
      if (!child.isLight) continue;
      const light = child.clone();
      light.castShadow = false;
      surroundings.add(light);
    }
    const generator = new THREE.PMREMGenerator(renderer);
    surroundings.add(landscape);
    try {
      exteriorReflections = generator.fromScene(surroundings, 0.015, 0.1, 150, {
        size: 128,
        position: new THREE.Vector3(0, 8, 0),
      });
      return exteriorReflections.texture;
    } finally {
      scene.add(landscape);
      generator.dispose();
    }
  }

  return {
    renderer,
    scene,
    camera,
    controls,
    applyRenderQuality,
    captureExterior,
    disposeEnvironment() {
      sky.dispose();
      exteriorReflections?.dispose();
      reflections.dispose();
    },
  };
}
