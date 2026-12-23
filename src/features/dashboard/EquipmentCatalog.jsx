import { Link } from 'react-router-dom';
import { uiClass } from '../../styles/interfaceStyles.js';
import { useEffect, useMemo, useState } from 'react';
import { SCENARIOS, SCENARIO_BY_ID } from '../digital-twin/scene/config/scenarioConfig.js';
import { createIncidentSelectors } from '../digital-twin/scene/systems/createIncidentSelectors.js';
import { equipmentStatusKey, equipmentStatusLabels } from './equipmentStatus.js';
import { assetDisplayId } from '../digital-twin/scene/config/assetCatalog.js';
import { thumbnailCache } from '../digital-twin/scene/modelLibrary.js';
const scenarioById = SCENARIO_BY_ID;
export default function EquipmentCatalog({
  facilityGroups,
  assets,
  incidents,
  search = '',
  onSelectAsset,
  title = '전체 설비',
  visibleAssets = assets,
  statusFilter = 'all',
  showScenarioProgress = false,
  showIpAddress = false,
  activeTargetIds,
  highlightedAssetId,
  // Optional per-device link, e.g. to the scenario running on it; other cards stay inert.
  getAssetLink,
  // Optional per-device click handler (e.g. open its terminal); other cards stay inert.
  getAssetPress,
  // Shows the heading and empty facilities, as the full equipment view does.
  browse = Boolean(onSelectAsset),
}) {
  const browsable = browse;
  const clickable = Boolean(onSelectAsset);
  const Card = clickable ? 'button' : 'div';
  // Thumbnails rendered earlier in this session come straight from the memory cache.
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
  const selectors = useMemo(
    () =>
      createIncidentSelectors({
        clock: {
          elapsedTime: 0,
        },
        activeIncidents: new Map(incidents.map(item => [item.id, item])),
        scenarioById,
      }),
    [incidents]
  );
  const query = search.trim().toLocaleLowerCase();
  const groups = facilityGroups.map(group => ({
    ...group,
    assets: visibleAssets.filter(
      asset =>
        group.matches(asset) &&
        (!query ||
          [asset.id, assetDisplayId(asset.id), asset.name, asset.type].some(value =>
            String(value ?? '')
              .toLocaleLowerCase()
              .includes(query)
          ))
    ),
  }));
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
  const resultCount = groups.reduce((sum, group) => sum + group.assets.length, 0);
  return (
    <div className={uiClass('equipment-catalog')} aria-label="전체 층 및 시설별 설비">
      {browsable && (
        <div className={uiClass('equipment-catalog-heading')}>
          <h2>{title}</h2>
          {statusFilter !== 'all' && (
            <span className={uiClass(`equipment-catalog-filter ${statusFilter}`)}>
              {equipmentStatusLabels[statusFilter]} 설비
            </span>
          )}
          <span>
            {query
              ? `검색 결과 ${resultCount}개`
              : `${statusFilter === 'all' ? facilityGroups.length : groups.filter(group => group.assets.length).length}개 구역 · ${resultCount}개 설비`}
          </span>
        </div>
      )}
      {groups
        .filter(group => group.assets.length || (browsable && !query && statusFilter === 'all'))
        .map(group => (
          <section
            className={uiClass('equipment-catalog-group')}
            key={group.id}
            aria-labelledby={`catalog-${group.id}`}
          >
            <header>
              <span>{group.id}</span>
              <div>
                <h3 id={`catalog-${group.id}`}>{group.name}</h3>
                <small>{group.assets.length}개 설비</small>
              </div>
            </header>
            <div className={uiClass('equipment-catalog-assets')}>
              {group.assets.map(asset => {
                const inProgress =
                  showScenarioProgress &&
                  (activeTargetIds?.includes(asset.id) ||
                    selectors.getAssetIssues(asset.id).some(issue => issue.scenario.training));
                const status = selectors.getAssetStatus(asset);
                const tone = equipmentStatusKey(status);
                const displayId = asset.displayId ?? assetDisplayId(asset.id);
                const statusLabel = inProgress ? `${status}, 시나리오 진행 중` : status;
                const ipAddress = showIpAddress ? asset.ipAddress : undefined;
                const cardLabel = [displayId, asset.name, ipAddress, statusLabel]
                  .filter(Boolean)
                  .join(', ');
                const link = getAssetLink?.(asset);
                const press = link ? null : getAssetPress?.(asset);
                const CardTag = link ? Link : press ? 'button' : Card;
                return (
                  <CardTag
                    to={link || undefined}
                    type={press || (clickable && !link) ? 'button' : undefined}
                    key={asset.id}
                    data-asset-id={asset.id}
                    data-mock-active={inProgress || undefined}
                    aria-current={highlightedAssetId === asset.id || undefined}
                    className={uiClass(
                      `equipment-catalog-asset ${tone}${highlightedAssetId === asset.id ? ' outline-2 outline-offset-2 outline-[#8dd4ff]' : ''}`
                    )}
                    onClick={
                      press?.onPress ??
                      (clickable && !link ? () => onSelectAsset(group.id, asset) : undefined)
                    }
                    aria-label={
                      link
                        ? `${cardLabel}, 시나리오 자세히 보기`
                        : press
                          ? `${cardLabel}, ${press.label}`
                          : clickable
                            ? `${cardLabel}, 상세 보기`
                            : undefined
                    }
                  >
                    <div className={uiClass('equipment-catalog-asset-name')}>
                      <strong>{displayId}</strong>
                      <small>{asset.name.replace(asset.id, '').trim() || asset.type}</small>
                      {ipAddress && <small>IP {ipAddress}</small>}
                    </div>
                    <div className={uiClass('equipment-catalog-model')}>
                      {thumbnails[asset.id] ? (
                        <img
                          src={thumbnails[asset.id]}
                          alt=""
                          width="220"
                          height="180"
                          loading="lazy"
                        />
                      ) : (
                        <span>
                          {thumbnailState === 'loading' && !(asset.id in thumbnails)
                            ? '모델 준비 중'
                            : asset.type}
                        </span>
                      )}
                    </div>
                    <span className={uiClass('equipment-catalog-status')}>
                      <i />
                      {status}
                    </span>
                    {inProgress && (
                      <span className="mt-1 text-center text-xs font-medium text-[#eac476]">
                        시나리오 진행 중
                      </span>
                    )}
                  </CardTag>
                );
              })}
              {!group.assets.length && (
                <p className={uiClass('equipment-catalog-empty')}>등록된 설비가 없습니다.</p>
              )}
            </div>
          </section>
        ))}
      {!resultCount && (query || statusFilter !== 'all') && (
        <p className={uiClass('equipment-catalog-empty')} role="status">
          {query
            ? '검색 조건과 일치하는 설비가 없습니다.'
            : `선택한 구역에 ${equipmentStatusLabels[statusFilter]} 상태의 설비가 없습니다.`}
        </p>
      )}
    </div>
  );
}
