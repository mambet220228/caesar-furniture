'use client';
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import type { LeafletMouseEvent, LeafletEvent } from 'leaflet';
import { useState } from 'react';
import { STORE_CONFIG } from '@/lib/store-settings';

type Point = [number, number];
const demoCenter: Point = [55.751244, 37.618423];
function MapControls() {
  const map = useMap();
  return <div className="map-controls"><button type="button" aria-label="Приблизить карту" onClick={() => map.zoomIn()}>+</button><button type="button" aria-label="Отдалить карту" onClick={() => map.zoomOut()}>−</button></div>;
}
function MapPicker({ onPick }: { onPick: (point: Point) => void }) {
  useMapEvents({ click(event: LeafletMouseEvent) { onPick([event.latlng.lat, event.latlng.lng]); } });
  return null;
}
export default function LeafletMap() {
  const [point, setPoint] = useState<Point>(demoCenter);
  const [message, setMessage] = useState('Демо-ориентир в центре Москвы — замените его координатами магазина.');
  const movePin = (event: LeafletEvent) => {
    const marker = event.target;
    const position = marker.getLatLng();
    setPoint([position.lat, position.lng]);
    setMessage('Выбранная демонстрационная точка. Сохраните реальные координаты магазина в настройках проекта.');
  };
  return <div className="map-card"><div className="map-caption"><span><b>Карта и точка магазина</b><small>{message}</small></span><span className="map-coords">{point[0].toFixed(5)}, {point[1].toFixed(5)}</span></div><MapContainer center={point} zoom={12} scrollWheelZoom={false} className="leaflet-map" aria-label="Интерактивная карта">
    <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
    <MapControls /><MapPicker onPick={next => { setPoint(next); setMessage('Демо-точка перемещена кликом по карте.'); }} />
    <Marker position={point} draggable eventHandlers={{ dragend: movePin }}><Popup><b>{STORE_CONFIG.name}</b><br/>Демо-метка — перетащите её или нажмите на карту.</Popup></Marker>
  </MapContainer><p className="map-disclaimer">Метка условная. Карта использует OpenStreetMap и загружается при наличии интернета; реальные координаты магазина нужно указать отдельно.</p></div>;
}
