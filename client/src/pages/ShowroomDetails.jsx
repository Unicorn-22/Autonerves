import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Navigation } from 'lucide-react';
import api, { assetUrl, errorMessage } from '@/lib/api';
import VehicleCard from '../components/VehicleCard';
import MapView, { directionsUrl } from '../components/MapView';
import { Button } from '@/components/ui/button';
import { trackActivity } from '../services/activityService';
import { useSavedVehicles } from '../hooks';

export default function ShowroomDetails() {
  const { id } = useParams();
  const { saved, onSavedChange } = useSavedVehicles();
  const [room, setRoom] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    setRoom(null); setError('');
    api.get(`/showrooms/${id}`).then(r => { setRoom(r.data); trackActivity('showroom_viewed', { showroomId: r.data._id }); })
      .catch(e => setError(errorMessage(e, 'Failed to load this showroom.')));
    api.get(`/showrooms/${id}/vehicles?limit=100`).then(r => setVehicles(r.data.vehicles)).catch(() => setVehicles([]));
  }, [id]);

  const coords = useMemo(() => (room && !room.isDemo && room.location?.coordinates?.length === 2 ? { lat: room.location.coordinates[1], lng: room.location.coordinates[0] } : null), [room]);
  const markers = useMemo(() => (coords ? [{ id: room._id, ...coords, title: room.name, lines: [room.address, room.phone] }] : []), [coords, room]);

  if (error) return <div className="page text-center"><p className="mb-4">{error}</p><Link className="text-copper-light" to="/showrooms">Back to showrooms</Link></div>;
  if (!room) return <div className="page text-center">Loading…</div>;

  return (
    <div className="page">
      <Link to="/showrooms" className="text-sm text-copper-light">← All showrooms</Link>
      <header className="mt-4 flex flex-wrap items-center gap-4 rounded-3xl bg-gradient-brand p-7">
        {room.logo && <img src={assetUrl(room.logo)} alt={`${room.name} logo`} className="h-20 w-20 rounded-xl bg-white object-contain" />}
        <div><h1 className="text-3xl font-bold">{room.name}</h1><p className="text-white/80">{[room.address, room.city, room.state, room.postalCode].filter(Boolean).join(', ')}</p></div>
      </header>

      {room.photos?.length > 0 && (
        <div className="mt-4 flex gap-3 overflow-x-auto pb-2">{room.photos.map(p => <img key={p} src={assetUrl(p)} alt={room.name} className="h-48 rounded-xl border object-cover" />)}</div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="panel">
          <h2 className="text-xl font-semibold">Contact</h2>
          <p className="mt-2">Phone: <a className="text-copper-light" href={`tel:${room.phone}`}>{room.phone}</a></p>
          <p>Email: <a className="text-copper-light" href={`mailto:${room.email}`}>{room.email}</a></p>
          <p>Hours: {room.hours}</p>
          {room.description && <p className="mt-3 text-muted-foreground">{room.description}</p>}
          {coords && <Button asChild variant="gradient" className="mt-4"><a href={directionsUrl(coords)} target="_blank" rel="noreferrer"><Navigation />Get directions</a></Button>}
        </section>
        {coords ? <MapView center={coords} markers={markers} height={300} /> : <div className="panel flex items-center justify-center text-muted-foreground">This showroom has no verified map location.</div>}
      </div>

      <h2 className="mb-5 mt-10 text-2xl font-bold">Vehicles ({vehicles.length})</h2>
      {vehicles.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{vehicles.map(v => <VehicleCard key={v._id} vehicle={v} saved={saved.has(v._id)} onSavedChange={onSavedChange} />)}</div> : <p className="panel text-muted-foreground">No vehicles listed yet.</p>}
    </div>
  );
}
