import React, { useEffect, useState } from 'react';
import PrimaryButton from '../../components/atoms/buttons/PrimaryButton.jsx';
import ActivityCard from '../../components/molecules/cards/ActivityCard.jsx';
import { api } from '../../services/api.js';
import CreateForm from './CreateActivityForm.jsx';

const API_BASE_MA = import.meta.env.VITE_API_BASE || 'http://localhost:3000';

// 🔹 Simulación de maestro logueado
const mockMaestroLogueado = {
  id: 'm-lopez-01',
  nombre: 'Prof. López',
};

export default function MaestroPage() {
  const [list, setList] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [habilitado, setHabilitado] = useState(true);

  const [maestroInfo, setMaestroInfo] = useState(null);

  const refresh = () =>
    api.actividadesMaestro(maestroInfo?.id).then(setList).finally(() => setLoading(false));

  useEffect(() => {
    // Simular maestro logueado
    setMaestroInfo(mockMaestroLogueado);

    refresh();

    (async () => {
      try {
        const res = await fetch(API_BASE_MA + '/config'); // <- ruta corregida
        if (res.ok) {
          const data = await res.json();
          setHabilitado(data.creacionHabilitada); // <- propiedad correcta
        }
      } catch (e) {
        console.warn('No se pudo obtener config, asumiendo habilitado', e);
      }
    })();
  }, []);

  const guardar = async (data) => {
    try {
      const nueva = await api.crearActividad({
        ...data,
        maestroId: maestroInfo?.id,
        maestroNombre: maestroInfo?.nombre,
      });

      await api.enviarActividad(nueva.id);

      setOpen(false);
      await refresh();
    } catch (err) {
      console.error('Error creando/enviando actividad', err);
      if (err?.response?.status === 403) {
        alert('La creación de actividades está deshabilitada por el director.');
      } else {
        alert('Error al crear/enviar la actividad. Revisa la consola para más detalles.');
      }
    }
  };

  const enviar = async (id) => {
    await api.enviarActividad(id);
    await refresh();
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <PrimaryButton onClick={() => setOpen(true)} disabled={!habilitado}>
          Nueva actividad
        </PrimaryButton>
      </div>

      {!habilitado && (
        <div className="empty">
          ⚠️ El director ha deshabilitado la creación de actividades.
        </div>
      )}

      {loading ? (
        <div className="empty">Cargando...</div>
      ) : list.length === 0 ? (
        <div className="empty">No hay actividades. Crea la primera.</div>
      ) : (
        <div className="grid">
          {list.map((a) => (
            <ActivityCard key={a.id} actividad={a} onEnviar={enviar} />
          ))}
        </div>
      )}

      {open && (
        <CreateForm
          onCancel={() => setOpen(false)}
          onSave={guardar}
          maestroInfo={maestroInfo}
        />
      )}
    </div>
  );
}
