import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

export const initLeaflet = () => {
  // Fix for default marker icons in Next.js
  delete L.Icon.Default.prototype._getIconUrl;
  
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png').default.src,
    iconUrl: require('leaflet/dist/images/marker-icon.png').default.src,
    shadowUrl: require('leaflet/dist/images/marker-shadow.png').default.src,
  });

  return L;
};

export const createMap = (containerId, options = {}) => {
  const defaultOptions = {
    center: [20.5937, 78.9629],
    zoom: 5,
    zoomControl: false,
    ...options,
  };

  const map = L.map(containerId, defaultOptions);
  
  // Add default tile layer
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap contributors'
  }).addTo(map);

  return map;
};

export const cleanupMap = (map) => {
  if (map) {
    map.off();
    map.remove();
  }
};
