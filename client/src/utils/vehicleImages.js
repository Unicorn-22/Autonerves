import { assetUrl } from '@/lib/api';

const imageMap = {
  //Bikes Images
  "Royal Enfield Bullet": "/images/vehicles/Royal Enfield Bullet.webp",
  "Royal Enfield Interceptor":
    "/images/vehicles/Royal Enfield Interceptor.webp",
  "Royal Enfield Himalayan": "/images/vehicles/Royal Enfield Himalayan.avif",
  "Bajaj Pulsar": "/images/vehicles/Bajaj Pulsar.avif",
  "Suzuki Burgman Street EX": "/images/vehicles/Suzuki Burgman Street EX.cms",
  "Bajaj Dominar": "/images/vehicles/Bajaj Dominar.avif",
  "Honda Shine": "/images/vehicles/Honda Shine.avif",
  "Bajaj Platina": "/images/vehicles/Bajaj Platina.avif",
  "Hero Passion": "/images/vehicles/Hero Passion.webp",
  "Bajaj Avenger": "/images/vehicles/Bajaj Avenger.webp",
  "Honda Unicorn": "/images/vehicles/Honda Unicorn.webp",
  "Honda Hornet": "/images/vehicles/Honda Hornet.avif",
  "Hero Splendor": "/images/vehicles/Hero Splendor.avif",
  "Hero Vida V1": "/images/vehicles/Hero Vida V1.avif",
  "Royal Enfield Classic 350":
    "/images/vehicles/Royal Enfield Classic 350.avif",
  "Hero Xpulse": "/images/vehicles/Hero Xpulse.jpg",
  "Bajaj Chetak": "/images/vehicles/Bajaj Chetak.jpeg",

  //car Images
  "Maruti Suzuki Baleno": "/images/vehicles/Maruti Suzuki Baleno.jpg",
  "Maruti Suzuki Dzire": "/images/vehicles/Maruti Suzuki Dzire.jpg",
  "Maruti Suzuki Swift": "/images/vehicles/Maruti Suzuki Swift.jpg",
  "Maruti Suzuki Ertiga": "/images/vehicles/Maruti Suzuki Ertiga.jpg",
  "Hyundai i20": "/images/vehicles/Hyundai i20.jpg",
  "Toyota Fortuner": "/images/vehicles/Toyota Fortuner.jpg",
  "Honda CR-V": "/images/vehicles/Honda CR-V.webp",
  "Hyundai i10": "/images/vehicles/Hyundai i10.avif",
  "Hyundai Creta": "/images/vehicles/Hyundai Creta.avif",
  "Honda Accord": "/images/vehicles/Honda Accord.avif",
  "Toyota Corolla": "/images/vehicles/Toyota Corolla.avif",
  "Ather 450X": "/images/vehicles/Ather 450X.avif",
  "Tata Nexon EV": "/images/vehicles/Tata Nexon EV.avif",
  "Ola S1 Pro": "/images/vehicles/Ola S1 Pro.avif",
  "Honda City": "/images/vehicles/Honda City.jpeg",
  "Honda Civic": "/images/vehicles/Honda Civic.webp",
  "MG Comet EV": "/images/vehicles/MG Comet EV.webp",
  "TVS iQube": "/images/vehicles/TVS iQube.webp",
  "Volvo XC40 Recharge": "/images/vehicles/Volvo XC40 Recharge.webp",
  "Kia EV6": "/images/vehicles/Kia EV6.avif",
  "Mercedes-Benz EQS": "/images/vehicles/Mercedes-Benz EQS.avif",
  "Hyundai Tucson": "/images/vehicles/Hyundai Tucson.png",

  "Honda Activa": "/images/vehicles/Honda Activa.png",
  "Mahindra XUV400": "/images/vehicles/Mahindra XUV400.png",
  "Hero Glamour": "/images/vehicles/Hero Glamour.png",
  "Toyota Camry": "/images/vehicles/Toyota Camry.png",
  "Toyota Innova": "/images/vehicles/wp3119881.jpg",
};

// Neutral inline placeholder (the old '/placeholder-vehicle.jpg' never existed in /public).
export const PLACEHOLDER_IMAGE =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480"><rect width="100%" height="100%" fill="#17181c"/><text x="50%" y="50%" fill="#9ca3af" font-family="sans-serif" font-size="28" text-anchor="middle">No photo uploaded</text></svg>'
  );

// Photos uploaded by the showroom always win. Bundled pictures are only used for seeded demo records,
// so a real listing without photos is never shown with an image of a different vehicle.
export const getVehicleImage = (brand, model, vehicle) => {
  const uploaded = vehicle?.images?.[0];
  if (uploaded?.startsWith('/uploads/') || (uploaded && !vehicle.isDemo)) return assetUrl(uploaded);
  if (vehicle?.isDemo !== false) return imageMap[`${brand} ${model}`] || uploaded || PLACEHOLDER_IMAGE;
  return PLACEHOLDER_IMAGE;
};

export const imageFor = vehicle => getVehicleImage(vehicle.brand, vehicle.model, vehicle);

export const galleryFor = vehicle => {
  const list = [...(vehicle.images || []), ...(vehicle.exteriorImages || []), ...(vehicle.interiorImages || [])];
  const uploaded = list.some(u => u.startsWith('/uploads/'));
  if (!list.length || (vehicle.isDemo && !uploaded && list.length === 1)) return [imageFor(vehicle)];
  return list.map(assetUrl);
};
