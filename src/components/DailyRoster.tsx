'use client';

import React, { useState, useEffect } from 'react';
import { Calendar, User, RefreshCw, Layers } from 'lucide-react';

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
  startTime: string; // ISO string
  endTime: string; // ISO string
  status: string; // Enum
  provider: Provider;
  service: Service;
}

interface DailyRosterProps {
  tenantId: string;
  appointments: Appointment[];
  onSelectAppointment: (apt: Appointment) => void;
  onRefresh: () => void;
}

export default function DailyRoster({ tenantId, appointments, onSelectAppointment, onRefresh }: DailyRosterProps) {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });

  // Fetch providers
  useEffect(() => {
    async function loadProviders() {
      try {
        const res = await fetch('http://localhost:3001/scheduling/providers', {
          headers: { 'x-tenant-id': tenantId },
        });
        if (res.ok) {
          setProviders(await res.json());
        }
      } catch (err) {
        console.error('Error fetching providers:', err);
      }
    }
    loadProviders();
  }, [tenantId]);

  // Generate hours for the roster (08:00 to 18:00 in 30-min intervals)
  const timeSlots = [];
  let currentHour = 8;
  let currentMin = 0;
  while (currentHour < 18 || (currentHour === 18 && currentMin === 0)) {
    const hh = currentHour.toString().padStart(2, '0');
    const mm = currentMin.toString().padStart(2, '0');
    timeSlots.push(`${hh}:${mm}`);
    currentMin += 30;
    if (currentMin >= 60) {
      currentMin = 0;
      currentHour += 1;
    }
  }

  // Helper to parse date string forcing local clinic timezone (ignoring trailing Z / UTC shifts)
  const parseAsLocal = (dateStr: string): Date => {
    const clean = dateStr.replace(/Z$|\+00:00$/, '');
    return new Date(clean);
  };

  // Helper to format Date as YYYY-MM-DD local
  const getLocalDateString = (date: Date): string => {
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Filter appointments for the selected date
  const dailyAppointments = appointments.filter((apt) => {
    const aptDate = getLocalDateString(parseAsLocal(apt.startTime));
    return aptDate === selectedDate;
  });

  return (
    <div className="glass-panel roster-panel">
      <div className="roster-heading">
        <div>
          <span className="eyebrow">Vista de operaciones</span>
          <h2 className="section-title">
          <Layers style={{ color: 'var(--accent-color)' }} />
          Agenda diaria
          </h2>
          <p className="section-subtitle">Revisa disponibilidad y citas por profesional.</p>
        </div>
        
         <div className="roster-actions">
          <input
            type="date"
            className="select-input"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            style={{ minWidth: '150px' }}
          />
           <button className="btn btn-secondary icon-btn" onClick={onRefresh} title="Actualizar Datos">
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      <div className="roster-summary">
        <div><strong>{dailyAppointments.length}</strong><span>citas del día</span></div>
        <div><strong>{providers.length}</strong><span>profesionales</span></div>
        <div className="roster-legend"><span className="legend-dot confirmed" /> Confirmada <span className="legend-dot pending" /> Pendiente</div>
      </div>

      {providers.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-tertiary)' }}>
          Cargando agenda de médicos...
        </div>
      ) : (
        <div className="roster-wrapper">
          <table className="roster-table">
            <thead>
              <tr>
                <th className="roster-th">Hora</th>
                {providers.map((p) => (
                  <th key={p.id} className="roster-th">
                    <div style={{ fontWeight: '700' }}>{p.name}</div>
                    <div style={{ fontSize: '0.75rem', fontWeight: '500', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                      {p.specialty}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {timeSlots.map((timeStr) => {
                const [hStr, mStr] = timeStr.split(':');
                const slotTime = new Date(`${selectedDate}T${hStr}:${mStr}:00`);

                return (
                  <tr key={timeStr} className="roster-tr">
                    <td className="roster-td-time">{timeStr}</td>
                    {providers.map((p) => {
                      // Find appointment starting exactly at this slot
                      const exactApt = dailyAppointments.find((apt) => {
                        const aptStart = parseAsLocal(apt.startTime);
                        return apt.providerId === p.id && aptStart.getTime() === slotTime.getTime();
                      });

                      // Find appointment covering this slot (but not starting here)
                      const coveringApt = dailyAppointments.find((apt) => {
                        const aptStart = parseAsLocal(apt.startTime);
                        const aptEnd = parseAsLocal(apt.endTime);
                        return (
                          apt.providerId === p.id &&
                          slotTime.getTime() > aptStart.getTime() &&
                          slotTime.getTime() < aptEnd.getTime()
                        );
                      });

                      return (
                        <td key={p.id} className="roster-td-cell">
                          {exactApt ? (
                            <div
                              className={`apt-card ${exactApt.status}`}
                              onClick={() => onSelectAppointment(exactApt)}
                            >
                              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: '700' }}>
                                <span>{exactApt.patientName}</span>
                                <span style={{ fontSize: '0.65rem', opacity: 0.9 }}>
                                  {exactApt.status}
                                </span>
                              </div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', marginTop: '0.2rem', opacity: 0.8 }}>
                                <span>{exactApt.service?.name}</span>
                                <span>S/ {Number(exactApt.service?.price).toFixed(0)}</span>
                              </div>
                            </div>
                          ) : coveringApt ? (
                            <div
                              style={{
                                height: '100%',
                                backgroundColor: 'var(--bg-tertiary)',
                                opacity: 0.5,
                                borderRadius: '4px',
                                borderLeft: '3px solid var(--border-color)',
                                display: 'flex',
                                alignItems: 'center',
                                paddingLeft: '0.5rem',
                                fontSize: '0.7rem',
                                color: 'var(--text-tertiary)',
                              }}
                            >
                              (Ocupado)
                            </div>
                          ) : null}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
