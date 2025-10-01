/**
 * Mock API simple en memoria para flujo Alumno/Maestro/Director
 * Correr con: node mock-api/server.js
 */
const express = require('express')
const cors = require('cors')
const multer = require('multer')
const upload = multer({ storage: multer.memoryStorage() })

const app = express()
app.use(cors())
app.use(express.json())

let activities = [] // actividades creadas por maestro
let seq = 1

function nowISO(){ return new Date().toISOString() }

// Crear actividad (maestro)
app.post('/actividades', (req,res)=>{
  const body = req.body || {}
  const act = {
    id: String(seq++),
    maestroId: body.maestroId || 'maestro-demo',
    titulo: body.titulo || 'Actividad',
    descripcion: body.descripcion || '',
    materia: body.materia || '',
    ponderacion: body.ponderacion ?? 10,
    semanaEntrega: body.semanaEntrega || null,
    instrumento: body.instrumento || null,
    fechaVencimiento: body.fechaVencimiento || null,
    estado: 'pendiente', // pendiente -> en_revision -> validada | rechazada
    alumno: {
      estado: 'pendiente', // pendiente (no visible) -> abierta -> entregada | cerrada
      entrega: null,
      justificaciones: [] // {id, motivo, fecha, estado:'pendiente'|'aprobada'|'rechazada'}
    },
    createdAt: nowISO()
  }
  activities.push(act)
  res.json(act)
})

// Listar actividades del maestro
app.get('/actividades/maestro/:id', (req,res)=>{
  res.json(activities.filter(a=>a.maestroId===req.params.id))
})

// Enviar a revisión (maestro)
app.patch('/actividades/:id/enviar', (req,res)=>{
  const a = activities.find(x=>x.id===req.params.id)
  if(!a) return res.status(404).json({error:'No existe'})
  a.estado = 'en_revision'
  res.json(a)
})

// Panel del director (ver en revisión y validar/rechazar)
app.get('/actividades/director', (req,res)=>{
  res.json(activities.filter(a=>a.estado==='en_revision'))
})
app.patch('/actividades/:id/validar', (req,res)=>{
  const a = activities.find(x=>x.id===req.params.id)
  if(!a) return res.status(404).json({error:'No existe'})
  a.estado = 'validada'
  // cuando director valida, se abre para alumno
  a.alumno.estado = 'abierta'
  res.json(a)
})
app.patch('/actividades/:id/rechazar', (req,res)=>{
  const a = activities.find(x=>x.id===req.params.id)
  if(!a) return res.status(404).json({error:'No existe'})
  a.estado = 'rechazada'
  res.json(a)
})

// --- Alumno ---
// Listar actividades visibles para alumno (solo validadas)
app.get('/alumnos/:alumnoId/actividades', (req,res)=>{
  const list = activities
    .filter(a=>a.estado==='validada')
    .map(a=>{
      const vencida = a.fechaVencimiento && new Date(a.fechaVencimiento) < new Date()
      if (vencida && !a.alumno.entrega && a.alumno.estado!=='cerrada') a.alumno.estado = 'cerrada'
      return {
        id: a.id,
        titulo: a.titulo,
        descripcion: a.descripcion,
        materia: a.materia,
        ponderacion: a.ponderacion,
        fechaVencimiento: a.fechaVencimiento,
        estadoAlumno: a.alumno.estado,
        entrega: a.alumno.entrega,
      }
    })
  res.json(list)
})

// Subir entrega (PDF)
app.post('/alumnos/:alumnoId/actividades/:id/entrega', upload.single('archivo'), (req,res)=>{
  const a = activities.find(x=>x.id===req.params.id)
  if(!a) return res.status(404).json({error:'No existe'})
  if(a.alumno.estado!=='abierta') return res.status(400).json({error:'Actividad no abierta para entrega'})
  if(!req.file) return res.status(400).json({error:'Falta archivo'})
  a.alumno.entrega = {
    nombre: req.file.originalname,
    size: req.file.size,
    mimetype: req.file.mimetype,
    fecha: nowISO()
  }
  a.alumno.estado = 'entregada'
  res.json({ ok:true })
})

// Enviar justificación
app.post('/alumnos/:alumnoId/actividades/:id/justificacion', (req,res)=>{
  const a = activities.find(x=>x.id===req.params.id)
  if(!a) return res.status(404).json({error:'No existe'})
  const j = { id: String(a.alumno.justificaciones.length+1), motivo: req.body?.motivo || '', fecha: nowISO(), estado:'pendiente' }
  a.alumno.justificaciones.push(j)
  res.json(j)
})

// Maestro valida/rechaza justificación
app.patch('/maestro/actividades/:id/justificacion/:jid', (req,res)=>{
  const a = activities.find(x=>x.id===req.params.id)
  if(!a) return res.status(404).json({error:'No existe'})
  const j = a.alumno.justificaciones.find(x=>x.id===req.params.jid)
  if(!j) return res.status(404).json({error:'Justificación no existe'})
  const aprobar = !!req.body?.aprobar
  j.estado = aprobar ? 'aprobada' : 'rechazada'
  if(aprobar){
    a.alumno.estado = 'abierta' // reabre la actividad para entrega
  }
  res.json(j)
})

const PORT = process.env.PORT || 3000
app.listen(PORT, ()=>console.log('Mock API escuchando en http://localhost:' + PORT))
