const mongoose = require("mongoose");
const usuarioSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
      match: /@/,
    },
    claveHash: {
      type: String,
      required: true,
      select: false,
    },
  },
  {
    collection: "usuarios",
  },
);

module.exports = mongoose.model("usuario", usuarioSchema);
