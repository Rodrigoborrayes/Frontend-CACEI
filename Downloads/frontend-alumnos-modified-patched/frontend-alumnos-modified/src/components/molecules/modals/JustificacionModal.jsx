import React, { useState } from 'react'
import PrimaryButton from '../../atoms/buttons/PrimaryButton.jsx'

export default function JustificacionModal({ onClose, onSubmit }){
  const [texto, setTexto] = useState('')

  return (
    <div className="modal-backdrop">
      <div className="modal">
        <h3>Justificación</h3>
        <textarea className="input" rows={5} placeholder="Explica por qué no pudiste entregar..." value={texto} onChange={e=>setTexto(e.target.value)} />
        <div className="row end">
          <PrimaryButton variant="ghost" onClick={onClose}>Cancelar</PrimaryButton>
          <PrimaryButton disabled={!texto.trim()} onClick={()=>onSubmit(texto.trim())}>Enviar</PrimaryButton>
        </div>
      </div>
    </div>
  )
}
