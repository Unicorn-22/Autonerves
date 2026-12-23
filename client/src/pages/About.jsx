import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
export default function About() {
  return (
    <div className="page max-w-3xl">
      <h1 className="text-4xl font-bold">About <span className="text-gradient">AUTONERVES</span></h1>
      <p className="mt-4 text-lg text-muted-foreground">AUTONERVES is a marketplace that connects buyers with vehicle showrooms. Dealers manage their own showroom, stock and photos. Buyers search by category or distance, compare vehicles and send enquiries directly to the showroom.</p>
      <div className="mt-6 flex gap-3"><Button asChild variant="gradient"><Link to="/vehicles">Browse vehicles</Link></Button><Button asChild variant="outline"><Link to="/dealer/register">List your showroom</Link></Button></div>
    </div>
  );
}
