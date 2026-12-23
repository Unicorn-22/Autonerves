import { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { AuthContext } from '../contexts/AuthContext';
import api, { errorMessage } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { formatPrice } from '@/lib/format';
import { imageFor } from '../utils/vehicleImages';
import activityService from '../services/activityService';
import ShowroomForm from './dealer/ShowroomForm';
import VehicleForm from './dealer/VehicleForm';

export default function ShowroomManagement() {
  const { user, updateUser } = useContext(AuthContext);
  const admin = user.role === 'admin';
  const [rooms, setRooms] = useState(null);
  const [roomId, setRoomId] = useState('');
  const [tab, setTab] = useState('vehicles');
  const [vehicles, setVehicles] = useState([]);
  const [editing, setEditing] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const room = useMemo(() => rooms?.find(r => r._id === roomId), [rooms, roomId]);

  useEffect(() => {
    api.get('/showrooms/mine').then(r => { setRooms(r.data); setRoomId(r.data[0]?._id || ''); })
      .catch(e => { setRooms([]); toast.error(errorMessage(e, 'Failed to load your showroom.')); });
    activityService.getDashboard().then(setAnalytics).catch(() => setAnalytics(null));
  }, []);

  const loadVehicles = useCallback(() => {
    if (!roomId) { setVehicles([]); return; }
    api.get(`/showrooms/${roomId}/vehicles?limit=100`).then(r => setVehicles(r.data.vehicles)).catch(() => toast.error('Failed to load vehicles.'));
  }, [roomId]);
  useEffect(loadVehicles, [loadVehicles]);

  const roomSaved = saved => {
    setRooms(list => (list.some(r => r._id === saved._id) ? list.map(r => (r._id === saved._id ? saved : r)) : [saved, ...list]));
    setRoomId(saved._id);
    if (!admin) updateUser({ showroom: saved._id });
  };
  const remove = async v => {
    if (!window.confirm(`Delete ${v.brand} ${v.model}? This also removes its photos.`)) return;
    try { await api.delete(`/vehicles/${v._id}`); setVehicles(l => l.filter(x => x._id !== v._id)); toast.success('Vehicle deleted'); }
    catch (e) { toast.error(errorMessage(e, 'Could not delete.')); }
  };
  const toggle = async v => {
    try { const { data } = await api.put(`/vehicles/${v._id}`, { available: v.available === false }); setVehicles(l => l.map(x => (x._id === v._id ? data : x))); }
    catch (e) { toast.error(errorMessage(e, 'Could not update availability.')); }
  };
  const toggleRoom = async () => {
    try { const { data } = await api.put(`/showrooms/${room._id}`, { isActive: room.isActive === false }); roomSaved(data); }
    catch (e) { toast.error(errorMessage(e, 'Could not update the showroom.')); }
  };
  const removeRoom = async () => {
    if (!window.confirm('Delete this showroom and all of its vehicles?')) return;
    try {
      await api.delete(`/showrooms/${room._id}`);
      const rest = rooms.filter(r => r._id !== room._id);
      setRooms(rest); setRoomId(rest[0]?._id || '');
      toast.success('Showroom deleted');
    } catch (e) { toast.error(errorMessage(e, 'Could not delete the showroom.')); }
  };

  if (!rooms) return <div className="page text-center">Loading…</div>;

  if (!rooms.length || tab === 'new-showroom') {
    return (
      <div className="page max-w-4xl">
        <h1 className="text-3xl font-bold">Register your showroom</h1>
        <p className="mb-6 mt-2 text-muted-foreground">Buyers find you through the location you pin here.</p>
        <ShowroomForm onSaved={s => { roomSaved(s); setTab('vehicles'); }} />
        {rooms.length > 0 && <Button variant="ghost" className="mt-3" onClick={() => setTab('vehicles')}>Cancel</Button>}
      </div>
    );
  }

  const tabs = [['vehicles', 'My vehicles'], ['add', editing ? 'Edit vehicle' : 'Add vehicle'], ['showroom', 'Showroom details'], ['analytics', 'Analytics']];

  return (
    <div className="page">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-3xl font-bold">Dealer dashboard</h1><p className="text-muted-foreground">{room?.name}{room?.isDemo && ' · demo record: pin a real location to appear in nearby search'}</p></div>
        <div className="flex flex-wrap gap-2">
          {admin && <select aria-label="Showroom" className="field w-56" value={roomId} onChange={e => { setRoomId(e.target.value); setEditing(null); setTab('vehicles'); }}>{rooms.map(r => <option key={r._id} value={r._id}>{r.name}</option>)}</select>}
          {admin && <Button variant="outline" size="sm" onClick={() => setTab('new-showroom')}>Add showroom</Button>}
          {admin && <Button variant="outline" size="sm" onClick={toggleRoom}>{room?.isActive === false ? 'Activate' : 'Deactivate'}</Button>}
          {admin && <Button variant="destructive" size="sm" onClick={removeRoom}>Delete showroom</Button>}
          <Button asChild variant="outline" size="sm"><Link to="/manage-enquiries">Customer enquiries</Link></Button>
        </div>
      </div>
      <div className="mt-6 flex flex-wrap gap-2">{tabs.map(([k, l]) => <button key={k} className={`chip ${tab === k ? 'chip-on' : ''}`} onClick={() => { if (k !== 'add') setEditing(null); setTab(k); }}>{l}</button>)}</div>

      <div className="mt-6">
        {tab === 'vehicles' && (vehicles.length === 0 ? <div className="panel text-muted-foreground">No vehicles yet. Choose “Add vehicle” to create your first listing.</div> : (
          <div className="space-y-3">{vehicles.map(v => (
            <div key={v._id} className="panel flex flex-wrap items-center gap-4 !p-3">
              <img src={imageFor(v)} alt="" className="h-20 w-28 rounded-lg object-cover" />
              <div className="min-w-[160px] flex-1"><Link to={`/vehicle/${v._id}`} className="font-bold">{v.brand} {v.model}</Link><p className="text-sm text-muted-foreground">{v.year} · {formatPrice(v)} · {v.images?.length || 0} photo(s)</p></div>
              <button className={`chip ${v.available === false ? '' : 'chip-on'}`} onClick={() => toggle(v)}>{v.available === false ? 'Unavailable' : 'Available'}</button>
              <Button size="sm" variant="outline" onClick={() => { setEditing(v); setTab('add'); }}>Edit</Button>
              <Button size="sm" variant="destructive" onClick={() => remove(v)}>Delete</Button>
            </div>
          ))}</div>
        ))}
        {tab === 'add' && <VehicleForm key={editing?._id || 'new'} vehicle={editing} showroomId={roomId} onDone={() => { setEditing(null); setTab('vehicles'); loadVehicles(); }} />}
        {tab === 'showroom' && room && <ShowroomForm key={room._id} showroom={room} onSaved={roomSaved} />}
        {tab === 'analytics' && (!analytics ? <p className="panel text-muted-foreground">No analytics available yet.</p> : (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-4">{[['Vehicle views', analytics.totals?.carViews], ['Searches', analytics.totals?.searches], ['Enquiries', analytics.totals?.enquiries], ['Comparisons', analytics.totals?.comparisons]].map(([l, v]) => <div key={l} className="panel"><p className="text-sm text-muted-foreground">{l}</p><p className="text-2xl font-bold">{Number(v || 0).toLocaleString()}</p></div>)}</div>
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="panel"><h2 className="mb-2 font-semibold">Most viewed</h2>{analytics.popularCars?.length ? analytics.popularCars.map(c => <p key={c._id} className="flex justify-between border-b py-2 text-sm"><span>{c.brand} {c.model}</span><strong>{c.views} views</strong></p>) : <p className="text-sm text-muted-foreground">No views recorded yet.</p>}</div>
              <div className="panel"><h2 className="mb-2 font-semibold">Recent interactions</h2>{analytics.recent?.length ? analytics.recent.slice(0, 8).map(i => <p key={i._id} className="border-b py-2 text-sm"><span className="capitalize">{i.eventType.replaceAll('_', ' ')}</span> <span className="text-muted-foreground">{i.car ? `${i.car.brand} ${i.car.model}` : i.showroom?.name} · {new Date(i.createdAt).toLocaleString()}</span></p>) : <p className="text-sm text-muted-foreground">Nothing yet.</p>}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
