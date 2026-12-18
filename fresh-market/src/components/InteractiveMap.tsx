'use client';
import dynamic from 'next/dynamic';
const LeafletMap = dynamic(() => import('./LeafletMap'), { ssr: false, loading: () => <div className="map-loading">Загружаем карту…</div> });
export default function InteractiveMap() { return <LeafletMap/>; }
