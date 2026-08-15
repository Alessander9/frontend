'use client';

import React, { useState } from 'react';
import { X, User, Briefcase, Calendar, Clock, DollarSign, RefreshCw } from 'lucide-react';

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
  provider: Provider;
  service: Service;
}

interface AppointmentModalProps {
  tenantId: string;
  token: string | null;
  appointment: Appointment | null;
  isOpen: boolean;
  onClose: () => void;
  onStatusChange: () => void;
  showToast: (message: string, type: 'success' | 'error') => void;
}

export default function AppointmentModal({
  tenantId,
  token,
  appointment,
  isOpen,
  onClose,
  onStatusChange,
  showToast,
}: AppointmentModalProps) {
  const [loading, setLoading] = useState<boolean>(false);

  if (!isOpen || !appointment) return null;

  // Helper to parse date string forcing local clinic timezone
  const parseAsLocal = (dateStr: string): Date => {
    const clean = dateStr.replace(/Z$|\+00:00$/, '');
    return new Date(clean);
  };

  // Format start & end times
  const startDate = parseAsLocal(appointment.startTime);
  const endDate = parseAsLocal(appointment.endTime);

  const dateFormatted = startDate.toLocaleDateString('es-ES', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const timeStart = startDate.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  const timeEnd = endDate.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });

  // Update status trigger
  const handleUpdateStatus = async (newStatus: string) => {
    setLoading(true);
    try {
      const res = await fetch(`http://localhost:3001/scheduling/appointments/${appointment.id}/status`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-tenant-id': tenantId,
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (res.ok) {
        showToast(`Cita de ${appointment.patientName} actualizada a ${newStatus}.`, 'success');
        onStatusChange();
        onClose();
      } else {
        showToast('Error al actualizar el estado de la cita.', 'error');
      }
    } catch (err) {
      console.error('Error updating status:', err);
      showToast('Error de conexión al actualizar.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'PENDING': return 'badge badge-pending';
      case 'CONFIRMED': return 'badge badge-confirmed';
      case 'IN_PROGRESS': return 'badge badge-progress';
      case 'COMPLETED': return 'badge badge-completed';
      case 'CANCELLED': return 'badge badge-cancelled';
      case 'NO_SHOW': return 'badge badge-noshow';
      default: return 'badge';
    }
  };

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <div className="drawer-content" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div>
            <h3 style={{ fontSize: '1.25rem' }}>Detalle de Cita</h3>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>ID: {appointment.id}</p>
          </div>
          <button className="drawer-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="drawer-body">
          {/* Status Badge */}
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.5rem' }}>
            <span className={getStatusBadgeClass(appointment.status)} style={{ fontSize: '1rem', padding: '0.4rem 1rem' }}>
              {appointment.status}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '2rem' }}>
            <div className="detail-row">
              <span className="detail-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <User size={16} /> Paciente
              </span>
              <span className="detail-value">
                <div>{appointment.patientName}</div>
                <div style={{ fontSize: '0.75rem', fontWeight: '400', color: 'var(--text-secondary)' }}>
                  {appointment.patientEmail}
                </div>
              </span>
            </div>

            <div className="detail-row">
              <span className="detail-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <Briefcase size={16} /> Doctor / Especialidad
              </span>
              <span className="detail-value">
                <div>{appointment.provider?.name}</div>
                <div style={{ fontSize: '0.75rem', fontWeight: '400', color: 'var(--text-secondary)' }}>
                  {appointment.provider?.specialty}
                </div>
              </span>
            </div>

            <div className="detail-row">
              <span className="detail-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <Calendar size={16} /> Fecha
              </span>
              <span className="detail-value" style={{ textTransform: 'capitalize' }}>
                {dateFormatted}
              </span>
            </div>

            <div className="detail-row">
              <span className="detail-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <Clock size={16} /> Horario / Duración
              </span>
              <span className="detail-value">
                <div>{timeStart} - {timeEnd}</div>
                <div style={{ fontSize: '0.75rem', fontWeight: '400', color: 'var(--text-secondary)' }}>
                  ({appointment.service?.duration} min)
                </div>
              </span>
            </div>

            <div className="detail-row">
              <span className="detail-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <DollarSign size={16} /> Precio
              </span>
              <span className="detail-value" style={{ fontWeight: '700', color: 'var(--accent-color)' }}>
                S/ {Number(appointment.service?.price).toFixed(2)}
              </span>
            </div>
          </div>

          {/* Action State Machine Panel */}
          <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1.5rem' }}>
            <h4 style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Acciones de Estado
            </h4>
            
            {loading ? (
              <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', color: 'var(--text-secondary)' }}>
                <RefreshCw className="animate-spin" size={20} />
                Actualizando...
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {appointment.status === 'PENDING' && (
                  <>
                    <button className="btn btn-primary" onClick={() => handleUpdateStatus('CONFIRMED')}>
                      Confirmar Cita (CONFIRMED)
                    </button>
                    <button className="btn btn-secondary" style={{ color: 'var(--status-cancelled)' }} onClick={() => handleUpdateStatus('CANCELLED')}>
                      Cancelar Reserva (CANCELLED)
                    </button>
                  </>
                )}

                {appointment.status === 'CONFIRMED' && (
                  <>
                    <button className="btn btn-primary" onClick={() => handleUpdateStatus('IN_PROGRESS')}>
                      Paciente en Consultorio (IN_PROGRESS)
                    </button>
                    <button className="btn btn-secondary" style={{ color: 'var(--status-cancelled)' }} onClick={() => handleUpdateStatus('CANCELLED')}>
                      Cancelar Cita (CANCELLED)
                    </button>
                  </>
                )}

                {appointment.status === 'IN_PROGRESS' && (
                  <>
                    <button className="btn btn-primary" onClick={() => handleUpdateStatus('COMPLETED')}>
                      Completar Atención (COMPLETED)
                    </button>
                    <button className="btn btn-secondary" style={{ color: 'var(--status-noshow)' }} onClick={() => handleUpdateStatus('NO_SHOW')}>
                      Reportar Inasistencia (NO_SHOW)
                    </button>
                  </>
                )}

                {['COMPLETED', 'CANCELLED', 'NO_SHOW'].includes(appointment.status) && (
                  <div style={{ padding: '1rem', borderRadius: '8px', backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-secondary)', fontSize: '0.85rem', textAlign: 'center', border: '1px solid var(--border-color)' }}>
                    Esta cita se encuentra archivada y su ciclo de vida ha terminado.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
