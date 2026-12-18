const session = require("express-session");
const MongoStore = require("connect-mongo");
const mongoose = require("mongoose");

function configurarSesiones() {
  const secreto = process.env.SESSION_SECRET;

  if (!secreto || secreto.length < 32) {
    const error = new Error("SESSION_SECRET debe tener al menos 32 caracteres");
    error.code = "SESSION_SECRET_INVALID";
    throw error;
  }

  const almacen = MongoStore.create({
    client: mongoose.connection.getClient(),
    dbName: "reservas_salas_u14",
    collectionName: "sesiones",
  });

  return session({
    name: "reservas.sid",
    secret: secreto,
    store: almacen,
    resave: false,
    saveUninitialized: false,

    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 1000,
    },
  });
}

module.exports = configurarSesiones;
