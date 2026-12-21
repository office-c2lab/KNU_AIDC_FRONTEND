import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { panelSurface, panelTab } from '../digital-twin/components/uiStyles.js';
import { formatReading, panelNames, statusTone } from './controlDashboardData.js';

const statusClasses = {
  normal: 'text-[#73e1c0]',
  warning: 'text-[#eac476]',
  fault: 'text-[#ff8188]',
};
const columns = ['설비', '위치', '상태', '온도', '소비 전력'];

export default function ControlDashboardDetails({ selection, data, onClose }) {
  const dialog = useRef(null);
  const open = Boolean(selection);
  useEffect(() => {
    if (open) dialog.current?.showModal();
  }, [open]);

  const panel = selection?.panel;
  const asset = selection?.assetId ? data.byId.get(selection.assetId) : null;
  const rows = asset ? [asset] : (data.groups[panel] ?? []);
  return (
    <dialog
      ref={dialog}
      aria-labelledby="control-detail-title"
      onClose={onClose}
      className={`${panelSurface} fixed inset-0 m-auto w-[min(740px,calc(100%_-_32px))] max-h-[80dvh] overflow-auto rounded-lg p-0 text-[#e8f3ff] backdrop:bg-[#030a15b5]`}
    >
      <header className="flex items-center justify-between gap-3 border-b border-[#304a68] px-5 py-3.5">
        <h2 id="control-detail-title" className="text-lg font-semibold">
          {panelNames[panel]} 상세{asset ? ` · ${asset.id}` : ''}
        </h2>
        <form method="dialog">
          <button
            type="submit"
            aria-label="상세 닫기"
            className={`${panelTab} grid size-9 place-items-center rounded-md`}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </form>
      </header>
      <div className="overflow-x-auto px-5 py-4">
        {rows.length ? (
          <table className="w-full min-w-[430px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#304a68] text-xs text-[#a8bfd6]">
                {columns.map(column => (
                  <th scope="col" key={column} className="px-2.5 py-2.5 font-semibold">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#304a6866]">
              {rows.map(row => (
                <tr key={row.id}>
                  <th className="px-2.5 py-2.5 text-left font-semibold" scope="row">
                    {row.id}
                    <small className="block font-normal text-[#a8bfd6]">{row.name}</small>
                  </th>
                  <td className="px-2.5 py-2.5">{row.location}</td>
                  <td
                    className={`px-2.5 py-2.5 whitespace-nowrap ${statusClasses[statusTone(row.status)]}`}
                  >
                    {row.status}
                  </td>
                  <td className="px-2.5 py-2.5 whitespace-nowrap tabular-nums">
                    {formatReading(row.temp, 1)} °C
                  </td>
                  <td className="px-2.5 py-2.5 whitespace-nowrap tabular-nums">
                    {formatReading(row.power, 2)} kW
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="py-5 text-center text-sm text-[#a8bfd6]">표시할 설비가 없습니다.</p>
        )}
      </div>
    </dialog>
  );
}
