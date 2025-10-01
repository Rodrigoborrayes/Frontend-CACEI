
import React from 'react'
import PrimaryButton from '../../atoms/buttons/PrimaryButton.jsx'

const ESTILO_POR_ESTADO = {
  pendiente: 'badge warn',
  en_revision: 'badge warn',
  validada: 'badge ok',
  rechazada: 'badge err'
}

export default function ActivityCard({ actividad, onEnviar }) {
  return (
    <div className="card">
      <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:8}}>
        <h3 style={{margin:0}}>{actividad.nombre}</h3>
        <span className={ESTILO_POR_ESTADO[actividad.estado] || 'badge'}>{actividad.estado.replace('_',' ')}</span>
      </div>
      <div style={{color:'#93a4bf', fontSize:14, marginBottom:8}}>
        <strong>Unidad:</strong> {actividad.unidad} • <strong>Tema:</strong> {actividad.tema}
      </div>
      {actividad.descripcion && <p style={{marginTop:0}}>{actividad.descripcion}</p>}
      <ul style={{paddingLeft:16, marginTop:8, marginBottom:8, color:'#cbd6f0'}}>
        {actividad.semanaEntrega && <li>Semana de entrega: {actividad.semanaEntrega}</li>}
        {actividad.instrumento && <li>Instrumento de evaluación: {actividad.instrumento}</li>}
        <li>Ponderación: {actividad.ponderacion}%</li>
        {actividad.fechaVencimiento && <li>Vence: {new Date(actividad.fechaVencimiento).toLocaleDateString()}</li>}
      </ul>

      {actividad.estado === 'rechazada' && (
        <div className="badge err" style={{display:'inline-block', marginBottom:12}}>
          Tu actividad fue rechazada. Crea otra.
        </div>
      )}

      <div style={{display:'flex', gap:8}}>
        {actividad.estado === 'pendiente' && (
          <PrimaryButton onClick={() => onEnviar(actividad.id)}>Enviar al director</PrimaryButton>
        )}
      </div>
    </div>
  )
}
