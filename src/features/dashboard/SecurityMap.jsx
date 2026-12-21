import { geoNaturalEarth1, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import world from 'world-atlas/land-110m.json';

const destination = [127.73, 37.87];
const sources = [
  { ip: '192.0.2.81', coordinates: [-96, 38], label: '북미' },
  { ip: '203.0.113.24', coordinates: [12, 49], label: '유럽' },
  { ip: '198.51.100.7', coordinates: [-58, -18], label: '남미' },
];

const width = 480;
const height = 228;
const projection = geoNaturalEarth1().fitExtent(
  [
    [8, 5],
    [width - 8, height - 4],
  ],
  { type: 'Sphere' }
);
const path = geoPath(projection);
const mapOutline = path(feature(world, world.objects.land));
const [targetX, targetY] = projection(destination);
const routes = sources.map(source => ({
  ...source,
  point: projection(source.coordinates),
  arc: path({ type: 'LineString', coordinates: [source.coordinates, destination] }),
}));

export default function SecurityMap({ target = 'FW-01', onSelectTarget }) {
  return (
    <figure className="grid min-h-[180px] flex-1 content-center gap-1">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full max-h-[244px]"
        role="img"
        aria-label={`정보보안 지도 목업. 북미, 유럽, 남미에서 ${target}으로 향하는 예시 경로`}
      >
        <path d={mapOutline} fill="#19324e" stroke="#223f5a" strokeWidth=".35" />
        {routes.map(({ ip, point: [x, y], arc }) => (
          <g key={ip}>
            <path d={arc} fill="none" stroke="#eac476" strokeWidth="1.5" strokeDasharray="5 5" />
            <circle cx={x} cy={y} r={3.2} fill="#eac476" />
            <text
              x={x}
              y={y + 14}
              textAnchor="middle"
              fill="#dceafa"
              fontSize="9.5"
              fontFamily="monospace"
              paintOrder="stroke"
              stroke="#0a1728"
              strokeWidth="2"
            >
              {ip}
            </text>
          </g>
        ))}
        <circle
          cx={targetX}
          cy={targetY}
          r={10}
          stroke="#74c6fd"
          strokeOpacity=".45"
          fill="#143353"
        />
        <circle cx={targetX} cy={targetY} r={3.7} fill="#9dd1ff" />
        <text
          x={targetX}
          y={targetY + 20}
          textAnchor="middle"
          fontWeight="600"
          fill="#e0efff"
          fontSize="10"
          fontFamily="monospace"
          paintOrder="stroke"
          stroke="#0a1728"
          strokeWidth="4"
        >
          {target}
        </text>
      </svg>
      <figcaption className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-[#9bb3ce]">
        <span>예시 경로 · 목업</span>
        <button
          type="button"
          className="px-1 py-0.5 text-xs text-[#b5d6f4] hover:text-white"
          onClick={onSelectTarget}
        >
          {target} 보기 ›
        </button>
      </figcaption>
    </figure>
  );
}
