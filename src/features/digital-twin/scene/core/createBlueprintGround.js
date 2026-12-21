export function createBlueprintGround({ THREE, foundation, box, mat, addEdges }) {
  function aidcFoundation(cx, cz, w, d) {
    const lower = box(
      foundation,
      w + 0.12,
      0.18,
      d + 0.12,
      cx,
      -0.39,
      cz,
      mat(0x0c1c31, 0.35, 0.8)
    );
    const base = box(foundation, w, 0.3, d, cx, -0.155, cz, mat(0x0c1c31, 0.35, 0.8));
    base.receiveShadow = true;
    // AIDC v4 originally uses lineBox(...,0x316292,.55); preserve that palette,
    // with a lighter rim to stay legible on the brighter environment.
    addEdges(foundation, lower, 0x316292, 0.62);
    addEdges(foundation, base, 0x6baff1, 0.86);
    const top = box(foundation, w - 0.1, 0.017, d - 0.1, cx, 0.002, cz, mat(0x1b3354, 0.24, 0.76));
    top.receiveShadow = true;
    const accent = mat(0x86caff, 0.08, 0.32, 0x3b8fd0, 0.65);
    // Narrow edge lights rather than the old solid bright panel underneath the facilities.
    box(foundation, w - 0.22, 0.024, 0.035, cx, 0.028, cz + d / 2 - 0.065, accent, { cast: false });
    box(foundation, w - 0.22, 0.024, 0.035, cx, 0.028, cz - d / 2 + 0.065, accent, { cast: false });
    box(foundation, 0.035, 0.024, d - 0.22, cx - w / 2 + 0.065, 0.028, cz, accent, { cast: false });
    box(foundation, 0.035, 0.024, d - 0.22, cx + w / 2 - 0.065, 0.028, cz, accent, { cast: false });
  }
  aidcFoundation(0, 0, 25.5, 22.0); // main four-storey hall
  aidcFoundation(-18, 0, 10.9, 12.35); // detached electrical wing
  aidcFoundation(18, -3, 10.9, 11.95); // detached cooling wing
  const grid = new THREE.GridHelper(105, 104, 0x2a5673, 0x1c394f);
  grid.position.y = -0.43;
  grid.material.transparent = true;
  grid.material.opacity = 0.08;
  foundation.add(grid);

  const groundMaterial = mat(0x071220, 0.05, 1);
  groundMaterial.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vDeckPosition;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvDeckPosition = vec2(position.x, -position.y);'
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
   varying vec2 vDeckPosition;
   vec2 deckCell(vec2 point, float stepSize) {
    return (fract(point / stepSize + 0.5) - 0.5) * stepSize;
   }
   float deckGrid(vec2 point, float stepSize, float width, vec2 pixelSize) {
    vec2 lines = 1.0 - smoothstep(vec2(width), vec2(width) + pixelSize, abs(deckCell(point, stepSize)));
    return max(lines.x, lines.y);
   }
   float deckChevrons(vec2 point, vec2 origin, float facing) {
    vec2 offset = point - origin;
    float repeatX = mod(offset.x * facing + 0.72, 1.44) - 0.72;
    float stroke = 1.0 - smoothstep(0.055, 0.16, abs(repeatX + abs(offset.y) * 0.66 - 0.25));
    return stroke * (1.0 - smoothstep(0.48, 0.62, abs(offset.y)))
      * (1.0 - smoothstep(1.8, 2.68, abs(offset.x)));
   }
  `
      )
      .replace(
        '#include <opaque_fragment>',
        `
   vec2 deck = vDeckPosition;
   vec2 pixelSize = max(fwidth(deck), vec2(0.008));
   float detail = 1.0 - smoothstep(0.10, 0.47, max(pixelSize.x, pixelSize.y));
   float radius = length(deck);
   float stageFade = 1.0 - smoothstep(22.0, 58.0, radius);
   vec2 pool = (deck - vec2(0.0, 7.0)) / vec2(34.0, 26.0);
   float spill = exp(-dot(pool, pool) * 1.25);
   vec2 corePool = (deck - vec2(-6.0, 12.0)) / vec2(19.0, 17.0);
   float core = exp(-dot(corePool, corePool) * 1.7);
   float minorGrid = deckGrid(deck, 3.6, 0.012, pixelSize);
   float majorGrid = deckGrid(deck, 7.2, 0.033, pixelSize);
   vec2 pointCell = deckCell(deck, 1.2);
   float pointDistance = length(pointCell);
   float dots = 1.0 - smoothstep(0.052, 0.125 + 0.32 * length(pixelSize), pointDistance);
   vec2 crossingCell = deckCell(deck, 7.2);
   vec2 tile = floor(deck / 7.2 + 0.5);
   float crossingGain = 0.38 + 0.62 * fract(sin(dot(tile, vec2(26.1, 71.7))) * 125.6);
   float crossing = exp(-dot(crossingCell, crossingCell) * 21.0) * crossingGain;
   float ticks = 1.0 - smoothstep(0.16, 0.34, abs(fract(atan(deck.y, deck.x) * 28.0 + 0.5) - 0.5));
   float rimTicks = (1.0 - smoothstep(0.18, 0.53, abs(radius - 35.8))) * ticks;
   float rimLine = 1.0 - smoothstep(0.022, 0.11 + length(pixelSize), abs(radius - 36.7));
   float arrows = deckChevrons(deck, vec2(-10.4, 20.1), -1.0)
    + deckChevrons(deck, vec2(24.5, 13.3), 1.0)
    + deckChevrons(deck, vec2(19.5, -18.8), 1.0);
   outgoingLight *= 0.59;
   outgoingLight += vec3(0.012, 0.028, 0.102) * spill + vec3(0.006, 0.012, 0.047) * core;
   outgoingLight += vec3(0.025, 0.074, 0.22) * stageFade * (0.063 * minorGrid * detail + 0.22 * majorGrid * (0.36 + 0.64 * spill));
   outgoingLight += vec3(0.032, 0.085, 0.26) * stageFade * detail * (0.50 * dots * spill + 0.45 * crossing);
   outgoingLight += vec3(0.031, 0.10, 0.20) * detail * (0.31 * rimTicks + 0.19 * rimLine);
   outgoingLight += vec3(0.048, 0.20, 0.30) * detail * 0.39 * arrows;
   #include <opaque_fragment>
  `
      );
  };
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(250, 250), groundMaterial);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.49;
  ground.receiveShadow = true;
  foundation.add(ground);
  return grid;
}
