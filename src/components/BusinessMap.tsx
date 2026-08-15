'use client';

import { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { MapPin } from 'lucide-react';

interface BusinessLocation {
  id: string;
  businessName: string;
  category: string;
  address: string;
  latitude: number;
  longitude: number;
  rating: number;
  reviewCount: number;
}

interface BusinessMapProps {
  tenantId: string;
  onSelectBusiness: (location: BusinessLocation) => void;
}

export default function BusinessMap({ tenantId, onSelectBusiness }: BusinessMapProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const [locations, setLocations] = useState<BusinessLocation[]>([]);
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

  useEffect(() => {
    fetch('http://localhost:3001/scheduling/locations', { headers: { 'x-tenant-id': tenantId } })
      .then((response) => response.ok ? response.json() : [])
      .then(setLocations)
      .catch(() => setLocations([]));
  }, [tenantId]);

  useEffect(() => {
    if (!mapContainer.current || !token || map.current) return;
    mapboxgl.accessToken = token;
    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/light-v11',
      center: [-77.0335, -12.0847],
      zoom: 11.8,
    });
    map.current.addControl(new mapboxgl.NavigationControl(), 'bottom-right');
    return () => {
      map.current?.remove();
      map.current = null;
    };
  }, [token]);

  useEffect(() => {
    if (!map.current || !locations.length) return;
    const bounds = new mapboxgl.LngLatBounds();
    locations.forEach((location) => {
      const element = document.createElement('button');
      element.className = 'mapbox-business-marker';
      element.type = 'button';
      element.setAttribute('aria-label', `Ver ${location.businessName}`);
      element.innerHTML = '<span></span>';
      element.addEventListener('click', () => onSelectBusiness(location));
      new mapboxgl.Marker({ element }).setLngLat([location.longitude, location.latitude]).addTo(map.current!);
      bounds.extend([location.longitude, location.latitude]);
    });
    if (locations.length > 1) map.current.fitBounds(bounds, { padding: 90, maxZoom: 13 });
  }, [locations, onSelectBusiness]);

  if (!token) {
    return <div className="mapbox-missing-token"><MapPin size={28} /><strong>Mapa de consultorios</strong><p>Configura `NEXT_PUBLIC_MAPBOX_TOKEN` para activar Mapbox.</p></div>;
  }

  return <div className="mapbox-wrapper"><div ref={mapContainer} className="mapbox-container" /><div className="mapbox-location-list">{locations.map((location) => <button key={location.id} onClick={() => { onSelectBusiness(location); map.current?.flyTo({ center: [location.longitude, location.latitude], zoom: 15 }); }}><MapPin size={16} /><span><strong>{location.businessName}</strong><small>{location.address}</small></span></button>)}</div></div>;
}
