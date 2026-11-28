import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useMemo } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Circle, MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { Link } from 'react-router-dom';
import { mediaUrl } from '@/lib/api';
import { MAP_CENTER, PLACE_META } from '@/lib/constants';
import { distance, priceLabel, shortMoney } from '@/lib/format';
import type { Benefit, MapPin } from '@/types';

// Teselas configurables por .env. Por defecto OpenStreetMap (no requiere API key).
const TILE_URL = import.meta.env.VITE_MAP_TILES || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_ATTR =
  import.meta.env.VITE_MAP_ATTRIBUTION || '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

function priceIcon(pin: MapPin, active: boolean) {
  return L.divIcon({
    className: '',
    iconSize: [0, 0],
    html: `<span class="price-pin ${pin.verified ? 'verified' : ''} ${active ? 'active' : ''}">${shortMoney(pin.price, pin.currency)}</span>`,
  });
}

function poiIcon(b: Benefit) {
  const M = PLACE_META[b.category];
  const svg = renderToStaticMarkup(<M.icon size={14} color="#fff" strokeWidth={2.4} />);
  return L.divIcon({
    className: '',
    iconSize: [0, 0],
    html: `<span class="poi-pin" style="background:${M.color}">${svg}</span>`,
  });
}

const homeIcon = L.divIcon({
  className: '',
  iconSize: [0, 0],
  html: `<span style="transform:translate(-50%,-100%);display:block">
    <svg width="38" height="46" viewBox="0 0 38 46"><path d="M19 0C8.5 0 0 8.3 0 18.6 0 32.5 19 46 19 46s19-13.5 19-27.4C38 8.3 29.5 0 19 0Z" fill="#E86A17"/><path d="M19 9 10 16v11h18V16l-9-7Z" fill="#fff"/></svg></span>`,
});

function FitBounds({ points }: { points: [number, number][] }) {
  const map = useMap();
  const key = points.map((p) => p.join(',')).join('|');
  useEffect(() => {
    if (!points.length) return;
    if (points.length === 1) map.setView(points[0], 15);
    else map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 15 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return null;
}

function BoundsWatcher({ onChange }: { onChange: (bounds: string) => void }) {
  const map = useMapEvents({
    moveend: () => {
      const b = map.getBounds();
      onChange([b.getSouth(), b.getWest(), b.getNorth(), b.getEast()].map((v) => v.toFixed(5)).join(','));
    },
  });
  return null;
}

export function PropertiesMap({
  pins,
  activeId,
  onSelect,
  fit = true,
  onBoundsChange,
  className = 'h-full w-full',
}: {
  pins: MapPin[];
  activeId?: string | null;
  onSelect?: (id: string) => void;
  fit?: boolean;
  onBoundsChange?: (b: string) => void;
  className?: string;
}) {
  const points = useMemo(() => pins.map((p) => [p.latitude, p.longitude] as [number, number]), [pins]);
  return (
    <MapContainer center={MAP_CENTER} zoom={13} scrollWheelZoom className={className}>
      <TileLayer url={TILE_URL} attribution={TILE_ATTR} />
      {fit && <FitBounds points={points} />}
      {onBoundsChange && <BoundsWatcher onChange={onBoundsChange} />}
      {pins.map((p) => (
        <Marker
          key={p.id}
          position={[p.latitude, p.longitude]}
          icon={priceIcon(p, activeId === p.id)}
          zIndexOffset={activeId === p.id ? 1000 : 0}
          eventHandlers={{ click: () => onSelect?.(p.id) }}
        >
          <Popup closeButton={false}>
            <Link to={`/app/inmueble/${p.id}`} className="block w-52 !text-navy-800 no-underline">
              <img src={mediaUrl(p.coverUrl)} alt="" className="mb-2 h-28 w-full rounded-lg object-cover" onError={(e) => ((e.currentTarget.src = '/placeholder-property.svg'))} />
              <strong className="block text-sm">{priceLabel(p.price, p.currency, p.modality)}</strong>
              <span className="line-clamp-2 text-xs text-slate-500">{p.title}</span>
            </Link>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}

export function NeighborhoodMap({
  lat,
  lng,
  benefits,
  approximate,
  className = 'h-80 w-full',
}: {
  lat: number;
  lng: number;
  benefits: Benefit[];
  approximate?: boolean;
  className?: string;
}) {
  const points = useMemo(
    () => [[lat, lng] as [number, number], ...benefits.map((b) => [b.latitude, b.longitude] as [number, number])],
    [lat, lng, benefits],
  );
  return (
    <MapContainer center={[lat, lng]} zoom={15} scrollWheelZoom={false} className={className}>
      <TileLayer url={TILE_URL} attribution={TILE_ATTR} />
      <FitBounds points={points} />
      {approximate ? (
        <Circle center={[lat, lng]} radius={180} pathOptions={{ color: '#E86A17', fillColor: '#E86A17', fillOpacity: 0.18 }} />
      ) : (
        <Marker position={[lat, lng]} icon={homeIcon} />
      )}
      {benefits.map((b) => (
        <Marker key={`${b.category}-${b.name}`} position={[b.latitude, b.longitude]} icon={poiIcon(b)}>
          <Popup closeButton={false}>
            <strong className="block text-sm">{b.name}</strong>
            <span className="text-xs text-slate-500">
              {PLACE_META[b.category].label} · {distance(b.distanceM)} · {b.walkMin} min a pie
            </span>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}

function ClickHandler({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({ click: (e) => onPick(e.latlng.lat, e.latlng.lng) });
  return null;
}

function Recenter({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng], Math.max(map.getZoom(), 15));
  }, [lat, lng, map]);
  return null;
}

export function LocationPicker({
  lat,
  lng,
  onChange,
  className = 'h-72 w-full',
}: {
  lat: number;
  lng: number;
  onChange: (lat: number, lng: number) => void;
  className?: string;
}) {
  return (
    <MapContainer center={[lat, lng]} zoom={15} className={className}>
      <TileLayer url={TILE_URL} attribution={TILE_ATTR} />
      <Recenter lat={lat} lng={lng} />
      <ClickHandler onPick={onChange} />
      <Marker
        position={[lat, lng]}
        icon={homeIcon}
        draggable
        eventHandlers={{
          dragend: (e) => {
            const ll = (e.target as L.Marker).getLatLng();
            onChange(ll.lat, ll.lng);
          },
        }}
      />
    </MapContainer>
  );
}
