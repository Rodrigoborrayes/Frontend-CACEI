import React, { useState, useEffect, useCallback } from 'react';
import TextInput from '../../components/atoms/inputs/TextInput.jsx';
import PrimaryButton from '../../components/atoms/buttons/PrimaryButton.jsx';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:3000';

// Estado inicial para limpiar el formulario fácilmente
const initialState = {
  unidad: '',
  tema: '',
  semanaEntrega: '',
  nombre: '',
  descripcion: '',
  instrumento: '',
  ponderacion: '',
  fechaVencimiento: '',
  grado: '',
  grupo: '',
  materia: '',
  cuatrimestreId: '',
  grupoId: '',
  materiaId: ''
};

export default function CreateActivityForm({ onCancel, onSave, maestroInfo = null } ) {
  const [form, setForm] = useState(initialState);
  const [errors, setErrors] = useState({});
  
  const [cuatrimestres, setCuatrimestres] = useState([]);
  const [availableGrupos, setAvailableGrupos] = useState([]);
  const [availableMaterias, setAvailableMaterias] = useState([]);
  
  const [loading, setLoading] = useState(true);

  // Función para generar datos de prueba (9 cuatrimestres)
  const generateMockData = useCallback(() => {
    return Array.from({ length: 9 }).map((_, i) => ({
      numero: i + 1,
      grupos: Array.from({ length: 3 }, (_, j) => ({
        id: `${i + 1}-${j}`,
        nombre: `${String.fromCharCode(65 + j)}`, // CAMBIO 6: Eliminar el prefijo de cuatrimestre en el nombre del grupo
        materias: [
          { id: `${i + 1}-${j}-m1`, nombre: 'Matemáticas', maestro: 'Prof. López' },
          { id: `${i + 1}-${j}-m2`, nombre: 'Física', maestro: 'Ing. Ramírez' },
          { id: `${i + 1}-${j}-m3`, nombre: 'Historia', maestro: 'Lic. Torres' }
        ]
      }))
    }));
  }, []);

  // Hook para cargar los datos iniciales (cuatrimestres)
  useEffect(() => {
    const loadInitialData = async () => {
      setLoading(true);
      try {
        const res = await fetch(`${API_BASE}/cuatrimestres`);
        if (!res.ok) throw new Error('API fetch failed');
        let data = await res.json();
        
        // Si la API no devuelve datos, usamos el mock mejorado
        if (data.length === 0) {
          data = generateMockData();
        }

        // --- CAMBIO 1: Filtrar cuatrimestres por maestro si maestroInfo está presente ---
        let processedData = data;
        if (maestroInfo?.nombre) {
          const maestroNombre = maestroInfo.nombre;
          const cuatrimestresConAsignaciones = new Set();
          processedData.forEach(cuatrimestre => {
            cuatrimestre.grupos.forEach(grupo => {
              grupo.materias.forEach(materia => {
                if (materia.maestro === maestroNombre) {
                  cuatrimestresConAsignaciones.add(cuatrimestre.numero);
                }
              });
            });
          });
          processedData = processedData.filter(c => cuatrimestresConAsignaciones.has(c.numero));
        }
        // --- FIN CAMBIO 1 ---

        setCuatrimestres(processedData);

      } catch (error) {
        console.warn("API no disponible. Usando datos de prueba (mock).");
        // --- CAMBIO 1 (parte 2): Filtrar mock data si maestroInfo está presente ---
        let mockData = generateMockData();
        if (maestroInfo?.nombre) {
          const maestroNombre = maestroInfo.nombre;
          const cuatrimestresConAsignaciones = new Set();
          mockData.forEach(cuatrimestre => {
            cuatrimestre.grupos.forEach(grupo => {
              grupo.materias.forEach(materia => {
                if (materia.maestro === maestroNombre) {
                  cuatrimestresConAsignaciones.add(cuatrimestre.numero);
                }
              });
            });
          });
          mockData = mockData.filter(c => cuatrimestresConAsignaciones.has(c.numero));
        }
        setCuatrimestres(mockData);
        // --- FIN CAMBIO 1 (parte 2) ---
      } finally {
        setLoading(false);
      }
    };
    loadInitialData();
  }, [generateMockData, maestroInfo]); // Añadir maestroInfo a las dependencias

  // Hook para pre-seleccionar datos del maestro cuando los cuatrimestres se cargan
  useEffect(() => {
    if (!maestroInfo?.nombre || cuatrimestres.length === 0) return;

    // --- CAMBIO 2: Asegurar que la pre-selección se haga solo una vez y sea efectiva ---
    // Solo pre-seleccionar si el formulario no tiene ya un cuatrimestre y grupo seleccionados
    if (form.cuatrimestreId === '' && form.grupoId === '') {
      let firstAssignment = null;
      for (const cuatrimestre of cuatrimestres) {
        for (const grupo of cuatrimestre.grupos || []) {
          const materiasDelMaestroEnGrupo = grupo.materias?.filter(m => m.maestro === maestroInfo.nombre) || [];
          if (materiasDelMaestroEnGrupo.length > 0) {
            firstAssignment = {
              cuatrimestreId: cuatrimestre.numero,
              grupoId: grupo.id,
              materiaId: '', 
            };
            break;
          }
        }
        if (firstAssignment) break;
      }

      if (firstAssignment) {
        setForm(f => ({
          ...f,
          grado: `Cuatrimestre ${firstAssignment.cuatrimestreId}`,
          // Asegurarse de que el grupo se encuentre en los cuatrimestres filtrados
          grupo: cuatrimestres.find(c => c.numero === firstAssignment.cuatrimestreId)
                             ?.grupos.find(g => g.id === firstAssignment.grupoId)?.nombre || '',
          cuatrimestreId: firstAssignment.cuatrimestreId,
          grupoId: firstAssignment.grupoId,
        }));
      }
    }
    // --- FIN CAMBIO 2 ---
  }, [maestroInfo, cuatrimestres, form.cuatrimestreId, form.grupoId]); // Añadir dependencias del formulario

  // Hook que reacciona a los cambios en los IDs del formulario para actualizar las opciones
  useEffect(() => {
    if (cuatrimestres.length === 0) return;

    const selectedCuatri = cuatrimestres.find(c => c.numero === form.cuatrimestreId);
    if (!selectedCuatri) {
      setAvailableGrupos([]);
      setAvailableMaterias([]);
      return;
    }
    
    // --- CAMBIO 3: Filtrar grupos por maestro en el cuatrimestre seleccionado ---
    const gruposDelCuatri = selectedCuatri.grupos || [];
    const gruposFiltradosPorMaestro = gruposDelCuatri.filter(g => 
      g.materias.some(m => m.maestro === maestroInfo?.nombre)
    );
    setAvailableGrupos(gruposFiltradosPorMaestro);
    // --- FIN CAMBIO 3 ---

    const selectedGrupo = gruposFiltradosPorMaestro.find(g => g.id === form.grupoId); // Usar gruposFiltradosPorMaestro
    if (!selectedGrupo) {
      setAvailableMaterias([]);
      return;
    }

    // Filtra las materias que imparte el maestro en el grupo seleccionado
    // CAMBIO 5: Mostrar TODAS las materias del grupo seleccionado, no solo las del maestro
    const materiasDelGrupo = selectedGrupo.materias || [];
    setAvailableMaterias(materiasDelGrupo);


  }, [form.cuatrimestreId, form.grupoId, cuatrimestres, maestroInfo]);


  // Manejador de cambios simplificado
  const ch = (e) => {
    const { name, value } = e.target;
    
    setForm(prevForm => {
      const newForm = { ...prevForm, [name]: value };

      if (name === 'grado') {
        const cuatriNum = value ? parseInt(value.replace('Cuatrimestre ', '')) : '';
        // --- CAMBIO 4: No reiniciar todo el formulario, solo actualizar campos relevantes ---
        return { 
          ...newForm, 
          cuatrimestreId: cuatriNum, 
          grupo: '', // Limpiar grupo y materia al cambiar cuatrimestre
          grupoId: '', 
          materia: '', 
          materiaId: '' 
        };
        // --- FIN CAMBIO 4 ---
      }
      
      if (name === 'grupo') {
        const grupo = availableGrupos.find(g => g.nombre === value);
        return { ...newForm, grupoId: grupo?.id || '', materia: '', materiaId: '' };
      }
      
      if (name === 'materia') {
        const materia = availableMaterias.find(m => m.nombre === value);
        return { ...newForm, materiaId: materia?.id || '' };
      }

      return newForm;
    });
  };

  const validate = () => { /* ... (sin cambios) ... */ return {}; };
  const submit = (e) => { /* ... (sin cambios) ... */ e.preventDefault(); onSave(form); setForm(initialState); };

  if (loading) {
    return <div className="dialog-backdrop"><div className="card dialog"><p>Cargando datos...</p></div></div>;
  }

  return (
    <div className="dialog-backdrop">
      <div className="card dialog">
        <h2>Agregar Nueva Actividad</h2>
        {maestroInfo && (
          <div style={{marginBottom: 16, padding: 10, backgroundColor: 'var(--background-secondary)', borderRadius: 6}}>
            <strong>Maestro:</strong> {maestroInfo.nombre}
          </div>
        )}
        
        <form onSubmit={submit}>
          {/* ... otros campos de texto ... */}
          <TextInput label="Unidad" name="unidad" value={form.unidad} onChange={ch} required />
          <TextInput label="Tema" name="tema" value={form.tema} onChange={ch} required />
          <div className="row">
            <TextInput label="Semana de entrega" name="semanaEntrega" value={form.semanaEntrega} onChange={ch} />
            <TextInput label="Ponderación (%)" name="ponderacion" type="number" min="0" max="100" value={form.ponderacion} onChange={ch} />
          </div>
          <TextInput label="Nombre de la actividad" name="nombre" value={form.nombre} onChange={ch} required />
          <div>
            <label className="label">Descripción</label>
            <textarea className="textarea" name="descripcion" value={form.descripcion} onChange={ch} />
          </div>
          <TextInput label="Instrumento de evaluación" name="instrumento" value={form.instrumento} onChange={ch} />
          <TextInput label="Fecha de vencimiento" name="fechaVencimiento" type="date" value={form.fechaVencimiento} onChange={ch} />

          {/* --- SECCIÓN DE SELECCIÓN --- */}
          <div className="row">
            <div>
              <label className="label">Grado/Cuatrimestre *</label>
              {/* --- CAMBIO 2 (parte 2): Eliminar disabled={!!maestroInfo} para permitir selección ---
                   Si necesitas que el maestro NO pueda cambiarlo, vuelve a añadirlo, 
                   pero ten en cuenta la limitación que implica. */}
              <select name="grado" value={form.grado} onChange={ch} className="textarea" required>
                <option value="">Seleccionar cuatrimestre...</option>
                {cuatrimestres.map(c => (
                  <option key={c.numero} value={`Cuatrimestre ${c.numero}`}>Cuatrimestre {c.numero}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Grupo *</label>
              <select name="grupo" value={form.grupo} onChange={ch} className="textarea" required disabled={!form.grado}>
                <option value="">Seleccionar grupo...</option>
                {availableGrupos.map(g => (
                  <option key={g.id} value={g.nombre}>{g.nombre}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="label">Materia *</label>
            <select name="materia" value={form.materia} onChange={ch} className="textarea" required disabled={!form.grupo}>
              <option value="">Seleccionar materia...</option>
              {availableMaterias.map(m => (
                <option key={m.id} value={m.nombre}>{m.nombre}</option>
              ))}
            </select>
          </div>
          {/* --- FIN SECCIÓN DE SELECCIÓN --- */}

          <div style={{display:'flex', justifyContent:'flex-end', gap:8, marginTop:12}}>
            <PrimaryButton variant="ghost" type="button" onClick={onCancel}>Cancelar</PrimaryButton>
            <PrimaryButton type="submit">Guardar Actividad</PrimaryButton>
          </div>
        </form>
      </div>
    </div>
  );
}

