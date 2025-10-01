import React from 'react'
export default function FileInput({ label='Archivo', accept, onChange, ...props }){
  return (
    <div>
      {label && <label className="label">{label}</label>}
      <input type="file" accept={accept} className="input" onChange={e=>onChange?.(e.target.files?.[0]||null)} {...props} />
    </div>
  )
}
