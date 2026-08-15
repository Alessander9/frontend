'use client';

import React, { useState, useEffect } from 'react';
import { Calendar, User, Briefcase, Clock, Check } from 'lucide-react';

interface Provider {
  id: string;
  name: string;
  specialty: string;
}

interface Service {
  id: string;
  name: string;
  duration: number;
  price: number;
}

interface Slot {
  time: string;
  available: boolean;
  reason?: string;
}

interface SlotPickerProps {
  tenantId: string;
  preferredSpecialty?: string;
  onBookingSuccess: () => void;
  showToast: (message: string, type: 'success' | 'error') => void;
}

export default function SlotPicker({ tenantId, preferredSpecialty = '', onBookingSuccess, showToast }: SlotPickerProps) {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  
  const [selectedProvider, setSelectedProvider] = useState<string>('');
  const [selectedService, setSelectedService] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });
  
  const [slots, setSlots] = useState<Slot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<string>('');
  const [loadingSlots, setLoadingSlots] = useState<boolean>(false);
  
  const [patientName, setPatientName] = useState<string>('');
  const [patientEmail, setPatientEmail] = useState<string>('');
  const [bookingLoading, setBookingLoading] = useState<boolean>(false);

  // Fetch providers and services
  useEffect(() => {
    async function loadData() {
      try {
        const provRes = await fetch('http://localhost:3001/scheduling/providers', {
          headers: { 'x-tenant-id': tenantId },
        });
        const servRes = await fetch('http://localhost:3001/scheduling/services', {
          headers: { 'x-tenant-id': tenantId },
        });
        
        if (provRes.ok && servRes.ok) {
          const provs = await provRes.json();
          const servs = await servRes.json();
          setProviders(provs);
          setServices(servs);

          const matchingProvider = preferredSpecialty
            ? provs.find((provider: Provider) => provider.specialty === preferredSpecialty)
            : provs[0];
          if (matchingProvider) setSelectedProvider(matchingProvider.id);

          const serviceNameBySpecialty: Record<string, string> = {
            Psicología: 'Psicología',
            Psiquiatría: 'Psiquiatría',
            'Terapia física': 'Terapia Física',
            'Terapia ocupacional': 'Terapia Ocupacional',
            Nutrición: 'Nutrición',
            'Terapias complementarias': 'Complementaria',
            Cardiología: 'Cardiología',
            Dermatología: 'Dermatología',
            Pediatría: 'Pediatría',
          };
          const matchingService = servs.find((service: Service) =>
            service.name.toLowerCase().includes((serviceNameBySpecialty[preferredSpecialty] || '').toLowerCase()),
          );
          if (matchingService || servs[0]) setSelectedService((matchingService || servs[0]).id);
        }
      } catch (err) {
        console.error('Error fetching baseline data:', err);
      }
    }
    loadData();
  }, [tenantId]);

  // Fetch slots on selection changes
  useEffect(() => {
    if (!selectedProvider || !selectedService || !selectedDate) {
      setSlots([]);
      return;
    }

    async function loadSlots() {
      setLoadingSlots(true);
      try {
        const res = await fetch(
          `http://localhost:3001/scheduling/slots?providerId=${selectedProvider}&serviceId=${selectedService}&date=${selectedDate}`,
          { headers: { 'x-tenant-id': tenantId } }
        );
        if (res.ok) {
          const data = await res.json();
          setSlots(data);
          setSelectedSlot(''); // Reset selected slot when inputs change
        } else {
          setSlots([]);
        }
      } catch (err) {
        console.error('Error loading slots:', err);
        setSlots([]);
      } finally {
        setLoadingSlots(false);
      }
    }
    loadSlots();
  }, [tenantId, selectedProvider, selectedService, selectedDate]);

  // Handle Book
  const handleBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProvider || !selectedService || !selectedSlot || !patientName || !patientEmail) {
      showToast('Por favor completa todos los campos', 'error');
      return;
    }

    setBookingLoading(true);
    try {
      // Build ISO string in local date and slot time
      const dateTimeStr = `${selectedDate}T${selectedSlot}:00`;
      
      const res = await fetch('http://localhost:3001/scheduling/book', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-tenant-id': tenantId,
        },
        body: JSON.stringify({
          providerId: selectedProvider,
          serviceId: selectedService,
          startTime: dateTimeStr,
          patientName,
          patientEmail,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        showToast(`¡Reserva creada! Cita de ${patientName} agendada (PENDIENTE de confirmación).`, 'success');
        // Reset booking form
        setPatientName('');
        setPatientEmail('');
        setSelectedSlot('');
        // Trigger parent refresh
        onBookingSuccess();
        // Reload slots
        const slotsRes = await fetch(
          `http://localhost:3001/scheduling/slots?providerId=${selectedProvider}&serviceId=${selectedService}&date=${selectedDate}`,
          { headers: { 'x-tenant-id': tenantId } }
        );
        if (slotsRes.ok) {
          setSlots(await slotsRes.json());
        }
      } else {
        // Handle overlap/conflict errors
        showToast(data.message || 'Error al agendar la cita.', 'error');
      }
    } catch (err) {
      console.error('Error booking:', err);
      showToast('Error de red al intentar agendar.', 'error');
    } finally {
      setBookingLoading(false);
    }
  };

  // Generate day options for next 7 days for the calendar widget
  const getNextDays = () => {
    const days = [];
    const today = new Date();
    for (let i = 0; i < 7; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      days.push(date);
    }
    return days;
  };

  const nextDays = getNextDays();

  return (
    <div className="glass-panel" style={{ padding: '2rem' }}>
      <h2 style={{ fontSize: '1.5rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <Calendar style={{ color: 'var(--accent-color)' }} />
        Portal de Reservas del Paciente
      </h2>

      <div className="grid-2">
        {/* Step 1: Select doctor and service */}
        <div>
          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <User size={16} /> Médico / Profesional
            </label>
            <select
              className="select-input"
              style={{ width: '100%' }}
              value={selectedProvider}
              onChange={(e) => setSelectedProvider(e.target.value)}
            >
                  {providers.filter((p) => !preferredSpecialty || p.specialty === preferredSpecialty).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} - {p.specialty}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Briefcase size={16} /> Servicio
            </label>
            <select
              className="select-input"
              style={{ width: '100%' }}
              value={selectedService}
              onChange={(e) => setSelectedService(e.target.value)}
            >
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.duration} min) - S/ {Number(s.price).toFixed(2)}
                </option>
              ))}
            </select>
          </div>

          {/* Quick Date Selector */}
          <div className="form-group">
            <label className="form-label">Fecha de Cita</label>
            <div style={{ display: 'flex', gap: '0.5rem', overflowX: 'auto', paddingBottom: '0.5rem' }}>
              {nextDays.map((d) => {
                const dateString = d.toISOString().split('T')[0];
                const dayName = d.toLocaleDateString('es-ES', { weekday: 'short' });
                const dayNum = d.getDate();
                const isActive = dateString === selectedDate;
                
                return (
                  <button
                    key={dateString}
                    type="button"
                    onClick={() => setSelectedDate(dateString)}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      padding: '0.75rem',
                      borderRadius: '12px',
                      border: '1px solid ' + (isActive ? 'var(--accent-color)' : 'var(--border-color)'),
                      backgroundColor: isActive ? 'var(--accent-color)' : 'var(--bg-secondary)',
                      color: isActive ? '#fff' : 'var(--text-primary)',
                      cursor: 'pointer',
                      minWidth: '65px',
                      boxShadow: 'var(--shadow-sm)',
                    }}
                  >
                    <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', opacity: isActive ? 0.9 : 0.6 }}>{dayName}</span>
                    <span style={{ fontSize: '1.25rem', fontWeight: '700', marginTop: '0.2rem' }}>{dayNum}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Step 2: Available Slots Grid */}
        <div>
          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Clock size={16} /> Horarios Disponibles
            </label>
            
            {loadingSlots ? (
              <div style={{ padding: '2rem 0', color: 'var(--text-secondary)', textAlign: 'center' }}>
                Cargando disponibilidad...
              </div>
            ) : slots.length === 0 ? (
              <div style={{ padding: '2rem 0', color: 'var(--text-tertiary)', textAlign: 'center', border: '1px dashed var(--border-color)', borderRadius: '8px', backgroundColor: 'var(--bg-primary)' }}>
                No hay horarios disponibles para este médico en la fecha elegida.
              </div>
            ) : (
              <div className="slots-container">
                {slots.map((slot) => (
                  <button
                    key={slot.time}
                    type="button"
                    disabled={!slot.available}
                    className={`slot-btn ${!slot.available ? 'unavailable' : ''} ${selectedSlot === slot.time ? 'selected' : ''}`}
                    onClick={() => slot.available && setSelectedSlot(slot.time)}
                    title={slot.reason ? `Motivo: ${slot.reason}` : 'Disponible'}
                  >
                    {slot.time}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Step 3: Booking Info */}
          {selectedSlot && (
            <form onSubmit={handleBooking} className="glass-panel" style={{ marginTop: '1.5rem', padding: '1.25rem', borderColor: 'var(--accent-color)', animation: 'fadeIn 0.2s ease-out' }}>
              <h3 style={{ fontSize: '1rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--accent-color)' }}>
                <Check size={16} /> Reservar a las {selectedSlot} el {selectedDate}
              </h3>
              
              <div className="form-group" style={{ marginBottom: '0.75rem' }}>
                <input
                  type="text"
                  placeholder="Tu Nombre Completo"
                  required
                  className="text-input"
                  style={{ width: '100%' }}
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                />
              </div>

              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <input
                  type="email"
                  placeholder="Tu Correo Electrónico"
                  required
                  className="text-input"
                  style={{ width: '100%' }}
                  value={patientEmail}
                  onChange={(e) => setPatientEmail(e.target.value)}
                />
              </div>

              <button
                type="submit"
                disabled={bookingLoading}
                className="btn btn-primary"
                style={{ width: '100%', padding: '0.75rem' }}
              >
                {bookingLoading ? 'Reservando...' : 'Confirmar Reserva Temporal (15m)'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
