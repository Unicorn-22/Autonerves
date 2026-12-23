import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, MapPin, ShieldCheck, Search, Store, GitCompare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import VehicleCard from '../components/VehicleCard';
import MapView from '../components/MapView';
import api from '@/lib/api';
import { CATEGORIES } from '../config/categories';
import { useSavedVehicles } from '../hooks';

const Heading = ({ kicker, title, to, cta }) => (
  <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
    <div><p className="text-xs font-bold uppercase tracking-[0.25em] text-copper">{kicker}</p><h2 className="mt-1 text-3xl font-bold">{title}</h2></div>
    {to && <Link to={to} className="flex items-center gap-1 text-sm font-semibold text-copper-light">{cta}<ArrowRight className="h-4 w-4" /></Link>}
  </div>
);

export default function Home() {
  const navigate = useNavigate();
  const { saved, onSavedChange } = useSavedVehicles();
  const [vehicles, setVehicles] = useState([]);
  const [brands, setBrands] = useState([]);
  const [showrooms, setShowrooms] = useState([]);
  const [search, setSearch] = useState({ category: 'cars', q: '' });

  useEffect(() => {
    api.get('/vehicles?limit=8').then(r => setVehicles(r.data.vehicles)).catch(() => {});
    api.get('/vehicles/brands').then(r => setBrands(r.data.slice(0, 18))).catch(() => {});
    api.get('/showrooms?limit=100').then(r => setShowrooms(r.data.showrooms)).catch(() => {});
  }, []);

  const markers = showrooms.filter(s => !s.isDemo && s.location?.coordinates?.length === 2).map(s => ({
    id: s._id, title: s.name, lat: s.location.coordinates[1], lng: s.location.coordinates[0],
    lines: [s.address, s.phone], links: [{ href: `/showroom/${s._id}`, label: 'View showroom' }],
  }));

  return (
    <div>
      <section className="relative overflow-hidden border-b bg-black">
        <div className="absolute inset-y-0 right-0 w-full bg-cover bg-center lg:w-[72%]" style={{ backgroundImage: "url('/images/brand/hero-car.jpg')", maskImage: "linear-gradient(90deg, transparent, black 30%)", WebkitMaskImage: "linear-gradient(90deg, transparent, black 30%)" }} />
        <div className="absolute inset-0 bg-gradient-to-r from-black via-black/70 to-transparent" />
        <div className="container relative flex min-h-[600px] flex-col justify-center px-4 py-16">
          <div className="max-w-xl animate-fade-in-up">
            <p className="text-xs font-bold uppercase tracking-[0.35em] text-copper">AUTONERVES marketplace</p>
            <h1 className="mt-4 text-4xl font-bold leading-tight md:text-6xl">Drive home the <span className="text-gradient">right one.</span></h1>
            <p className="mt-4 text-lg text-muted-foreground">Cars, bikes, cycles and electric vehicles from showrooms near you.</p>
            <form className="mt-8 flex flex-col gap-2 rounded-2xl border bg-black/70 p-3 backdrop-blur sm:flex-row" onSubmit={e => { e.preventDefault(); navigate(`/vehicles/${search.category}${search.q ? `?q=${encodeURIComponent(search.q)}` : ''}`); }}>
              <select aria-label="Category" className="field sm:w-48" value={search.category} onChange={e => setSearch(s => ({ ...s, category: e.target.value }))}>
                {CATEGORIES.map(c => <option key={c.key} value={c.key}>{c.title}</option>)}
              </select>
              <input aria-label="Search vehicles" className="field" placeholder="Brand or model" value={search.q} onChange={e => setSearch(s => ({ ...s, q: e.target.value }))} />
              <Button variant="gradient"><Search />Search</Button>
            </form>
            <Button asChild variant="link" className="mt-3 px-0 text-copper-light"><Link to="/nearby"><MapPin />Find showrooms near me</Link></Button>
          </div>
        </div>
      </section>

      <section className="page">
        <Heading kicker="Browse" title="Choose your category" />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-6">
          {CATEGORIES.map((c, i) => (
            <Link key={c.key} to={`/vehicles/${c.key}`} className={`lift group overflow-hidden rounded-2xl border bg-card ${i < 2 ? 'lg:col-span-3' : 'lg:col-span-2'}`}>
              <div className={`overflow-hidden ${i < 2 ? 'aspect-[16/9]' : 'aspect-[4/3]'}`}><img src={c.image} alt={c.title} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /></div>
              <div className="p-5">
                <h3 className="text-xl font-bold">{c.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{c.blurb}</p>
                <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-copper-light">Explore<ArrowRight className="h-4 w-4" /></span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {brands.length > 0 && (
        <section className="page">
          <Heading kicker="Shop by make" title="Popular brands" />
          <div className="flex flex-wrap gap-2">{brands.map(b => <Link key={b} to={`/vehicles?brand=${encodeURIComponent(b)}`} className="chip">{b}</Link>)}</div>
        </section>
      )}

      <section className="page">
        <Heading kicker="Latest listings" title="Featured vehicles" to="/vehicles" cta="View all" />
        {vehicles.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{vehicles.map(v => <VehicleCard key={v._id} vehicle={v} saved={saved.has(v._id)} onSavedChange={onSavedChange} />)}</div>
        ) : <p className="panel text-muted-foreground">No vehicles listed yet.</p>}
      </section>

      <section className="page">
        <Heading kicker="Around you" title="Nearby showrooms" to="/nearby" cta="Search by distance" />
        <MapView markers={markers} height={380} />
        {markers.length === 0 && <p className="mt-3 text-sm text-muted-foreground">No showroom has pinned a real location yet. Dealers appear here as soon as they register.</p>}
      </section>

      <section className="page">
        <Heading kicker="Why us" title="Why choose AUTONERVES" />
        <div className="grid gap-5 md:grid-cols-3">
          {[[MapPin, 'Real distances', 'Showrooms are ranked from the coordinates each dealer pinned on the map.'], [GitCompare, 'Side-by-side compare', 'Check price and specifications of two vehicles before you visit.'], [ShieldCheck, 'Direct from showrooms', 'Listings and photos are managed by the dealer, and your enquiry goes straight to them.']].map(([Icon, title, text]) => (
            <div key={title} className="panel lift"><Icon className="h-7 w-7 text-copper" /><h3 className="mt-3 text-lg font-bold">{title}</h3><p className="mt-1 text-sm text-muted-foreground">{text}</p></div>
          ))}
        </div>
      </section>

      <section className="page grid gap-5 md:grid-cols-2">
        <div className="rounded-3xl bg-gradient-brand p-8">
          <Store className="h-8 w-8" /><h2 className="mt-3 text-2xl font-bold">Own a showroom?</h2>
          <p className="mt-2 text-white/80">List your stock and let nearby buyers find you.</p>
          <Button asChild variant="secondary" className="mt-5"><Link to="/dealer/register">Register as a dealer</Link></Button>
        </div>
        <div className="rounded-3xl border border-royal/40 bg-gradient-to-br from-royal/30 to-card p-8">
          <Search className="h-8 w-8" /><h2 className="mt-3 text-2xl font-bold">Looking to buy?</h2>
          <p className="mt-2 text-white/80">Create a buyer account to save vehicles and track enquiries.</p>
          <Button asChild variant="secondary" className="mt-5"><Link to="/register">Create buyer account</Link></Button>
        </div>
      </section>
    </div>
  );
}
