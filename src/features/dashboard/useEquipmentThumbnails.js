import { useEffect, useMemo, useState } from 'react';
import { thumbnailCache } from '../digital-twin/scene/modelLibrary.js';

// Pictures of the devices' 3D models, by asset id. Ones rendered earlier in this session come
// straight from the memory cache; the rest arrive a few at a time.
export function useEquipmentThumbnails(assets) {
  const [rendered, setThumbnails] = useState({});
  const [thumbnailState, setThumbnailState] = useState('loading');
  const thumbnails = useMemo(
    () => ({
      ...Object.fromEntries(
        assets
          .filter(asset => thumbnailCache.has(asset.id))
          .map(asset => [asset.id, thumbnailCache.get(asset.id)])
      ),
      ...rendered,
    }),
    [assets, rendered]
  );
  useEffect(() => {
    let cancelled = false;
    let generator;
    let frame;
    const missing = assets.filter(asset => !thumbnailCache.has(asset.id));
    if (!missing.length) return;
    import('./createEquipmentThumbnails.js')
      .then(({ createEquipmentThumbnails }) => {
        if (cancelled) return;
        generator = createEquipmentThumbnails();
        let index = 0;
        const captureBatch = () => {
          if (cancelled) return;
          const batch = {};
          for (let count = 0; count < 2 && index < missing.length; count++, index++) {
            const asset = missing[index];
            try {
              batch[asset.id] = generator.capture(asset.id);
              if (batch[asset.id]) thumbnailCache.set(asset.id, batch[asset.id]);
            } catch {
              batch[asset.id] = null;
            }
          }
          setThumbnails(previous => ({
            ...previous,
            ...batch,
          }));
          if (index < missing.length) frame = requestAnimationFrame(captureBatch);
          else {
            generator.dispose();
            generator = null;
            setThumbnailState('ready');
          }
        };
        frame = requestAnimationFrame(captureBatch);
      })
      .catch(error => {
        if (cancelled) return;
        console.error('전체 설비 썸네일 생성 실패', error);
        generator?.dispose();
        generator = null;
        setThumbnailState('error');
      });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      generator?.dispose();
    };
  }, [assets]);
  return { thumbnails, thumbnailState };
}
