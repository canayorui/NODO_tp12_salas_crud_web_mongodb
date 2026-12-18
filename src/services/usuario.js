const bcrypt = require("bcryptjs");
const { Buffer } = require("node:buffer");
const Usuario = require("../modelos/usuarios");

function crearError(mensaje, estado) {
  const error = new Error(mensaje);
  error.status = estado;
  return error;
}

function validarCredenciales(email, clave) {
  if (
    typeof email !== "string" ||
    !/^[^\s@]+@[^\s@]+$/.test(email.trim()) ||
    typeof clave !== "string" ||
    Array.from(clave).length < 12 ||
    Buffer.byteLength(clave, "utf-8") > 72
  ) {
    throw crearError("Credenciales inválidas", 400);
  }

  return email.trim().toLowerCase();
}

function usuarioPublico(usuario) {
  return {
    id: usuario._id.toString(),
    email: usuario.email,
  };
}

async function registrar(email, clave) {
  const emailNormalizado = validarCredenciales(email, clave);
  const claveHash = await bcrypt.hash(clave, 10);

  try {
    const usuario = await Usuario.create({
      email: emailNormalizado,
      claveHash,
    });
    return usuarioPublico(usuario);
  } catch (error) {
    if (error.code === 11000) {
      throw crearError("El email ya está registrado", 409);
    }
    throw error;
  }
}

async function autenticar(email, clave) {
  const emailNormalizado = validarCredenciales(email, clave);
  const usuario = await Usuario.findOne({ email: emailNormalizado }).select(
    "+claveHash",
  );
  if (!usuario) {
    throw crearError("Credenciales incorrectas", 401);
  }

  const coincide = await bcrypt.compare(clave, usuario.claveHash);
  if (!coincide) {
    throw crearError("Credenciales incorrectas", 401);
  }
  return usuarioPublico(usuario);
}

module.exports = {
  registrar,
  autenticar,
};
