import { APIProvider, Map, AdvancedMarker, Pin } from '@vis.gl/react-google-maps';
import { AlertCircle } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

// Use import.meta.env for Vite-native environment variable access
// The replace regex ensures we don't have double quotes from process.env injection
const GOOGLE_MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_PLATFORM_KEY || '').trim().replace(/^["']|["']$/g, '');

interface MapComponentProps {
  center?: { lat: number; lng: number };
  zoom?: number;
  markers?: Array<{
    id: string;
    position: { lat: number; lng: number };
    title: string;
    type: 'driver' | 'mechanic' | 'tor_driver' | 'request';
  }>;
  onMapClick?: (e: google.maps.MapMouseEvent) => void;
}

export function MapComponent({ center, zoom = 14, markers = [], onMapClick }: MapComponentProps) {
  const { profile } = useAuth();
  
  const defaultCenter = profile?.currentLocation || { lat: -1.286389, lng: 36.817223 }; // Default to Nairobi if no location

  if (!GOOGLE_MAPS_API_KEY) {
    return (
      <div className="w-full h-full bg-[#0F1113] flex flex-col items-center justify-center p-6 text-center border-none relative overflow-hidden">
        {/* Decorative background grid */}
        <div className="absolute inset-0 opacity-20 pointer-events-none" style={{ backgroundImage: 'radial-gradient(var(--color-high-border) 1px, transparent 1px)', backgroundSize: '24px 24px' }} />
        
        <div className="relative z-10 space-y-6">
          <div className="bg-high-accent/10 p-4 rounded-2xl inline-block border border-high-accent/20">
             <AlertCircle className="w-10 h-10 text-high-accent" />
          </div>
          <div className="space-y-2">
            <h3 className="text-xl font-black text-white italic uppercase tracking-tight">API Key Required</h3>
            <p className="text-[10px] font-mono text-high-text-s max-w-xs uppercase tracking-widest leading-relaxed">
              ACTIVATE <span className="text-high-accent">VITE_GOOGLE_MAPS_PLATFORM_KEY</span> IN SECRETS TO INITIALIZE GEOSPATIAL FEED.
            </p>
            <a 
              href="https://console.cloud.google.com/google/maps-apis/start" 
              target="_blank" 
              rel="noopener noreferrer"
              className="inline-block text-[10px] font-bold text-high-accent hover:underline mt-2 tracking-widest"
            >
              GET API KEY &rarr;
            </a>
          </div>
          <div className="font-mono text-[9px] bg-black/40 px-4 py-2 rounded border border-high-border inline-block text-high-text-s/50 italic">
            GEO_LINK_OFFLINE // WAIT_FOR_AUTH
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full bg-[#0F1113] relative overflow-hidden">
      <APIProvider apiKey={GOOGLE_MAPS_API_KEY}>
        <Map
          defaultCenter={center || defaultCenter}
          defaultZoom={zoom}
          mapId="ROAD_SYNC_MAP_ID"
          onClick={onMapClick}
          style={{ width: '100%', height: '100%' }}
          disableDefaultUI={true}
        >
          {markers.map((marker) => (
            <AdvancedMarker 
              key={marker.id} 
              position={marker.position} 
              title={marker.title}
            >
              <div className="relative flex items-center justify-center">
                {marker.type === 'request' && (
                  <div className="absolute w-12 h-12 bg-high-accent/30 rounded-full animate-ping" />
                )}
                <div className={`w-4 h-4 rounded-full border-2 border-white shadow-xl ${
                  marker.type === 'request' ? 'bg-high-accent' : 
                  marker.type === 'mechanic' ? 'bg-high-success' : 
                  marker.type === 'tor_driver' ? 'bg-blue-500' :
                  'bg-high-text-s'
                }`} />
                {(marker.type === 'mechanic' || marker.type === 'tor_driver') && (
                  <div className="absolute top-6 whitespace-nowrap bg-high-surface border border-high-border px-2 py-1 rounded text-[9px] font-bold shadow-2xl">
                    {marker.type === 'tor_driver' ? 'TOW' : 'TECH'}: {marker.title.split(' ')[0]}
                  </div>
                )}
              </div>
            </AdvancedMarker>
          ))}
        </Map>
      </APIProvider>
      
      <div className="absolute inset-0 pointer-events-none border-[12px] border-black/10 mix-blend-overlay" />
      <div className="absolute top-6 left-6 p-4 bg-black/60 backdrop-blur-md border border-high-border rounded-xl z-10">
         <div className="flex items-center gap-3">
           <div className="w-2 h-2 bg-high-success rounded-full animate-pulse shadow-[0_0_8px_var(--color-high-success)]" />
           <span className="text-[10px] font-black font-mono text-white tracking-[0.2em]">GEOSPATIAL_FIX: ACTIVE</span>
         </div>
      </div>
    </div>
  );
}

