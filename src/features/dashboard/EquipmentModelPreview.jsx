import { uiClass } from '../../styles/interfaceStyles.js';
import { useEffect, useRef, useState } from 'react';
import { openRackTerminalById } from '../digital-twin/openRackTerminalById.js';
// onCapabilities tells the page what this device supports (a rack KVM terminal, for one).
export default function EquipmentModelPreview({ asset, onLayout, onCapabilities }) {
  const canvasRef = useRef(null);
  const viewerRef = useRef(null);
  const assetIdRef = useRef(asset.id);
  const onCapabilitiesRef = useRef(onCapabilities);
  useEffect(() => {
    onCapabilitiesRef.current = onCapabilities;
  });
  const [state, setState] = useState('loading');
  const [operable, setOperable] = useState(false);
  useEffect(() => {
    assetIdRef.current = asset.id;
    const frame = requestAnimationFrame(() => {
      if (!viewerRef.current) return;
      try {
        const capabilities = viewerRef.current.setAsset(asset.id);
        setOperable(capabilities.operable);
        onCapabilitiesRef.current?.(capabilities);
        setState('ready');
      } catch {
        setState('error');
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [asset.id]);
  useEffect(() => {
    let cancelled = false;
    import('./createEquipmentPreview.js')
      .then(({ createEquipmentPreview }) => {
        if (cancelled) return;
        const viewer = createEquipmentPreview(canvasRef.current, {
          onOpenTerminal: openRackTerminalById,
        });
        viewerRef.current = viewer;
        onLayout?.(viewer.modelSource);
        const capabilities = viewer.setAsset(assetIdRef.current);
        setOperable(capabilities.operable);
        onCapabilitiesRef.current?.(capabilities);
        setState('ready');
      })
      .catch(error => {
        if (cancelled) return;
        viewerRef.current?.dispose();
        viewerRef.current = null;
        onLayout?.(null);
        console.error('설비 3D 미리보기 초기화 실패', error);
        setState('error');
      });
    return () => {
      cancelled = true;
      viewerRef.current?.dispose();
      viewerRef.current = null;
    };
  }, [onLayout]);
  return (
    <div className={uiClass('equipment-model-preview')}>
      <div
        className={uiClass('equipment-model-canvas')}
        ref={canvasRef}
        aria-label={`${asset.name} 3D 모델. 드래그로 회전, 휠로 확대할 수 있습니다.`}
      />
      {state !== 'ready' && (
        <p role="status">
          {state === 'loading' ? '3D 모델 준비 중…' : '3D 모델을 표시할 수 없습니다.'}
        </p>
      )}
      {state === 'ready' && (
        <small>{operable ? '클릭 문 열기·닫기 · 드래그 회전' : '드래그 회전 · 휠 확대'}</small>
      )}
    </div>
  );
}
