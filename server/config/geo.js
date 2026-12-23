// Geospatial helpers. MongoDB GeoJSON uses [longitude, latitude]; $geoNear distances are metres.
const MAX_RADIUS_KM = 100000; // larger than any distance on Earth (antipodes are about 20,015 km)
const DEFAULT_RADIUS_KM = 100;

function parseNearby({ lat, lng, radius, distance } = {}) {
  const latitude = Number(lat), longitude = Number(lng);
  if (lat === undefined || lng === undefined || lat === '' || lng === '' || !Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
    return { error: 'A valid latitude and longitude are required.' };
  }
  const raw = radius ?? distance;
  const radiusKm = raw === undefined || raw === '' ? DEFAULT_RADIUS_KM : Number(raw);
  if (!Number.isFinite(radiusKm) || radiusKm <= 0 || radiusKm > MAX_RADIUS_KM) return { error: `Radius must be between 0 and ${MAX_RADIUS_KM} km.` };
  return { latitude, longitude, radiusKm };
}

const geoNearStage = ({ latitude, longitude, radiusKm }, query = {}) => ({
  $geoNear: {
    near: { type: 'Point', coordinates: [longitude, latitude] },
    key: 'location', distanceField: 'distanceMeters', maxDistance: radiusKm * 1000, spherical: true, query,
  },
});

module.exports = { parseNearby, geoNearStage, MAX_RADIUS_KM, DEFAULT_RADIUS_KM };
