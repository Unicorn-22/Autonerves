import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import favouriteService from '../services/favouriteService';
import VehicleCard from '../components/VehicleCard';

export default function Favourites() {
  const [items, setItems] = useState(null);
  useEffect(() => { favouriteService.getFavourites().then(setItems).catch(() => { setItems([]); toast.error('Unable to load saved vehicles.'); }); }, []);
  const changed = (id, on) => { if (!on) setItems(old => old.filter(x => x.car?._id !== id)); };
  const cars = items?.filter(i => i.car) || [];
  return (
    <div className="page">
      <h1 className="mb-6 text-3xl font-bold">Saved vehicles</h1>
      {!items ? <p>Loading…</p> : cars.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{cars.map(i => <VehicleCard key={i._id} vehicle={i.car} saved onSavedChange={changed} />)}</div>
        : <p className="text-muted-foreground">Nothing saved yet. <Link className="text-copper-light" to="/vehicles">Browse vehicles</Link></p>}
    </div>
  );
}
