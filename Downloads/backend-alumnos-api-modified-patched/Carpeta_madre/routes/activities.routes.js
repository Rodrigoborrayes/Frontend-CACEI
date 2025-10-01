/**
 * activities.routes.js
 * Ruta añadida: POST /api/activities/create-and-send
 * Crea una actividad y notifica al director correspondiente.
 * --- Ajusta imports según tu proyecto ---
 */
const express = require('express');
const router = express.Router();

// Ajusta las rutas relativas a tu proyecto
const Activity = require('../models/activity.model'); // <- adapta si tu modelo tiene otro nombre/ruta
const Notification = require('../models/notification.model');
const User = require('../models/user.model'); // modelo de usuarios/directores

// Helper: buscar director por cuatrimestre/grupo/materia (ajusta a tu esquema)
async function findDirectorForAssignment(cuatrimestre, grupo, materia) {
  return await User.findOne({ role: 'director', 'asignaciones.cuatrimestre': cuatrimestre, 'asignaciones.grupo': grupo, 'asignaciones.materia': materia });
}

router.post('/create-and-send', async (req, res) => {
  try {
    const { title, descripcion, cuatrimestre, grupo, materia, maestroId } = req.body;
    const activity = new Activity({ title, descripcion, cuatrimestre, grupo, materia, maestro: maestroId, estado: 'creada' });
    await activity.save();

    const director = await findDirectorForAssignment(cuatrimestre, grupo, materia);
    if (!director) {
      return res.status(201).json({ activity, notice: 'Actividad creada, pero no se encontró director asignado.' });
    }

    const notification = new Notification({
      activityId: activity._id,
      directorId: director._id,
      estado: 'pendiente',
      mensaje: `Nueva actividad para revisar: ${title}`,
      meta: { cuatrimestre, grupo, materia, createdBy: maestroId }
    });
    await notification.save();

    return res.status(201).json({ activity, notification });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Error al crear actividad' });
  }
});

module.exports = router;
