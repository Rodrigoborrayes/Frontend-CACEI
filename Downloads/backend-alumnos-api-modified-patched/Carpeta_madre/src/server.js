import express from 'express';
import cors from 'cors';
import { Low } from 'lowdb';
import { JSONFile } from 'lowdb/node';
import { nanoid } from 'nanoid';
import multer from 'multer';

const app = express();
app.use(cors());
app.use(express.json());

const upload = multer({ dest: 'uploads/' });

// DB setup (JSON file)
const adapter = new JSONFile('./db.json');
const db = new Low(adapter, { actividades: [], config: { creacionHabilitada: true } });
await db.read();
db.data ||= { actividades: [], config: { creacionHabilitada: true } };

// Helpers
const ESTADOS = {
  PENDIENTE: 'pendiente',
  REVISION: 'en_revision',
  VALIDADA: 'validada',
  RECHAZADA: 'rechazada'
};

function nowISO() { return new Date().toISOString(); }

// Mock generator para cuatrimestres
function generateMock() {
  return Array.from({ length: 9 }).map((_, i) => ({
    numero: i + 1,
    grupos: Array.from({ length: 3 }, (_, j) => ({
      id: `${i + 1}-${j}`,
      nombre: `${String.fromCharCode(65 + j)}`,
      materias: [
        { id: `${i + 1}-${j}-m1`, nombre: 'Matemáticas', maestro: 'Prof. López' },
        { id: `${i + 1}-${j}-m2`, nombre: 'Física', maestro: 'Ing. Ramírez' },
        { id: `${i + 1}-${j}-m3`, nombre: 'Historia', maestro: 'Lic. Torres' }
      ]
    }))
  }));
}

// === Rutas ===
app.get('/', (req, res) => res.json({ ok: true, message: 'API registro-actividades' }));

// --- Cuatrimestres ---
app.get('/cuatrimestres', (req, res) => {
  res.json(generateMock());
});

// --- Actividades ---
app.post('/actividades', async (req, res) => {
  await db.read();
  if (db.data.config && db.data.config.creacionHabilitada === false) {
    return res.status(403).json({ error: 'Creación de actividades deshabilitada por el director' });
  }

  try {
    const {
      unidad, tema, semanaEntrega, nombre, descripcion,
      instrumento, ponderacion, fechaVencimiento,
      maestroId = 'maestro-demo',
      maestroNombre = 'Maestro Demo',
      cuatrimestreId,
      grupoId,
      materiaId,
      alumnoId = 'alumno-demo'
    } = req.body || {};

    if (!unidad || !tema || !nombre || !cuatrimestreId || !grupoId || !materiaId) {
      return res.status(400).json({ error: 'unidad, tema, nombre, cuatrimestreId, grupoId y materiaId son obligatorios' });
    }

    const nueva = {
      id: nanoid(),
      unidad,
      tema,
      semanaEntrega: semanaEntrega || '',
      nombre,
      descripcion: descripcion || '',
      instrumento: instrumento || '',
      ponderacion: Number(ponderacion || 0),
      fechaVencimiento: fechaVencimiento || null,
      estado: ESTADOS.PENDIENTE,
      maestroId,
      maestroNombre,
      cuatrimestreId,
      grupoId,
      materiaId,
      alumnoId,
      entrega: null,
      justificacion: null,
      creadoEn: nowISO(),
      actualizadoEn: nowISO()
    };

    db.data.actividades.push(nueva);
    await db.write();
    res.status(201).json(nueva);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Error al crear actividad' });
  }
});

// Listar actividades del maestro
app.get('/actividades/maestro/:maestroId', async (req, res) => {
  await db.read();
  const { maestroId } = req.params;
  const lista = db.data.actividades.filter(a => a.maestroId === maestroId);
  res.json(lista);
});

// --- Listar actividades del alumno (solo validadas o en revisión) ---
app.get('/alumnos/:alumnoId/actividades', async (req, res) => {
  await db.read();
  const { alumnoId } = req.params;

  const lista = db.data.actividades.filter(a =>
    a.alumnoId === alumnoId &&
    (a.estado === ESTADOS.VALIDADA || a.estado === ESTADOS.REVISION)
  );

  res.json(lista);
});

// Enviar al director
app.patch('/actividades/:id/enviar', async (req, res) => {
  await db.read();
  const { id } = req.params;
  const act = db.data.actividades.find(a => a.id === id);
  if (!act) return res.status(404).json({ error: 'No encontrada' });
  act.estado = ESTADOS.REVISION;
  act.actualizadoEn = nowISO();
  await db.write();
  res.json(act);
});

// Listar para director
app.get('/actividades/director', async (req, res) => {
  await db.read();
  const actividades = db.data.actividades.filter(a => a.estado === ESTADOS.REVISION);

  const estructura = {};
  actividades.forEach(a => {
    if (!a.cuatrimestreId || !a.grupoId || !a.materiaId) return;

    if (!estructura[a.cuatrimestreId]) estructura[a.cuatrimestreId] = { grupos: {} };
    if (!estructura[a.cuatrimestreId].grupos[a.grupoId]) estructura[a.cuatrimestreId].grupos[a.grupoId] = { materias: {} };
    if (!estructura[a.cuatrimestreId].grupos[a.grupoId].materias[a.materiaId]) {
      estructura[a.cuatrimestreId].grupos[a.grupoId].materias[a.materiaId] = {
        maestro: a.maestroNombre || 'Sin nombre',
        actividades: []
      };
    }
    estructura[a.cuatrimestreId].grupos[a.grupoId].materias[a.materiaId].actividades.push(a);
  });

  res.json(estructura);
});

// Validar / Rechazar (director)
app.patch('/actividades/:id/validar', async (req, res) => {
  await db.read();
  const act = db.data.actividades.find(a => a.id === req.params.id);
  if (!act) return res.status(404).json({ error: 'No encontrada' });
  act.estado = ESTADOS.VALIDADA;
  act.actualizadoEn = nowISO();
  await db.write();
  res.json(act);
});

app.patch('/actividades/:id/rechazar', async (req, res) => {
  await db.read();
  const act = db.data.actividades.find(a => a.id === req.params.id);
  if (!act) return res.status(404).json({ error: 'No encontrada' });
  act.estado = ESTADOS.RECHAZADA;
  act.actualizadoEn = nowISO();
  await db.write();
  res.json(act);
});

// --- Entrega de PDF (alumno) ---
app.post('/actividades/:id/entrega', upload.single('file'), async (req, res) => {
  await db.read();
  const { id } = req.params;
  const act = db.data.actividades.find(a => a.id === id);
  if (!act) return res.status(404).json({ error: 'Actividad no encontrada' });

  if (act.estado !== ESTADOS.VALIDADA)
    return res.status(403).json({ error: 'La actividad aún no está validada por el director' });

  act.entrega = {
    filename: req.file.originalname,
    path: req.file.path,
    uploadedAt: nowISO()
  };
  act.actualizadoEn = nowISO();
  await db.write();
  res.json({ ok: true, entrega: act.entrega });
});

// --- Justificación del alumno ---
app.post('/actividades/:id/justificacion', async (req, res) => {
  await db.read();
  const { id } = req.params;
  const { motivo } = req.body;
  const act = db.data.actividades.find(a => a.id === id);
  if (!act) return res.status(404).json({ error: 'Actividad no encontrada' });

  act.justificacion = {
    motivo,
    enviadoEn: nowISO(),
    estado: 'pendiente'
  };
  act.estado = ESTADOS.REVISION; // regresa al maestro para revisar justificación
  act.actualizadoEn = nowISO();
  await db.write();
  res.json({ ok: true, justificacion: act.justificacion });
});

// Maestro revisa justificación
app.patch('/actividades/:id/justificacion/aceptar', async (req, res) => {
  await db.read();
  const act = db.data.actividades.find(a => a.id === req.params.id);
  if (!act || !act.justificacion) return res.status(404).json({ error: 'No encontrada o sin justificación' });

  act.justificacion.estado = 'aceptada';
  act.estado = ESTADOS.VALIDADA;  // alumno puede entregar
  act.actualizadoEn = nowISO();
  await db.write();
  res.json(act);
});

app.patch('/actividades/:id/justificacion/rechazar', async (req, res) => {
  await db.read();
  const act = db.data.actividades.find(a => a.id === req.params.id);
  if (!act || !act.justificacion) return res.status(404).json({ error: 'No encontrada o sin justificación' });

  act.justificacion.estado = 'rechazada';
  act.estado = ESTADOS.RECHAZADA; // actividad cerrada
  act.actualizadoEn = nowISO();
  await db.write();
  res.json(act);
});

// --- Configuración ---
app.get('/config', async (req, res) => {
  await db.read();
  res.json(db.data.config || { creacionHabilitada: true });
});

app.patch('/config', async (req, res) => {
  await db.read();
  const { creacionHabilitada } = req.body || {};
  if (typeof creacionHabilitada !== 'boolean') {
    return res.status(400).json({ error: 'creacionHabilitada debe ser booleano' });
  }
  db.data.config = db.data.config || {};
  db.data.config.creacionHabilitada = creacionHabilitada;
  await db.write();
  res.json(db.data.config);
});

// --- Servidor ---
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`API escuchando en http://localhost:${PORT}`));
