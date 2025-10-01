import React, { useEffect, useState } from 'react';
import PrimaryButton from '../../components/atoms/buttons/PrimaryButton.jsx';
import { exportReporteMateria } from '../../utils/exportPdf.js';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:3000';

function generateMock() {
  return Array.from({ length: 9 }).map((_, i) => ({
    numero: i + 1,
    grupos: Array.from({ length: 3 }, (_, j) => ({
      id: `${i + 1}-${j}`,
      nombre: `${i + 1}${String.fromCharCode(65 + j)}`,
      materias: [
        { id: `${i + 1}-${j}-m1`, nombre: 'Matemáticas', maestro: 'Prof. López' },
        { id: `${i + 1}-${j}-m2`, nombre: 'Física', maestro: 'Ing. Ramírez' },
        { id: `${i + 1}-${j}-m3`, nombre: 'Historia', maestro: 'Lic. Torres' }
      ]
    }))
  }));
}

export default function DirectorPage() {
  const [cuatrimestres, setCuatrimestres] = useState([]);
  const [actividadesDirector, setActividadesDirector] = useState({});
  const [loading, setLoading] = useState(true);
  const [openCuatri, setOpenCuatri] = useState(null);
  const [openGrupo, setOpenGrupo] = useState(null);
  const [habilitado, setHabilitado] = useState(true);
  const [materiaActiva, setMateriaActiva] = useState(null);

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const resCuat = await fetch(API_BASE + '/cuatrimestres');
        const dataCuat = resCuat.ok ? await resCuat.json() : generateMock();
        setCuatrimestres(dataCuat);

        const resAct = await fetch(API_BASE + '/actividades/director');
        if (resAct.ok) {
          const dataAct = await resAct.json();
          setActividadesDirector(dataAct);
        }

        const resCfg = await fetch(API_BASE + '/config');
        if (resCfg.ok) {
          const cfg = await resCfg.json();
          setHabilitado(cfg.creacionHabilitada);
        }
      } catch (err) {
        console.error('Error al cargar datos iniciales:', err);
        setCuatrimestres(generateMock());
      } finally {
        setLoading(false);
      }
    };
    fetchInitialData();
  }, []);

  const toggle = async () => {
    const estadoAnterior = habilitado;
    const nuevoEstado = !estadoAnterior;
    setHabilitado(nuevoEstado);

    try {
      const response = await fetch(API_BASE + '/config', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ creacionHabilitada: nuevoEstado })
      });
      if (!response.ok) throw new Error('El servidor no pudo procesar la solicitud.');
    } catch (err) {
      console.error('Error al actualizar la configuración:', err);
      alert('Hubo un error al guardar el cambio. La configuración se ha restaurado al estado anterior.');
      setHabilitado(estadoAnterior);
    }
  };

  const refreshActividades = async () => {
    try {
      const resAct = await fetch(API_BASE + '/actividades/director');
      if (resAct.ok) {
        const dataAct = await resAct.json();
        setActividadesDirector(dataAct);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const validarActividad = async (id) => {
    try {
      await fetch(`${API_BASE}/actividades/${id}/validar`, { method: 'PATCH' });
      await refreshActividades();
    } catch (err) {
      console.error(err);
    }
  };

  const rechazarActividad = async (id) => {
    try {
      await fetch(`${API_BASE}/actividades/${id}/rechazar`, { method: 'PATCH' });
      await refreshActividades();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return <div className="container"><p>Cargando cuatrimestres...</p></div>;

  return (
    <div className="container">
      <header style={{ marginBottom: 16 }}>
        <h2 style={{ margin: 0 }}>Dashboard Director</h2>
        <p className="label">Cuatrimestres → Grupos → Materias (solo vista de lectura)</p>

        <div style={{ marginTop: 8 }}>
          <PrimaryButton onClick={toggle}>
            {habilitado ? '🔴 Deshabilitar creación de actividades' : '🟢 Habilitar creación de actividades'}
          </PrimaryButton>
        </div>
      </header>

      <div className="grid">
        {cuatrimestres.map((c) => (
          <div
            key={c.numero}
            className="card"
            onClick={() => { setOpenCuatri(openCuatri === c.numero ? null : c.numero); setOpenGrupo(null); }}
            style={{ cursor: 'pointer' }}
          >
            <div style={{ display: 'flex', justifyContent:'space-between', alignItems:'center' }}>
              <div>
                <strong>Cuatrimestre {c.numero}</strong>
                <div style={{ fontSize: 13, color: 'var(--muted)' }}>Grupos: {c.grupos?.length ?? 0}</div>
              </div>
              <div className="badge">{openCuatri === c.numero ? 'Abierto' : 'Ver'}</div>
            </div>

            {openCuatri === c.numero && (
              <div style={{ marginTop: 12 }}>
                {c.grupos.map((g) => (
                  <div
                    key={g.id}
                    className="card"
                    style={{ marginTop: 10, padding: 10 }}
                    onClick={(e) => { e.stopPropagation(); setOpenGrupo(openGrupo === g.id ? null : g.id); }}
                  >
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                      <div style={{ fontWeight: 600 }}>{g.nombre}</div>
                      <div className="badge">{openGrupo === g.id ? 'Ocultar materias' : 'Ver materias'}</div>
                    </div>

                    {openGrupo === g.id && (
                      <div style={{ marginTop: 10 }}>
                        {g.materias?.length ? g.materias.map(m => {
                          const actividadesMateria = actividadesDirector?.[c.numero]?.grupos?.[g.id]?.materias?.[m.id]?.actividades ?? [];
                          const tieneNueva = actividadesMateria.length > 0;

                          return (
                            <div
                              key={m.id}
                              style={{
                                display:'flex',
                                justifyContent:'space-between',
                                alignItems:'center',
                                padding:'8px 0',
                                borderTop:'1px solid var(--border)',
                                backgroundColor: tieneNueva ? '#fff3e0' : 'transparent',
                                borderLeft: tieneNueva ? '4px solid #ff9800' : 'none',
                                paddingLeft: tieneNueva ? '12px' : '0px',
                                borderRadius: tieneNueva ? '4px' : '0px'
                              }}
                            >
                              <div>
                                <div style={{ fontWeight:600, display:'flex', alignItems:'center', gap: 8 }}>
                                  {m.nombre}
                                  {tieneNueva && <span style={{
                                    backgroundColor:'#ff9800',
                                    color:'white',
                                    fontSize:10,
                                    padding:'2px 6px',
                                    borderRadius:10,
                                    fontWeight:'bold'
                                  }}>NUEVA</span>}
                                </div>
                                <div style={{ fontSize:13, color:'var(--muted)' }}>
                                  Maestro: {actividadesMateria[0]?.maestro ?? m.maestro ?? '—'}
                                </div>

                                {materiaActiva === `${c.numero}-${g.id}-${m.id}` && actividadesMateria.length > 0 && (
                                  <div style={{ marginTop: 8, paddingLeft: 12 }}>
                                    {actividadesMateria.map(a => (
                                      <div key={a.id} style={{ marginBottom:6, border:'1px solid #ccc', padding:6, borderRadius:4 }}>
                                        <div><strong>{a.nombre}</strong> - {a.tema}</div>
                                        <div>Unidad: {a.unidad ?? '—'}</div>
                                        <div>Semana entrega: {a.semanaEntrega ?? '—'}</div>
                                        <div>Descripción: {a.descripcion ?? '—'}</div>
                                        <div style={{ marginTop:4 }}>
                                          <PrimaryButton onClick={() => validarActividad(a.id)} style={{ marginRight: 4 }}>Validar</PrimaryButton>
                                          <PrimaryButton onClick={() => rechazarActividad(a.id)}>Rechazar</PrimaryButton>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>

                              <div>
                                <PrimaryButton
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    const key = `${c.numero}-${g.id}-${m.id}`;
                                    setMateriaActiva(materiaActiva === key ? null : key);
                                  }}
                                  style={{
                                    backgroundColor: tieneNueva ? '#ff9800' : undefined,
                                    borderColor: tieneNueva ? '#ff9800' : undefined
                                  }}
                                >
                                  {tieneNueva ? '🔔 Ver Nueva Actividad' : 'Ver asignaciones'}
                                </PrimaryButton>

                                <PrimaryButton
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (!actividadesMateria.length) {
                                      alert("No hay actividades para exportar");
                                      return;
                                    }
                                    exportReporteMateria(m, actividadesMateria);
                                  }}
                                  style={{ marginLeft: 8 }}
                                >
                                 Descargar PDF
                                </PrimaryButton>
                              </div>
                            </div>
                          );
                        }) : <div className="empty">No hay materias en este grupo.</div>}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
