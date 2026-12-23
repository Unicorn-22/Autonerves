import { useContext, useEffect, useState } from 'react';
import { AuthContext } from './contexts/AuthContext';
import favouriteService from './services/favouriteService';

export function useSavedVehicles() {
  const { isAuthenticated } = useContext(AuthContext);
  const [saved, setSaved] = useState(() => new Set());
  useEffect(() => {
    if (!isAuthenticated) { setSaved(new Set()); return; }
    favouriteService.getFavourites().then(rows => setSaved(new Set(rows.map(r => r.car?._id)))).catch(() => {});
  }, [isAuthenticated]);
  const onSavedChange = (id, on) => setSaved(old => { const next = new Set(old); if (on) next.add(id); else next.delete(id); return next; });
  return { saved, onSavedChange };
}
