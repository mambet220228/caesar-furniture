"use client";

import { useEffect, useRef, useState } from "react";
import type * as Leaflet from "leaflet";
import { MapPin, Navigation, RotateCcw } from "lucide-react";
import { COMPANY } from "@/lib/company";
import "leaflet/dist/leaflet.css";

type Point = { lat: number; lng: number };

export function InteractiveMap() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<Leaflet.Map | null>(null);
  const deliveryMarkerRef = useRef<Leaflet.Marker | null>(null);
  const [delivery, setDelivery] = useState<Point | null>(null);
  const [ready, setReady] = useState(false);
  const [offline, setOffline] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let map: Leaflet.Map | null = null;
    let tileTimer: number | undefined;

    const init = async () => {
      try {
        const L = await import("leaflet");
        if (cancelled || !containerRef.current) return;
        map = L.map(containerRef.current, {
          center: [COMPANY.coordinates.lat, COMPANY.coordinates.lng],
          zoom: 15,
          scrollWheelZoom: false,
        });
        mapRef.current = map;

        let tilesLoaded = false;
        let tileErrors = 0;
        const tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: "&copy; OpenStreetMap",
        });
        tiles.on("tileload", () => {
          tilesLoaded = true;
          if (!cancelled) setOffline(false);
        });
        tiles.on("tileerror", () => {
          tileErrors += 1;
          if (!tilesLoaded && tileErrors >= 2 && !cancelled) setOffline(true);
        });
        tiles.addTo(map);
        tileTimer = window.setTimeout(() => {
          if (!tilesLoaded && !cancelled) setOffline(true);
        }, 6000);

        const icon = L.divIcon({
          className: "caesar-map-marker",
          html: '<span class="caesar-map-marker__pin"><span class="caesar-map-marker__dot"></span></span>',
          iconSize: [34, 34],
          iconAnchor: [17, 34],
          popupAnchor: [0, -32],
        });

        L.marker([COMPANY.coordinates.lat, COMPANY.coordinates.lng], { icon })
          .addTo(map)
          .bindPopup("<strong>CAESAR FURNITURE</strong><br>Мытищи, ул. Щербакова, 5");

        map.on("click", (event) => {
          if (!map) return;
          const point = { lat: event.latlng.lat, lng: event.latlng.lng };
          deliveryMarkerRef.current?.remove();
          deliveryMarkerRef.current = L.marker(event.latlng, { icon }).addTo(map).bindPopup("Метка доставки");
          setDelivery(point);
        });

        setReady(true);
        setTimeout(() => map?.invalidateSize(), 100);
      } catch {
        if (!cancelled) setError("Не удалось загрузить интерактивную карту. Ниже доступна статичная схема проезда.");
      }
    };

    void init();
    return () => {
      cancelled = true;
      if (tileTimer) window.clearTimeout(tileTimer);
      map?.remove();
      mapRef.current = null;
      deliveryMarkerRef.current = null;
    };
  }, []);

  const reset = () => {
    deliveryMarkerRef.current?.remove();
    deliveryMarkerRef.current = null;
    setDelivery(null);
  };

  const routeUrl = delivery
    ? `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${COMPANY.coordinates.lat}%2C${COMPANY.coordinates.lng}%3B${delivery.lat}%2C${delivery.lng}`
    : COMPANY.mapUrl;

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-lift">
      <div className="relative">
        <div
          ref={containerRef}
          className="h-[360px] w-full sm:h-[440px]"
          style={{
            backgroundImage: "url('/images/showroom-map.svg')",
            backgroundSize: "cover",
            backgroundPosition: "center",
            backgroundColor: "#17171B",
          }}
          aria-label="Интерактивная карта CAESAR FURNITURE"
        />
        {offline && ready && !error ? (
          <div className="pointer-events-none absolute left-3 top-3 rounded-full border border-gold/30 bg-void/85 px-3 py-1.5 text-[0.65rem] font-semibold text-gold-2 backdrop-blur">
            Офлайн-схема · точная карта доступна при подключении
          </div>
        ) : null}
        {!ready && !error ? (
          <div className="absolute inset-0 grid place-items-center bg-stone/90 text-sm text-mute">
            Загружаем карту…
          </div>
        ) : null}
        {error ? (
          <div className="absolute inset-0 grid place-items-center bg-stone/95 p-6 text-center text-sm text-mute">
            {error}
          </div>
        ) : null}
      </div>

      <div className="flex flex-col gap-3 border-t border-line p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2 text-xs text-mute">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden />
          <span>
            {delivery
              ? `Метка доставки: ${delivery.lat.toFixed(5)}, ${delivery.lng.toFixed(5)}`
              : "Нажмите на карту, чтобы поставить метку доставки."}
          </span>
        </div>
        <div className="flex shrink-0 gap-2">
          {delivery ? (
            <button type="button" onClick={reset} className="btn btn-ghost !min-h-10 !px-3 !text-[0.6rem]">
              <RotateCcw className="h-3.5 w-3.5 text-gold" aria-hidden />
              Сбросить
            </button>
          ) : null}
          <a
            href={routeUrl}
            target="_blank"
            rel="noreferrer"
            className="btn btn-gold !min-h-10 !px-4 !text-[0.6rem]"
          >
            <Navigation className="h-3.5 w-3.5" aria-hidden />
            {delivery ? "Построить маршрут" : "Открыть карту"}
          </a>
        </div>
      </div>
    </div>
  );
}
