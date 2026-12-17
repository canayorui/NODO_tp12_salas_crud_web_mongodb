const express = require("express");

function manejarErrorAsincrono(controlador) {
  return (req, res, next) => {
    Promise.resolve(controlador(req, res, next)).catch(next);
  };
}

function crearRouterApiReservas(controlador) {
  const router = express.Router();

  router.get("/consulta", manejarErrorAsincrono(controlador.consultar));
  router.get("/", manejarErrorAsincrono(controlador.listar));
  router.get("/:id", manejarErrorAsincrono(controlador.detalle));
  router.post("/", manejarErrorAsincrono(controlador.crear));
  router.put("/:id", manejarErrorAsincrono(controlador.actualizarCompleta));
  router.patch("/:id", manejarErrorAsincrono(controlador.actualizarParcial));
  router.delete("/:id", manejarErrorAsincrono(controlador.eliminar));
  return router;
}

module.exports = crearRouterApiReservas;
