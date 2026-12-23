import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useComparison } from '../contexts/ComparisonContext';
import { formatPrice } from '@/lib/format';
import { imageFor } from '../utils/vehicleImages';
import { categoryOf, getCategory, specRows } from '../config/categories';

export default function VehicleComparison() {
  const { selectedVehicles: list, clearComparison, toggleComparison } = useComparison();
  const specs = list.map(v => Object.fromEntries([
    ['Category', getCategory(categoryOf(v)).title], ['Year', v.year], ['Condition', v.condition],
    ...specRows(v), ['Showroom', v.showroom?.name], ['Features', v.specifications?.features?.filter(Boolean).join(', ')],
  ]));
  const labels = [...new Set(specs.flatMap(Object.keys))].filter(l => specs.some(s => s[l]));

  return (
    <div className="page">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-4xl font-bold">Compare vehicles</h1>
        {list.length > 0 && <Button variant="outline" onClick={clearComparison}>Clear</Button>}
      </div>
      {list.length < 2 && <p className="mt-2 text-muted-foreground">Pick {list.length ? 'one more vehicle' : 'two vehicles'} using the compare button on any listing.</p>}
      {list.length === 0 ? <Button asChild variant="gradient" className="mt-6"><Link to="/vehicles">Browse vehicles</Link></Button> : (
        <div className="panel mt-6 overflow-x-auto !p-0">
          <table className="w-full min-w-[480px] text-left text-sm">
            <thead>
              <tr>
                <th className="w-40 p-4">Feature</th>
                {list.map(v => (
                  <th key={v._id} className="p-4 align-top">
                    <img src={imageFor(v)} alt={`${v.brand} ${v.model}`} className="mb-2 h-40 w-full rounded-lg object-cover" />
                    <Link to={`/vehicle/${v._id}`} className="text-lg">{v.brand} {v.model}</Link>
                    <p className="text-xl text-copper-light">{formatPrice(v)}</p>
                    <button className="text-xs font-normal text-muted-foreground underline" onClick={() => toggleComparison(v)}>Remove</button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>{labels.map(label => <tr key={label} className="border-t"><th className="p-4 text-muted-foreground">{label}</th>{specs.map((s, i) => <td key={list[i]._id} className="p-4">{s[label] || '—'}</td>)}</tr>)}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}
