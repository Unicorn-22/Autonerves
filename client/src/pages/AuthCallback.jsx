import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

const AuthCallback = () => {
  const { hash } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const params = new URLSearchParams(hash.slice(1));
    const token = params.get('token');
    let user = null;
    try { user = JSON.parse(params.get('user')); } catch { /* handled below */ }
    if (token && user?.role) {
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      // Full reload so auth and comparison state pick up the new session; replace() drops the token from history.
      window.location.replace(user.role === 'buyer' ? '/dashboard' : '/manage-showroom');
    } else {
      navigate('/login?error=google', { replace: true });
    }
  }, [hash, navigate]);

  return <div className="page text-center">Signing you in…</div>;
};

export default AuthCallback;
