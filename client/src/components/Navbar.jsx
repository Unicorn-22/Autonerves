import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useContext } from 'react';
import { LogOut, Menu, Shield, Store, User } from 'lucide-react';
import { AuthContext } from '../contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Sheet, SheetTrigger, SheetContent, SheetHeader, SheetTitle, SheetClose } from '@/components/ui/sheet';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import CartSheet from './CartSheet';
import Logo from './Logo';
import { cn } from '@/lib/utils';

const links = [
  { to: '/', label: 'Home' },
  { to: '/vehicles', label: 'Buy Vehicles' },
  { to: '/showrooms', label: 'Showrooms' },
  { to: '/nearby', label: 'Nearby Showrooms' },
  { to: '/compare', label: 'Compare Vehicles' },
  { to: '/about', label: 'About Us' },
  { to: '/contact', label: 'Contact' },
];

const Navbar = () => {
  const navigate = useNavigate();
  const { isAuthenticated, user, logout } = useContext(AuthContext);
  const canManage = user?.role === 'dealer' || user?.role === 'admin';
  const handleLogout = () => { logout(); navigate('/'); };
  const guest = [{ to: '/login', label: 'Buyer Login' }, { to: '/dealer/login', label: 'Dealer Login' }, { to: '/register', label: 'Register' }];
  const linkCls = ({ isActive }) => cn('whitespace-nowrap border-b-2 py-1 text-sm font-semibold transition-colors hover:text-copper-light', isActive ? 'border-copper text-copper-light' : 'border-transparent text-muted-foreground');

  return (
    <header className="sticky top-0 z-40 bg-background/90 backdrop-blur">
      <div className="container flex h-[72px] items-center justify-between gap-4 px-4">
        <Logo />
        <nav className="hidden items-center gap-5 xl:flex">
          {links.map((l) => <NavLink key={l.to} to={l.to} end={l.to === '/'} className={linkCls}>{l.label}</NavLink>)}
        </nav>

        <div className="flex items-center gap-1">
          <CartSheet />
          {isAuthenticated ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="gap-2"><User /><span className="hidden max-w-[10ch] truncate sm:inline">{user?.name}</span></Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>{user?.name}<span className="block text-xs font-normal capitalize text-muted-foreground">{user?.role}</span></DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => navigate('/dashboard')}><User />{user?.role === 'buyer' ? 'My dashboard' : 'My profile'}</DropdownMenuItem>
                {user?.role === 'buyer' && <DropdownMenuItem onSelect={() => navigate('/favourites')}>Saved vehicles</DropdownMenuItem>}
                {user?.role === 'buyer' && <DropdownMenuItem onSelect={() => navigate('/my-enquiries')}>My enquiries</DropdownMenuItem>}
                {canManage && <DropdownMenuItem onSelect={() => navigate('/manage-showroom')}><Store />Dealer dashboard</DropdownMenuItem>}
                {canManage && <DropdownMenuItem onSelect={() => navigate('/manage-enquiries')}>Customer enquiries</DropdownMenuItem>}
                {user?.role === 'admin' && <DropdownMenuItem onSelect={() => navigate('/admin')}><Shield />Admin Panel</DropdownMenuItem>}
                <DropdownMenuItem onSelect={handleLogout} className="text-red-400 focus:text-red-400"><LogOut />Logout</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="hidden items-center gap-1 md:flex">
              <Button asChild variant="ghost" size="sm"><Link to="/login">Buyer Login</Link></Button>
              <Button asChild variant="outline" size="sm"><Link to="/dealer/login">Dealer Login</Link></Button>
              <Button asChild variant="gradient" size="sm"><Link to="/register">Register</Link></Button>
            </div>
          )}

          <Sheet>
            <SheetTrigger asChild><Button variant="ghost" size="icon" className="xl:hidden" aria-label="Menu"><Menu /></Button></SheetTrigger>
            <SheetContent side="left">
              <SheetHeader><SheetTitle className="text-gradient font-display text-2xl">AUTONERVES</SheetTitle></SheetHeader>
              <div className="flex flex-col gap-1">
                {[...links, ...(isAuthenticated ? [] : guest)].map((l) => <SheetClose asChild key={l.to}><Link to={l.to} className="rounded-md px-3 py-2.5 text-muted-foreground hover:bg-accent hover:text-foreground">{l.label}</Link></SheetClose>)}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
      <div className="rule-brand opacity-70" />
    </header>
  );
};
export default Navbar;
