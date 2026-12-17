# TP 13 - Búsqueda y consulta de reservas

Aplicación web y API REST en Node.js, Express, MongoDB Atlas y Mongoose.

## Alumna

Sheyla Canayo

## Configuración

La aplicación usa la base `reservas_salas_u13` y la colección `reservas`.
Copiar `.env.example` como `.env`, reemplazar los marcadores y no publicar el
archivo privado:

```env
PORT=3000
NODE_ENV=development
MONGODB_URI=mongodb+srv://USUARIO:CLAVE@HOST/reservas_salas_u13?retryWrites=true&w=majority
```

## Instalación y ejecución

```bash
npm ci
npm run check
node --env-file=.env scripts/comprobar-conexion.js
node --env-file=.env src/index.js
```

Aplicación: `http://localhost:3000`

## Consulta compartida

GET `/reservas` y GET `/api/reservas/consulta` usan el mismo lector de criterios
y el mismo servicio MongoDB. Un parámetro desconocido, repetido o con tipo
incorrecto devuelve `400`.

| Parámetro | Regla |
|---|---|
| `q` | Fragmento literal del estudiante, trim, vacío significa todos, máximo 60 caracteres |
| `sala` | Igualdad exacta de sala, trim, vacío significa todas, máximo 80 caracteres |
| `orden` | `estudiante` (predeterminado), `personas-asc` o `personas-desc`; `_id` desempata |
| `pagina` | Entero 1 a 1000, predeterminado 1 |
| `limite` | Entero 1 a 20, predeterminado 2 |

La búsqueda literal protege metacaracteres como `+`, `[`, `.*`, `?`, `^`, `$`,
paréntesis y barras. No se pasan operadores ni `req.query` directamente a
MongoDB.

La respuesta API final es:

```json
{
  "datos": [],
  "pagina": 1,
  "limite": 2,
  "total": 0,
  "paginas": 0
}
```

Una consulta válida sin coincidencias o fuera de rango devuelve `200`.

## Rutas

Rutas web CRUD:

- `GET /reservas`
- `GET /reservas/nueva`
- `POST /reservas`
- `GET /reservas/:id`
- `GET /reservas/:id/editar`
- `POST /reservas/:id/editar`
- `GET /reservas/:id/estado`
- `POST /reservas/:id/estado`
- `GET /reservas/:id/eliminar`
- `POST /reservas/:id/eliminar`

Rutas API heredadas y nuevas:

- `GET /api/reservas`
- `GET /api/reservas/consulta`
- `GET /api/reservas/:id`
- `POST /api/reservas`
- `PUT /api/reservas/:id`
- `PATCH /api/reservas/:id`
- `DELETE /api/reservas/:id`

POST web crea con estado inicial `pendiente`. Las reglas vigentes exigen
estudiante, email con `@`, sala permitida, fecha, turno permitido y personas
enteras entre 1 y 6.

## Datos de práctica

Si la colección está vacía, cargar desde el formulario las seis reservas sin
modificar ni duplicar registros existentes. La fecha ilustrativa es
`2026-11-18`, el turno es `Mañana` y el estado inicial es `pendiente`.

| Estudiante | Email | Sala | Personas |
|---|---|---|---:|
| Ana Alba | ana.alba@example.com | Sala Norte | 1 |
| Ana Berta | ana.berta@example.com | Sala Norte | 2 |
| Ana Clara | ana.clara@example.com | Sala Norte | 3 |
| Ana Diana | ana.diana@example.com | Sala Sur | 4 |
| Bruno Ejemplo | bruno@example.com | Sala Norte | 2 |
| Carla (A+B) | carla@example.com | Sala Sur | 1 |

No vaciar ni duplicar documentos al reiniciar o repetir pruebas.

## Prueba reproducible

1. Sin parámetros: esperar `total=6`, `pagina=1`, `limite=2`, `paginas=3`.
2. Comparar `q=ana` con `sala=Sala Norte`; ambos filtros se combinan.
3. Usar `orden=personas-asc`, páginas 1 y 2 y comprobar los IDs con `/reservas`.
4. Probar `q=A+B`, `q=[`, `q=.*` y `q=ZZZsincoincidencias`.
5. Probar `pagina=3&limite=2&q=ana&sala=Sala Norte` como página fuera de rango.
6. Repetir un parámetro, usar una clave desconocida o enviar valores inválidos;
   API debe responder `400` JSON y web `400` HTML.
7. Mantener la lista, el detalle, alta, edición completa, PATCH y eliminación,
   usando una reserva adicional sin modificar los seis datos base.

Las capturas y respuestas de evidencia no deben mostrar secretos ni datos
personales reales.
