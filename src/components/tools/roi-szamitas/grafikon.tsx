import { ft } from "../kozos.tsx";

const SZ = 640;
const M = 200;
const BAL = 8;
const ALSO = 22;

// Halmozott eredmény hónapról hónapra. Ahol a vonal átlépi a nullát, ott térül meg a projekt.
export function Grafikon({ adatsor, megterules }: { adatsor: { honap: number; ft: number }[]; megterules: number | null }) {
  const ertekek = adatsor.map((p) => p.ft);
  const min = Math.min(...ertekek, 0);
  const max = Math.max(...ertekek, 0);
  const x = (honap: number) => BAL + (honap / (adatsor.length - 1)) * (SZ - 2 * BAL);
  const y = (ertek: number) => 10 + ((max - ertek) / (max - min || 1)) * (M - ALSO - 20);
  const vonal = adatsor.map((p) => `${x(p.honap)},${y(p.ft)}`).join(" ");
  const pont = megterules === null ? undefined : adatsor[megterules];
  const jobbra = !pont || x(pont.honap) < SZ * 0.7; // a felirat a vonal üres oldalára kerül

  return (
    <svg className="grafikon" viewBox={`0 0 ${SZ} ${M}`} role="img" aria-label="Halmozott eredmény hónapokra bontva">
      <line className="nulla" x1={BAL} x2={SZ - BAL} y1={y(0)} y2={y(0)} />
      <polyline className="vonal" points={vonal} />
      {adatsor.map((p) => (
        <circle key={p.honap} className="erzekeny" cx={x(p.honap)} cy={y(p.ft)} r={8}>
          <title>{`${p.honap}. hónap: ${ft(p.ft)}`}</title>
        </circle>
      ))}
      {pont && (
        <>
          <circle className="jelolo" cx={x(pont.honap)} cy={y(pont.ft)} r={5} />
          <text x={x(pont.honap) + (jobbra ? 12 : -12)} y={y(pont.ft) + (jobbra ? 20 : -12)} textAnchor={jobbra ? "start" : "end"}>megtérülés: {pont.honap}. hónap</text>
        </>
      )}
      {adatsor.filter((p) => p.honap % 6 === 0).map((p) => (
        <text key={p.honap} className="tengely" x={x(p.honap)} y={M - 4} textAnchor={p.honap === 0 ? "start" : p.honap === adatsor.length - 1 ? "end" : "middle"}>
          {p.honap}. hó
        </text>
      ))}
    </svg>
  );
}
