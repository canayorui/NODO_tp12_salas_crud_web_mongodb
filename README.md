# TP 12 - Cambio parcial y eliminación de reservas

Aplicación web y API REST para administrar reservas de salas con Node.js,
Express, MongoDB Atlas y Mongoose.

## Alumna

Sheyla Canayo

## Configuración

El proyecto utiliza la base `reservas_salas_u12` y la colección `reservas`.
Copiar `.env.example` como `.env` y configurar una URI privada de MongoDB Atlas.
No publicar `.env`, credenciales ni `node_modules`.

```env
PORT=3000
NODE_ENV=development
MONGODB_URI=mongodb+srv://USUARIO:CLAVE@HOST/reservas_salas_u12?retryWrites=true&w=majority
```

## Instalación y ejecución

```bash
npm ci
npm run check
node --env-file=.env scripts/comprobar-conexion.js
node --env-file=.env src/index.js
```

La aplicación queda en `http://localhost:3000`.

## Campos

- `estudiante`: texto obligatorio.
- `email`: texto obligatorio que contiene `@`.
- `sala`: Sala Norte, Sala Sur o Sala Multimedia.
- `fecha`: texto obligatorio.
- `turno`: Mañana, Tarde o Noche.
- `personas`: entero de 1 a 6.
- `estado`: pendiente o confirmada.

La creación web asigna el estado inicial `pendiente`. La edición completa web
conserva los siete campos y continúa disponible en `/reservas/:id/editar`.

## Rutas web

| Método | Ruta | Resultado |
|---|---|---|
| GET | `/reservas` | Lista reservas |
| GET | `/reservas/nueva` | Formulario de alta |
| POST | `/reservas` | Crea una reserva |
| GET | `/reservas/:id/editar` | Formulario de edición completa |
| POST | `/reservas/:id/editar` | Guarda los siete campos |
| GET | `/reservas/:id/estado` | Formulario parcial de estado |
| POST | `/reservas/:id/estado` | Cambia únicamente estado |
| GET | `/reservas/:id/eliminar` | Confirmación de eliminación |
| POST | `/reservas/:id/eliminar` | Elimina solo con `confirmar=si` |

Cancelar en los formularios es navegación de lectura y no modifica ni elimina
nada. Un POST web exitoso que cambia estado o elimina devuelve `303` hacia
`/reservas`; para ver el `303` en Postman desactivar
`Settings > Automatically follow redirects`.

## Rutas API

La API mantiene la creación, consulta, actualización completa y eliminación:

- `GET /api/reservas`
- `GET /api/reservas/:id`
- `POST /api/reservas`
- `PUT /api/reservas/:id`
- `PATCH /api/reservas/:id`
- `DELETE /api/reservas/:id`

### PATCH

`PATCH` mantiene como campos permitidos `personas` y `estado`. Cualquier otro
campo, cuerpo vacío, valor de estado inventado o `personas` fuera de 1 a 6
devuelve `400`. El ejemplo válido conserva el resto del documento:

```json
{
  "estado": "confirmada"
}
```

### DELETE

Un ID válido y existente elimina con `204` sin cuerpo. Repetir la eliminación
devuelve `404`; un ID con formato inválido devuelve `400`.

## Datos ilustrativos

Si la base está vacía, crear desde el formulario:

| Estudiante | Email | Sala | Fecha | Turno | Personas |
|---|---|---|---|---|---:|
| Ana Ejemplo | ana@example.com | Sala Norte | 2026-11-11 | Mañana | 2 |
| Bruno Ejemplo | bruno@example.com | Sala Sur | 2026-11-11 | Tarde | 3 |

No se vacía ni se duplican documentos al ejecutar las pruebas. La base
permanece persistida después de reiniciar el servidor.

## Validaciones web

`POST /reservas/:id/estado` admite exclusivamente una sola clave `estado` con
valor `pendiente` o `confirmada`. Vacío, campos extra, opciones inventadas y
campos repetidos producen `400` HTML sin cambiar el documento.

`POST /reservas/:id/eliminar` admite exclusivamente una sola clave
`confirmar=si`. Vacío, `confirmar=no`, campos extra y repetición producen
`400`; repetir una eliminación ya realizada devuelve `404`.

## Prueba rápida con Postman

1. Obtener el listado API y guardar los IDs de Ana, Bruno y un registro
   descartable.
2. Comprobar `GET /api/reservas/:idAna`.
3. Enviar `PATCH` con `{"estado":"confirmada"}` y verificar que los otros seis
   campos y el ID permanezcan iguales.
4. Probar los `PATCH` con `{}`, estado inventado y verificar que sigue intacto.
5. Desde la web, cambiar Ana a `pendiente`.
6. Abrir el formulario de Bruno y cancelar; luego confirmar su eliminación.
7. Verificar `303` en el POST web, `404` después en la API y `204` al eliminar
   el registro descartable por API.
8. Reiniciar el servidor y comprobar que Ana mantiene su cambio, Bruno y el
   registro descartable siguen ausentes, y que la edición completa funciona.

Las capturas o registros de pruebas no deben incluir la URI real, claves,
contraseñas ni datos personales reales.
