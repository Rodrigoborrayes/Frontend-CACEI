import React, { useState } from 'react'
import PrimaryButton from '../../atoms/buttons/PrimaryButton.jsx'
import FileInput from '../../atoms/inputs/FileInput.jsx'

const ESTILO = {
  abierta: 'badge ok',
  cerrada: 'badge err',
  entregada: 'badge ok',
  pendiente: 'badge warn',
}

export default function StudentActivityCard({ actividad, onUpload, onJustificar }){
  const [file, setFile] = useState(null)
  const entregada = !!actividad.entrega
  const puedeEntregar = actividad.estadoAlumno === 'abierta' && !entregada
  const puedeJustificar = !puedeEntregar && !entregada // cerrada u otro estado sin entrega

  const handleUpload = async () => {
    if (!file) return
    await onUpload(actividad.id, file)
    setFile(null) // limpia el input tras subir
  }

  return (
    <div className="card">
      <div className="card-head">
        <h3>{actividad.titulo}</h3>
        <span className={ESTILO[actividad.estadoAlumno] || 'badge'}>{actividad.estadoAlumno}</span>
      </div>
      <p>{actividad.descripcion}</p>
      <ul className="meta">
        {actividad.materia && <li>Materia: {actividad.materia}</li>}
        {actividad.fechaVencimiento && <li>Vence: {new Date(actividad.fechaVencimiento).toLocaleString()}</li>}
        {actividad.ponderacion!=null && <li>Ponderación: {actividad.ponderacion}%</li>}
      </ul>

      {entregada && (
        <div className="pill">Entregado: {new Date(actividad.entrega.fecha).toLocaleString()} — {actividad.entrega.nombre}</div>
      )}

      {puedeEntregar && (
        <div className="row">
          <FileInput accept="application/pdf" label="Sube tu PDF" onChange={setFile} />
          <PrimaryButton disabled={!file} onClick={handleUpload}>Enviar PDF</PrimaryButton>
        </div>
      )}

      {puedeJustificar && (
        <div className="row">
          <PrimaryButton variant="ghost" onClick={onJustificar}>Enviar justificación</PrimaryButton>
        </div>
      )}
    </div>
  )
}
