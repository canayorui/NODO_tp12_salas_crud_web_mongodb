function operacionSesion(req, operacion) {
  return new Promise((resolve, reject) => {
    req.session[operacion]((error) => (error ? reject(error) : resolve()));
  });
}

function limpiarCookie(res) {
  res.clearCookie("reservas.sid", {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
}

function crearControladorAuth(servicioUsuarios) {
  async function ingresar(req) {
    const usuario = await servicioUsuarios.autenticar(
      req.body?.email,
      req.body?.clave,
    );
    await operacionSesion(req, "regenerate");
    req.session.usuario = usuario;
    await operacionSesion(req, "save");
    return usuario;
  }

  function cuerpoApiValido(req) {
    const body = req.body;
    return (
      req.is("application/json") &&
      body &&
      typeof body === "object" &&
      !Array.isArray(body) &&
      Object.keys(body).length === 2 &&
      Object.hasOwn(body, "email") &&
      Object.hasOwn(body, "clave")
    );
  }

  return {
    mostrarRegistro(req, res) {
      return res.render("auth/registro", {
        titulo: "Registrar usuario",
        error: null,
        email: "",
      });
    },

    async registrarWeb(req, res, next) {
      try {
        await servicioUsuarios.registrar(req.body?.email, req.body?.clave);
        return res.status(201).render("auth/registro-exitoso", {
          titulo: "Registro realizado",
          mensaje: "Cuenta creada correctamente. Ya puedes iniciar sesión.",
        });
      } catch (error) {
        if (error.status === 400 || error.status === 409) {
          return res.status(error.status).render("auth/registro", {
            titulo: "Registrar usuario",
            error: error.message,
            email: typeof req.body?.email === "string" ? req.body.email : "",
          });
        }
        return next(error);
      }
    },

    async registrarApi(req, res, next) {
      try {
        if (!cuerpoApiValido(req)) {
          return res.status(400).json({ error: "Datos de registro inválidos" });
        }
        const usuario = await servicioUsuarios.registrar(
          req.body.email,
          req.body.clave,
        );
        return res.status(201).json(usuario);
      } catch (error) {
        if (error.status === 400 || error.status === 409) {
          return res.status(error.status).json({ error: error.message });
        }
        return next(error);
      }
    },

    mostrarLogin(req, res) {
      return res.render("auth/login", {
        titulo: "Iniciar sesión",
        error: null,
        email: "",
      });
    },

    async loginWeb(req, res, next) {
      try {
        await ingresar(req);
        return res.redirect(303, "/reservas");
      } catch (error) {
        if (error.status === 400 || error.status === 401) {
          return res.status(error.status).render("auth/login", {
            titulo: "Iniciar sesión",
            error: error.message,
            email: typeof req.body?.email === "string" ? req.body.email : "",
          });
        }
        return next(error);
      }
    },

    async loginApi(req, res, next) {
      try {
        if (!cuerpoApiValido(req)) {
          return res.status(400).json({ error: "Datos de login inválidos" });
        }
        return res.status(200).json(await ingresar(req));
      } catch (error) {
        if (error.status === 400 || error.status === 401) {
          return res.status(error.status).json({ error: error.message });
        }
        return next(error);
      }
    },

    consultarSesion(req, res) {
      if (!req.session.usuario) {
        return res.status(401).json({ error: "Debes iniciar sesión" });
      }
      return res.status(200).json(req.session.usuario);
    },

    async logoutWeb(req, res, next) {
      try {
        await operacionSesion(req, "destroy");
        limpiarCookie(res);
        return res.redirect(303, "/auth/login");
      } catch (error) {
        return next(error);
      }
    },

    async logoutApi(req, res, next) {
      try {
        await operacionSesion(req, "destroy");
        limpiarCookie(res);
        return res.status(204).end();
      } catch (error) {
        return next(error);
      }
    },
  };
}

module.exports = crearControladorAuth;
