import { jsPDF } from "jspdf";

export function exportReporteMateria(materia, actividades) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });

  let y = 20;

  // ENCABEZADO
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(materia.nombre, 105, y, { align: "center" });
  y += 10;
  doc.setFontSize(12);
  doc.setFont("helvetica", "normal");
  doc.text(`Docente: ${materia.maestro ?? "—"}`, 105, y, { align: "center" });
  y += 15;

  // COMPETENCIA
  doc.setFont("helvetica", "bold");
  doc.text("Competencia de la Asignatura:", 14, y);
  y += 6;
  doc.setFont("helvetica", "normal");
  const competencia = doc.splitTextToSize(
    materia.competencia ??
      "Diseñar software mediante el diagnóstico de los requerimientos, ...",
    180
  );
  doc.text(competencia, 14, y);
  y += competencia.length * 6 + 8;

  // OBJETIVO
  doc.setFont("helvetica", "bold");
  doc.text("Objetivo de Aprendizaje:", 14, y);
  y += 6;
  doc.setFont("helvetica", "normal");
  const objetivo = doc.splitTextToSize(
    materia.objetivo ??
      "El alumno implementará software de calidad a través de modelos de calidad, ...",
    180
  );
  doc.text(objetivo, 14, y);
  y += objetivo.length * 6 + 10;

  // ACTIVIDADES
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text("Actividades:", 14, y);
  y += 10;

  doc.setFontSize(11);
  actividades.forEach((a, i) => {
    if (y > 260) {
      doc.addPage();
      y = 20;
    }

    doc.setFont("helvetica", "bold");
    doc.text(`${i + 1}. ${a.nombre ?? "Actividad"}`, 14, y);
    y += 6;

    doc.setFont("helvetica", "normal");
    const detalles = [
      `Unidad: ${a.unidad ?? "—"}`,
      `Tema: ${a.tema ?? "—"}`,
      `Semana de entrega: ${a.semanaEntrega ?? "—"}`,
      `Clave: ${a.clave ?? `ACT.${i + 1}`}`,
      `Descripción: ${a.descripcion ?? "—"}`,
      `Instrumento de evaluación: ${a.instrumento ?? "—"}`,
      `Ponderación: ${a.ponderacion ?? "—"} %`,
      `Fecha de vencimiento: ${a.fechaVencimiento ?? "—"}`
    ];

    detalles.forEach((line) => {
      const wrapped = doc.splitTextToSize(line, 180);
      doc.text(wrapped, 20, y);
      y += wrapped.length * 6;
    });

    y += 6; // espacio entre actividades
  });

  const fecha = new Date().toISOString().slice(0, 10);
  const safeName = materia.nombre.replace(/\s+/g, "_").replace(/[^\w\-]/g, "");
  doc.save(`Reporte_${safeName}_${fecha}.pdf`);
}
