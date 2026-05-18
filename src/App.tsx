import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth, UserProfile } from './hooks/useAuth';
import { useRequests, AssistanceRequest } from './hooks/useRequests';
import { useMechanics } from './hooks/useMechanics';
import { 
  Car, Wrench, Siren, LogOut, ChevronRight, 
  MapPin, Clock, Phone, AlertCircle, CheckCircle2,
  Navigation, MessageSquare, X, Camera, ImageIcon, 
  Upload, LayoutDashboard, Radio, ShieldCheck, ArrowRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { MapComponent } from './components/MapComponent';
import { formatDistanceToNow } from 'date-fns';
import { ChatBox } from './components/ChatBox';
import { ErrorToast } from './components/ErrorToast';

const safeFormatDistance = (timestamp: any) => {
  if (!timestamp || typeof timestamp.toDate !== 'function') return 'just now';
  try {
    return formatDistanceToNow(timestamp.toDate()) + ' ago';
  } catch (e) {
    return 'recently';
  }
};

function Dashboard() {
  const { profile, isAdmin, signOut, updateLocation } = useAuth();
  const { mechanics } = useMechanics();
  
  // Track location
  useEffect(() => {
    if (!navigator.geolocation) return;
    
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        updateLocation(pos.coords.latitude, pos.coords.longitude);
      },
      (err) => console.error(err),
      { enableHighAccuracy: true }
    );
    
    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  return (
    <div className="min-h-screen md:h-screen bg-high-bg text-high-text-p flex flex-col font-sans overflow-x-hidden md:overflow-hidden high-mobile-safe-top">
      <ErrorToast />
      <nav className="h-14 md:h-16 border-b border-high-border flex items-center justify-between px-4 md:px-6 bg-high-surface shrink-0 z-50 sticky top-0 md:relative">
        <div className="flex items-center gap-3">
          <h1 className="text-base md:text-xl font-black tracking-tighter italic">ROAD<span className="text-high-accent">SYNC</span></h1>
          <div className="high-status-pill uppercase tracking-widest text-[7px] md:text-[10px] hidden sm:flex">System_Live</div>
          {isAdmin && (
            <div className="bg-red-500 text-white text-[7px] font-black uppercase px-1.5 py-0.5 rounded italic">Admin</div>
          )}
        </div>
        
        <div className="flex items-center gap-3 md:gap-6">
          <div className="hidden lg:flex flex-col items-end">
            <div className="font-mono text-xs text-high-accent uppercase">Latency: 42ms</div>
          </div>
          <div className="h-6 w-[1px] bg-white/10 hidden xs:block" />
          <div className="flex items-center gap-2 md:gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-[10px] md:text-xs font-bold leading-none mb-1">{profile?.name.split(' ')[0]}</p>
              <p className="text-[8px] text-high-text-s uppercase tracking-[0.2em] font-mono">{profile?.role}</p>
            </div>
            <button 
              onClick={signOut}
              className="p-2 text-high-text-s hover:text-white hover:bg-white/5 rounded-lg active:scale-95 transition-all"
              aria-label="Sign Out"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </nav>
      
      <main className="flex-1 flex flex-col md:flex-row overflow-hidden relative">
        {isAdmin ? (
          <AdminDashboard />
        ) : profile?.role === 'driver' ? (
          <DriverDashboard mechanics={mechanics} />
        ) : profile?.role === 'tor_driver' ? (
          <TorDriverDashboard />
        ) : (
          <MechanicDashboard />
        )}
      </main>

      <footer className="hidden md:flex h-10 bg-black border-t border-high-border items-center px-6 text-[10px] text-high-text-s font-mono justify-between shrink-0">
        <div className="flex gap-4">
          <span>PRIMARY: <span className="text-high-success font-bold">WEBSOCKET_CONNECTED</span></span>
          <span className="opacity-20">|</span>
          <span>RESILIENCY: <span className="text-high-accent font-bold">SMS_GATEWAY_STANDBY</span></span>
          {isAdmin && <span className="text-red-500 font-bold ml-4">ADMIN_OVERRIDE_ACTIVE</span>}
        </div>
        <div className="flex gap-4">
          <span>LAT: {profile?.currentLocation?.lat.toFixed(6)}</span>
          <span>LNG: {profile?.currentLocation?.lng.toFixed(6)}</span>
        </div>
      </footer>
    </div>
  );
}

function AdminDashboard() {
  const { allRequests, updateRequestStatus } = useRequests();
  const { mechanics } = useMechanics();
  const [activeTab, setActiveTab] = useState<'live' | 'history'>('live');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showMap, setShowMap] = useState(false); // Mobile toggle for map view

  const filteredRequests = allRequests.filter(req => 
    activeTab === 'live' ? req.status !== 'completed' && req.status !== 'cancelled' : req.status === 'completed' || req.status === 'cancelled'
  );

  const selectedRequest = allRequests.find(r => r.id === selectedId);

  const stats = {
    total: allRequests.length,
    active: allRequests.filter(r => r.status !== 'completed' && r.status !== 'cancelled').length,
    completed: allRequests.filter(r => r.status === 'completed').length,
    cancelled: allRequests.filter(r => r.status === 'cancelled').length
  };

  return (
    <div className="flex-1 flex flex-col md:flex-row overflow-hidden bg-black/20">
      <aside className={`w-full md:w-80 bg-high-surface border-r border-high-border flex flex-col ${showMap ? 'hidden md:flex' : 'flex'}`}>
        <div className="p-4 md:p-6 border-b border-high-border bg-black/40">
           <div className="flex justify-between items-center mb-1">
             <h2 className="text-lg md:text-xl font-black italic uppercase tracking-tighter">System Console</h2>
             <button 
               onClick={() => setShowMap(true)}
               className="md:hidden p-2 bg-high-accent/10 text-high-accent rounded-lg"
             >
               <Navigation className="w-4 h-4" />
             </button>
           </div>
           <p className="text-[8px] md:text-[10px] font-mono text-high-text-s uppercase tracking-widest opacity-50">Global Operational Telemetry</p>
        </div>

        <div className="grid grid-cols-2 border-b border-high-border shrink-0">
          <button 
            onClick={() => setActiveTab('live')}
            className={`py-3 md:py-4 text-[9px] md:text-[10px] font-black uppercase tracking-[0.2em] transition-all border-b-2 ${activeTab === 'live' ? 'border-high-accent text-white bg-white/5' : 'border-transparent text-high-text-s'}`}
          >
            Live ({stats.active})
          </button>
          <button 
            onClick={() => setActiveTab('history')}
            className={`py-3 md:py-4 text-[9px] md:text-[10px] font-black uppercase tracking-[0.2em] transition-all border-b-2 ${activeTab === 'history' ? 'border-high-accent text-white bg-white/5' : 'border-transparent text-high-text-s'}`}
          >
            Logs ({stats.completed + stats.cancelled})
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {filteredRequests.length === 0 ? (
            <div className="p-12 text-center opacity-20">
              <Clock className="w-12 h-12 mx-auto mb-4 animate-pulse" />
              <p className="text-[9px] font-mono uppercase tracking-widest">No matching logs detected</p>
            </div>
          ) : (
            filteredRequests.map(req => (
              <div 
                key={req.id} 
                onClick={() => {
                  setSelectedId(req.id);
                  if (window.innerWidth < 768) setShowMap(true);
                }}
                className={`p-4 border-b border-high-border hover:bg-white/5 transition-colors cursor-crosshair group ${selectedId === req.id ? 'bg-high-accent/10 border-l-4 border-l-high-accent' : ''}`}
              >
                <div className="flex justify-between items-start mb-2">
                  <span className="text-[9px] font-mono text-high-accent font-bold">#REQ-{req.id.slice(-6).toUpperCase()}</span>
                  <span className={`text-[7px] font-black uppercase px-2 py-0.5 rounded ${
                    req.status === 'pending' ? 'bg-orange-500/20 text-orange-500' :
                    req.status === 'completed' ? 'bg-green-500/20 text-green-500' :
                    'bg-white/10 text-high-text-s'
                  }`}>{req.status}</span>
                </div>
                <div className="text-xs md:text-sm font-bold capitalize italic mb-1">{req.category} Failure</div>
                <div className="flex items-center gap-2 text-[9px] text-high-text-s font-mono opacity-60">
                   <Clock className="w-3 h-3" /> {safeFormatDistance(req.createdAt)}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-4 bg-black/40 border-t border-high-border grid grid-cols-2 gap-4 shrink-0">
           <div className="space-y-0.5">
             <div className="text-lg font-black italic text-high-accent leading-none">{stats.active}</div>
             <div className="text-[7px] font-black uppercase tracking-widest text-high-text-s opacity-50">Active Ops</div>
           </div>
           <div className="space-y-0.5">
             <div className="text-lg font-black italic text-high-success leading-none">{stats.total}</div>
             <div className="text-[7px] font-black uppercase tracking-widest text-high-text-s opacity-50">Total Network</div>
           </div>
        </div>
      </aside>

      <section className={`flex-1 relative flex flex-col ${showMap ? 'flex' : 'hidden md:flex'}`}>
         {/* Mobile Back to List Button */}
         {showMap && (
           <button 
             onClick={() => setShowMap(false)}
             className="md:hidden absolute top-4 left-4 z-20 p-2 bg-high-surface/80 backdrop-blur-md rounded-xl border border-high-border text-xs font-black uppercase italic italic flex items-center gap-2"
           >
             <X className="w-4 h-4" /> LIST_VIEW
           </button>
         )}

         <MapComponent 
           markers={[
             ...filteredRequests.map(r => ({
               id: r.id,
               position: r.location,
               title: r.category.toUpperCase(),
               type: 'request' as const
             })),
             ...mechanics.filter(m => m.currentLocation).map(mech => ({
               id: mech.uid,
               position: mech.currentLocation!,
               title: mech.name,
               type: mech.role as 'mechanic' | 'tor_driver'
             }))
           ]}
         />
         
         {/* Admin Action Panel */}
         {selectedRequest && (
           <motion.div 
              drag
              dragMomentum={false}
              className="absolute inset-x-4 bottom-4 md:inset-x-auto md:right-6 md:bottom-24 w-auto md:w-80 bg-high-surface/90 backdrop-blur-2xl border-2 border-high-accent/30 rounded-2xl p-5 md:p-6 shadow-2xl space-y-4 md:space-y-6 z-50 cursor-move"
            >
             <div className="flex justify-between items-start">
               <div>
                  <div className="text-[8px] font-black text-high-accent uppercase tracking-widest mb-1">Operational Override</div>
                  <h3 className="text-sm md:text-xl font-black uppercase italic tracking-tighter">{selectedRequest.category} FAILURE</h3>
               </div>
               <button onClick={() => setSelectedId(null)} className="text-high-text-s hover:text-white uppercase text-[9px] font-bold">X</button>
             </div>

             <div className="grid grid-cols-2 gap-3" onPointerDown={e => e.stopPropagation()}>
               {selectedRequest.status !== 'completed' && selectedRequest.status !== 'cancelled' && (
                 <>
                   <button 
                     onClick={() => updateRequestStatus(selectedRequest.id, 'cancelled')}
                     className="py-3 bg-red-600 text-white rounded-lg font-black text-[9px] tracking-widest uppercase hover:bg-red-500 transition-colors"
                   >
                     Terminate
                   </button>
                   <button 
                     onClick={() => updateRequestStatus(selectedRequest.id, 'completed')}
                     className="py-3 bg-high-success text-white rounded-lg font-black text-[9px] tracking-widest uppercase hover:bg-green-500 transition-colors"
                   >
                     Force_Comp
                   </button>
                 </>
               )}
             </div>
             <div className="p-3 bg-black/40 rounded-lg space-y-1.5" onPointerDown={e => e.stopPropagation()}>
                <div className="flex justify-between text-[9px] font-mono">
                  <span className="text-high-text-s/50">INC_ID:</span>
                  <span className="text-white">#{selectedRequest.id.slice(-8).toUpperCase()}</span>
                </div>
                <div className="flex justify-between text-[9px] font-mono">
                  <span className="text-high-text-s/50">TIME:</span>
                  <span className="text-white">{new Date(selectedRequest.createdAt).toLocaleTimeString()}</span>
                </div>
             </div>
           </motion.div>
         )}
      </section>
    </div>
  );
}

function VehicleModal({ isOpen, onClose }: { isOpen: boolean, onClose: () => void }) {
  const { profile, updateVehicle } = useAuth();
  const [formData, setFormData] = useState({
    make: profile?.vehicle?.make || '',
    model: profile?.vehicle?.model || '',
    year: profile?.vehicle?.year || '',
    plate: profile?.vehicle?.plate || '',
    photoUrl: profile?.vehicle?.photoUrl || ''
  });
  const [preview, setPreview] = useState<string | null>(profile?.vehicle?.photoUrl || null);
  const [saving, setSaving] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 800000) { // ~800KB limit for base64 in Firestore
        alert("Photo too large. Please select an image under 800KB.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        setPreview(base64);
        setFormData(prev => ({ ...prev, photoUrl: base64 }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateVehicle(formData);
      onClose();
    } catch (error) {
      console.error(error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 backdrop-blur-xl md:p-6 overflow-hidden">
          <motion.div 
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="bg-high-surface md:border md:border-high-border w-full md:max-w-md h-full md:h-auto md:rounded-2xl shadow-2xl flex flex-col"
          >
            <div className="high-mobile-safe-top shrink-0 flex justify-between items-center p-6 border-b border-high-border bg-black/20">
              <h3 className="text-xl font-black tracking-tight italic uppercase">Vehicle Registry</h3>
              <button 
                onClick={onClose} 
                className="p-3 bg-white/5 rounded-full active:scale-95 transition-all"
              >
                <X className="w-6 h-6 text-high-text-s" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6">
              <div className="space-y-4">
                <label className="text-[10px] font-black text-high-text-s uppercase tracking-widest ml-1">Vehicle Photo</label>
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="relative group cursor-pointer aspect-video rounded-xl bg-black/40 border border-high-border overflow-hidden flex items-center justify-center border-dashed hover:border-high-accent transition-all"
                >
                  {preview ? (
                    <>
                      <img src={preview} alt="Vehicle preview" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <Camera className="w-8 h-8 text-white" />
                      </div>
                    </>
                  ) : (
                    <div className="flex flex-col items-center gap-2 opacity-30 group-hover:opacity-100 transition-opacity">
                      <Camera className="w-8 h-8" />
                      <span className="text-[9px] font-bold uppercase tracking-widest">Select Image</span>
                    </div>
                  )}
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    hidden 
                    accept="image/*" 
                    onChange={handleFileChange} 
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-high-text-s uppercase tracking-widest ml-1">Make</label>
                  <input 
                    required
                    value={formData.make}
                    onChange={(e) => setFormData({ ...formData, make: e.target.value })}
                    placeholder="e.g. Toyota"
                    className="w-full bg-black/40 border border-high-border rounded-xl px-4 py-3 text-sm text-white focus:border-high-accent focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-high-text-s uppercase tracking-widest ml-1">Model</label>
                  <input 
                    required
                    value={formData.model}
                    onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                    placeholder="e.g. Hilux"
                    className="w-full bg-black/40 border border-high-border rounded-xl px-4 py-3 text-sm text-white focus:border-high-accent focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-high-text-s uppercase tracking-widest ml-1">Year</label>
                  <input 
                    required
                    value={formData.year}
                    onChange={(e) => setFormData({ ...formData, year: e.target.value })}
                    placeholder="2022"
                    className="w-full bg-black/40 border border-high-border rounded-xl px-4 py-3 text-sm text-white focus:border-high-accent focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-high-text-s uppercase tracking-widest ml-1">Plate Number</label>
                  <input 
                    required
                    value={formData.plate}
                    onChange={(e) => setFormData({ ...formData, plate: e.target.value })}
                    placeholder="KAA 123X"
                    className="w-full bg-black/40 border border-high-border rounded-xl px-4 py-3 text-sm text-white focus:border-high-accent focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-6 high-mobile-safe-bottom">
                <button 
                  type="submit"
                  disabled={saving}
                  className="w-full py-5 bg-white text-high-bg font-black text-xs uppercase tracking-[0.2em] rounded-xl hover:bg-high-accent hover:text-white active:scale-[0.98] transition-all disabled:opacity-50"
                >
                  {saving ? 'SYNCING...' : 'SAVE REGISTRY'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

function DriverDashboard({ mechanics }: { mechanics: UserProfile[] }) {
  const { activeRequest, myRequests, createRequest, updateRequestStatus } = useRequests();
  const { profile } = useAuth();
  const [activeTab, setActiveTab] = useState<'status' | 'history'>('status');
  const [isReporting, setIsReporting] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [isEditingVehicle, setIsEditingVehicle] = useState(false);
  const [category, setCategory] = useState<AssistanceRequest['category']>('engine');
  const [description, setDescription] = useState('');
  const [showChat, setShowChat] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const responder = activeRequest?.mechanicId ? mechanics.find(m => m.uid === activeRequest.mechanicId) : null;

  const handleReport = async () => {
    if (!profile?.currentLocation) {
      alert("Terminal Sync Error: Real-time GPS coordinates required for broadcast.");
      return;
    }
    
    setIsSubmitting(true);
    try {
      await createRequest(category, description, profile.currentLocation);
      setIsReporting(false);
      setShowConfirmModal(false);
      setDescription('');
    } catch (error) {
      console.error("Operational broadcast failure:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col md:flex-row overflow-hidden relative">
      <VehicleModal isOpen={isEditingVehicle} onClose={() => setIsEditingVehicle(false)} />
      
      {/* Mobile Tab Switcher */}
      <div className="md:hidden flex bg-high-surface border-b border-high-border shrink-0 z-40">
        <button 
          onClick={() => { setActiveTab('status'); setShowMap(false); }}
          className={`flex-1 py-3.5 text-[10px] font-black tracking-widest uppercase transition-all border-b-2 ${activeTab === 'status' && !showMap ? 'border-high-accent text-white bg-white/5' : 'border-transparent text-high-text-s/50'}`}
        >
          Status
        </button>
        <button 
          onClick={() => { setActiveTab('history'); setShowMap(false); }}
          className={`flex-1 py-3.5 text-[10px] font-black tracking-widest uppercase transition-all border-b-2 ${activeTab === 'history' && !showMap ? 'border-high-accent text-white bg-white/5' : 'border-transparent text-high-text-s/50'}`}
        >
          History
        </button>
        <button 
          onClick={() => setShowMap(true)}
          className={`flex-1 py-3.5 text-[10px] font-black tracking-widest uppercase transition-all border-b-2 ${showMap ? 'border-high-accent text-white bg-white/5' : 'border-transparent text-high-text-s/50'}`}
        >
          Map
        </button>
      </div>

      <aside className={`
        ${showMap ? 'hidden' : 'flex'} md:flex
        w-full md:w-[320px] lg:w-[380px]
        bg-high-surface border-r border-high-border flex flex-col shrink-0 overflow-hidden
      `}>
        <div className="p-4 border-b border-high-border bg-black/20 flex items-center justify-between">
          <div className="space-y-0.5">
            <span className="text-[10px] font-black text-high-text-s uppercase tracking-widest opacity-50 block">Mission Designation</span>
            <span className="text-[8px] font-mono text-white/30 uppercase tracking-tighter italic">Sector_01 Fleet Operator</span>
          </div>
          <div className="flex flex-col items-end">
            <div className="text-[10px] font-black italic text-high-accent">LIVE_SYNC</div>
            <div className="text-[8px] font-mono opacity-30 uppercase">v2.04</div>
          </div>
        </div>

        {/* Tab Header for Desktop */}
        <div className="hidden md:grid grid-cols-2 border-b border-high-border shrink-0">
          <button 
            onClick={() => setActiveTab('status')}
            className={`py-3 text-[9px] font-black uppercase tracking-[0.2em] transition-all border-b-2 ${activeTab === 'status' ? 'border-high-accent text-white bg-white/5' : 'border-transparent text-high-text-s'}`}
          >
            Mission Status
          </button>
          <button 
            onClick={() => setActiveTab('history')}
            className={`py-3 text-[9px] font-black uppercase tracking-[0.2em] transition-all border-b-2 ${activeTab === 'history' ? 'border-high-accent text-white bg-white/5' : 'border-transparent text-high-text-s'}`}
          >
            Incident Logs
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {activeTab === 'status' ? (
            <div className="p-6 space-y-8 animate-in fade-in duration-300">
              {/* Profile Card */}
              <div className="space-y-4">
                <div className="flex justify-between items-center group cursor-pointer" onClick={() => setIsEditingVehicle(true)}>
                   <div className="space-y-1">
                     <p className="text-[9px] font-black text-high-text-s uppercase tracking-widest opacity-40">Fleet Configuration</p>
                     <h3 className="text-xl font-black italic tracking-tighter uppercase leading-none">
                       {profile?.vehicle ? `${profile.vehicle.make} ${profile.vehicle.model}` : 'UNREGISTERED_UNIT'}
                     </h3>
                   </div>
                   <div className="w-10 h-10 bg-white/5 rounded-xl flex items-center justify-center border border-white/10 group-hover:bg-high-accent/10 transition-colors">
                     <Car className="w-5 h-5 opacity-40 group-hover:opacity-100 group-hover:text-high-accent transition-all" />
                   </div>
                </div>
                
                {profile?.vehicle?.photoUrl && (
                  <div className="aspect-video w-full rounded-2xl overflow-hidden border border-white/5 bg-black/40 relative group">
                    <img src={profile.vehicle.photoUrl} alt="Vehicle" className="w-full h-full object-cover grayscale transition-all group-hover:grayscale-0" />
                    <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/80 to-transparent">
                      <p className="text-[8px] font-mono text-white/50 uppercase">Plate: {profile.vehicle.plate || 'N/A'}</p>
                    </div>
                  </div>
                )}
                
                <button 
                  onClick={() => setIsEditingVehicle(true)}
                  className="w-full py-2.5 text-[9px] font-bold text-high-accent border border-high-accent/20 rounded-lg bg-high-accent/5 hover:bg-high-accent/10 transition-all uppercase tracking-widest"
                >
                  Edit Registry Parameters
                </button>
              </div>

              <div className="h-[1px] bg-high-border/30" />

              {/* Action Section */}
              {!activeRequest ? (
                <div className="space-y-6">
                  <div className="space-y-2">
                    <h2 className="text-2xl font-black italic tracking-tighter uppercase leading-none">Stranded?</h2>
                    <p className="text-[10px] text-high-text-s/70 uppercase font-mono tracking-widest leading-relaxed">
                      Initialize SOS broadcast to Sector units.
                    </p>
                  </div>
                  <button 
                    onClick={() => setIsReporting(true)}
                    className="w-full py-6 bg-high-accent text-white rounded-2xl font-black text-xs italic tracking-[0.4em] shadow-[0_20px_40px_rgba(255,107,0,0.2)] hover:scale-[1.02] active:scale-95 transition-all group overflow-hidden relative"
                  >
                    <div className="absolute inset-0 bg-white/10 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
                    <span className="flex items-center justify-center gap-3">
                      <Siren className="w-5 h-5 animate-pulse" />
                      INITIALIZE_SOS
                    </span>
                  </button>
                  
                  <div className="p-4 bg-white/5 rounded-2xl border border-white/5 flex gap-4 items-center">
                    <div className="w-8 h-8 rounded-full bg-high-success/10 flex items-center justify-center">
                      <ShieldCheck className="w-4 h-4 text-high-success" />
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-[9px] font-black uppercase text-white">System Secured</p>
                      <p className="text-[8px] font-mono text-high-text-s uppercase opacity-50">E2E Operational Encryption Active</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="bg-high-accent/5 border border-high-accent/20 rounded-[2rem] p-6 space-y-6 relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-4 opacity-5">
                      <Radio className="w-12 h-12 animate-pulse" />
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-[9px] font-mono text-high-accent font-black tracking-tight uppercase">Active Intervention</span>
                        <div className="flex items-center gap-1.5 px-2 py-0.5 bg-high-success/20 text-high-success text-[7px] font-black uppercase rounded">
                          <div className="w-1 h-1 bg-high-success rounded-full animate-ping" />
                          {activeRequest.status}
                        </div>
                      </div>
                      <h3 className="text-2xl font-black italic tracking-tighter uppercase leading-none">{activeRequest.category} FAILURE</h3>
                      <p className="text-[11px] text-high-text-p/60 italic font-mono uppercase">ID: #{activeRequest.id.slice(-6).toUpperCase()}</p>
                    </div>

                    <div className="space-y-4">
                      {activeRequest.status === 'pending' ? (
                        <div className="text-center py-4 space-y-3">
                          <div className="flex justify-center gap-1">
                            {[1,2,3].map(i => <div key={i} className="w-1 h-3 bg-high-accent animate-bounce" style={{animationDelay: `${i*100}ms`}} />)}
                          </div>
                          <p className="text-[9px] font-mono text-high-text-s uppercase tracking-widest leading-relaxed">
                            Scanning grid for Responsive Units... <br/>
                            Current Latency: 12ms
                          </p>
                        </div>
                      ) : (
                        <div className="flex items-center gap-4 p-4 bg-white/5 rounded-xl border border-white/5">
                           <div className="w-10 h-10 bg-high-accent rounded-xl flex items-center justify-center">
                             {responder?.role === 'tor_driver' ? <Navigation className="w-6 h-6 text-white" /> : <Wrench className="w-6 h-6 text-white" />}
                           </div>
                           <div className="space-y-0.5">
                             <p className="text-[8px] font-black text-high-text-s uppercase tracking-widest opacity-50">
                               {responder?.role === 'tor_driver' ? 'HEAVY_EXTRACTION_UNIT' : 'TACTICAL_UNIT_ASSIGNED'}
                             </p>
                             <p className="text-sm font-black italic text-white uppercase tracking-tighter">
                               {responder?.name || 'Unit_Sync_Pending'}
                             </p>
                           </div>
                        </div>
                      )}

                      <div className="grid grid-cols-1 gap-2">
                         <button 
                          onClick={() => setShowChat(!showChat)}
                          className={`w-full py-4 rounded-xl text-[10px] font-black tracking-[0.2em] transition-all flex items-center justify-center gap-2 ${showChat ? 'bg-white text-high-bg' : 'bg-high-accent/10 text-white border border-high-accent/20 hover:bg-high-accent/20'}`}
                         >
                           {showChat ? <X className="w-4 h-4" /> : <MessageSquare className="w-4 h-4" />}
                           {showChat ? 'MINIMIZE_COMMS' : 'ESTABLISH_COMMS'}
                         </button>
                         <button 
                          onClick={() => {
                            if(confirm("DANGER: Mission Termination will abort rescue protocols for this incident. Confirm?")) {
                              updateRequestStatus(activeRequest.id, 'cancelled');
                            }
                          }}
                          className="w-full py-2 text-[8px] font-mono text-red-500/30 hover:text-red-500 transition-all uppercase tracking-[0.2em]"
                         >
                           Terminate_Op
                         </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="p-4 space-y-4 animate-in slide-in-from-right-4 duration-300">
               {myRequests.length === 0 ? (
                 <div className="py-20 text-center opacity-10 space-y-4">
                   <Clock className="w-12 h-12 mx-auto" />
                   <p className="text-[10px] font-mono font-black uppercase tracking-widest">No Incident History Detected</p>
                 </div>
               ) : (
                 myRequests.map(req => (
                   <div key={req.id} className="p-5 bg-white/5 border border-white/10 rounded-[1.5rem] space-y-3 group hover:border-high-accent/30 transition-all">
                     <div className="flex justify-between items-start">
                        <span className="text-[8px] font-mono text-high-text-s/50 uppercase tracking-tighter">#{req.id.slice(-8).toUpperCase()}</span>
                        <span className={`text-[7px] font-black uppercase px-2 py-0.5 rounded ${
                          req.status === 'completed' ? 'bg-high-success/20 text-high-success' : 
                          req.status === 'cancelled' ? 'bg-red-500/20 text-red-500' : 'bg-high-accent/20 text-high-accent'
                        }`}>{req.status}</span>
                     </div>
                     <div className="space-y-1">
                        <h4 className="text-sm font-black italic uppercase tracking-tight text-white">{req.category} Failure</h4>
                        <div className="flex items-center gap-2 text-[8px] font-mono text-high-text-s opacity-40">
                           <Clock className="w-3 h-3" /> {safeFormatDistance(req.createdAt)}
                        </div>
                     </div>
                   </div>
                 ))
               )}
            </div>
          )}
        </div>

        <div className="h-[70px] bg-black/40 border-t border-high-border flex items-center px-6 shrink-0 justify-between">
           <div className="flex items-center gap-3 opacity-40">
             <div className="w-8 h-8 rounded bg-white/5 flex items-center justify-center">
               <ShieldCheck className="w-4 h-4" />
             </div>
             <div className="text-[8px] font-mono uppercase leading-none">
               Protocol_S1 <br/>
               Handshake_Verified
             </div>
           </div>
           <div className="text-right flex flex-col items-end">
              <span className="text-xl font-black italic tracking-tighter leading-none">{myRequests.filter(r => r.status === 'completed').length}</span>
              <span className="text-[8px] font-black uppercase tracking-widest text-high-text-s">Resolved Ops</span>
           </div>
        </div>
      </aside>

      {/* Main Tactical Map */}
      <section className={`flex-1 relative bg-[#0F1113] ${showMap || activeRequest ? 'flex' : 'hidden md:flex'}`}>
        <MapComponent 
          markers={activeRequest ? [
            { id: activeRequest.id, position: activeRequest.location, title: 'TARGET', type: 'request' }
          ] : []}
        />
        
        {showMap && (
          <div className="absolute top-4 left-4 z-20 md:hidden">
             <button 
              onClick={() => setShowMap(false)}
              className="p-3 bg-high-surface/80 backdrop-blur-xl border border-high-border rounded-xl text-[10px] font-black uppercase italic italic flex items-center gap-2"
            >
              <X className="w-4 h-4" /> BACK_TO_DASHBOARD
            </button>
          </div>
        )}

        {showChat && activeRequest && (
          <motion.div 
            drag={window.innerWidth >= 768}
            dragMomentum={false}
            className="absolute inset-0 md:inset-auto md:right-8 md:bottom-8 md:w-[380px] z-50 p-4 md:p-0 md:cursor-move"
          >
            <ChatBox requestId={activeRequest.id} />
          </motion.div>
        )}
      </section>

      {/* Manual Dispatch Modal */}
      <AnimatePresence>
        {isReporting && (
          <div className="fixed inset-0 z-[110] flex items-end md:items-center justify-center bg-black/95 backdrop-blur-xl">
            <motion.div 
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="bg-high-surface md:border md:border-high-border w-full md:max-w-lg md:rounded-[2.5rem] shadow-2xl flex flex-col max-h-[90vh]"
            >
              <div className="high-mobile-safe-top shrink-0 border-b border-high-border p-8 flex items-center justify-between bg-black/20">
                 <div className="flex flex-col">
                   <div className="text-[10px] font-black text-high-accent uppercase tracking-[0.3em] mb-1">Grid Intervention</div>
                   <h2 className="text-2xl font-black italic uppercase tracking-tighter">Initialize SOS</h2>
                 </div>
                 <button onClick={() => setIsReporting(false)} className="p-3 bg-white/5 rounded-full hover:bg-white/10 active:scale-90 transition-all"><X className="w-6 h-6" /></button>
              </div>
              
              <div className="flex-1 overflow-y-auto p-8 space-y-10">
                <div className="space-y-4">
                  <label className="text-[10px] font-black text-high-text-s uppercase tracking-widest ml-1 opacity-50">Operational Failure Category</label>
                  <div className="grid grid-cols-2 xs:grid-cols-3 gap-3">
                    {[
                      { id: 'engine', label: 'Engine', icon: Siren },
                      { id: 'tire', label: 'Flat Tire', icon: Navigation },
                      { id: 'accident', label: 'Collision', icon: AlertCircle },
                      { id: 'battery', label: 'Dead Power', icon: Radio },
                      { id: 'fuel', label: 'Dry Tank', icon: Car },
                      { id: 'other', label: 'Other Ops', icon: Wrench }
                    ].map((item) => (
                      <button
                        key={item.id}
                        onClick={() => setCategory(item.id as any)}
                        className={`p-4 rounded-2xl flex flex-col items-center gap-2 text-[9px] font-black uppercase tracking-widest transition-all border group ${category === item.id ? 'bg-high-accent border-high-accent text-white shadow-xl shadow-orange-950/40' : 'bg-black/40 border-high-border text-high-text-s/50 hover:bg-white/5 hover:border-white/20'}`}
                      >
                        <item.icon className={`w-5 h-5 ${category === item.id ? 'text-white' : 'opacity-40 group-hover:opacity-100'}`} />
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
                
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-high-text-s uppercase tracking-widest ml-1 opacity-50">Strategic Details (Optional)</label>
                  <textarea 
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="E.g. Stranded on Sector 4 Highway, north-bound. Smoke from bay..."
                    className="w-full bg-black/40 border border-high-border rounded-2xl p-6 text-sm text-white placeholder:text-white/10 focus:outline-none focus:border-high-accent h-32 resize-none font-mono uppercase text-[11px] leading-relaxed tracking-tight"
                  />
                </div>
              </div>
              
              <div className="p-8 bg-black/40 border-t border-high-border high-mobile-safe-bottom">
                 <button 
                   onClick={() => setShowConfirmModal(true)}
                   className="w-full py-6 bg-white text-black rounded-2xl font-black text-xs shadow-2xl tracking-[0.3em] hover:bg-high-accent hover:text-white active:scale-95 transition-all group overflow-hidden relative"
                 >
                   <div className="absolute inset-0 bg-white/20 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-500" />
                   PREVIEW_BROADCAST_SEQUENCE
                 </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* SOS Confirmation Modal */}
      <AnimatePresence>
        {showConfirmModal && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-6 bg-red-950/60 backdrop-blur-2xl px-4">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-high-surface border-2 border-high-accent/30 w-full max-w-sm rounded-[3rem] shadow-[0_0_100px_rgba(255,107,0,0.4)] p-10 space-y-10 text-center relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-1 bg-high-accent animate-[scan_2s_linear_infinite]" />
              
              <div className="space-y-4">
                <div className="w-24 h-24 bg-high-accent/10 rounded-full flex items-center justify-center mx-auto border border-high-accent/20">
                  <Siren className="w-12 h-12 text-high-accent animate-[pulse_1s_ease-in-out_infinite]" />
                </div>
                <h3 className="text-4xl font-black italic tracking-tighter uppercase leading-none">Confirm SOS</h3>
                <p className="text-[12px] font-mono text-high-text-s uppercase tracking-[0.1em] leading-relaxed px-2">
                  Tactical unit request type: <span className="text-high-accent font-bold">{category}</span>. <br/>
                  Coordinates will be pushed to the active grid.
                </p>
              </div>

              <div className="space-y-4">
                <button 
                  onClick={handleReport}
                  disabled={isSubmitting}
                  className="w-full py-6 bg-high-accent text-white rounded-2xl font-black text-xs tracking-[0.4em] shadow-[0_20px_40px_rgba(255,107,0,0.3)] hover:scale-105 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-wait relative overflow-hidden group"
                >
                  {isSubmitting ? (
                    <span className="flex items-center justify-center gap-3">
                       <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                       BROADCASTING...
                    </span>
                  ) : (
                    <>
                      <div className="absolute inset-x-0 top-0 h-[100%] bg-white/20 translate-y-[-100%] group-hover:translate-y-0 transition-transform duration-300" />
                      EXECUTE_BROADCAST
                    </>
                  )}
                </button>
                <button 
                  onClick={() => setShowConfirmModal(false)}
                  className="w-full py-4 text-[10px] font-black tracking-widest text-high-text-s/40 hover:text-white transition-colors"
                >
                  NEGATE_SEQUENCE
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function MechanicDashboard() {
  const { activeRequest, pendingRequests, acceptRequest, updateRequestStatus } = useRequests();
  const { mechanics } = useMechanics();
  const { profile, updateStatus } = useAuth();
  const [showChat, setShowChat] = useState(false);
  const [activeTab, setActiveTab] = useState<'requests' | 'telemetry'>('requests');

  return (
    <ResponderView 
      roleName="MECHANIC"
      roleDescription="Operations Specialists"
      activeRequest={activeRequest}
      pendingRequests={pendingRequests}
      acceptRequest={acceptRequest}
      updateRequestStatus={updateRequestStatus}
      mechanics={mechanics}
      profile={profile}
      updateStatus={updateStatus}
      showChat={showChat}
      setShowChat={setShowChat}
      activeTab={activeTab}
      setActiveTab={setActiveTab}
    />
  );
}

function TorDriverDashboard() {
  const { activeRequest, pendingRequests, acceptRequest, updateRequestStatus } = useRequests();
  const { mechanics } = useMechanics();
  const { profile, updateStatus } = useAuth();
  const [showChat, setShowChat] = useState(false);
  const [activeTab, setActiveTab] = useState<'requests' | 'telemetry'>('requests');

  return (
    <ResponderView 
      roleName="TOR_DRIVER"
      roleDescription="Tow specialists"
      activeRequest={activeRequest}
      pendingRequests={pendingRequests}
      acceptRequest={acceptRequest}
      updateRequestStatus={updateRequestStatus}
      mechanics={mechanics}
      profile={profile}
      updateStatus={updateStatus}
      showChat={showChat}
      setShowChat={setShowChat}
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      isTor
    />
  );
}

interface ResponderViewProps {
  roleName: string;
  roleDescription: string;
  activeRequest: AssistanceRequest | null;
  pendingRequests: AssistanceRequest[];
  acceptRequest: (id: string) => Promise<void>;
  updateRequestStatus: (id: string, status: AssistanceRequest['status']) => Promise<void>;
  mechanics: UserProfile[];
  profile: UserProfile | null;
  updateStatus: (status: UserProfile['status']) => Promise<void>;
  showChat: boolean;
  setShowChat: (val: boolean) => void;
  activeTab: 'requests' | 'telemetry';
  setActiveTab: (tab: 'requests' | 'telemetry') => void;
  isTor?: boolean;
}

function ResponderView({
  roleName,
  roleDescription,
  activeRequest,
  pendingRequests,
  acceptRequest,
  updateRequestStatus,
  mechanics,
  profile,
  updateStatus,
  showChat,
  setShowChat,
  activeTab,
  setActiveTab,
  isTor
}: ResponderViewProps) {
  return (
    <div className="flex-1 flex flex-col md:flex-row overflow-hidden relative">
      <div className="md:hidden flex bg-high-surface border-b border-high-border shrink-0 z-40 shrink-0">
        <button 
          onClick={() => setActiveTab('requests')}
          className={`flex-1 py-3.5 text-[10px] font-black tracking-widest uppercase transition-all border-b-2 ${activeTab === 'requests' ? 'border-high-accent text-white bg-white/5' : 'border-transparent text-high-text-s/50'}`}
        >
          {roleName} OPS ({pendingRequests.length})
        </button>
        <button 
          onClick={() => setActiveTab('telemetry')}
          className={`flex-1 py-3.5 text-[10px] font-black tracking-widest uppercase transition-all border-b-2 ${activeTab === 'telemetry' ? 'border-high-accent text-white bg-white/5' : 'border-transparent text-high-text-s/50'}`}
        >
          Telemetry
        </button>
      </div>

      <aside className={`
        ${activeTab === 'requests' ? 'flex' : 'hidden'} md:flex
        w-full md:w-[280px] lg:w-[320px] 
        bg-high-surface border-r border-high-border flex-col shrink-0
      `}>
        <div className="p-4 border-b border-high-border space-y-4 bg-black/20">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <span className="text-[10px] font-black text-high-text-s uppercase tracking-widest opacity-50 block">{roleName} Designation</span>
              <span className="text-[8px] font-mono text-white/30 uppercase">{roleDescription}</span>
            </div>
            <div className={`px-2 py-0.5 rounded text-[8px] font-bold uppercase tracking-widest flex items-center gap-1.5 ${profile?.status === 'online' ? 'bg-high-success/20 text-high-success' : 'bg-red-500/10 text-red-500'}`}>
              <div className={`w-1 h-1 rounded-full ${profile?.status === 'online' ? 'bg-high-success animate-pulse' : 'bg-red-500'}`} />
              {profile?.status}
            </div>
          </div>
          <button 
            onClick={() => updateStatus(profile?.status === 'online' ? 'offline' : 'online')}
            className={`w-full py-3 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${profile?.status === 'online' ? 'bg-white/5 text-red-400 border border-red-400/20 active:scale-95' : 'bg-high-success text-black shadow-xl active:scale-95'}`}
          >
            {profile?.status === 'online' ? 'TERMINATE_SHIFT' : 'INITIALIZE_DUTY'}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {pendingRequests.length === 0 ? (
            <div className="p-10 text-center space-y-4 opacity-20">
              <Clock className="w-12 h-12 mx-auto animate-pulse" />
              <p className="text-[9px] font-mono uppercase tracking-widest">Scanning Network Clusters...</p>
            </div>
          ) : (
            pendingRequests.map(req => (
              <div 
                key={req.id}
                onClick={() => acceptRequest(req.id)}
                className={`p-5 md:p-6 border-b border-high-border group cursor-crosshair transition-all active:bg-high-accent/10 ${activeRequest?.id === req.id ? 'bg-high-accent/10 border-l-4 border-l-high-accent' : ''}`}
              >
                <div className="flex justify-between items-start mb-2">
                  <div className="text-[10px] font-mono text-high-accent font-bold tracking-tight">#SOS-{req.id.slice(-6).toUpperCase()}</div>
                  <div className="text-[8px] font-mono text-high-text-s/50 italic">{safeFormatDistance(req.createdAt)}</div>
                </div>
                <div className="text-sm font-black mb-3 italic tracking-tight capitalize text-white">{req.category} FAILURE</div>
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2 text-[9px] font-mono text-high-text-s opacity-60">
                    <MapPin className="w-3 h-3" /> 2.1 KM
                  </div>
                  <div className="text-[9px] font-black text-high-accent uppercase tracking-widest group-hover:translate-x-1 transition-transform">
                    {isTor ? 'TOW' : 'ACCEPT'} &rarr;
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="high-stat-grid h-[70px] shrink-0 border-t border-high-border">
          <div className="high-stat-box border-r border-high-border">
            <div className="high-stat-val text-lg">{mechanics.filter(m => m.status === 'online').length}</div>
            <div className="high-stat-label">UNITS_LIVE</div>
          </div>
          <div className="high-stat-box">
            <div className="high-stat-val text-lg text-high-success">{pendingRequests.length}</div>
            <div className="high-stat-label">OPEN_OPS</div>
          </div>
        </div>
      </aside>

      <section className={`
        ${activeTab === 'telemetry' ? 'flex' : 'hidden'} md:flex flex-1 relative bg-[#0F1113] min-h-[300px] md:min-h-0
      `}>
        <MapComponent 
          markers={[
            ...pendingRequests.map(r => ({ id: r.id, position: r.location, title: `TARGET: ${r.category.toUpperCase()}`, type: 'request' as const })),
            ...mechanics.filter(m => m.uid !== profile?.uid && m.currentLocation).map(mech => ({
              id: mech.uid,
              position: mech.currentLocation!,
              title: mech.name,
              type: mech.role as 'mechanic' | 'tor_driver'
            }))
          ]}
        />
        
        {showChat && activeRequest && (
          <motion.div 
            drag
            dragMomentum={false}
            className="absolute inset-x-4 bottom-4 md:right-6 md:left-auto md:bottom-6 md:w-[340px] z-50 cursor-move"
          >
            <ChatBox requestId={activeRequest.id} />
          </motion.div>
        )}
      </section>

      {activeRequest && (
        <aside className="
          w-full md:w-[280px] lg:w-[320px] 
          bg-high-surface border-l border-high-border flex flex-col shrink-0 overflow-hidden
        ">
          <div className="high-section-header shrink-0 flex justify-between items-center">
            <span>Operational Control</span>
            <span className="text-[8px] font-mono opacity-50">#ID-{activeRequest.id.slice(-6).toUpperCase()}</span>
          </div>
          
          <div className="flex-1 overflow-y-auto">
            <div className="p-6 space-y-6">
               <div className="space-y-4">
                 <div className="flex justify-between items-center bg-black/40 p-4 rounded-xl border border-white/5">
                    <span className="text-[10px] text-high-text-s uppercase tracking-widest font-black">Current Status</span>
                    <span className="text-high-success font-mono text-[10px] font-black uppercase flex items-center gap-2">
                       <div className="w-1 h-1 bg-high-success rounded-full animate-ping" />
                       {activeRequest.status}
                    </span>
                 </div>
                 
                 <div className="p-4 bg-white/5 rounded-xl border border-white/5 space-y-2">
                    <div className="text-[10px] text-high-text-s uppercase tracking-widest font-black opacity-50">Intel Log</div>
                    <p className="text-xs text-white/80 leading-relaxed font-mono uppercase">
                      "{activeRequest.description || 'COMMAND: NO ADDITIONAL INTEL PROVIDED.'}"
                    </p>
                 </div>
               </div>

               <div className="space-y-3">
                 <button 
                  onClick={() => setShowChat(!showChat)}
                  className={`w-full py-4 rounded-xl text-[10px] font-black tracking-widest transition-all border active:scale-95 ${showChat ? 'bg-white text-high-bg border-white shadow-xl' : 'bg-transparent text-white border-white/10 hover:bg-white/5'}`}
                 >
                   {showChat ? 'MINIMIZE_COMMS' : 'ESTABLISH_COMM_LINK'}
                 </button>
                 
                 <div className="h-[1px] bg-high-border my-2" />
                 
                 {activeRequest.status === 'accepted' && (
                   <button 
                    onClick={() => updateRequestStatus(activeRequest.id, 'en_route')}
                    className="w-full py-5 bg-high-accent text-white rounded-xl font-black text-xs shadow-[0_15px_30px_rgba(255,107,0,0.2)] active:scale-95 italic tracking-[0.2em]"
                   >
                     DEPLOY_TO_SITE
                   </button>
                 )}
                 {activeRequest.status === 'en_route' && (
                   <button 
                    onClick={() => updateRequestStatus(activeRequest.id, 'in_progress')}
                    className="w-full py-5 bg-high-accent text-white rounded-xl font-black text-xs shadow-[0_15px_30px_rgba(255,107,0,0.2)] active:scale-95 italic tracking-[0.2em]"
                   >
                     CONFIRM_ARRIVAL
                   </button>
                 )}
                 {activeRequest.status === 'in_progress' && (
                   <button 
                    onClick={() => updateRequestStatus(activeRequest.id, 'completed')}
                    className="w-full py-5 bg-high-success text-black rounded-xl font-black text-xs shadow-[0_15px_30px_rgba(34,197,94,0.2)] active:scale-95 italic tracking-[0.2em]"
                   >
                     RESOLVE_FAILURE
                   </button>
                 )}
               </div>
            </div>
          </div>
          
          <div className="p-6 bg-black/40 border-t border-high-border high-mobile-safe-bottom shrink-0">
             <div className="flex items-center gap-3">
               <div className="w-10 h-10 rounded-full bg-high-accent/10 flex items-center justify-center border border-high-accent/20">
                 <Radio className="w-5 h-5 text-high-accent animate-pulse" />
               </div>
               <div className="space-y-0.5">
                  <div className="text-[10px] font-black uppercase tracking-widest text-white">Grid_Lock_Active</div>
                  <div className="text-[8px] font-mono text-high-text-s uppercase">Secure Relay Frequency: 442.8MHz</div>
               </div>
             </div>
          </div>
        </aside>
      )}
    </div>
  );
}

function AuthPage() {
  const { signIn, loading, user, profile, setRole } = useAuth();

  if (loading) return (
    <div className="h-screen flex items-center justify-center bg-high-bg font-sans">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-4 border-high-accent border-t-transparent rounded-full animate-spin" />
        <div className="text-[10px] font-black uppercase tracking-[0.4em] text-high-text-s animate-pulse">Syncing_Nodes</div>
      </div>
    </div>
  );

  if (user && !profile) {
    return (
      <div className="h-screen bg-high-bg flex items-center justify-center p-6 font-sans relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,_rgba(255,107,0,0.03),_transparent_70%)]" />
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-md w-full space-y-12 relative z-10"
        >
          <div className="text-center space-y-4">
            <h1 className="text-4xl font-black text-white tracking-tighter uppercase italic leading-none">
              INITIALIZE <span className="text-high-accent">PROFILE</span>
            </h1>
            <p className="text-high-text-s text-[10px] font-mono tracking-[0.3em] uppercase">Define mission designation</p>
          </div>
          
          <div className="grid grid-cols-1 gap-4 pt-4">
            <button 
              onClick={() => setRole('driver')}
              className="group relative flex flex-col p-8 border-2 border-high-border bg-high-surface rounded-2xl hover:border-high-accent transition-all overflow-hidden"
            >
              <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-20 transition-opacity">
                <Car className="w-24 h-24" />
              </div>
              <div className="relative z-10 space-y-2">
                <div className="text-[9px] font-black uppercase tracking-widest text-high-accent">Sector_01</div>
                <div className="text-xl font-black uppercase italic">Fleet Operator</div>
                <p className="text-[10px] text-high-text-s uppercase tracking-wider leading-relaxed">Request emergency grid support</p>
              </div>
            </button>

            <button 
              onClick={() => setRole('mechanic')}
              className="group relative flex flex-col p-8 border-2 border-high-border bg-high-surface rounded-2xl hover:border-white transition-all overflow-hidden"
            >
              <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-20 transition-opacity">
                <Wrench className="w-24 h-24" />
              </div>
              <div className="relative z-10 space-y-2">
                <div className="text-[9px] font-black uppercase tracking-widest text-white/40">Sector_02</div>
                <div className="text-xl font-black uppercase italic">Response Specialist</div>
                <p className="text-[10px] text-high-text-s uppercase tracking-wider leading-relaxed">Accept & neutralize road incidents</p>
              </div>
            </button>

            <button 
              onClick={() => setRole('tor_driver')}
              className="group relative flex flex-col p-8 border-2 border-high-border bg-high-surface rounded-2xl hover:border-high-accent transition-all overflow-hidden"
            >
              <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-20 transition-opacity">
                <Navigation className="w-24 h-24" />
              </div>
              <div className="relative z-10 space-y-2">
                <div className="text-[9px] font-black uppercase tracking-widest text-high-accent/40">Sector_03</div>
                <div className="text-xl font-black uppercase italic">Tow Specialist</div>
                <p className="text-[10px] text-high-text-s uppercase tracking-wider leading-relaxed">Heavy lifting & vehicle extraction</p>
              </div>
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-high-bg flex flex-col justify-center p-6 md:p-12 font-sans relative overflow-hidden">
      {/* Background elements */}
      <div className="absolute inset-0 bg-[#0F1113] bg-[radial-gradient(#1A1C22_1px,transparent_1px)] bg-[length:32px_32px]" />
      <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-high-accent/5 to-transparent md:block hidden" />
      
      <div className="max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-center relative z-10">
        <motion.div 
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          className="space-y-8 md:space-y-12"
        >
          <div className="inline-block px-4 py-2 bg-high-accent/10 border border-high-accent/20 rounded-full mb-4">
             <span className="text-[10px] font-black uppercase tracking-[0.3em] text-high-accent">Tactical_Grid_Online</span>
          </div>
          <h1 className="text-6xl md:text-8xl font-black text-white italic tracking-tighter uppercase leading-[0.8] mb-6">
            RAPID <br/>FIELD <br/><span className="text-high-accent">RESCUE</span>
          </h1>
          <p className="max-w-md text-high-text-p text-lg font-medium leading-relaxed opacity-70">
            Next-generation logistical infrastructure for mechanical emergencies. Real-time tactical deployment in seconds.
          </p>
          
          <div className="flex flex-wrap gap-6 items-center">
            <div className="flex flex-col gap-1">
              <span className="text-2xl font-black italic">14ms</span>
              <span className="text-[9px] font-mono uppercase tracking-widest text-high-text-s">Latency</span>
            </div>
            <div className="w-[1px] h-10 bg-white/10" />
            <div className="flex flex-col gap-1">
              <span className="text-2xl font-black italic text-high-accent">99.9%</span>
              <span className="text-[9px] font-mono uppercase tracking-widest text-high-text-s">Uptime</span>
            </div>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="bg-high-surface/80 backdrop-blur-3xl border border-high-border p-8 md:p-12 rounded-[2.5rem] shadow-[0_30px_100px_rgba(0,0,0,0.5)] space-y-10"
        >
          <div className="text-center space-y-3">
             <div className="w-16 h-16 bg-high-accent/10 rounded-2xl flex items-center justify-center mx-auto mb-4 grayscale hover:grayscale-0 transition-all cursor-crosshair">
               <ShieldCheck className="w-8 h-8 text-high-accent" />
             </div>
             <h2 className="text-3xl font-black italic tracking-tighter uppercase">Initialize Access</h2>
             <p className="text-high-text-s text-[11px] font-mono uppercase tracking-widest leading-relaxed">Secure operational handshake required for grid entry.</p>
          </div>

          <button 
            onClick={signIn}
            disabled={loading}
            className="w-full h-20 bg-white hover:bg-high-accent text-high-bg hover:text-white transition-all rounded-[1.5rem] flex items-center justify-center gap-4 group active:scale-95 shadow-2xl shadow-black/40 overflow-hidden relative"
          >
            <div className="absolute inset-0 bg-white/20 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-500" />
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-6 h-6 relative z-10" />
            <span className="text-sm font-black uppercase tracking-[0.2em] relative z-10">Authorize Secure_Access</span>
          </button>

          <p className="text-center text-[10px] text-high-text-s leading-relaxed font-mono uppercase opacity-30">
            By initializing access, you agree to mission protocols and tactical data harvesting for operational efficiency.
          </p>
        </motion.div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

function AppContent() {
  const { user, profile } = useAuth();
  
  if (!user || !profile) {
    return <AuthPage />;
  }

  return <Dashboard />;
}
