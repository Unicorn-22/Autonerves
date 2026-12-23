import { Link } from 'react-router-dom';
const email = import.meta.env.VITE_CONTACT_EMAIL;
const phone = import.meta.env.VITE_CONTACT_PHONE;
export default function Contact() {
  return (
    <div className="page max-w-3xl">
      <h1 className="text-4xl font-bold">Contact us</h1>
      <div className="panel mt-6 space-y-2">
        {email && <p>Email: <a className="text-copper-light" href={`mailto:${email}`}>{email}</a></p>}
        {phone && <p>Phone: <a className="text-copper-light" href={`tel:${phone}`}>{phone}</a></p>}
        {!email && !phone && <p className="text-muted-foreground">Support contact details have not been published yet.</p>}
      </div>
      <p className="mt-4 text-muted-foreground">For a question about a particular vehicle, use the enquiry form on its page or contact the <Link className="text-copper-light" to="/showrooms">showroom</Link>.</p>
    </div>
  );
}
