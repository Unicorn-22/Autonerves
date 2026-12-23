import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { LocateFixed, Search } from 'lucide-react';
import api, { assetUrl, errorMessage } from '@/lib/api';
import MapView, { directionsUrl, geocode } from '../components/MapView';
import { Button } from '@/components/ui/button';
import { formatPrice } from '@/lib/format';

const PRESETS = [10, 25, 50, 100, 250, 1000, 100000];
const MAX = 100000;

export default function NearbyShowrooms() {
  const [here, setHere] = useState(null);
  const [label, setLabel] = useState('');
  const [text, setText] = useState('');
  const [radius, setRadius] = useState(100);
  const [radiusText, setRadiusText] = useState('100');
  const [type, setType] = useState('all');
  const [brand, setBrand] = useState('');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState(null);
  const [cars, setCars] = useState({ id: null, list: [] });

  const applyRadius = value => {
    setRadiusText(String(value));
    const n = Number(value);
    if (n > 0 && n <= MAX) setRadius(n);
  };
  const choose = (point, name) => { setHere(point); setLabel(name); setSelected(null); };

  const useMyLocation = () => {
    if (!navigator.geolocation) return toast.error('Geolocation is not supported by this browser.');
    navigator.geolocation.getCurrentPosition(
      p => choose({ lat: p.coords.latitude, lng: p.coords.longitude }, 'your current location'),
      () => toast.error('Location permission was not granted. Type a place or click the map instead.'),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };
  const findPlace = async e => {
    e.preventDefault();
    if (!text.trim()) return;
    try {
      const hit = await geocode(text.trim());
      if (hit) choose({ lat: hit.lat, lng: hit.lng }, hit.label); else toast.error('Place not found.');
    } catch { toast.error('Location search is unavailable. Click the map to choose a point.'); }
  };

  useEffect(() => {
    if (!here) return;
    let live = true;
    setLoading(true);
    const timer = setTimeout(() => {
      api.get('/showrooms/nearby', { params: { lat: here.lat, lng: here.lng, radius, vehicleType: type, brand: brand || undefined } })
        .then(r => live && setRows(r.data))
        .catch(e => { if (live) { setRows([]); toast.error(errorMessage(e, 'Could not load nearby showrooms.'), { id: 'near' }); } })
        .finally(() => live && setLoading(false));
    }, 350);
    return () => { live = false; clearTimeout(timer); };
  }, [here, radius, type, brand]);

  useEffect(() => {
    if (!selected) return;
    api.get(`/showrooms/${selected}/vehicles?limit=6`).then(r => setCars({ id: selected, list: r.data.vehicles })).catch(() => setCars({ id: selected, list: [] }));
  }, [selected]);

  const markers = useMemo(() => rows.map(s => {
    const lat = s.location.coordinates[1], lng = s.location.coordinates[0];
    const list = cars.id === s._id ? cars.list : [];
    return {
      id: s._id, lat, lng, title: s.name,
      lines: [[s.address, s.city].filter(Boolean).join(', '), `Phone: ${s.phone}`, `${s.distanceKm.toFixed(1)} km away · ${s.vehicleCount} vehicle(s)`, ...list.slice(0, 4).map(c => `• ${c.brand} ${c.model} (${formatPrice(c)})`)],
      links: [{ href: `/showroom/${s._id}`, label: 'View showroom' }, { href: directionsUrl({ lat, lng }, here), label: 'Directions' }],
    };
  }), [rows, cars, here]);

  return (
    <div className="page">
      <h1 className="text-4xl font-bold">Nearby showrooms</h1>
      <p className="mt-2 text-muted-foreground">Your location is only requested when you press the button, and is used only for this search.</p>

      <div className="panel mt-6 space-y-4">
        <div className="flex flex-col gap-2 md:flex-row">
          <Button variant="gradient" onClick={useMyLocation}><LocateFixed />Use my location</Button>
          <form onSubmit={findPlace} className="flex flex-1 gap-2">
            <input aria-label="City, area or PIN code" placeholder="Or type a city, area or PIN code" className="field" value={text} onChange={e => setText(e.target.value)} />
            <Button variant="outline"><Search />Find</Button>
          </form>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <label><span className="label">Radius (km)</span><input type="number" min="1" max={MAX} className="field w-32" value={radiusText} onChange={e => applyRadius(e.target.value)} /></label>
          <div className="flex flex-wrap gap-1.5">{PRESETS.map(p => <button key={p} className={`chip ${radius === p ? 'chip-on' : ''}`} onClick={() => applyRadius(p)}>{p.toLocaleString('en-IN')}</button>)}</div>
          <label><span className="label">Sells</span><select className="field w-32" value={type} onChange={e => setType(e.target.value)}><option value="all">Anything</option><option value="car">Cars</option><option value="bike">Bikes</option><option value="cycle">Cycles</option></select></label>
          <label><span className="label">Brand</span><input className="field w-40" placeholder="Any" value={brand} onChange={e => setBrand(e.target.value)} /></label>
        </div>
        {label && <p className="text-sm text-muted-foreground">Searching within {radius.toLocaleString('en-IN')} km of {label}.</p>}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(280px,0.8fr)_1.5fr]">
        <section className="order-2 max-h-[640px] space-y-3 overflow-y-auto lg:order-1">
          {!here && <div className="panel text-muted-foreground">Choose a location to see showrooms sorted by distance. You can also click anywhere on the map.</div>}
          {here && loading && <p className="text-sm text-muted-foreground">Searching…</p>}
          {here && !loading && rows.length === 0 && (
            <div className="panel">
              <p className="font-semibold">No showrooms within {radius.toLocaleString('en-IN')} km</p>
              <p className="mt-1 text-sm text-muted-foreground">Try a wider radius or another location.</p>
              <Button className="mt-3" variant="outline" size="sm" onClick={() => applyRadius(MAX)}>Search everywhere</Button>
            </div>
          )}
          {here && rows.map(s => (
            <article key={s._id} className={`panel cursor-pointer !p-4 ${selected === s._id ? 'border-copper' : ''}`} onClick={() => setSelected(s._id)}>
              <div className="flex items-start gap-3">
                {s.logo && <img src={assetUrl(s.logo)} alt="" className="h-12 w-12 rounded-lg bg-white object-contain" />}
                <div className="min-w-0 flex-1">
                  <h3 className="font-bold">{s.name}</h3>
                  <p className="text-sm text-muted-foreground">{[s.address, s.city].filter(Boolean).join(', ')}</p>
                  <p className="text-sm">{s.phone} · {s.vehicleCount} vehicle(s)</p>
                </div>
                <span className="whitespace-nowrap text-sm font-bold text-copper-light">{s.distanceKm.toFixed(1)} km</span>
              </div>
              <div className="mt-2 flex gap-4 text-sm font-semibold text-copper-light">
                <Link to={`/showroom/${s._id}`}>Details</Link>
                <a href={directionsUrl({ lat: s.location.coordinates[1], lng: s.location.coordinates[0] }, here)} target="_blank" rel="noreferrer">Directions</a>
              </div>
              {selected === s._id && cars.id === s._id && (
                <div className="mt-3 flex flex-wrap gap-2">{cars.list.length ? cars.list.map(c => <Link key={c._id} to={`/vehicle/${c._id}`} className="chip">{c.brand} {c.model}</Link>) : <span className="text-sm text-muted-foreground">No vehicles listed yet.</span>}</div>
              )}
            </article>
          ))}
        </section>
        <div className="order-1 lg:order-2">
          <MapView center={here} me={here} radiusKm={radius} markers={here ? markers : []} selectedId={selected} onSelect={setSelected} onPick={p => choose(p, 'the point you picked')} height={560} />
        </div>
      </div>
    </div>
  );
}
