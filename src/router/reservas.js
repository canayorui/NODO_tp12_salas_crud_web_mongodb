const express = require("express");
const {
  prepararAreaReservas,
  validarReserva,
} = require("../middleware/reservas");
const { exigirSesionWeb } = require("../middleware/exigir-sesion");

function crearRouterReservas(controlador) {
  const router = express.Router();
  router.use(prepararAreaReservas);

  router.get("/", controlador.listado);
  router.get("/nueva", exigirSesionWeb, controlador.formulario);
  router.get("/:id/editar", exigirSesionWeb, controlador.editar);
  router.post("/:id/editar", exigirSesionWeb, controlador.guardarEdicion);
  router.get("/:id/estado", exigirSesionWeb, controlador.cambiarEstado);
  router.post("/:id/estado", exigirSesionWeb, controlador.guardarEstado);
  router.get(
    "/:id/eliminar",
    exigirSesionWeb,
    controlador.confirmarEliminacion,
  );
  router.post("/:id/eliminar", exigirSesionWeb, controlador.eliminar);
  router.get("/:id", controlador.detalle);
  router.post("/", exigirSesionWeb, validarReserva, controlador.crear);

  return router;
}

module.exports = crearRouterReservas;
