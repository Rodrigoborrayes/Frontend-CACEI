
import React from 'react'
import AppRouter from './routes/AppRouter.jsx'

export default function App() {
  return (
    <div className="container">
      <header className="header">
        <h1>Registro de Actividades</h1>
        <nav className="nav">
          <a href="/maestro">Maestro</a>
          <a href="/director">Director</a>
          <a href="/alumnos">Alumnos</a>
        </nav>
      </header>
      <AppRouter />
    </div>
  )
}
