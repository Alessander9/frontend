'use client';

import React, { useState, useEffect } from 'react';
import { Shield, Sparkles, AlertCircle, RefreshCw, Zap, Plus, LogOut, CheckCircle, ArrowRight, HeartPulse, Brain, Flower2, MapPin, Phone, Menu, ArrowLeft, Search, Star, Clock, UserRound, ChevronDown } from 'lucide-react';
import SlotPicker from '../components/SlotPicker';
import DailyRoster from '../components/DailyRoster';
import AppointmentModal from '../components/AppointmentModal';
import LoginForm from '../components/LoginForm';
import BusinessMap from '../components/BusinessMap';

interface Appointment {
  id: string;
  tenantId: string;
  providerId: string;
  serviceId: string;
  patientName: string;
  patientEmail: string;
  startTime: string;
  endTime: string;
  status: string;
  provider: { id: string; name: string; specialty: string };
  service: { id: string; name: string; duration: number; price: number };
}

interface Toast {
  message: string;
  type: 'success' | 'error' | 'warning';
  id: number;
}

export default function Dashboard() {
  const [tenantId, setTenantId] = useState<string>('tenant-1');
  const [viewMode, setViewMode] = useState<'patient' | 'receptionist'>('patient');
  
  // Auth state
  const [token, setToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<{ username: string; name: string; role: string } | null>(null);
  
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [selectedApt, setSelectedApt] = useState<Appointment | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const [loadingAppts, setLoadingAppts] = useState<boolean>(false);
  
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [seedingLoading, setSeedingLoading] = useState<boolean>(false);
  const [expiryLoading, setExpiryLoading] = useState<boolean>(false);
  const [showBooking, setShowBooking] = useState<boolean>(false);
  const [bookingStep, setBookingStep] = useState<'specialties' | 'schedule'>('specialties');
  const [selectedSpecialty, setSelectedSpecialty] = useState<string>('');
  const [specialties, setSpecialties] = useState<string[]>([
    'Psicología',
    'Psiquiatría',
    'Terapia física',
    'Terapia ocupacional',
    'Nutrición',
    'Terapias complementarias',
  ]);
  const [searchSpecialty, setSearchSpecialty] = useState('');
  const [showClinicProfile, setShowClinicProfile] = useState(false);
  const [bookingFlowStep, setBookingFlowStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [patientType, setPatientType] = useState<'self' | 'family'>('self');
  const [familyName, setFamilyName] = useState('');
  const [familyDocument, setFamilyDocument] = useState('');
  const [selectedBusiness, setSelectedBusiness] = useState<{ businessName: string; address: string } | null>(null);

  // Show Toast helper
  const showToast = (message: string, type: 'success' | 'error' | 'warning' = 'success') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { message, type, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  // Fetch appointments for Daily Roster (Protected by Token)
  const fetchAppointments = async (authToken = token) => {
    if (!authToken) return;
    setLoadingAppts(true);
    try {
      const res = await fetch('http://localhost:3001/scheduling/appointments', {
        headers: { 
          'x-tenant-id': tenantId,
          'Authorization': `Bearer ${authToken}`,
        },
      });
      if (res.ok) {
        setAppointments(await res.json());
      } else if (res.status === 401) {
        // Clear session on unauthorized
        setToken(null);
        setCurrentUser(null);
        setAppointments([]);
        showToast('Sesión inválida o expirada. Por favor ingresa de nuevo.', 'error');
      }
    } catch (err) {
      console.error('Error fetching appointments:', err);
    } finally {
      setLoadingAppts(false);
    }
  };

  // Auto-logout when switching clinic contexts
  useEffect(() => {
    setToken(null);
    setCurrentUser(null);
    setAppointments([]);
  }, [tenantId]);

  // Load appointments if logged in
  useEffect(() => {
    if (token) {
      fetchAppointments(token);
    }
  }, [tenantId, token]);

  useEffect(() => {
    if (!showBooking) return;
    fetch('http://localhost:3001/scheduling/providers', { headers: { 'x-tenant-id': tenantId } })
      .then((res) => res.ok ? res.json() : [])
      .then((providers: { specialty: string }[]) => {
        const available = Array.from(new Set(providers.map((provider) => provider.specialty).filter(Boolean)));
        setSpecialties(Array.from(new Set([...available, 'Psicología', 'Psiquiatría', 'Terapia física', 'Terapia ocupacional', 'Nutrición', 'Terapias complementarias'])));
      })
      .catch(() => setSpecialties([]));
  }, [showBooking, tenantId]);

  // Seed DB trigger
  const handleSeed = async () => {
    setSeedingLoading(true);
    try {
      const res = await fetch('http://localhost:3001/scheduling/seed', {
        method: 'POST',
        headers: { 'x-tenant-id': tenantId },
      });
      const data = await res.json();
      if (res.ok) {
        if (data.status === 'skipped') {
          showToast('La clínica seleccionada ya cuenta con médicos/servicios y cuenta demo.', 'warning');
        } else {
          showToast('¡Médicos, servicios y la cuenta de recepción (recepcion@clinica.com) sembrados!', 'success');
        }
        if (token) fetchAppointments(token);
      } else {
        showToast('Error al sembrar los datos.', 'error');
      }
    } catch (err) {
      console.error('Error seeding:', err);
      showToast('Error de red al intentar sembrar datos.', 'error');
    } finally {
      setSeedingLoading(false);
    }
  };

  // Force Expiry release (time-mocking simulator)
  const handleSimulateExpiry = async () => {
    setExpiryLoading(true);
    try {
      const res = await fetch('http://localhost:3001/scheduling/appointments/release-expired-test?minutes=0', {
        method: 'POST',
      });
      const data = await res.json();
      if (res.ok) {
        showToast(`Simulación completada. Citas PENDING liberadas: ${data.count}.`, 'success');
        if (token) fetchAppointments(token);
      } else {
        showToast('Error al simular la expiración.', 'error');
      }
    } catch (err) {
      console.error('Error simulating expiry:', err);
      showToast('Error de red al simular expiración.', 'error');
    } finally {
      setExpiryLoading(false);
    }
  };

  const handleLogout = () => {
    setToken(null);
    setCurrentUser(null);
    setAppointments([]);
    showToast('Sesión cerrada correctamente.', 'success');
  };

  if (!showBooking && !showClinicProfile) {
    return (
      <div className="landing-page">
        <header className="landing-nav">
          <a className="brand" href="#inicio"><span className="brand-mark"><HeartPulse size={21} /></span><span>Mi<span className="brand-accent">Salud</span></span></a>
          <nav className="landing-links"><a href="#especialidades">Especialidades</a><a href="#destacados">Clínicas destacadas</a><a href="#contacto">Ayuda</a></nav>
          <div className="market-actions"><button className="market-text-btn">Para profesionales</button><button className="market-text-btn">Iniciar sesión</button><button className="landing-nav-cta">Registrarse</button></div>
          <Menu className="landing-menu" size={24} />
        </header>

        <main>
          <section className="market-hero" id="inicio"><span className="landing-kicker"><span /> Tu salud, más cerca</span><h1>Encuentra y reserva<br />tu <em>cita médica</em> hoy</h1><p>Atención privada de calidad, sin esperas en el teléfono.</p><div className="market-search"><label><Search size={19} /><span>¿Qué buscas?</span><input placeholder="Especialidad o tratamiento" value={searchSpecialty} onChange={(event) => setSearchSpecialty(event.target.value)} /></label><label><MapPin size={19} /><span>Ubicación</span><input value="Lince, Lima" readOnly /></label><button onClick={() => setShowClinicProfile(true)}>Buscar <ArrowRight size={17} /></button></div></section>
          <section className="market-section" id="especialidades"><div className="market-section-heading"><div><span className="landing-kicker"><span /> Explora</span><h2>Navega por <em>especialidad</em></h2></div><a href="#especialidades">Ver todas <ArrowRight size={15} /></a></div><div className="category-row">{['Odontología', 'Psicología', 'Fisioterapia', 'Pediatría', 'Oftalmología', 'Medicina general', 'Nutrición', 'Laboratorio'].map((item, index) => <button key={item} onClick={() => { setSearchSpecialty(item); setShowClinicProfile(true); }}><span className={`category-icon category-${index}`}>{['🦷', '🧠', '🦴', '👶', '👁', '🩺', '🥗', '🔬'][index]}</span>{item}</button>)}</div></section>
          <section className="market-section" id="destacados"><div className="market-section-heading"><div><span className="landing-kicker"><span /> Recomendados para ti</span><h2>Clínicas y consultorios <em>destacados</em></h2></div><a href="#destacados">Ver todos <ArrowRight size={15} /></a></div><div className="clinic-grid">{[['Centro de Terapias Integrales', 'Terapias integrales', 'Lince', '4.9', '120'], ['Clínica Bienestar Familiar', 'Medicina general', 'San Isidro', '4.8', '85'], ['Espacio Equilibrio', 'Rehabilitación', 'Miraflores', '5.0', '42']].map(([name, type, location, rating, reviews], index) => <button className="clinic-card" key={name} onClick={() => setShowClinicProfile(true)}><div className={`clinic-image clinic-image-${index}`} /><div className="clinic-card-body"><h3>{name}</h3><p>{type}</p><div><span><Star size={14} fill="currentColor" /> {rating} ({reviews} reseñas)</span><span><MapPin size={13} /> {location}</span></div></div></button>)}</div></section>
          <section className="market-section map-section" id="ubicaciones"><div className="market-section-heading"><div><span className="landing-kicker"><span /> Encuentra atención cerca</span><h2>Doctores y consultorios<br /><em>en tu zona</em></h2></div><p className="map-intro">Explora ubicaciones verificadas y elige el centro que mejor se adapte a ti.</p></div><BusinessMap tenantId={tenantId} onSelectBusiness={(location) => { setSelectedBusiness(location); setSearchSpecialty(location.category); setShowClinicProfile(true); }} />{selectedBusiness && <span className="map-selection"><MapPin size={14} /> {selectedBusiness.businessName} · {selectedBusiness.address}</span>}</section>
        </main>
        <footer className="landing-footer" id="contacto"><div className="brand"><span className="brand-mark"><HeartPulse size={18} /></span><span>Mi<span className="brand-accent">Salud</span></span></div><div className="footer-contact"><span><MapPin size={16} /> Av. Julio César Tello 438 - Lince, Lima 15046</span><span><Phone size={16} /> Atención con cita previa</span></div><small>© 2026 MiSalud. Todos los derechos reservados.</small></footer>
      </div>
    );
  }

  if (bookingStep === 'specialties') {
    const specialtyDetails: Record<string, { icon: React.ReactNode; description: string }> = {
      Psicología: { icon: <Brain />, description: 'Acompañamiento emocional, terapia individual y herramientas para vivir mejor.' },
      'Terapia física': { icon: <HeartPulse />, description: 'Recupera tu movimiento, alivia molestias y fortalece tu cuerpo.' },
      'Terapias complementarias': { icon: <Flower2 />, description: 'Técnicas de relajación y bienestar para recuperar tu equilibrio.' },
    };
    return (
      <div className="booking-page">
        <header className="booking-header"><button className="booking-back" onClick={() => setShowBooking(false)}><ArrowLeft size={16} /> Volver al inicio</button><a className="brand" href="#"><span className="brand-mark"><HeartPulse size={19} /></span><span>INTEGRA<span className="brand-accent">MENTE</span></span></a><span className="booking-step">01 <span>/ 02</span></span></header>
        <main className="specialties-content"><span className="landing-kicker"><span /> Reserva tu espacio</span><h1>¿En qué podemos<br /><em>acompañarte?</em></h1><p className="specialties-lead">Elige una especialidad para conocer a nuestros profesionales y encontrar el horario ideal para ti.</p>
          <div className="specialties-grid">{specialties.length ? specialties.map((specialty, index) => { const detail = specialtyDetails[specialty] || { icon: <Sparkles />, description: 'Atención personalizada para acompañar tu proceso de bienestar.' }; return <button className="specialty-card" key={specialty} onClick={() => { setSelectedSpecialty(specialty); setBookingStep('schedule'); }}><span className="specialty-index">0{index + 1}</span><span className="specialty-icon">{detail.icon}</span><strong>{specialty}</strong><span>{detail.description}</span><span className="specialty-link">Ver profesionales <ArrowRight size={15} /></span></button>; }) : <div className="empty-specialties">No hay especialidades disponibles por el momento.</div>}</div>
        </main>
      </div>
    );
  }

  if (showClinicProfile && !showBooking) {
    const profileServices = [
      ['Psicología', 'Primera sesión de psicología', '60 min', 'S/ 90'],
      ['Terapia física', 'Evaluación y terapia física', '60 min', 'S/ 80'],
      ['Nutrición', 'Consulta nutricional integral', '45 min', 'S/ 70'],
      ['Terapias complementarias', 'Sesión de bienestar integral', '60 min', 'S/ 65'],
    ];
    return <div className="clinic-profile-page"><header className="profile-topbar"><button className="booking-back" onClick={() => setShowClinicProfile(false)}><ArrowLeft size={16} /> Volver a resultados</button><a className="brand" href="#"><span className="brand-mark"><HeartPulse size={19} /></span><span>Mi<span className="brand-accent">Salud</span></span></a><button className="profile-share">Compartir</button></header><main className="profile-content"><div className="profile-cover" /><section className="profile-heading"><div><span className="verified-label">IPRESS verificada</span><h1>Centro de Terapias Integrales</h1><p><Star size={15} fill="currentColor" /> 4.9 (120 reseñas) · <MapPin size={15} /> Av. Julio César Tello 438 - Lince</p></div><button className="landing-primary" onClick={() => { setSelectedSpecialty(searchSpecialty || 'Psicología'); setShowBooking(true); setBookingStep('schedule'); setBookingFlowStep(1); }}>Reservar cita <ArrowRight size={17} /></button></section><div className="profile-tabs"><button className="active">Servicios</button><button>Reseñas</button><button>Acerca de</button></div><section className="profile-services"><span className="landing-kicker"><span /> Catálogo de servicios</span><h2>Elige cómo <em>acompañarte</em></h2><div className="service-list">{profileServices.map(([specialty, name, duration, price]) => <div className="profile-service" key={name}><div><span className="service-category">{specialty}</span><h3>{name}</h3><p><Clock size={14} /> {duration}</p></div><div className="service-price"><strong>{price}</strong><button onClick={() => { setSelectedSpecialty(specialty); setShowBooking(true); setBookingStep('schedule'); setBookingFlowStep(1); }}>Reservar <ArrowRight size={15} /></button></div></div>)}</div></section></main></div>;
  }

  if (showBooking && bookingStep === 'schedule' && bookingFlowStep !== 3) {
    const flowTitles = { 1: 'Confirma tu servicio', 2: 'Elige a tu profesional', 4: 'Estás a un paso', 5: 'Revisa y confirma' };
    return <div className="booking-flow-page"><header className="booking-header"><button className="booking-back" onClick={() => { setShowBooking(false); setShowClinicProfile(true); }}><ArrowLeft size={16} /> Atrás</button><a className="brand" href="#"><span className="brand-mark"><HeartPulse size={19} /></span><span>Mi<span className="brand-accent">Salud</span></span></a><span className="booking-step">Paso {bookingFlowStep} <span>/ 5</span></span></header><main className="flow-content"><div className="flow-progress"><span className="complete" /><span className={bookingFlowStep >= 2 ? 'complete' : ''} /><span className={bookingFlowStep >= 3 ? 'complete' : ''} /><span className={bookingFlowStep >= 4 ? 'complete' : ''} /><span className={bookingFlowStep >= 5 ? 'complete' : ''} /></div><span className="landing-kicker"><span /> Centro de Terapias Integrales</span><h1>{flowTitles[bookingFlowStep as 1 | 2 | 4 | 5]}</h1>{bookingFlowStep === 1 && <div className="flow-card"><div className="flow-service-icon"><HeartPulse /></div><div><span className="service-category">{selectedSpecialty || 'Psicología'}</span><h2>{selectedSpecialty || 'Psicología'} integral</h2><p>Sesión personalizada · 60 min</p></div><strong>S/ 90</strong></div>}{bookingFlowStep === 2 && <div className="flow-options"><button className="professional-option selected"><span><UserRound /></span><div><strong>Cualquier profesional</strong><small>Máxima disponibilidad</small></div><CheckCircle size={18} /></button><button className="professional-option"><span><UserRound /></span><div><strong>Profesional recomendado</strong><small>Especialista en {selectedSpecialty || 'tu especialidad'}</small></div></button></div>}{bookingFlowStep === 4 && <div className="flow-card identification-card"><h2>¿Para quién es la cita?</h2><div className="patient-toggle"><button className={patientType === 'self' ? 'active' : ''} onClick={() => setPatientType('self')}>Para mí</button><button className={patientType === 'family' ? 'active' : ''} onClick={() => setPatientType('family')}>Para un familiar / menor</button></div>{patientType === 'family' && <div className="family-fields"><input placeholder="Nombre del paciente" value={familyName} onChange={(event) => setFamilyName(event.target.value)} /><input placeholder="DNI del paciente" value={familyDocument} onChange={(event) => setFamilyDocument(event.target.value)} /></div>}<p>Te pediremos tus datos de contacto después de elegir el horario.</p></div>}{bookingFlowStep === 5 && <div className="flow-card confirmation-card"><h2>{selectedSpecialty || 'Psicología'} integral</h2><p><Clock size={15} /> Próximo horario disponible según el profesional</p><hr /><span>Pago en la clínica</span><strong>S/ 90</strong><small>Podrás cancelar o reprogramar según las políticas del centro.</small></div>}<button className="landing-primary flow-continue" onClick={() => setBookingFlowStep(bookingFlowStep === 5 ? 3 : (bookingFlowStep + 1) as 1 | 2 | 3 | 4 | 5)}>Continuar <ArrowRight size={17} /></button></main></div>;
  }

  if (showBooking && bookingStep === 'schedule' && bookingFlowStep === 3) {
    return <div className="booking-flow-page"><header className="booking-header"><button className="booking-back" onClick={() => setBookingFlowStep(2)}><ArrowLeft size={16} /> Atrás</button><a className="brand" href="#"><span className="brand-mark"><HeartPulse size={19} /></span><span>Mi<span className="brand-accent">Salud</span></span></a><span className="booking-step">Paso 3 <span>/ 5</span></span></header><main className="flow-content flow-schedule"><div className="flow-progress"><span className="complete" /><span className="complete" /><span className="complete" /><span /><span /></div><span className="landing-kicker"><span /> {selectedSpecialty || 'Especialidad seleccionada'}</span><h1>¿Cuándo deseas tu cita?</h1><p className="specialties-lead">Selecciona un horario disponible con un profesional de esta especialidad.</p><SlotPicker tenantId={tenantId} preferredSpecialty={selectedSpecialty} onBookingSuccess={() => setBookingFlowStep(4)} showToast={showToast} /></main></div>;
  }

  return (
    <div className="app-container">
      {/* Top Banner / Header */}
      <header className="app-header">
          <div className="app-title-group">
            <button className="back-to-landing" onClick={() => setShowBooking(false)}><ArrowLeft size={15} /> Volver al inicio</button>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Sparkles size={28} style={{ color: 'var(--accent-color)' }} />
            Scheduling Engine
          </h1>
          <p>Motor de gestión de citas médicas con bloqueo de concurrencia y ciclo de vida automatizado</p>
        </div>

        {/* Tenant Switcher */}
        <div className="controls-group">
          <label className="form-label" style={{ marginBottom: 0 }}>Tenant (Clínica)</label>
          <select
            className="select-input"
            value={tenantId}
            onChange={(e) => setTenantId(e.target.value)}
          >
            <option value="tenant-1">🏥 Clínica San Borja</option>
            <option value="tenant-2">🩺 Centro Médico Miraflores</option>
            <option value="tenant-3">🦷 Consultorio Dental Sur</option>
          </select>
        </div>
      </header>

      {/* Tabs Menu */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', marginBottom: '2.5rem', gap: '1rem' }}>
        <div className="view-tabs">
          <button
            className={`tab-btn ${viewMode === 'patient' ? 'active' : ''}`}
            onClick={() => setViewMode('patient')}
          >
            Portal de Pacientes (Reservar)
          </button>
          <button
            className={`tab-btn ${viewMode === 'receptionist' ? 'active' : ''}`}
            onClick={() => setViewMode('receptionist')}
          >
            Tablero de Recepción (Dashboard)
          </button>
        </div>

        {/* User context information & dev tools */}
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
          {currentUser && viewMode === 'receptionist' && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.6rem',
                backgroundColor: 'var(--accent-light)',
                padding: '0.4rem 0.8rem',
                borderRadius: '8px',
                marginRight: '0.5rem',
                border: '1px solid var(--accent-color)',
                fontSize: '0.8rem',
                fontWeight: '600',
                color: 'var(--accent-hover)',
              }}
            >
              <CheckCircle size={14} />
              <span>{currentUser.name} ({currentUser.role})</span>
              <button
                onClick={handleLogout}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--status-cancelled)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  paddingLeft: '0.25rem',
                }}
                title="Cerrar Sesión"
              >
                <LogOut size={14} />
              </button>
            </div>
          )}

          <button
            className="btn btn-secondary"
            onClick={handleSeed}
            disabled={seedingLoading}
            style={{ fontSize: '0.85rem' }}
          >
            <Plus size={16} /> Sembrar Médicos & Servicios
          </button>
          
          <button
            className="btn btn-outline"
            onClick={handleSimulateExpiry}
            disabled={expiryLoading}
            style={{ fontSize: '0.85rem', borderColor: 'var(--status-pending)', color: 'var(--status-pending)' }}
            title="Libera inmediatamente todas las reservas PENDING para simular el paso de 15 minutos de inactividad"
          >
            <Zap size={16} /> Simular Expiración (15m)
          </button>
        </div>
      </div>

      {/* Main Panel views */}
      <main style={{ minHeight: '500px' }}>
        {viewMode === 'patient' ? (
          <div>
            <SlotPicker
              tenantId={tenantId}
              preferredSpecialty={selectedSpecialty}
              onBookingSuccess={() => {
                if (token) fetchAppointments(token);
              }}
              showToast={showToast}
            />
            {/* Context Notice */}
            <div className="glass-panel" style={{ marginTop: '2rem', padding: '1.25rem', display: 'flex', gap: '0.75rem', alignItems: 'flex-start', borderLeft: '4px solid var(--accent-color)' }}>
              <AlertCircle size={20} style={{ color: 'var(--accent-color)', flexShrink: 0 }} />
              <div>
                <h4 style={{ fontSize: '0.95rem', fontWeight: '700', marginBottom: '0.2rem' }}>Instrucción de Reserva</h4>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  Al agendar, la cita entra en estado <strong>PENDING</strong> y bloquea el horario. 
                  En la práctica real, el paciente tiene 15 minutos para concretar el pago previo. 
                  Puedes ir al Tablero de Recepción para verificarla o usar el botón <strong>Simular Expiración</strong> para ver cómo se cancela y libera el espacio automáticamente si no se confirma a tiempo.
                </p>
              </div>
            </div>
          </div>
        ) : (
          /* Receptionist view with Login protection */
          !token ? (
            <LoginForm
              tenantId={tenantId}
              onLoginSuccess={(authToken, user) => {
                setToken(authToken);
                setCurrentUser(user);
                fetchAppointments(authToken);
              }}
              showToast={showToast}
            />
          ) : (
            <DailyRoster
              tenantId={tenantId}
              appointments={appointments}
              onSelectAppointment={(apt) => {
                setSelectedApt(apt);
                setIsDrawerOpen(true);
              }}
              onRefresh={() => fetchAppointments(token)}
            />
          )
        )}
      </main>

      {/* Slide Drawer Operations Panel */}
      <AppointmentModal
        tenantId={tenantId}
        token={token}
        appointment={selectedApt}
        isOpen={isDrawerOpen}
        onClose={() => {
          setIsDrawerOpen(false);
          setSelectedApt(null);
        }}
        onStatusChange={() => fetchAppointments(token)}
        showToast={showToast}
      />

      {/* Toast Notification Container */}
      <div style={{ position: 'fixed', bottom: '2rem', right: '2rem', zIndex: 9999, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.type}`}>
            <span>
              {t.type === 'success' && '✅'}
              {t.type === 'error' && '❌'}
              {t.type === 'warning' && '⚠️'}
            </span>
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
