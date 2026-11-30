/**
 * Barras por dia (últimos 30 dias), uma série só: o título do gráfico diz o que é, sem
 * legenda. Cada barra tem a dica com o dia e o número (passar o mouse ou focar), e a tabela
 * com os mesmos números fica logo abaixo, para leitores de tela e para conferir.
 */
import type { DayCount } from '@/lib/types';

const W = 600;
const H = 140;
const GAP = 2;

const dayLabel = (day: string) => {
  const [, month, date] = day.split('-');
  return `${date}/${month}`;
};

export function DailyBars({ title, days, field, unit }: { title: string; days: DayCount[]; field: 'signups' | 'active'; unit: string }) {
  const values = days.map((d) => d[field]);
  const max = Math.max(1, ...values);
  const peak = Math.max(0, ...values);
  // Somar pessoas ativas de dias diferentes contaria a mesma pessoa várias vezes: só os cadastros somam.
  const total = values.reduce((a, b) => a + b, 0);
  const slot = W / Math.max(1, days.length);
  const bar = Math.max(2, slot - GAP);
  // Linhas de grade recessivas: no topo e no meio da escala.
  const ticks = max > 1 ? [max, Math.round(max / 2)] : [max];

  return (
    <figure className="rounded-2xl border border-ivory-300 bg-white p-5">
      <figcaption className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-bold text-navy-900">{title}</span>
        <span className="text-sm text-graphite-500">
          {field === 'signups' ? `${total.toLocaleString('pt-BR')} em 30 dias` : `pico de ${peak.toLocaleString('pt-BR')} num dia`} · hoje{' '}
          {(values.at(-1) ?? 0).toLocaleString('pt-BR')}
        </span>
      </figcaption>
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H + 18}`} className="h-auto w-full overflow-visible" role="img" aria-label={`${title}: gráfico de barras dos últimos 30 dias`}>
          {ticks.map((tick) => {
            const y = H - (tick / max) * H;
            return (
              <g key={tick}>
                <line x1={0} x2={W} y1={y} y2={y} className="stroke-ivory-300" strokeWidth={1} strokeDasharray="3 4" />
                <text x={W} y={y - 4} textAnchor="end" className="fill-graphite-500 text-[11px]">
                  {tick.toLocaleString('pt-BR')}
                </text>
              </g>
            );
          })}
          <line x1={0} x2={W} y1={H} y2={H} className="stroke-ivory-400" strokeWidth={1} />
          {days.map((d, i) => {
            const value = d[field];
            const h = value ? Math.max(3, (value / max) * H) : 0;
            const x = i * slot + GAP / 2;
            return (
              <g key={d.day} className="group" tabIndex={0} aria-label={`${dayLabel(d.day)}: ${value} ${unit}`}>
                {/* Área de toque maior que a barra. */}
                <rect x={i * slot} y={0} width={slot} height={H} fill="transparent" />
                {h ? (
                  <path
                    d={`M${x},${H} V${H - h + Math.min(4, h)} q0,-${Math.min(4, h)} ${Math.min(4, bar / 2)},-${Math.min(4, h)} H${x + bar - Math.min(4, bar / 2)} q${Math.min(4, bar / 2)},0 ${Math.min(4, bar / 2)},${Math.min(4, h)} V${H} Z`}
                    className="fill-blue-500 group-hover:fill-navy-700 group-focus:fill-navy-700"
                  />
                ) : null}
                <title>{`${dayLabel(d.day)}: ${value.toLocaleString('pt-BR')} ${unit}`}</title>
              </g>
            );
          })}
          {[0, Math.floor(days.length / 2), days.length - 1].map((i) =>
            days[i] ? (
              <text
                key={i}
                x={i * slot + slot / 2}
                y={H + 14}
                textAnchor={i === 0 ? 'start' : i === days.length - 1 ? 'end' : 'middle'}
                className="fill-graphite-500 text-[11px]">
                {i === days.length - 1 ? 'hoje' : dayLabel(days[i].day)}
              </text>
            ) : null,
          )}
        </svg>
      </div>
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer text-graphite-500">Ver em tabela</summary>
        <table className="mt-2 w-full text-left">
          <thead className="text-xs text-graphite-500">
            <tr>
              <th scope="col" className="py-1">Dia</th>
              <th scope="col" className="py-1 text-right">{unit}</th>
            </tr>
          </thead>
          <tbody>
            {[...days].reverse().map((d) => (
              <tr key={d.day} className="border-t border-ivory-200">
                <td className="py-1">{dayLabel(d.day)}</td>
                <td className="py-1 text-right tabular-nums">{d[field].toLocaleString('pt-BR')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
