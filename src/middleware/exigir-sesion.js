function exigirSesionApi(req, res, next) {
  if (!req.session?.usuario) {
    return res.status(401).json({
      error: "Debes iniciar sesión",
    });
  }

  return next();
}

function exigirSesionWeb(req, res, next) {
  if (!req.session?.usuario) {
    return res.redirect(303, "/auth/login");
  }

  return next();
}

module.exports = {
  exigirSesionApi,
  exigirSesionWeb,
};
