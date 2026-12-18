const express = require("express");
const { exigirSesionApi } = require("../middleware/exigir-sesion");

function manejarErrorAsincrono(controlador) {
  return (req, res, next) => {
    Promise.resolve(controlador(req, res, next)).catch(next);
  };
}

function crearRouterApiReservas(controlador) {
  const router = express.Router();
  const json = express.json();

  router.get("/consulta", manejarErrorAsincrono(controlador.consultar));
  router.get("/", manejarErrorAsincrono(controlador.listar));
  router.get("/:id", manejarErrorAsincrono(controlador.detalle));
  router.post(
    "/",
    exigirSesionApi,
    json,
    manejarErrorAsincrono(controlador.crear),
  );
  router.put(
    "/:id",
    exigirSesionApi,
    json,
    manejarErrorAsincrono(controlador.actualizarCompleta),
  );
  router.patch(
    "/:id",
    exigirSesionApi,
    json,
    manejarErrorAsincrono(controlador.actualizarParcial),
  );
  router.delete(
    "/:id",
    exigirSesionApi,
    manejarErrorAsincrono(controlador.eliminar),
  );

  return router;
}

module.exports = crearRouterApiReservas;
