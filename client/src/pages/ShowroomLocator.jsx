import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { assetUrl } from '@/lib/api';
import { Button } from '@/components/ui/button';

export default function ShowroomLocator() {
  const [city, setCity] = useState('');
  const [rows, setRows] = useState(null);
  useEffect(() => {
    const timer = setTimeout(() => {
      api.get('/showrooms', { params: { limit: 100, city } }).then(r => setRows(r.data.showrooms)).catch(() => setRows([]));
    }, 300);
    return () => clearTimeout(timer);
  }, [city]);

  return (
    <div className="page">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="text-4xl font-bold">Showrooms</h1><p className="mt-2 text-muted-foreground">Every showroom on AUTONERVES.</p></div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto"><input aria-label="Search showrooms" placeholder="Search name, city or state" className="field sm:w-64" value={city} onChange={e => setCity(e.target.value)} /><Button asChild variant="gradient"><Link to="/nearby">Nearby on map</Link></Button></div>
      </div>
      {!rows ? <p className="mt-8">Loading…</p> : rows.length === 0 ? <p className="panel mt-8 text-muted-foreground">No showrooms match this search.</p> : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map(s => (
            <Link key={s._id} to={`/showroom/${s._id}`} className="panel lift">
              <div className="flex items-center gap-3">
                {s.logo ? <img src={assetUrl(s.logo)} alt="" className="h-14 w-14 rounded-lg bg-white object-contain" /> : <span className="flex h-14 w-14 items-center justify-center rounded-lg bg-gradient-brand text-xl font-bold">{s.name[0]}</span>}
                <div><h2 className="text-lg font-bold">{s.name}</h2><p className="text-sm text-muted-foreground">{[s.city, s.state].filter(Boolean).join(', ')}</p></div>
              </div>
              <p className="mt-3 text-sm text-muted-foreground">{s.address}</p>
              <p className="mt-1 text-sm">{s.phone}</p>
              {s.isDemo && <p className="mt-2 text-xs text-amber-500">Demo record, location not verified</p>}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
