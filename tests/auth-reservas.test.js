const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const session = require("express-session");
const MongoStore = require("connect-mongo");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const Usuario = require("../src/modelos/usuarios");
const usuarios = require("../src/services/usuario");
const crearControladorAuth = require("../src/controllers/auth");
const crearRouterAuth = require("../src/router/auth");
const crearControladorReservas = require("../src/controllers/reservas");
const crearControladorApi = require("../src/controllers/api-reservas");
const crearRouterReservas = require("../src/router/reservas");
const crearRouterApi = require("../src/router/api_reservas");
const configurarSesiones = require("../src/config/sesiones");

test("registro y autenticación validan, normalizan y nunca devuelven el hash", async (t) => {
  const crearOriginal = Usuario.create;
  const buscarOriginal = Usuario.findOne;
  let guardado;
  Usuario.create = async (datos) => {
    if (guardado) {
      const error = new Error("duplicado");
      error.code = 11000;
      throw error;
    }
    guardado = { ...datos, _id: "123" };
    return guardado;
  };
  Usuario.findOne = ({ email }) => ({
    select: async () => (guardado?.email === email ? guardado : null),
  });
  t.after(() => {
    Usuario.create = crearOriginal;
    Usuario.findOne = buscarOriginal;
  });

  const clave = " Una clave válida 14 ";
  const publico = { id: "123", email: "ejemplo@example.com" };
  assert.deepEqual(
    await usuarios.registrar(" Ejemplo@Example.com ", clave),
    publico,
  );
  assert.equal(await bcrypt.compare(clave, guardado.claveHash), true);
  assert.deepEqual(
    await usuarios.autenticar("EJEMPLO@example.com", clave),
    publico,
  );
  await assert.rejects(usuarios.registrar("ejemplo@example.com", clave), {
    status: 409,
  });
  await assert.rejects(
    usuarios.autenticar("ejemplo@example.com", "clave incorrecta"),
    { status: 401 },
  );
  await assert.rejects(usuarios.autenticar("otro@example.com", clave), {
    status: 401,
  });
  await assert.rejects(usuarios.registrar("x@example.com", "corta"), {
    status: 400,
  });
  await assert.rejects(usuarios.registrar("x@example.com", "á".repeat(37)), {
    status: 400,
  });
  await assert.rejects(usuarios.registrar("@", clave), { status: 400 });
});

class AlmacenPrueba extends session.Store {
  constructor() {
    super();
    this.datos = new Map();
  }
  get(id, callback) {
    callback(null, this.datos.get(id));
  }
  set(id, valor, callback) {
    this.datos.set(id, JSON.parse(JSON.stringify(valor)));
    callback?.();
  }
  destroy(id, callback) {
    this.datos.delete(id);
    callback?.();
  }
}

test("configuración de sesión reutiliza el cliente y establece la cookie requerida", async (t) => {
  const crearOriginal = MongoStore.create;
  const clienteOriginal = mongoose.connection.getClient;
  const secretoOriginal = process.env.SESSION_SECRET;
  const entornoOriginal = process.env.NODE_ENV;
  const cliente = {};
  const almacen = new AlmacenPrueba();
  let opciones;
  MongoStore.create = (configuracion) => {
    opciones = configuracion;
    return almacen;
  };
  mongoose.connection.getClient = () => cliente;
  process.env.SESSION_SECRET = "secreto-ficticio-para-pruebas-de-sesion";
  process.env.NODE_ENV = "development";
  t.after(() => {
    MongoStore.create = crearOriginal;
    mongoose.connection.getClient = clienteOriginal;
    if (secretoOriginal === undefined) delete process.env.SESSION_SECRET;
    else process.env.SESSION_SECRET = secretoOriginal;
    if (entornoOriginal === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = entornoOriginal;
  });

  const app = express();
  app.use(configurarSesiones());
  app.get("/", (req, res) => {
    req.session.usuario = { id: "123", email: "ejemplo@example.com" };
    res.sendStatus(200);
  });
  assert.deepEqual(opciones, {
    client: cliente,
    dbName: "reservas_salas_u14",
    collectionName: "sesiones",
  });
  const servidor = await new Promise((resolve) => {
    const instancia = app.listen(0, "127.0.0.1", () => resolve(instancia));
  });
  t.after(() => new Promise((resolve) => servidor.close(resolve)));
  const respuesta = await fetch(`http://127.0.0.1:${servidor.address().port}/`);
  const cookie = respuesta.headers.get("set-cookie");
  assert.match(cookie, /^reservas\.sid=/);
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Lax/);
  assert.doesNotMatch(cookie, /Secure/);
  const vencimiento = new Date(/Expires=([^;]+)/.exec(cookie)[1]).getTime();
  assert.ok(vencimiento - Date.now() > 59 * 60 * 1000);
  assert.ok(vencimiento - Date.now() <= 60 * 60 * 1000);
});

test("rutas públicas, escrituras protegidas y ciclo de sesión", async (t) => {
  const almacen = new AlmacenPrueba();
  const cuenta = { id: "123", email: "ejemplo@example.com" };
  const servicioUsuarios = {
    registrar: async () => cuenta,
    autenticar: async () => cuenta,
  };
  let escrituras = 0;
  const servicio = {
    buscar: async ({ pagina, limite }) => ({
      datos: [],
      total: 0,
      paginas: 0,
      pagina,
      limite,
    }),
    listar: async () => ({ datos: [] }),
    buscarPorId: async () => null,
    crear: async () => {
      escrituras++;
    },
    actualizarCompleta: async () => {
      escrituras++;
    },
    actualizarParcial: async () => {
      escrituras++;
    },
    eliminar: async () => {
      escrituras++;
    },
  };
  const app = express();
  app.use(express.urlencoded({ extended: true }));
  app.use(
    session({
      name: "reservas.sid",
      secret: "secreto-ficticio-para-pruebas-de-sesion",
      store: almacen,
      resave: false,
      saveUninitialized: false,
      cookie: { httpOnly: true, sameSite: "lax", maxAge: 3600000 },
    }),
  );
  app.use((req, res, next) => {
    res.locals.usuarioActual = req.session.usuario || null;
    res.locals.solicitudId = "prueba";
    next();
  });
  app.set("views", require("node:path").join(__dirname, "../views"));
  app.set("view engine", "ejs");
  app.set("layout", "./layouts/main");
  app.use(require("express-ejs-layouts"));
  const auth = crearRouterAuth(crearControladorAuth(servicioUsuarios));
  app.use("/auth", auth.routerWeb);
  app.use("/api/auth", auth.routerApi);
  app.use("/reservas", crearRouterReservas(crearControladorReservas(servicio)));
  app.use("/api/reservas", crearRouterApi(crearControladorApi(servicio)));
  const servidor = await new Promise((resolve) => {
    const instancia = app.listen(0, "127.0.0.1", () => resolve(instancia));
  });
  t.after(() => new Promise((resolve) => servidor.close(resolve)));
  const base = `http://127.0.0.1:${servidor.address().port}`;
  const pedir = (ruta, opciones = {}) =>
    fetch(base + ruta, { redirect: "manual", ...opciones });
  const id = "000000000000000000000001";

  assert.equal((await pedir("/reservas")).status, 200);
  assert.equal((await pedir("/api/reservas/consulta?q=ana")).status, 200);
  assert.equal((await pedir(`/api/reservas/${id}`)).status, 404);
  for (const [metodo, ruta] of [
    ["POST", ""],
    ["PUT", `/${id}`],
    ["PATCH", `/${id}`],
    ["DELETE", `/${id}`],
  ]) {
    const respuesta = await pedir(`/api/reservas${ruta}`, {
      method: metodo,
      headers: { "content-type": "application/json" },
      ...(metodo === "DELETE" ? {} : { body: "{" }),
    });
    assert.equal(respuesta.status, 401);
  }
  for (const [metodo, ruta] of [
    ["GET", "/nueva"],
    ["GET", `/${id}/editar`],
    ["GET", `/${id}/estado`],
    ["GET", `/${id}/eliminar`],
    ["POST", ""],
    ["POST", `/${id}/editar`],
    ["POST", `/${id}/estado`],
    ["POST", `/${id}/eliminar`],
  ]) {
    const respuesta = await pedir(`/reservas${ruta}`, { method: metodo });
    assert.equal(respuesta.status, 303);
    assert.equal(respuesta.headers.get("location"), "/auth/login");
  }
  assert.equal(escrituras, 0);

  const json = { "content-type": "application/json" };
  const registro = await pedir("/api/auth/registro", {
    method: "POST",
    headers: json,
    body: JSON.stringify({ email: cuenta.email, clave: "clave-ficticia-14" }),
  });
  assert.equal(registro.status, 201);
  assert.equal((await pedir("/api/auth/sesion")).status, 401);
  const registroWeb = await pedir("/auth/registro", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      email: cuenta.email,
      clave: "clave-ficticia-14",
    }),
  });
  assert.equal(registroWeb.status, 201);
  assert.match(await registroWeb.text(), /Cuenta creada correctamente/);
  assert.equal(registroWeb.headers.get("set-cookie"), null);
  const login = await pedir("/api/auth/login", {
    method: "POST",
    headers: json,
    body: JSON.stringify({ email: cuenta.email, clave: "clave-ficticia-14" }),
  });
  assert.equal(login.status, 200);
  assert.deepEqual(await login.json(), cuenta);
  const cookie = login.headers.get("set-cookie");
  assert.match(cookie, /^reservas\.sid=/);
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Lax/);
  const headers = { cookie: cookie.split(";")[0] };
  assert.deepEqual(
    await (await pedir("/api/auth/sesion", { headers })).json(),
    cuenta,
  );
  const nuevoLogin = await pedir("/auth/login", {
    method: "POST",
    headers: {
      ...headers,
      "content-type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      email: cuenta.email,
      clave: "clave-ficticia-14",
    }),
  });
  assert.equal(nuevoLogin.status, 303);
  assert.equal(nuevoLogin.headers.get("location"), "/reservas");
  const nuevaCookie = nuevoLogin.headers.get("set-cookie").split(";")[0];
  assert.notEqual(nuevaCookie, headers.cookie);
  assert.equal((await pedir("/api/auth/sesion", { headers })).status, 401);
  headers.cookie = nuevaCookie;
  assert.deepEqual(
    await (await pedir("/api/auth/sesion", { headers })).json(),
    cuenta,
  );
  assert.equal((await pedir("/auth/registro")).status, 200);
  assert.equal((await pedir("/auth/login")).status, 200);
  assert.equal((await pedir("/reservas/nueva", { headers })).status, 200);
  assert.equal(
    (
      await pedir(`/api/reservas/${id}`, {
        method: "PATCH",
        headers: { ...headers, ...json },
        body: JSON.stringify({ personas: 7 }),
      })
    ).status,
    400,
  );
  assert.equal(
    (await pedir(`/api/reservas/${id}`, { method: "DELETE", headers })).status,
    404,
  );
  const salida = await pedir("/api/auth/salir", { method: "POST", headers });
  assert.equal(salida.status, 204);
  assert.equal(await salida.text(), "");
  assert.equal((await pedir("/api/auth/sesion", { headers })).status, 401);
});
