import { useContext, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { AuthContext } from '../contexts/AuthContext';
import { Button } from '@/components/ui/button';
import api, { API_URL, errorMessage } from '@/lib/api';

const ERRORS = { google: 'Google sign-in did not complete. Please try again.', google_unconfigured: 'Google sign-in is not configured on this server yet.' };

export default function AuthForm({ role, mode }) {
  const dealer = role === 'dealer';
  const signup = mode === 'register';
  const { login, register } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  const [google, setGoogle] = useState(false);
  const base = dealer ? '/dealer' : '';
  const home = dealer ? '/manage-showroom' : '/dashboard';

  useEffect(() => { api.get('/auth/providers').then(r => setGoogle(r.data.google)).catch(() => setGoogle(false)); }, []);
  useEffect(() => { const e = params.get('error'); if (ERRORS[e]) toast.error(ERRORS[e], { id: e }); }, [params]);

  const submit = async e => {
    e.preventDefault();
    if (signup && form.password !== form.confirm) return toast.error('Passwords do not match.');
    setBusy(true);
    try {
      if (signup) await register({ name: form.name, email: form.email, phone: form.phone, password: form.password, role });
      const res = await login({ email: form.email, password: form.password, portal: role });
      toast.success(signup ? 'Account created' : 'Welcome back');
      navigate(location.state?.from?.pathname || (res.user.role === 'dealer' ? '/manage-showroom' : home), { replace: true });
    } catch (error) {
      toast.error(errorMessage(error, signup ? 'Registration failed.' : 'Login failed.'));
    } finally { setBusy(false); }
  };

  const input = (key, label, type, extra) => (
    <label className="block">
      <span className="label">{label}</span>
      <input className="field" type={type} value={form[key]} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} {...extra} />
    </label>
  );

  return (
    <div className="page grid items-center gap-10 lg:grid-cols-2">
      <div className="relative hidden min-h-[560px] overflow-hidden rounded-3xl border lg:block">
        <img src="/images/brand/hero-car.jpg" alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent" />
        <div className="absolute bottom-0 p-8">
          <p className="text-gradient font-display text-3xl">{dealer ? 'Your showroom, online.' : 'Find the one you want.'}</p>
          <p className="mt-2 text-muted-foreground">{dealer ? 'Pin your location, upload stock and receive enquiries.' : 'Save vehicles, compare them and message showrooms.'}</p>
        </div>
      </div>
      <div className="panel mx-auto w-full max-w-md sm:p-8">
        <div className="mb-6 grid grid-cols-2 gap-2">
          <Link to={signup ? '/register' : '/login'} className={`chip text-center ${!dealer ? 'chip-on' : ''}`}>Buyer</Link>
          <Link to={signup ? '/dealer/register' : '/dealer/login'} className={`chip text-center ${dealer ? 'chip-on' : ''}`}>Showroom dealer</Link>
        </div>
        <h1 className="text-3xl font-bold">{dealer ? 'Dealer' : 'Buyer'} {signup ? 'Sign Up' : 'Login'}</h1>
        <form onSubmit={submit} className="mt-6 space-y-4">
          {signup && input('name', dealer ? 'Your name' : 'Full name', 'text', { required: true, minLength: 2, autoComplete: 'name' })}
          {input('email', 'Email', 'email', { required: true, autoComplete: 'email' })}
          {signup && input('phone', 'Phone (optional)', 'tel', { autoComplete: 'tel' })}
          {input('password', 'Password', 'password', { required: true, minLength: signup ? 6 : undefined, autoComplete: signup ? 'new-password' : 'current-password' })}
          {signup && input('confirm', 'Confirm password', 'password', { required: true, autoComplete: 'new-password' })}
          <Button variant="gradient" className="w-full" disabled={busy}>{busy ? 'Please wait…' : signup ? 'Create account' : 'Sign in'}</Button>
        </form>
        <div className="my-5 text-center text-xs text-muted-foreground">or</div>
        {google ? (
          <Button asChild variant="outline" className="w-full"><a href={`${API_URL}/auth/google?role=${role}`}>{signup ? 'Sign up' : 'Sign in'} with Google</a></Button>
        ) : (
          <>
            <Button variant="outline" className="w-full" disabled>{signup ? 'Sign up' : 'Sign in'} with Google</Button>
            <p className="mt-2 text-center text-xs text-muted-foreground">Google sign-in is off until it is configured on the server. Email and password work normally.</p>
          </>
        )}
        <p className="mt-6 text-center text-sm text-muted-foreground">
          {signup ? 'Already registered? ' : 'New here? '}
          <Link className="font-semibold text-copper-light" to={`${base}/${signup ? 'login' : 'register'}`}>{signup ? 'Sign in' : 'Create an account'}</Link>
        </p>
      </div>
    </div>
  );
}
