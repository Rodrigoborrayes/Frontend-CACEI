import React, { useEffect, useState } from 'react';
import StudentActivityCard from '../../components/molecules/cards/StudentActivityCard.jsx';
import JustificacionModal from '../../components/molecules/modals/JustificacionModal.jsx';
import { api } from '../../services/api.js';

export default function AlumnosPage() {
  const alumnoId = 'alumno-demo';
  const [actividades, setActividades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [justModal, setJustModal] = useState({ open: false, actividad: null });

  // Obtener actividades validadas o en revisión
  const fetchActividades = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_BASE || 'http://localhost:3000'}/alumnos/${alumnoId}/actividades`);
      if (!res.ok) throw new Error('Error al cargar actividades');
      const data = await res.json();
      setActividades(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchActividades();
  }, []);

  // Subir PDF
  const onUpload = async (actividadId, file) => {
    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch(`${import.meta.env.VITE_API_BASE || 'http://localhost:3000'}/actividades/${actividadId}/entrega`, {
        method: 'POST',
        body: formData
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Error al subir archivo');
      }

      alert('PDF enviado ✅');
      fetchActividades();
    } catch (e) {
      alert('Error al subir: ' + e.message);
    }
  };

  // Abrir modal de justificación
  const onJustificar = (actividad) => setJustModal({ open: true, actividad });

  // Enviar justificación
  const sendJustificacion = async (texto) => {
    try {
      const res = await fetch(`${import.meta.env.VITE_API_BASE || 'http://localhost:3000'}/actividades/${justModal.actividad.id}/justificacion`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ motivo: texto })
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Error al enviar justificación');
      }

      alert('Justificación enviada ✅');
      setJustModal({ open: false, actividad: null });
      fetchActividades();
    } catch (e) {
      alert('Error: ' + e.message);
    }
  };

  if (loading) return <p>Cargando actividades...</p>;
  if (error) return <p className="err">{error}</p>;

  return (
    <div className="container">
      <h2>Actividades asignadas</h2>
      <div className="grid">
        {actividades.length === 0 && <p>No hay actividades por ahora.</p>}
        {actividades.map(a => (
          <StudentActivityCard
            key={a.id}
            actividad={a}
            onUpload={(file) => onUpload(a.id, file)}
            onJustificar={() => onJustificar(a)}
          />
        ))}
      </div>

      {justModal.open && (
        <JustificacionModal
          onClose={() => setJustModal({ open: false, actividad: null })}
          onSubmit={sendJustificacion}
        />
      )}
    </div>
  );
}
