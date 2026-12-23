import AuthForm from './AuthForm';
export default function Registration({ role = 'buyer' }) { return <AuthForm key={`${role}-register`} role={role} mode="register" />; }
