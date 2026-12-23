import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Google Maps when VITE_GOOGLE_MAPS_API_KEY is set; otherwise (or if the key is rejected) OpenStreetMap via Leaflet.
const KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY?.trim();
const INDIA = { lat: 20.5937, lng: 78.9629 };
let googlePromise = null;
let authFailed = false;
const authListeners = new Set();

function loadGoogle() {
  if (!KEY || authFailed) return Promise.reject(new Error('Google Maps unavailable'));
  if (window.google?.maps?.Map) return Promise.resolve(window.google.maps);
  googlePromise ||= new Promise((resolve, reject) => {
    window.gm_authFailure = () => { authFailed = true; authListeners.forEach(fn => fn()); };
    window.__anMapsReady = () => resolve(window.google.maps);
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(KEY)}&loading=async&callback=__anMapsReady`;
    script.async = true;
    script.onerror = () => { googlePromise = null; reject(new Error('Google Maps failed to load')); };
    document.head.appendChild(script);
  });
  return googlePromise;
}

// Manual location search: Google Geocoder when available, else OpenStreetMap Nominatim (on demand only).
export async function geocode(text) {
  try {
    const maps = await loadGoogle();
    const { results } = await new maps.Geocoder().geocode({ address: text });
    const r = results[0];
    if (r) return { lat: r.geometry.location.lat(), lng: r.geometry.location.lng(), label: r.formatted_address };
  } catch { /* fall through */ }
  const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(text)}`);
  const [hit] = await res.json();
  return hit ? { lat: Number(hit.lat), lng: Number(hit.lon), label: hit.display_name } : null;
}

export const directionsUrl = (to, from) =>
  `https://www.google.com/maps/dir/?api=1&destination=${to.lat},${to.lng}${from ? `&origin=${from.lat},${from.lng}` : ''}`;

// Built with textContent so showroom-supplied text is never interpreted as HTML.
function popupNode(marker) {
  const root = document.createElement('div');
  root.style.cssText = 'min-width:190px;max-width:260px';
  const add = (tag, text, css = '') => { const el = document.createElement(tag); el.textContent = text; el.style.cssText = css; root.appendChild(el); return el; };
  add('strong', marker.title, 'display:block;font-size:14px');
  (marker.lines || []).filter(Boolean).forEach(line => add('div', line, 'margin-top:3px'));
  (marker.links || []).forEach(link => {
    const a = add('a', link.label, 'display:inline-block;margin:6px 10px 0 0;font-weight:700');
    a.href = link.href;
    if (/^https?:/.test(link.href)) { a.target = '_blank'; a.rel = 'noreferrer'; }
  });
  return root;
}

const zoomFor = km => (!km ? 12 : Math.max(2, Math.min(13, Math.round(Math.log2(12000 / km)) + 2)));

export default function MapView({ center, markers = [], me, radiusKm, selectedId, onSelect, onPick, height = 520 }) {
  const box = useRef(null);
  const map = useRef(null);
  const layers = useRef([]);
  const handlers = useRef({});
  handlers.current = { onSelect, onPick };
  const [provider, setProvider] = useState(KEY && !authFailed ? 'google' : 'osm');
  const [ready, setReady] = useState(0);

  useEffect(() => {
    const onFail = () => setProvider('osm');
    authListeners.add(onFail);
    return () => authListeners.delete(onFail);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const el = document.createElement('div');
    el.style.cssText = 'height:100%;width:100%';
    box.current.replaceChildren(el);
    const start = center || INDIA;
    if (provider === 'google') {
      loadGoogle().then(maps => {
        if (cancelled) return;
        const instance = new maps.Map(el, { center: start, zoom: center ? 11 : 5, mapTypeControl: false, streetViewControl: false, fullscreenControl: true });
        instance.addListener('click', e => handlers.current.onPick?.({ lat: e.latLng.lat(), lng: e.latLng.lng() }));
        map.current = { kind: 'google', maps, instance, info: new maps.InfoWindow() };
        setReady(v => v + 1);
      }).catch(() => !cancelled && setProvider('osm'));
    } else {
      const instance = L.map(el).setView([start.lat, start.lng], center ? 11 : 5);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap contributors' }).addTo(instance);
      instance.on('click', e => handlers.current.onPick?.({ lat: e.latlng.lat, lng: e.latlng.wrap().lng }));
      map.current = { kind: 'osm', instance };
      setReady(v => v + 1);
    }
    return () => {
      cancelled = true;
      if (map.current?.kind === 'osm') map.current.instance.remove();
      map.current = null;
      layers.current = [];
    };
  }, [provider]); // eslint-disable-line react-hooks/exhaustive-deps

  // Draw markers, the user's position and the search radius.
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    layers.current.forEach(remove => remove());
    layers.current = [];
    const circleOk = me && radiusKm && radiusKm <= 2000; // huge circles render badly on flat maps
    if (m.kind === 'google') {
      const { maps, instance, info } = m;
      const push = item => layers.current.push(() => item.setMap(null));
      markers.forEach(data => {
        const marker = new maps.Marker({ map: instance, position: { lat: data.lat, lng: data.lng }, title: data.title });
        const open = () => { info.setContent(popupNode(data)); info.open({ map: instance, anchor: marker }); };
        marker.addListener('click', () => { open(); handlers.current.onSelect?.(data.id); });
        if (data.id === selectedId) open();
        push(marker);
      });
      if (me) push(new maps.Marker({ map: instance, position: me, title: 'Your location', icon: { path: maps.SymbolPath.CIRCLE, scale: 8, fillColor: '#3f6ae0', fillOpacity: 1, strokeColor: '#fff', strokeWeight: 2 } }));
      if (circleOk) push(new maps.Circle({ map: instance, center: me, radius: radiusKm * 1000, clickable: false, strokeColor: '#c98a5e', strokeWeight: 1.5, fillColor: '#c98a5e', fillOpacity: 0.07 }));
    } else {
      const { instance } = m;
      const push = layer => { layer.addTo(instance); layers.current.push(() => layer.remove()); };
      const pin = L.divIcon({ className: '', iconSize: [26, 26], iconAnchor: [13, 26], popupAnchor: [0, -24], html: '<div style="width:22px;height:22px;background:#c4172f;border:3px solid #fff;border-radius:50% 50% 50% 0;transform:rotate(-45deg);box-shadow:0 2px 6px rgba(0,0,0,.5)"></div>' });
      markers.forEach(data => {
        const marker = L.marker([data.lat, data.lng], { icon: pin, title: data.title }).bindPopup(popupNode(data));
        marker.on('click', () => handlers.current.onSelect?.(data.id));
        push(marker);
        if (data.id === selectedId) marker.openPopup();
      });
      if (me) push(L.circleMarker([me.lat, me.lng], { radius: 8, color: '#fff', weight: 2, fillColor: '#3f6ae0', fillOpacity: 1 }).bindTooltip('Your location'));
      if (circleOk) push(L.circle([me.lat, me.lng], { radius: radiusKm * 1000, color: '#c98a5e', weight: 1.5, fillOpacity: 0.07, interactive: false }));
    }
  }, [ready, markers, me, radiusKm, selectedId]);

  useEffect(() => {
    const m = map.current;
    if (!m || !center) return;
    const zoom = zoomFor(radiusKm);
    if (m.kind === 'google') { m.instance.setCenter(center); m.instance.setZoom(zoom); }
    else m.instance.setView([center.lat, center.lng], zoom);
  }, [ready, center?.lat, center?.lng, radiusKm]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="overflow-hidden rounded-2xl border">
      <div ref={box} style={{ height }} className="relative z-0 w-full bg-secondary" />
      {provider === 'osm' && (
        <p className="border-t bg-card px-3 py-2 text-xs text-muted-foreground">
          Showing OpenStreetMap. To use Google Maps, set <code>VITE_GOOGLE_MAPS_API_KEY</code> in <code>client/.env</code> (see GOOGLE_SETUP.md).
        </p>
      )}
    </div>
  );
}
