import AuthForm from './AuthForm';
export default function Login({ role = 'buyer' }) { return <AuthForm key={`${role}-login`} role={role} mode="login" />; }
