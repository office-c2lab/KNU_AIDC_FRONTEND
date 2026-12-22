import { useEffect, useRef } from 'react';

export default function useDigitalTwinScene({
  enabled = true,
  canControlScenarios = false,
  paused = false,
} = {}) {
  const rootRef = useRef(null);
  const sceneRef = useRef(null);
  const pausedRef = useRef(paused);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let disposeScene;
    let firstFrame;
    let secondFrame;

    const initialize = () =>
      import('./scene.js')
        .then(({ initDigitalTwin }) => {
          if (active && rootRef.current) {
            disposeScene = initDigitalTwin(rootRef.current, { canControlScenarios });
            sceneRef.current = disposeScene;
            disposeScene.setPaused?.(pausedRef.current);
          }
        })
        .catch(error => {
          if (!active) return;

          const loading = rootRef.current?.querySelector('#loading');
          if (loading) {
            loading.classList.add('error');
            loading.innerHTML = `<strong>3D 화면 초기화 실패</strong><span>${error.message}</span>`;
          }
          console.error('[KNU AIDC] Three.js scene initialization failed', error);
        });

    // Let the static UI paint before importing/building the heavy scene.
    firstFrame = requestAnimationFrame(() => {
      secondFrame = requestAnimationFrame(initialize);
    });

    return () => {
      active = false;
      cancelAnimationFrame(firstFrame);
      cancelAnimationFrame(secondFrame);
      sceneRef.current = null;
      disposeScene?.();
    };
  }, [enabled, canControlScenarios]);

  // Stops rendering while hidden; the scene, its models and its camera stay in memory.
  useEffect(() => {
    pausedRef.current = paused;
    sceneRef.current?.setPaused?.(paused);
  }, [paused]);

  return rootRef;
}
