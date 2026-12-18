# TP 14 - Reservas con autenticación y sesiones

Aplicación web y API REST de reservas de salas con Node.js, Express, MongoDB
Atlas y Mongoose. Conserva las consultas y el CRUD del TP 13. Las consultas son
públicas; cualquier cuenta autenticada puede modificar reservas.

## Instalación y configuración

Se necesita Node.js 20.19 o superior, npm y una base MongoDB Atlas accesible.
La aplicación utiliza `reservas_salas_u14`; no borrar ni vaciar la base del
TP 13.

1. Ejecutar `npm ci`.
2. Copiar `.env.example` a `.env` y completar la URI de Atlas con credenciales
   propias, dejando `reservas_salas_u14` como nombre de base.
3. Generar un secreto con el siguiente comando y copiar el resultado únicamente
   en `SESSION_SECRET` dentro de `.env`:

   ```bash
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ```

4. Mantener el secreto entre reinicios. Para las pruebas locales usar
   `PORT=3000` y `NODE_ENV=development`, con HTTP.
5. Ejecutar:

   ```bash
   node --env-file=.env scripts/comprobar-conexion.js
   npm start
   ```

Abrir `http://localhost:3000`. Si falla la resolución DNS de Atlas, mantener
la configuración DNS funcional utilizada en el TP anterior y revisar el
acceso de red y la lista de IP permitidas en Atlas. No publicar `.env` ni la
salida del comando que genera el secreto.

La sesión usa el cliente de Mongoose ya conectado y la colección `sesiones`;
la cookie se llama `reservas.sid`, es HttpOnly, SameSite=Lax y dura una hora.
En producción se marca Secure y requiere HTTPS; en desarrollo local se usa
HTTP. Al iniciar se prepara el índice único de email antes de aceptar pedidos.

## Rutas

| Función | Web | API |
|---|---|---|
| Registro | GET y POST `/auth/registro` | POST `/api/auth/registro` |
| Ingreso | GET y POST `/auth/login` | POST `/api/auth/login` |
| Sesión actual | Encabezado | GET `/api/auth/sesion` |
| Salida | POST `/auth/salir` | POST `/api/auth/salir` |
| Consultas públicas | GET `/reservas`, GET `/reservas/:id` | GET `/api/reservas`, `/api/reservas/consulta`, `/api/reservas/:id` |
| Escrituras con sesión | GET formularios y POST de alta, edición, estado y eliminación | POST `/api/reservas`, PUT, PATCH y DELETE `/api/reservas/:id` |

Los formularios son `/reservas/nueva` y `/reservas/:id/editar`, `/estado` y
`/eliminar`. La eliminación web requiere confirmación. Sin sesión, las
escrituras API responden `401` JSON y los formularios y sus POST redirigen con
`303` al ingreso. Luego de ingresar hay que enviar el formulario nuevamente.

El registro responde `201`, los datos inválidos `400` y el email duplicado
`409`. Ingresar responde `200` en API, `400` por formato inválido o `401`
por credenciales incorrectas. El registro no inicia sesión. La salida API
responde `204` sin cuerpo. Las respuestas de autenticación incluyen únicamente
`id` y `email`.

## Consultas y datos de prueba

`GET /reservas` y `GET /api/reservas/consulta` comparten los criterios:

| Parámetro | Regla |
|---|---|
| `q` | Fragmento literal de estudiante, máximo 60 caracteres |
| `sala` | Sala exacta, máximo 80 caracteres |
| `orden` | `estudiante`, `personas-asc` o `personas-desc` |
| `pagina` | Entero de 1 a 1000, predeterminado 1 |
| `limite` | Entero de 1 a 20, predeterminado 2 |

La respuesta de consulta API contiene `datos`, `pagina`, `limite`, `total` y
`paginas`. Los parámetros inválidos devuelven `400`. Los campos de reserva son
estudiante, email con `@`, sala (`Sala Norte`, `Sala Sur` o `Sala Multimedia`),
fecha, turno (`Mañana`, `Tarde` o `Noche`), personas enteras de 1 a 6 y estado
`pendiente` o `confirmada`. Una reserva nueva comienza pendiente.

Ejemplo de alta API:

```json
{
  "estudiante": "Ana Ejemplo",
  "email": "ana@example.com",
  "sala": "Sala Norte",
  "fecha": "2027-01-15",
  "turno": "Mañana",
  "personas": 2
}
```

Si la base está vacía, registrar una cuenta ficticia, iniciar sesión y crear
por formulario al menos dos reservas ficticias válidas. Conservar una y usar
la otra para probar eliminación. No hay carga automática ni borrado de datos
al iniciar.

## Comprobaciones

Ejecutar `npm test` y `npm run check`. Las pruebas automatizadas usan datos y
un almacén de sesiones simulados; no prueban conectividad ni persistencia real
en Atlas. Para las comprobaciones manuales usar datos ficticios.

En Postman crear una colección TP 14 con `http://localhost:3000`,
Authorization **No Auth** y cookies habilitadas; no usar Bearer ni colocar
credenciales en Params. Registrar y entrar con Body raw JSON, por ejemplo
`{"email":"estudiante@example.com","clave":"Aula-14-clave-demo"}`.
El estado de sesión se consulta sin body. Desactivar el seguimiento automático
de redirecciones al comprobar los `303` web.

| Interfaz y comprobación | Resultado esperado | Resultado observado |
|---|---|---|
| Automatizada: credenciales, normalización, hash, duplicado y límites | 400/409/401 según el caso; solo usuario público | Correcto con modelo simulado y bcrypt real |
| Automatizada: consultas y protección | Consultas públicas; API 401 y web 303 sin ejecutar escrituras | Correcto con servicios simulados |
| Automatizada: ingreso, consulta y salida | Cookie, usuario público, 204 y sesión invalidada | Correcto con almacén simulado |
| Postman: registro y repetición | 201 y 409; no inicia sesión ni expone clave | Pendiente con Atlas |
| Postman: login y sesión | 200, cookie `reservas.sid`, solo id y email | Pendiente con Atlas |
| Postman: alta y cambios; revisar en web | 201 y cambios visibles en ambas interfaces | Pendiente con Atlas |
| Postman: logout y cuatro escrituras sin cookie | 204, luego 401; datos intactos | Pendiente con Atlas |
| Postman: autenticado con datos inválidos e ID inexistente válido | 400 y 404 respectivamente | Pendiente con Atlas |
| Navegador: registro, login y logout | Confirmación, email y acciones; luego enlaces de ingreso | Pendiente con Atlas |
| Navegador: formularios GET y POST sin sesión | 303 a login, sin modificar datos | Pendiente con Atlas |
| Navegador: crear, editar, cambiar estado y confirmar eliminación | Cambios visibles también en API | Pendiente con Atlas |
| Sin sesión: buscar, filtrar, ordenar y paginar | Resultados públicos coherentes en web y API | Pendiente con Atlas |
| Reiniciar Node con el mismo secreto y base; luego salir | Sesión vigente persiste; logout la invalida | Pendiente con Atlas |

En la revisión actual no se pudo establecer conexión con Atlas desde el
entorno de ejecución. Completar la columna de resultados con observaciones
reales antes de la entrega.

### Imágenes de comprobación

Espacio para agregar capturas de Postman y navegador:

- Registro e ingreso: **[agregar imagen]**
- Consultas y operaciones con sesión: **[agregar imagen]**
- Rechazo sin sesión y cierre: **[agregar imagen]**
- Persistencia después del reinicio: **[agregar imagen]**

No incluir en capturas, exportaciones o repositorio secretos, contraseñas,
cookies, hashes, credenciales ni datos personales reales.

## Cómo funciona

- **Usuarios y sesiones:** `usuarios` guarda el email normalizado y el hash de
  la clave; `sesiones` guarda los datos de sesión, incluido el id y email
  públicos del usuario autenticado, junto con su vencimiento.
- **Comparación de contraseñas:** bcrypt genera hashes con sal; dos hashes
  nuevos para el mismo texto pueden ser distintos. `bcrypt.compare` verifica
  la clave contra el hash guardado.
- **Cookie:** el navegador envía un identificador de sesión firmado, no la
  contraseña ni el hash. El servidor busca los datos asociados en MongoDB.
- **Registro:** crear la cuenta y autenticar son pasos separados; registrarse
  no establece una sesión.
- **Salida:** se destruye la sesión actual en el servidor y se borra su cookie;
  la cuenta permanece y otras sesiones no se cierran.
- **Navegador y Postman:** cada uno mantiene su propio almacén de cookies, por
  lo que iniciar sesión en uno no autentica al otro.
