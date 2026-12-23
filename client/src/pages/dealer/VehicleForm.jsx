import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import api, { assetUrl, errorMessage } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { CATEGORIES, categoryOf, getCategory } from '../../config/categories';

const list = text => text.split(',').map(x => x.trim()).filter(Boolean);

export default function VehicleForm({ vehicle, showroomId, onDone }) {
  const [current, setCurrent] = useState(vehicle);
  const [category, setCategory] = useState(vehicle ? categoryOf(vehicle) : '');
  const [form, setForm] = useState(() => ({
    subCategory: vehicle?.subCategory || '', condition: vehicle?.condition || '', brand: vehicle?.brand || '', model: vehicle?.model || '',
    variant: vehicle?.variant || '', year: vehicle?.year || new Date().getFullYear(), price: vehicle?.price || '', kmDriven: vehicle?.kmDriven ?? '',
    description: vehicle?.description || '', available: vehicle?.available !== false,
  }));
  const [specs, setSpecs] = useState(() => ({
    ...(vehicle?.specifications || {}),
    colors: (vehicle?.specifications?.colors || []).join(', '), features: (vehicle?.specifications?.features || []).join(', '),
  }));
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const cat = getCategory(category);
  const previews = useMemo(() => files.map(f => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach(URL.revokeObjectURL), [previews]);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  // Older listings lack some of the newer fields; don't force them just to change a price.
  const strict = !vehicle || category !== categoryOf(vehicle);

  const submit = async e => {
    e.preventDefault();
    setBusy(true);
    try {
      const specifications = { ...Object.fromEntries(cat.specs.map(s => [s.key, specs[s.key] ?? ''])), colors: list(specs.colors), features: list(specs.features) };
      const body = { ...form, mainCategory: category, specifications, showroom: showroomId };
      if (!body.condition) delete body.condition;
      if (!body.subCategory) delete body.subCategory;
      if (current) delete body.showroom;
      let { data } = current ? await api.put(`/vehicles/${current._id}`, body) : await api.post('/vehicles', body);
      setCurrent(data);
      if (files.length) {
        const upload = new FormData();
        files.forEach(f => upload.append('images', f));
        ({ data } = await api.post(`/vehicles/${data._id}/images`, upload));
      }
      toast.success(vehicle ? 'Listing updated' : `Listed under ${cat.title}`);
      onDone();
    } catch (err) {
      // If the record was saved and only the photos failed, pressing save again updates it instead of duplicating.
      toast.error(errorMessage(err, 'Could not save the listing.'));
    } finally { setBusy(false); }
  };

  const setImages = async images => {
    try { const { data } = await api.put(`/vehicles/${current._id}/images`, { images }); setCurrent(data); }
    catch (err) { toast.error(errorMessage(err, 'Could not update the photos.')); }
  };

  const input = (k, label, extra) => <label><span className="label">{label}</span><input className="field" value={form[k]} onChange={e => set(k, e.target.value)} {...extra} /></label>;
  const choose = (label, value, onChange, options, required) => (
    <label><span className="label">{label}</span><select className="field" value={value} required={required} onChange={e => onChange(e.target.value)}><option value="">Select…</option>{options.map(o => <option key={o}>{o}</option>)}</select></label>
  );

  return (
    <form onSubmit={submit} className="panel space-y-5">
      <div>
        <span className="label">1. Vehicle category</span>
        <div className="flex flex-wrap gap-2">{CATEGORIES.map(c => <button type="button" key={c.key} className={`chip ${category === c.key ? 'chip-on' : ''}`} onClick={() => { setCategory(c.key); set('subCategory', ''); }}>{c.title}</button>)}</div>
      </div>
      {cat && (
        <>
          <div className="grid gap-3 md:grid-cols-3">
            {choose(cat.subLabel, form.subCategory, v => set('subCategory', v), cat.subcategories, strict)}
            <label><span className="label">Condition</span><select className="field" required={strict} value={form.condition} onChange={e => set('condition', e.target.value)}><option value="">Select…</option><option value="new">New</option><option value="used">Used</option></select></label>
            {input('brand', 'Brand', { required: true })}
            {input('model', 'Model', { required: true })}
            {input('variant', 'Variant')}
            {input('year', 'Manufacturing year', { required: true, type: 'number', min: 1950, max: new Date().getFullYear() + 1 })}
            {input('price', 'Price (₹)', { required: true, type: 'number', min: 1 })}
            {form.condition === 'used' && input('kmDriven', 'Kilometres driven', { type: 'number', min: 0 })}
            {cat.specs.map(s => {
              const required = strict && cat.required.includes(s.key);
              const onChange = v => setSpecs(o => ({ ...o, [s.key]: v }));
              return s.type === 'select'
                ? <div key={s.key}>{choose(s.label, specs[s.key] || '', onChange, s.options, required)}</div>
                : <label key={s.key}><span className="label">{s.label}{s.unit ? ` (${s.unit})` : ''}</span><input className="field" type={s.type} step="any" min={s.type === 'number' ? 0 : undefined} required={required} value={specs[s.key] ?? ''} onChange={e => onChange(e.target.value)} /></label>;
            })}
            <label><span className="label">Colours (comma separated)</span><input className="field" value={specs.colors} onChange={e => setSpecs(o => ({ ...o, colors: e.target.value }))} /></label>
            <label className="md:col-span-2"><span className="label">Features (comma separated)</span><input className="field" value={specs.features} onChange={e => setSpecs(o => ({ ...o, features: e.target.value }))} /></label>
          </div>
          <label className="block"><span className="label">Description</span><textarea rows={4} className="field" value={form.description} onChange={e => set('description', e.target.value)} /></label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={form.available} onChange={e => set('available', e.target.checked)} />Available now</label>
          <div>
            <span className="label">Photos (the first one is the main image)</span>
            {current?.images?.length > 0 && (
              <div className="mb-3 flex flex-wrap gap-3">{current.images.map((url, i) => (
                <div key={url} className="w-32">
                  <img src={assetUrl(url)} alt="" className={`h-24 w-32 rounded-lg border-2 object-cover ${i === 0 ? 'border-copper' : 'border-transparent'}`} />
                  <div className="mt-1 flex justify-between text-xs">
                    {i === 0 ? <span className="text-copper">Main</span> : <button type="button" onClick={() => setImages([url, ...current.images.filter(x => x !== url)])}>Make main</button>}
                    <button type="button" className="text-red-400" onClick={() => setImages(current.images.filter(x => x !== url))}>Delete</button>
                  </div>
                </div>
              ))}</div>
            )}
            <input type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/gif" multiple className="field" onChange={e => setFiles([...e.target.files].slice(0, 10))} />
            {previews.length > 0 && <div className="mt-2 flex flex-wrap gap-2">{previews.map(src => <img key={src} src={src} alt="Preview" className="h-24 w-32 rounded-lg object-cover" />)}</div>}
            <p className="mt-1 text-xs text-muted-foreground">Up to 10 at a time, 8 MB each. Upload only photos you own or are licensed to use.</p>
          </div>
          <div className="flex gap-2"><Button variant="gradient" disabled={busy}>{busy ? 'Saving…' : current ? 'Save changes' : 'Publish listing'}</Button><Button type="button" variant="ghost" onClick={onDone}>Cancel</Button></div>
        </>
      )}
    </form>
  );
}
