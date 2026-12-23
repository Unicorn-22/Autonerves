import { useContext, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { GitCompare, Heart, MapPin, Navigation, ShoppingCart } from 'lucide-react';
import api, { errorMessage } from '@/lib/api';
import { AuthContext } from '../contexts/AuthContext';
import { useComparison } from '../contexts/ComparisonContext';
import { useCart } from '@/contexts/CartContext';
import { Button } from '@/components/ui/button';
import VehicleCard from '../components/VehicleCard';
import { directionsUrl } from '../components/MapView';
import { formatPrice } from '@/lib/format';
import { galleryFor, PLACEHOLDER_IMAGE } from '../utils/vehicleImages';
import { categoryOf, getCategory, specRows } from '../config/categories';
import { trackActivity } from '../services/activityService';
import enquiryService from '../services/enquiryService';
import favouriteService from '../services/favouriteService';
import { useSavedVehicles } from '../hooks';

const distanceKm = (a, b) => {
  const rad = d => (d * Math.PI) / 180;
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
};

export default function VehicleDetails() {
  const { id } = useParams();
  const { user } = useContext(AuthContext);
  const { selectedVehicles, toggleComparison } = useComparison();
  const { addItem } = useCart();
  const { saved, onSavedChange } = useSavedVehicles();
  const [vehicle, setVehicle] = useState(null);
  const [error, setError] = useState('');
  const [active, setActive] = useState(0);
  const [similar, setSimilar] = useState([]);
  const [me, setMe] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setVehicle(null); setError(''); setActive(0); setSimilar([]);
    api.get(`/vehicles/${id}`).then(({ data }) => {
      setVehicle(data);
      trackActivity('car_viewed', { carId: data._id });
      api.get('/vehicles/search', { params: { category: categoryOf(data), brand: data.brand, excludeId: data._id, limit: 3 } })
        .then(r => setSimilar(r.data)).catch(() => {});
    }).catch(e => setError(errorMessage(e, 'Failed to load this vehicle.')));
  }, [id]);

  useEffect(() => { if (user) setForm(f => ({ ...f, name: f.name || user.name || '', email: f.email || user.email || '', phone: f.phone || user.phone || '' })); }, [user]);

  if (error) return <div className="page text-center"><p className="mb-4">{error}</p><Link className="text-copper-light" to="/vehicles">Back to vehicles</Link></div>;
  if (!vehicle) return <div className="page text-center">Loading…</div>;

  const images = galleryFor(vehicle);
  const name = `${vehicle.brand} ${vehicle.model}`;
  const cat = getCategory(categoryOf(vehicle));
  const room = vehicle.showroom;
  const coords = room && !room.isDemo && room.location?.coordinates?.length === 2 ? { lat: room.location.coordinates[1], lng: room.location.coordinates[0] } : null;
  const comparing = selectedVehicles.some(v => v._id === vehicle._id);
  const fallback = e => { e.currentTarget.onerror = null; e.currentTarget.src = PLACEHOLDER_IMAGE; };

  const favourite = async () => {
    if (!user) return toast.error('Please log in to save favourites.');
    try { const r = await favouriteService.toggleFavourite(vehicle._id); onSavedChange(vehicle._id, r.favourite); }
    catch { toast.error('Could not update favourites.'); }
  };
  const locate = () => navigator.geolocation?.getCurrentPosition(
    p => setMe({ lat: p.coords.latitude, lng: p.coords.longitude }),
    () => toast.error('Location permission was not granted.'),
  );
  const send = async e => {
    e.preventDefault(); setBusy(true);
    try {
      await enquiryService.submitEnquiry({ ...form, carId: vehicle._id });
      setForm(f => ({ ...f, message: '' }));
      toast.success('Your enquiry was sent to the showroom.');
    } catch (err) { toast.error(errorMessage(err, 'Unable to send enquiry.')); }
    finally { setBusy(false); }
  };

  return (
    <div className="page">
      <Link to={`/vehicles/${cat.key}`} className="text-sm text-copper-light">← Back to {cat.title}</Link>
      <div className="mt-4 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <div className="aspect-[4/3] overflow-hidden rounded-2xl border bg-black"><img key={active} src={images[active]} onError={fallback} alt={`${name}, photo ${active + 1}`} className="fade-in-image h-full w-full object-contain" /></div>
          {images.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto pb-2">
              {images.map((src, i) => <button key={src} onClick={() => setActive(i)} className={`h-20 w-28 shrink-0 overflow-hidden rounded-lg border-2 ${i === active ? 'border-copper' : 'border-transparent opacity-60'}`}><img src={src} onError={fallback} alt={`Thumbnail ${i + 1}`} className="h-full w-full object-cover" /></button>)}
            </div>
          )}
        </div>

        <div className="panel h-fit">
          <p className="text-xs font-bold uppercase tracking-widest text-copper">{[cat.title, vehicle.subCategory, vehicle.condition].filter(Boolean).join(' · ')}</p>
          <h1 className="mt-1 text-3xl font-bold">{name}</h1>
          <p className="text-muted-foreground">{[vehicle.year, vehicle.variant, vehicle.kmDriven != null && `${vehicle.kmDriven.toLocaleString('en-IN')} km driven`].filter(Boolean).join(' · ')}</p>
          <p className="mt-4 text-4xl font-extrabold text-copper-light">{formatPrice(vehicle)}</p>
          {vehicle.isDemo && <p className="mt-1 text-xs text-amber-500">Demo record, not a real offer</p>}
          <p className={`mt-2 text-sm font-semibold ${vehicle.available === false ? 'text-red-400' : 'text-emerald-400'}`}>{vehicle.available === false ? 'Currently unavailable' : 'Available'}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button variant="outline" onClick={favourite}><Heart className={saved.has(vehicle._id) ? 'fill-current text-primary' : ''} />{saved.has(vehicle._id) ? 'Saved' : 'Favourite'}</Button>
            <Button variant="outline" onClick={() => toggleComparison(vehicle)}><GitCompare />{comparing ? 'In compare' : 'Compare'}</Button>
            <Button variant="outline" onClick={() => { addItem(vehicle); toast.success('Added to cart'); }}><ShoppingCart />Cart</Button>
          </div>
          <dl className="mt-6 grid grid-cols-2 gap-3">
            {specRows(vehicle).map(([k, v]) => <div key={k} className="rounded-lg bg-secondary/60 p-3"><dt className="text-xs text-muted-foreground">{k}</dt><dd className="font-semibold">{v}</dd></div>)}
          </dl>
          {vehicle.specifications?.colors?.filter(Boolean).length > 0 && <p className="mt-4 text-sm"><span className="text-muted-foreground">Colours: </span>{vehicle.specifications.colors.filter(Boolean).join(', ')}</p>}
          {vehicle.specifications?.features?.filter(Boolean).length > 0 && <p className="mt-2 text-sm"><span className="text-muted-foreground">Features: </span>{vehicle.specifications.features.filter(Boolean).join(', ')}</p>}
        </div>
      </div>

      {vehicle.description && <section className="panel mt-8"><h2 className="mb-2 text-xl font-semibold">Description</h2><p className="whitespace-pre-line text-muted-foreground">{vehicle.description}</p></section>}

      {room && (
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <section className="panel">
            <h2 className="text-xl font-semibold">{room.name}</h2>
            <p className="mt-1 flex gap-2 text-muted-foreground"><MapPin className="h-4 w-4 shrink-0" />{[room.address, room.city, room.state].filter(Boolean).join(', ')}</p>
            <p className="mt-2 text-sm">Phone: <a className="text-copper-light" href={`tel:${room.phone}`}>{room.phone}</a></p>
            <p className="text-sm">Email: <a className="text-copper-light" href={`mailto:${room.email}`}>{room.email}</a></p>
            {coords && <p className="mt-2 text-sm">{me ? `${distanceKm(me, coords).toFixed(1)} km away (straight line)` : <button className="text-copper-light underline" onClick={locate}>Show distance from my location</button>}</p>}
            <div className="mt-4 flex flex-wrap gap-2">
              <Button asChild variant="gradient"><Link to={`/showroom/${room._id}`}>View showroom</Link></Button>
              {coords && <Button asChild variant="outline"><a href={directionsUrl(coords, me)} target="_blank" rel="noreferrer"><Navigation />Directions</a></Button>}
            </div>
          </section>
          <section className="panel">
            <h2 className="mb-3 text-xl font-semibold">Enquire about this vehicle</h2>
            <form onSubmit={send} className="grid gap-3 sm:grid-cols-2">
              <input required maxLength={100} placeholder="Your name" className="field" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              <input required type="email" placeholder="Email" className="field" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              <input placeholder="Phone (optional)" maxLength={20} className="field sm:col-span-2" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
              <textarea required maxLength={2000} rows={3} placeholder="Your message" className="field sm:col-span-2" value={form.message} onChange={e => setForm(f => ({ ...f, message: e.target.value }))} />
              <Button variant="gradient" className="sm:col-span-2" disabled={busy}>{busy ? 'Sending…' : 'Send enquiry'}</Button>
            </form>
          </section>
        </div>
      )}

      {similar.length > 0 && <section className="mt-12"><h2 className="mb-5 text-2xl font-bold">Similar vehicles</h2><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{similar.map(v => <VehicleCard key={v._id} vehicle={v} saved={saved.has(v._id)} onSavedChange={onSavedChange} />)}</div></section>}
    </div>
  );
}
