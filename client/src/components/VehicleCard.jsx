import { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { GitCompare, Heart, MapPin, ShoppingCart } from 'lucide-react';
import { AuthContext } from '../contexts/AuthContext';
import { useComparison } from '../contexts/ComparisonContext';
import { useCart } from '@/contexts/CartContext';
import { Button } from '@/components/ui/button';
import { formatPrice } from '@/lib/format';
import { imageFor, PLACEHOLDER_IMAGE } from '../utils/vehicleImages';
import { categoryOf, specRows } from '../config/categories';
import favouriteService from '../services/favouriteService';

export default function VehicleCard({ vehicle, saved, onSavedChange }) {
  const navigate = useNavigate();
  const { isAuthenticated } = useContext(AuthContext);
  const { selectedVehicles, toggleComparison } = useComparison();
  const { addItem } = useCart();
  const comparing = selectedVehicles.some(v => v._id === vehicle._id);
  const name = `${vehicle.brand} ${vehicle.model}`;

  const favourite = async () => {
    if (!isAuthenticated) { toast.error('Please log in to save favourites.'); navigate('/login'); return; }
    try {
      const result = await favouriteService.toggleFavourite(vehicle._id);
      onSavedChange?.(vehicle._id, result.favourite);
      toast.success(result.favourite ? 'Saved to favourites' : 'Removed from favourites');
    } catch { toast.error('Could not update favourites.'); }
  };

  return (
    <article className="lift group flex flex-col overflow-hidden rounded-2xl border bg-card">
      <Link to={`/vehicle/${vehicle._id}`} className="relative block aspect-[4/3] overflow-hidden bg-secondary">
        <img src={imageFor(vehicle)} onError={e => { e.currentTarget.onerror = null; e.currentTarget.src = PLACEHOLDER_IMAGE; }} alt={name} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        <span className="absolute left-3 top-3 rounded-full bg-black/70 px-3 py-1 text-xs font-semibold backdrop-blur">
          {vehicle.available === false ? 'Sold / unavailable' : vehicle.condition === 'used' ? 'Used' : vehicle.condition === 'new' ? 'New' : vehicle.subCategory || categoryOf(vehicle).replace(/-/g, ' ')}
        </span>
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="truncate text-lg font-bold">{name}</h3>
        <p className="text-sm text-muted-foreground">{[vehicle.year, ...specRows(vehicle).slice(0, 2).map(r => r[1])].join(' · ')}</p>
        <p className="mt-3 text-2xl font-extrabold text-copper-light">{formatPrice(vehicle)}</p>
        {vehicle.priceIsDemo && vehicle.isDemo && <p className="text-xs text-amber-500">Demo record, not a real offer</p>}
        {vehicle.showroom?.name && <p className="mt-1 flex items-center gap-1 truncate text-sm text-muted-foreground"><MapPin className="h-3.5 w-3.5" />{vehicle.showroom.name}{vehicle.distance != null && ` · ${vehicle.distance.toFixed(1)} km`}</p>}
        <div className="mt-4 flex gap-2">
          <Button asChild variant="gradient" className="flex-1"><Link to={`/vehicle/${vehicle._id}`}>View details</Link></Button>
          <Button variant="outline" size="icon" aria-label="Save to favourites" aria-pressed={!!saved} onClick={favourite}><Heart className={saved ? 'fill-current text-primary' : ''} /></Button>
          <Button variant="outline" size="icon" aria-label="Compare" aria-pressed={comparing} className={comparing ? 'border-royal text-royal' : ''} onClick={() => { toggleComparison(vehicle); toast.success(comparing ? 'Removed from compare' : 'Added to compare'); }}><GitCompare /></Button>
          <Button variant="outline" size="icon" aria-label="Add to cart" onClick={() => { addItem(vehicle); toast.success('Added to cart'); }}><ShoppingCart /></Button>
        </div>
      </div>
    </article>
  );
}
