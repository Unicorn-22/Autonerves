import { useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { GitCompare, Heart, MapPin, MessageSquare, Search, Store } from 'lucide-react';
import { AuthContext } from '../contexts/AuthContext';
import api, { errorMessage } from '@/lib/api';
import { Button } from '@/components/ui/button';

export default function Dashboard() {
  const { user, updateUser } = useContext(AuthContext);
  const buyer = user.role === 'buyer';
  const [profile, setProfile] = useState({ name: user.name || '', email: user.email || '', phone: user.phone || '' });
  const [password, setPassword] = useState({ currentPassword: '', newPassword: '' });

  useEffect(() => {
    api.get(`/users/${user.id}`).then(r => setProfile({ name: r.data.name || '', email: r.data.email || '', phone: r.data.phone || '' })).catch(() => {});
  }, [user.id]);

  const saveProfile = async e => {
    e.preventDefault();
    try { const { data } = await api.put('/users/profile', profile); updateUser({ name: data.user.name, email: data.user.email, phone: data.user.phone }); toast.success('Profile updated'); }
    catch (err) { toast.error(errorMessage(err, 'Could not update profile.')); }
  };
  const savePassword = async e => {
    e.preventDefault();
    try { await api.put('/users/password', password); setPassword({ currentPassword: '', newPassword: '' }); toast.success('Password changed'); }
    catch (err) { toast.error(errorMessage(err, 'Could not change password.')); }
  };
  const tiles = buyer
    ? [['/vehicles', 'Search vehicles', Search], ['/nearby', 'Nearby showrooms', MapPin], ['/favourites', 'Saved vehicles', Heart], ['/compare', 'Compare', GitCompare], ['/my-enquiries', 'Enquiry history', MessageSquare]]
    : [['/manage-showroom', 'Dealer dashboard', Store], ['/manage-enquiries', 'Customer enquiries', MessageSquare]];
  const field = (state, set, key, label, type, extra) => <label className="block"><span className="label">{label}</span><input type={type} className="field" value={state[key]} onChange={e => set(s => ({ ...s, [key]: e.target.value }))} {...extra} /></label>;

  return (
    <div className="page">
      <h1 className="text-3xl font-bold">Hello, {user.name}</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {tiles.map(([to, label, Icon]) => <Link key={to} to={to} className="panel lift"><Icon className="h-6 w-6 text-copper" /><p className="mt-3 font-semibold">{label}</p></Link>)}
      </div>
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <form onSubmit={saveProfile} className="panel space-y-3">
          <h2 className="text-xl font-semibold">Profile</h2>
          {field(profile, setProfile, 'name', 'Name', 'text', { required: true, minLength: 2 })}
          {field(profile, setProfile, 'email', 'Email', 'email', { required: true })}
          {field(profile, setProfile, 'phone', 'Phone', 'tel')}
          <Button variant="gradient">Save profile</Button>
        </form>
        <form onSubmit={savePassword} className="panel h-fit space-y-3">
          <h2 className="text-xl font-semibold">Change password</h2>
          {field(password, setPassword, 'currentPassword', 'Current password', 'password', { required: true, autoComplete: 'current-password' })}
          {field(password, setPassword, 'newPassword', 'New password', 'password', { required: true, minLength: 6, autoComplete: 'new-password' })}
          <Button variant="outline">Update password</Button>
          <p className="text-xs text-muted-foreground">Accounts created with Google have no password.</p>
        </form>
      </div>
    </div>
  );
}
