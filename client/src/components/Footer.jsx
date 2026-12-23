import { Link } from 'react-router-dom';
import Logo from './Logo';
import { CATEGORIES } from '../config/categories';

const col = 'text-muted-foreground transition-colors hover:text-copper-light';
const List = ({ title, items }) => (
  <div>
    <h4 className="mb-4 font-semibold">{title}</h4>
    <ul className="space-y-2 text-sm">{items.map(([to, label]) => <li key={to}><Link to={to} className={col}>{label}</Link></li>)}</ul>
  </div>
);

const Footer = () => (
  <footer className="mt-16 bg-card/60">
    <div className="rule-brand" />
    <div className="container px-4 py-12">
      <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo className="h-20" />
          <p className="mt-4 max-w-xs text-sm text-muted-foreground">Find showrooms near you and browse cars, bikes, cycles and electric vehicles.</p>
        </div>
        <List title="Categories" items={CATEGORIES.map(c => [`/vehicles/${c.key}`, c.title])} />
        <List title="Explore" items={[['/nearby', 'Nearby showrooms'], ['/showrooms', 'All showrooms'], ['/compare', 'Compare vehicles'], ['/about', 'About us'], ['/contact', 'Contact']]} />
        <List title="Accounts" items={[['/login', 'Buyer login'], ['/register', 'Buyer sign up'], ['/dealer/login', 'Dealer login'], ['/dealer/register', 'Register your showroom']]} />
      </div>
      <div className="mt-10 border-t pt-6 text-center text-sm text-muted-foreground">&copy; {new Date().getFullYear()} AUTONERVES. All rights reserved.</div>
    </div>
  </footer>
);
export default Footer;
