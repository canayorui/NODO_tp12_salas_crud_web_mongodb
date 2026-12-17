const { leerCriterios } = require("../services/criterios-reservas");
const { URLSearchParams } = require("node:url");
function idValido(id) {
  return /^[a-f\d]{24}$/i.test(id);
}

function crearControladorReservas(servicio) {
  return {
    async listado(req, res, next) {
      try {
        const criterios = leerCriterios(req.query);
        const resultado = await servicio.buscar(criterios);

        function crearUrl(pagina) {
          const parametros = new URLSearchParams();
          if (criterios.q) parametros.set("q", criterios.q);
          if (criterios.sala) parametros.set("sala", criterios.sala);
          parametros.set("orden", criterios.orden);
          parametros.set("limite", String(criterios.limite));
          if (pagina > 1) parametros.set("pagina", String(pagina));
          const consulta = parametros.toString();
          return consulta ? `/reservas?${consulta}` : "/reservas";
        }

        return res.render("reservas/lista", {
          titulo: "Listado de reservas",
          reservas: resultado.datos,
          criterios,
          total: resultado.total,
          paginas: resultado.paginas,
          paginaActual: resultado.pagina,
          urlPrimera: crearUrl(1),
          urlAnterior: crearUrl(resultado.pagina - 1),
          urlSiguiente: crearUrl(resultado.pagina + 1),
        });
      } catch (error) {
        if (error.status === 400) {
          return res.status(400).render("no_encontrados", {
            titulo: "Consulta inválida",
            error: error.message,
          });
        }
        return next(error);
      }
    },

    formulario(req, res) {
      return res.render("reservas/nueva", {
        titulo: "Nueva reserva",
        error: null,
        valores: {},
      });
    },

    async detalle(req, res, next) {
      try {
        if (!idValido(req.params.id)) {
          return res.status(400).render("no_encontrados", {
            titulo: "ID inválido",
          });
        }
        const reserva = await servicio.buscarPorId(req.params.id);
        if (!reserva) {
          return res
            .status(404)
            .render("no_encontrados", { titulo: "No encontrado" });
        }
        return res.render("reservas/detalle", {
          titulo: "Detalle",
          reserva,
        });
      } catch (error) {
        return next(error);
      }
    },

    async crear(req, res, next) {
      try {
        const reserva = await servicio.crear(req.reservaValidada);
        return res.render("reservas/editar", {
          titulo: "Editar reserva",
          reserva,
          error: null,
        });
      } catch (error) {
        return next(error);
      }
    },

    async editar(req, res, next) {
      try {
        if (!idValido(req.params.id)) {
          return res.status(400).render("no_encontrados", {
            titulo: "ID inválido",
          });
        }
        const reserva = await servicio.buscarPorId(req.params.id);
        if (!reserva) {
          return res
            .status(404)
            .render("no_encontrados", { titulo: "No encontrado" });
        }
        return res.render("reservas/editar", {
          titulo: "Editar",
          reserva,
          error: null,
        });
      } catch (error) {
        return next(error);
      }
    },

    async guardarEdicion(req, res, next) {
      try {
        if (!idValido(req.params.id)) {
          return res.status(400).render("no_encontrados", {
            titulo: "ID inválido",
          });
        }
        const datos = {
          estudiante: req.body.estudiante,
          email: req.body.email,
          sala: req.body.sala,
          fecha: req.body.fecha,
          turno: req.body.turno,
          personas: req.body.personas,
          estado: req.body.estado,
        };
        const reserva = await servicio.actualizarCompleta(req.params.id, datos);
        if (!reserva) {
          return res.status(404).render("no_encontrados", {
            titulo: "No encontrado",
          });
        }
        return res.redirect(303, "/reservas");
      } catch (error) {
        if (error.name === "ValidationError" || error.name === "CastError") {
          return res.status(400).render("reservas/editar", {
            titulo: "Editar",
            reserva: {
              _id: req.params.id,
              estudiante: req.body.estudiante,
              email: req.body.email,
              sala: req.body.sala,
              fecha: req.body.fecha,
              turno: req.body.turno,
              personas: req.body.personas,
              estado: req.body.estado,
            },
            error: "Datos inválidos",
          });
        }
        return next(error);
      }
    },

    async cambiarEstado(req, res, next) {
      try {
        if (!idValido(req.params.id)) {
          return res.status(400).render("no_encontrados", {
            titulo: "ID inválido",
          });
        }
        const reserva = await servicio.buscarPorId(req.params.id);
        if (!reserva) {
          return res
            .status(404)
            .render("no_encontrados", { titulo: "No encontrado" });
        }
        return res.render("reservas/estados", {
          titulo: "Cambiar estado",
          reserva,
          error: null,
        });
      } catch (error) {
        return next(error);
      }
    },

    async guardarEstado(req, res, next) {
      try {
        if (!idValido(req.params.id)) {
          return res.status(400).render("no_encontrados", {
            titulo: "ID inválido",
          });
        }
        const reservaExistente = await servicio.buscarPorId(req.params.id);
        if (!reservaExistente) {
          return res
            .status(404)
            .render("no_encontrados", { titulo: "No encontrado" });
        }

        const body =
          req.body && typeof req.body === "object" && !Array.isArray(req.body)
            ? req.body
            : {};
        const claves = Object.keys(body);
        const estado = body.estado;
        const estadoValido =
          typeof estado === "string" &&
          (estado === "pendiente" || estado === "confirmada");

        if (
          claves.length !== 1 ||
          !claves.includes("estado") ||
          Array.isArray(estado) ||
          !estadoValido
        ) {
          res.locals.reservaEstado = {
            id: req.params.id,
            estado: estadoValido ? estado : reservaExistente.estado,
          };
          return res.status(400).render("reservas/estados", {
            titulo: "Cambiar estado",
            reserva: {
              _id: req.params.id,
              estudiante: reservaExistente.estudiante,
              estado: estadoValido ? estado : reservaExistente.estado,
            },
            error:
              claves.length !== 1 || !claves.includes("estado")
                ? "La solicitud debe contener solamente el campo estado"
                : "El estado debe ser pendiente o confirmada",
          });
        }

        const reserva = await servicio.actualizarParcial(req.params.id, {
          estado,
        });
        if (!reserva) {
          return res
            .status(404)
            .render("no_encontrados", { titulo: "No encontrado" });
        }
        return res.redirect(303, "/reservas");
      } catch (error) {
        if (error.name === "ValidationError") {
          res.locals.reservaEstado = {
            id: req.params.id,
            estado: req.body && req.body.estado,
          };
          return res.status(400).render("reservas/estados", {
            titulo: "Cambiar estado",
            reserva: {
              _id: req.params.id,
              estado: req.body && req.body.estado,
            },
            error: "El estado no cumple las reglas de validación",
          });
        }
        return next(error);
      }
    },

    async confirmarEliminacion(req, res, next) {
      try {
        if (!idValido(req.params.id)) {
          return res.status(400).render("no_encontrados", {
            titulo: "ID inválido",
          });
        }
        const reserva = await servicio.buscarPorId(req.params.id);
        if (!reserva) {
          return res
            .status(404)
            .render("no_encontrados", { titulo: "No encontrado" });
        }
        return res.render("reservas/eliminar", {
          titulo: "Eliminar reserva",
          reserva,
          error: null,
        });
      } catch (error) {
        return next(error);
      }
    },

    async eliminar(req, res, next) {
      try {
        if (!idValido(req.params.id)) {
          return res.status(400).render("no_encontrados", {
            titulo: "ID inválido",
          });
        }

        const reservaExistente = await servicio.buscarPorId(req.params.id);
        if (!reservaExistente) {
          return res
            .status(404)
            .render("no_encontrados", { titulo: "No encontrado" });
        }

        const body =
          req.body && typeof req.body === "object" && !Array.isArray(req.body)
            ? req.body
            : {};
        const claves = Object.keys(body);
        if (
          claves.length !== 1 ||
          !claves.includes("confirmar") ||
          body.confirmar !== "si" ||
          Array.isArray(body.confirmar)
        ) {
          return res.status(400).render("reservas/eliminar", {
            titulo: "Eliminar reserva",
            reserva: reservaExistente,
            error: "Confirmación inválida",
          });
        }

        const reserva = await servicio.eliminar(req.params.id);
        if (!reserva) {
          return res
            .status(404)
            .render("no_encontrados", { titulo: "No encontrado" });
        }
        return res.redirect(303, "/reservas");
      } catch (error) {
        return next(error);
      }
    },
  };
}

module.exports = crearControladorReservas;
