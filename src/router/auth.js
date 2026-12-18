const express = require("express");

function crearRouterAuth(controlador) {
  const routerWeb = express.Router();
  const routerApi = express.Router();
  routerApi.use(express.json());

  routerWeb.get("/registro", controlador.mostrarRegistro);
  routerWeb.post("/registro", controlador.registrarWeb);

  routerApi.post("/registro", controlador.registrarApi);

  routerWeb.get("/login", controlador.mostrarLogin);
  routerWeb.post("/login", controlador.loginWeb);

  routerApi.post("/login", controlador.loginApi);

  routerWeb.post("/salir", controlador.logoutWeb);

  routerApi.post("/salir", controlador.logoutApi);

  routerApi.get("/sesion", controlador.consultarSesion);

  return {
    routerWeb,
    routerApi,
  };
}

module.exports = crearRouterAuth;
