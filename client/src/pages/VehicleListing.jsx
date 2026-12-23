import { useEffect, useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errorMessage } from '@/lib/api';
import VehicleCard from '../components/VehicleCard';
import { Button } from '@/components/ui/button';
import { CATEGORIES, getCategory } from '../config/categories';
import { useSavedVehicles } from '../hooks';

const OLD = { car: 'cars', bike: 'bikes', ev: 'ev-cars', scooty: 'bikes' };

export default function VehicleListing() {
  const { category } = useParams();
  const [params, setParams] = useSearchParams();
  const { saved, onSavedChange } = useSavedVehicles();
  const [data, setData] = useState({ vehicles: [], totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [brands, setBrands] = useState([]);
  const [models, setModels] = useState([]);
  const cat = getCategory(category);
  const get = key => params.get(key) || '';
  const page = Number(get('page') || 1);
  const query = params.toString();
  const brand = get('brand');

  const set = (key, value) => setParams(old => {
    const next = new URLSearchParams(old);
    if (value) next.set(key, value); else next.delete(key);
    if (key !== 'page') next.delete('page');
    return next;
  }, { replace: true });

  useEffect(() => {
    let live = true;
    setLoading(true);
    const timer = setTimeout(() => {
      const search = new URLSearchParams(query);
      search.set('limit', '12');
      if (category) search.set('category', category);
      const consent = localStorage.getItem('autonerves_analytics_consent') || 'no';
      api.get(`/vehicles?${search}`, { headers: { 'x-analytics-consent': consent } })
        .then(r => live && setData(r.data))
        .catch(e => { if (live) { setData({ vehicles: [], totalPages: 1, total: 0 }); toast.error(errorMessage(e, 'Failed to load vehicles.'), { id: 'list' }); } })
        .finally(() => live && setLoading(false));
    }, 300);
    return () => { live = false; clearTimeout(timer); };
  }, [category, query]);

  useEffect(() => { api.get(`/vehicles/brands?category=${category || ''}`).then(r => setBrands(r.data)).catch(() => setBrands([])); }, [category]);
  useEffect(() => {
    if (!brand) { setModels([]); return; }
    api.get('/vehicles/models', { params: { category, brand } }).then(r => setModels(r.data)).catch(() => setModels([]));
  }, [category, brand]);

  // Old links such as /vehicles?category=ev keep working.
  if (!category && OLD[get('category')]) return <Navigate to={`/vehicles/${OLD[get('category')]}`} replace />;
  if (category && !cat) return <Navigate to="/vehicles" replace />;

  const input = (key, placeholder, extra) => <input aria-label={placeholder} placeholder={placeholder} className="field" value={get(key)} onChange={e => set(key, e.target.value)} {...extra} />;
  const select = (key, label, options) => (
    <label key={key} className="block"><span className="label">{label}</span>
      <select className="field" value={get(key)} onChange={e => set(key, e.target.value)}><option value="">Any</option>{options.map(o => <option key={o}>{o}</option>)}</select>
    </label>
  );

  return (
    <div className="page">
      <h1 className="text-4xl font-bold">{cat ? cat.title : 'All vehicles'}</h1>
      <p className="mt-2 text-muted-foreground">{cat ? cat.blurb : 'Pick a category to get filters made for it.'}</p>
      <nav className="mt-6 flex flex-wrap gap-2">
        <Link to="/vehicles" className={`chip ${!category ? 'chip-on' : ''}`}>All</Link>
        {CATEGORIES.map(c => <Link key={c.key} to={`/vehicles/${c.key}`} className={`chip ${category === c.key ? 'chip-on' : ''}`}>{c.title}</Link>)}
      </nav>

      <div className="mt-8 grid gap-6 lg:grid-cols-[260px_1fr]">
        <aside className="panel h-fit space-y-4">
          <div className="flex items-center justify-between"><h2 className="font-semibold">Filters</h2><button className="text-sm text-copper-light" onClick={() => setParams({})}>Clear</button></div>
          {input('q', 'Search')}
          <label className="block"><span className="label">Brand</span>{input('brand', 'Any brand', { list: 'brand-list' })}<datalist id="brand-list">{brands.map(b => <option key={b} value={b} />)}</datalist></label>
          {cat?.model && <label className="block"><span className="label">Model</span>{input('model', 'Any model', { list: 'model-list' })}<datalist id="model-list">{models.map(m => <option key={m} value={m} />)}</datalist></label>}
          {cat && select('subCategory', cat.subLabel, cat.subcategories)}
          {cat && cat.key !== 'cycles' && (
            <div><span className="label">New / Used</span><div className="flex gap-2">{[['', 'All'], ['new', 'New'], ['used', 'Used']].map(([v, l]) => <button key={l} className={`chip ${get('condition') === v ? 'chip-on' : ''}`} onClick={() => set('condition', v)}>{l}</button>)}</div></div>
          )}
          {cat?.selects.map(([key, label, options]) => select(key, label, options))}
          {(cat ? cat.ranges : CATEGORIES[0].ranges).map(r => (
            <div key={r.min}><span className="label">{r.label}</span><div className="flex gap-2">{input(r.min, 'Min', { type: 'number', min: 0 })}{input(r.max, 'Max', { type: 'number', min: 0 })}</div></div>
          ))}
        </aside>

        <section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">{loading ? 'Loading…' : `${data.total ?? data.vehicles.length} result(s)`}</p>
            <select aria-label="Sort" className="field w-52" value={get('sort')} onChange={e => set('sort', e.target.value)}>
              <option value="">Newest listings</option><option value="latest">Latest model year</option><option value="priceAsc">Price: low to high</option><option value="priceDesc">Price: high to low</option><option value="mostViewed">Most viewed</option>
            </select>
          </div>
          {!loading && data.vehicles.length === 0 ? (
            <div className="panel py-16 text-center"><h2 className="text-2xl font-semibold">No vehicles found</h2><p className="mt-2 text-muted-foreground">Try fewer filters, or check back when more showrooms have listed stock.</p></div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{data.vehicles.map(v => <VehicleCard key={v._id} vehicle={v} saved={saved.has(v._id)} onSavedChange={onSavedChange} />)}</div>
          )}
          {data.totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-4">
              <Button variant="outline" disabled={page <= 1} onClick={() => set('page', String(page - 1))}>Previous</Button>
              <span className="text-sm">Page {page} of {data.totalPages}</span>
              <Button variant="outline" disabled={page >= data.totalPages} onClick={() => set('page', String(page + 1))}>Next</Button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
