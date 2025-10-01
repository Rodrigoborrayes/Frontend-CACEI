const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:3000';
const MAESTRO_ID = 'maestro-demo'; // sin login
const ALUMNO_ID = 'alumno-demo';  // sin login

async function http(path, { method = 'GET', body, headers } = {}) {
  const isForm = (typeof FormData !== 'undefined') && body instanceof FormData;
  const res = await fetch(API_BASE + path, {
    method,
    headers: isForm ? headers : { 'Content-Type': 'application/json', ...(headers||{}) },
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(txt || ('HTTP ' + res.status));
  }
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) return res.json();
  return res.text();
}

export const api = {
  // Maestro / Director existentes
  crearActividad: (data) => http('/actividades', { method: 'POST', body: { ...data, maestroId: MAESTRO_ID } }),
  actividadesMaestro: () => http(`/actividades/maestro/${MAESTRO_ID}`),
  enviarActividad: (id) => http(`/actividades/${id}/enviar`, { method: 'PATCH' }),
  listarRevision: () => http('/actividades/director'),
  validar: (id) => http(`/actividades/${id}/validar`, { method: 'PATCH' }),
  rechazar: (id) => http(`/actividades/${id}/rechazar`, { method: 'PATCH' }),

  // Alumnos
  actividadesAlumno: () => http(`/alumnos/${ALUMNO_ID}/actividades`),
  subirEntrega: (actividadId, archivo) => {
    const fd = new FormData();
    fd.append('archivo', archivo);
    return http(`/alumnos/${ALUMNO_ID}/actividades/${actividadId}/entrega`, { method: 'POST', body: fd });
  },
  justificarNoEntrega: (actividadId, payload) => http(`/alumnos/${ALUMNO_ID}/actividades/${actividadId}/justificacion`, { method: 'POST', body: payload }),
  // Validación de justificación por el maestro (para demo)
  validarJustificacion: (actividadId, justificacionId, aprobar=true) => http(`/maestro/actividades/${actividadId}/justificacion/${justificacionId}`, { method: 'PATCH', body: { aprobar } }),
};
