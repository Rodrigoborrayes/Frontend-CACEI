Se añadieron archivos para notificaciones de actividades:
- models/notification.model.js
- routes/activities.routes.js

Pasos recomendados:
1) Importar y montar la ruta en tu servidor Express, por ejemplo:
   const activitiesRoutes = require('./routes/activities.routes.js');
   app.use('/api/activities', activitiesRoutes);

2) Ajusta los require() en activities.routes.js si tus modelos tienen nombres/rutas diferentes.
3) Asegúrate de que tu modelo User tenga los campos de asignaciones o modifica findDirectorForAssignment.
4) Añadir endpoints para listar notificaciones, contar pendientes y marcar revisadas (no incluidos aquí).
