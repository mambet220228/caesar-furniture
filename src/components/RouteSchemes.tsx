import { CarFront, Footprints } from "lucide-react";
import { COMPANY } from "@/lib/company";

function WalkingScheme() {
  return (
    <svg viewBox="0 0 520 250" role="img" aria-label="Схема пешком от станции Тайнинская до CAESAR FURNITURE" className="h-auto w-full">
      <defs>
        <marker id="walk-arrow" markerWidth="10" markerHeight="10" refX="7" refY="3" orient="auto" markerUnits="strokeWidth">
          <path d="M0,0 L0,6 L8,3 z" fill="#C8A45D" />
        </marker>
      </defs>
      <rect x="1" y="1" width="518" height="248" rx="18" fill="#151518" stroke="#2C2C34" />
      <path d="M70 185 H450" stroke="#2C2C34" strokeWidth="28" strokeLinecap="round" />
      <path d="M250 185 V70 H430" stroke="#2C2C34" strokeWidth="28" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M70 185 H250 V70 H430" fill="none" stroke="#C8A45D" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" markerEnd="url(#walk-arrow)" />
      <circle cx="70" cy="185" r="13" fill="#0B0B0D" stroke="#E1C785" strokeWidth="4" />
      <circle cx="430" cy="70" r="13" fill="#C8A45D" stroke="#E1C785" strokeWidth="4" />
      <text x="42" y="225" fill="#F4F1EA" fontSize="15" fontWeight="700">Тайнинская</text>
      <text x="42" y="243" fill="#A6A19A" fontSize="11">платформа 1</text>
      <text x="350" y="42" fill="#F4F1EA" fontSize="15" fontWeight="700">CAESAR</text>
      <text x="350" y="59" fill="#C8A45D" fontSize="11">Щербакова, 5</text>
      <text x="270" y="112" fill="#A6A19A" fontSize="12">поворот направо</text>
      <text x="120" y="165" fill="#A6A19A" fontSize="12">прямо</text>
    </svg>
  );
}

function CarScheme() {
  return (
    <svg viewBox="0 0 520 250" role="img" aria-label="Схема подъезда на автомобиле к CAESAR FURNITURE" className="h-auto w-full">
      <defs>
        <marker id="car-arrow" markerWidth="10" markerHeight="10" refX="7" refY="3" orient="auto" markerUnits="strokeWidth">
          <path d="M0,0 L0,6 L8,3 z" fill="#7FB3A7" />
        </marker>
      </defs>
      <rect x="1" y="1" width="518" height="248" rx="18" fill="#151518" stroke="#2C2C34" />
      <path d="M55 80 H465" stroke="#2C2C34" strokeWidth="34" strokeLinecap="round" />
      <path d="M360 80 V190" stroke="#2C2C34" strokeWidth="30" strokeLinecap="round" />
      <path d="M55 80 H360 V190" fill="none" stroke="#7FB3A7" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" markerEnd="url(#car-arrow)" />
      <circle cx="55" cy="80" r="12" fill="#0B0B0D" stroke="#7FB3A7" strokeWidth="4" />
      <rect x="326" y="166" width="68" height="48" rx="8" fill="#C8A45D" stroke="#E1C785" strokeWidth="3" />
      <text x="32" y="48" fill="#F4F1EA" fontSize="14" fontWeight="700">Новомытищинский проспект</text>
      <text x="378" y="145" fill="#F4F1EA" fontSize="13" fontWeight="700">Щербакова, 5</text>
      <text x="378" y="162" fill="#A6A19A" fontSize="11">подъезд и парковка</text>
      <text x="150" y="65" fill="#A6A19A" fontSize="12">съезд на Щербакова</text>
    </svg>
  );
}

export function RouteSchemes() {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <article className="card overflow-hidden p-4 sm:p-5">
        <div className="mb-4 flex items-center gap-2">
          <Footprints className="h-4 w-4 text-gold" aria-hidden />
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-bone">Пешком от станции</h2>
        </div>
        <WalkingScheme />
        <p className="mt-3 text-xs leading-relaxed text-mute">{COMPANY.walkingRoute}</p>
      </article>
      <article className="card overflow-hidden p-4 sm:p-5">
        <div className="mb-4 flex items-center gap-2">
          <CarFront className="h-4 w-4 text-gold" aria-hidden />
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-bone">На автомобиле</h2>
        </div>
        <CarScheme />
        <p className="mt-3 text-xs leading-relaxed text-mute">{COMPANY.carRoute}</p>
      </article>
    </div>
  );
}
