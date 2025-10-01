/**
 * notification.model.js
 * Modelo de notificación (ejemplo). Adáptalo si usas otro ORM/BD.
 */
const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const NotificationSchema = new Schema({
  activityId: { type: Schema.Types.ObjectId, required: true, ref: 'Activity' },
  directorId: { type: Schema.Types.ObjectId, required: true, ref: 'User' },
  estado: { type: String, enum: ['pendiente','en_revision','revisada'], default: 'pendiente' },
  mensaje: { type: String },
  createdAt: { type: Date, default: Date.now },
  meta: { type: Schema.Types.Mixed }
});

module.exports = mongoose.model('Notification', NotificationSchema);
