const camposPermitidos = ["q", "sala", "orden", "pagina", "limite"];
const ordenesPermitidos = ["estudiante", "personas-asc", "personas-desc"];

function errorCriterio(mensaje) {
  const error = new Error(mensaje);
  error.status = 400;
  return error;
}

function leerCriterios(query) {
  if (!query || typeof query !== "object" || Array.isArray(query)) {
    throw errorCriterio("Consulta inválida");
  }

  for (const clave of Object.keys(query)) {
    if (!camposPermitidos.includes(clave)) {
      throw errorCriterio(`Parámetro desconocido: ${clave}`);
    }
    if (typeof query[clave] !== "string" || Array.isArray(query[clave])) {
      throw errorCriterio(
        `El parámetro ${clave} debe aparecer una sola vez como texto`,
      );
    }
  }

  const q = (query.q ?? "").trim();
  const sala = (query.sala ?? "").trim();
  const orden = (query.orden ?? "estudiante").trim();
  const paginaTexto = query.pagina ?? "1";
  const limiteTexto = query.limite ?? "2";

  if (q.length > 60) {
    throw errorCriterio("La búsqueda admite hasta 60 caracteres");
  }
  if (sala.length > 80) {
    throw errorCriterio("La sala admite hasta 80 caracteres");
  }
  if (!ordenesPermitidos.includes(orden)) {
    throw errorCriterio("Orden inválido");
  }
  if (!/^\d+$/.test(paginaTexto)) {
    throw errorCriterio("Página inválida");
  }
  if (!/^\d+$/.test(limiteTexto)) {
    throw errorCriterio("Límite inválido");
  }

  const pagina = Number(paginaTexto);
  const limite = Number(limiteTexto);

  if (!Number.isInteger(pagina) || pagina < 1 || pagina > 1000) {
    throw errorCriterio("La página debe estar entre 1 y 1000");
  }
  if (!Number.isInteger(limite) || limite < 1 || limite > 20) {
    throw errorCriterio("El límite debe estar entre 1 y 20");
  }

  return { q, sala, orden, pagina, limite };
}

module.exports = { leerCriterios };
