import { Link } from 'react-router-dom';
// The supplied logo has a light background, so it sits on a matching light plate to stay legible on black.
export default function Logo({ className = 'h-12' }) {
  return (
    <Link to="/" aria-label="AUTONERVES home" className="inline-block shrink-0 overflow-hidden rounded-lg bg-[#f1f1ee] px-1.5 py-0.5">
      <img src="/images/brand/autonerves-logo.png" alt="AUTONERVES" className={`${className} w-auto`} />
    </Link>
  );
}
