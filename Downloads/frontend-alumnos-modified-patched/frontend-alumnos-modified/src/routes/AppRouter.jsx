import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import MaestroPage from '../pages/Maestro/MaestroPage.jsx'
import DirectorPage from '../pages/Director/DirectorPage.jsx'
import AlumnosPage from '../pages/Alumnos/AlumnosPage.jsx'

export default function AppRouter(){
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/maestro" replace />} />
      <Route path="/maestro" element={<MaestroPage />} />
      <Route path="/director" element={<DirectorPage />} />
      <Route path="/alumnos" element={<AlumnosPage />} />
      <Route path="*" element={<p>404</p>} />
    </Routes>
  )
}
