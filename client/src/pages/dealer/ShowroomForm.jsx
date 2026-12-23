import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { LocateFixed } from 'lucide-react';
import api, { assetUrl, errorMessage } from '@/lib/api';
import MapView, { geocode } from '../../components/MapView';
import { Button } from '@/components/ui/button';

const FIELDS = [['name', 'Showroom name'], ['phone', 'Phone'], ['email', 'Email', 'email'], ['hours', 'Opening hours'], ['address', 'Street address'], ['city', 'City'], ['state', 'State'], ['postalCode', 'PIN code']];
const TYPES = [['car', 'Cars'], ['bike', 'Bikes'], ['cycle', 'Cycles']];
const OPTIONAL = ['hours', 'postalCode'];

export default function ShowroomForm({ showroom, onSaved }) {
  const [form, setForm] = useState(() => ({
    ...Object.fromEntries(FIELDS.map(([k]) => [k, showroom?.[k] || ''])),
    description: showroom?.description || '', vehicleTypes: showroom?.vehicleTypes || [],
  }));
  const saved = showroom && !showroom.isDemo && showroom.location?.coordinates;
  const [pin, setPin] = useState(saved ? { lat: saved[1], lng: saved[0] } : null);
  const [center, setCenter] = useState(pin);
  const [logo, setLogo] = useState(null);
  const [photos, setPhotos] = useState([]);
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const markers = useMemo(() => (pin ? [{ id: 'pin', ...pin, title: form.name || 'Your showroom' }] : []), [pin, form.name]);

  const locate = () => navigator.geolocation?.getCurrentPosition(
    p => { const point = { lat: p.coords.latitude, lng: p.coords.longitude }; setPin(point); setCenter(point); },
    () => toast.error('Location permission was not granted. Click the map instead.'),
    { enableHighAccuracy: true },
  );
  const findAddress = async () => {
    const text = [form.address, form.city, form.state, form.postalCode].filter(Boolean).join(', ');
    if (!text) return toast.error('Type the address first.');
    try {
      const hit = await geocode(text) || await geocode([form.city, form.state].filter(Boolean).join(', '));
      if (!hit) return toast.error('Address not found. Click the map instead.');
      setPin({ lat: hit.lat, lng: hit.lng }); setCenter({ lat: hit.lat, lng: hit.lng });
      toast.success('Check the pin and click the exact spot if needed.');
    } catch { toast.error('Address search is unavailable. Click the map instead.'); }
  };

  const submit = async e => {
    e.preventDefault();
    if (!form.vehicleTypes.length) return toast.error('Choose at least one vehicle type.');
    if (!pin && !showroom) return toast.error('Pin your showroom on the map.');
    setBusy(true);
    try {
      const body = { ...form, ...(pin ? { location: { coordinates: [pin.lng, pin.lat] } } : {}) };
      let { data } = showroom ? await api.put(`/showrooms/${showroom._id}`, body) : await api.post('/showrooms', body);
      if (logo || photos.length) {
        const upload = new FormData();
        if (logo) upload.append('logo', logo);
        photos.forEach(f => upload.append('photos', f));
        try { ({ data } = await api.post(`/showrooms/${data._id}/images`, upload)); setLogo(null); setPhotos([]); }
        catch (err) { toast.error(errorMessage(err, 'Saved, but the images failed to upload.')); }
      }
      toast.success('Showroom saved');
      onSaved(data);
    } catch (err) { toast.error(errorMessage(err, 'Could not save the showroom.')); }
    finally { setBusy(false); }
  };

  const removePhoto = async url => {
    try { const { data } = await api.delete(`/showrooms/${showroom._id}/photos`, { data: { url } }); onSaved(data); }
    catch (err) { toast.error(errorMessage(err, 'Could not remove the photo.')); }
  };

  return (
    <form onSubmit={submit} className="panel space-y-5">
      <div className="grid gap-3 md:grid-cols-2">
        {FIELDS.map(([k, label, type]) => <label key={k}><span className="label">{label}</span><input className="field" type={type || 'text'} required={!OPTIONAL.includes(k)} value={form[k]} onChange={e => set(k, e.target.value)} /></label>)}
        <label className="md:col-span-2"><span className="label">About the showroom</span><textarea rows={3} className="field" value={form.description} onChange={e => set('description', e.target.value)} /></label>
      </div>
      <fieldset className="flex flex-wrap gap-4"><legend className="label">What you sell</legend>
        {TYPES.map(([v, l]) => <label key={v} className="flex items-center gap-2"><input type="checkbox" checked={form.vehicleTypes.includes(v)} onChange={e => set('vehicleTypes', e.target.checked ? [...form.vehicleTypes, v] : form.vehicleTypes.filter(x => x !== v))} />{l}</label>)}
      </fieldset>
      <div>
        <span className="label">Location (click the map to place the pin)</span>
        <div className="mb-2 flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={findAddress}>Find from address</Button>
          <Button type="button" variant="outline" size="sm" onClick={locate}><LocateFixed />I am at the showroom</Button>
        </div>
        <MapView center={center} markers={markers} onPick={setPin} height={340} />
        <p className="mt-1 text-sm text-muted-foreground">{pin ? `Latitude ${pin.lat.toFixed(6)}, longitude ${pin.lng.toFixed(6)}` : 'No location selected yet.'}</p>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <label><span className="label">Logo</span><input type="file" accept="image/*" className="field" onChange={e => setLogo(e.target.files[0] || null)} /></label>
        <label><span className="label">Showroom photos</span><input type="file" accept="image/*" multiple className="field" onChange={e => setPhotos([...e.target.files])} /></label>
      </div>
      {showroom && (showroom.logo || showroom.photos?.length > 0) && (
        <div className="flex flex-wrap gap-3">
          {showroom.logo && <img src={assetUrl(showroom.logo)} alt="Current logo" className="h-20 w-20 rounded-lg bg-white object-contain" />}
          {showroom.photos?.map(p => <div key={p} className="relative"><img src={assetUrl(p)} alt="" className="h-20 w-28 rounded-lg object-cover" /><button type="button" onClick={() => removePhoto(p)} className="absolute right-1 top-1 rounded bg-black/80 px-1.5 text-xs">Remove</button></div>)}
        </div>
      )}
      <Button variant="gradient" disabled={busy}>{busy ? 'Saving…' : showroom ? 'Save changes' : 'Register showroom'}</Button>
    </form>
  );
}
