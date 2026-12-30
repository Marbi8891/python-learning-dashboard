# Dominio propio: pythonlearningdashboard.com

Cómo se sirve la web en `https://pythonlearningdashboard.com`, qué está hecho, en qué orden se activa y cómo se vuelve atrás.
Estado a **31/12/2026**. La web sigue en GitHub Pages y la API en `https://pld-api.onrender.com`: solo cambia la dirección.

## 1. Estado

| Pieza | Estado | Detalle |
|---|---|---|
| Dominio verificado en la cuenta de GitHub | COMPLETADO | TXT `_github-pages-challenge-marbi8891`. **No lo borres**: impide que otra cuenta reclame el dominio |
| DNS en Hostinger | COMPLETADO | §3 |
| Google OAuth | COMPLETADO | Añadidos los dos orígenes; se conserva `https://marbi8891.github.io`. No usa URI de redirección |
| Variables de Render | PENDIENTE | Necesita acceso al panel (§2, paso 2) |
| Dominio en Settings → Pages | PENDIENTE | Es el paso que cambia la web para todos (§2, paso 3) |
| Certificado HTTPS y «Enforce HTTPS» | PENDIENTE | GitHub lo emite después del paso 3 |
| Direcciones del código | COMPLETADO en el PR | Se publican al fusionar (§2, paso 5) |

## 2. Activación, en este orden

> **Al activar el dominio, `marbi8891.github.io/python-learning-dashboard/` redirige al nuevo y nadie vuelve a ejecutar la web en el origen
> antiguo.** El progreso guardado solo en el navegador es de cada origen: quien estudie **sin cuenta** empezará de cero en el dominio nuevo. Quien
> tenga cuenta solo tendrá que volver a entrar.

1. **Antes.** Entra en tu cuenta en la dirección antigua y espera a que se guarde. En «Mi Carrera en IA», **exporta tus datos económicos**: no
   se suben a la cuenta (DEC-012). Comprueba que GitHub Actions funciona con normalidad.
2. **Render** → `pld-api` → Environment. Añadir los orígenes no afecta a la web actual:

   ```text
   CORS_ORIGINS=["https://pythonlearningdashboard.com","https://www.pythonlearningdashboard.com","https://marbi8891.github.io"]
   ```

   Es JSON en una línea: comillas dobles, sin barra final. Guarda y espera a que el servicio vuelva a arrancar.
3. **GitHub** → repositorio → Settings → Pages → *Custom domain*: `pythonlearningdashboard.com` → **Save**. No hace falta un archivo
   `CNAME`: con un workflow propio, GitHub lo ignora.
4. Espera a que la comprobación de DNS salga en verde y haya certificado; entonces marca **Enforce HTTPS**.
5. En Render, `FRONTEND_URL=https://pythonlearningdashboard.com`. Fusiona el PR y comprueba que termina «Deploy frontend».
6. Pasa la lista del §6.
7. Unas semanas después, cuando nadie use la dirección antigua, quita `https://marbi8891.github.io` de `CORS_ORIGINS` (Render y
   `render.yaml`) y de los orígenes de Google.

No fusiones el PR antes del paso 3: los buscadores y los enlaces de recuperación apuntarían a un dominio que aún no responde. Si el servicio de
Render está enlazado a `render.yaml` como Blueprint, al fusionar se sincronizan solas las dos variables; compruébalo igualmente.

## 3. DNS

Servidores de nombres: `aster.dns-parking.com` y `helios.dns-parking.com` (sin cambios).

| Tipo | Nombre | Antes | Ahora | TTL |
|---|---|---|---|---|
| A | @ | `2.57.91.91` (aparcamiento de Hostinger, TTL 60) | `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` | 3600 |
| AAAA | @ | — | `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153` | 3600 |
| CNAME | www | `pythonlearningdashboard.com.` (TTL 300) | `marbi8891.github.io.` | 3600 |
| TXT | _github-pages-challenge-marbi8891 | — | Código de verificación de GitHub | 3600 |
| MX | @ | `0 .` | Sin cambios | 3600 |
| TXT | @ | `v=spf1 -all` | Sin cambios | 3600 |
| TXT | _dmarc | `v=DMARC1; p=reject` | Sin cambios | 3600 |

Los tres últimos dicen que el dominio **no envía ni recibe correo**, y así nadie lo suplanta. Si algún día los emails de recuperación salen de
una dirección de este dominio, hay que cambiarlos a la vez que se configura Brevo; si no, se rechazarán todos.

## 4. Cookies, CORS y sesión

- La cookie de sesión es `__Host-pld_session`: `Secure; HttpOnly; SameSite=None; Partitioned`. Web y API siguen en sitios distintos, igual que
  antes, así que **funciona sin tocar nada**. Al ser `Partitioned`, la del origen antiguo no sirve en el nuevo: hay que entrar otra vez.
- Safari y los navegadores que bloquean cookies de terceros siguen con el plan B que ya existía: el token en memoria, que se pierde al
  recargar.
- CSRF: sin cambios. La cookie solo vale con la cabecera `X-PLD-Session`, y CORS solo deja enviarla desde los orígenes de la lista.
- **Mejora posible, no incluida:** servir la API en `api.pythonlearningdashboard.com`. Web y API pasarían a ser el mismo sitio, y la sesión
  funcionaría igual en Safari sin cookies de terceros. Es cambiar la dirección del backend: necesita decisión aparte.

## 5. Seguridad

| Punto | Situación |
|---|---|
| CSP | No cambia: `'self'` pasa a ser el dominio nuevo y la API sigue en `connect-src` |
| HSTS y `frame-ancestors` | GitHub Pages no permite cabeceras propias. El PR #264 estudia Cloudflare Pages |
| Origen propio | Mejora: el almacenamiento del navegador deja de compartirse con otros proyectos de `marbi8891.github.io` (LEG-047) |
| Pyodide | Se sirve desde la propia web, con sus huellas comprobadas al construir |
| App instalada (PWA) | Una app instalada desde la dirección antigua es otra app: hay que instalar la nueva y quitar la anterior |

## 6. Comprobaciones

Ejecutadas en local con los valores exactos de `render.yaml`: preflight aceptado desde los tres orígenes y rechazado desde otros y desde
`http://`; registro, login, cookie y rechazo sin cabecera CSRF; y enlace de recuperación hacia el dominio nuevo.

Después de activar:

- [ ] `https://pythonlearningdashboard.com` carga con certificado válido, y `http://` pasa a `https://`.
- [ ] `https://www.pythonlearningdashboard.com` y la dirección antigua redirigen al dominio principal.
- [ ] `#/aprender`, `#/ai-academy`, `#/ai-academy/curso/ai-01` y `#/ai-academy/leccion/ai-01-l1` abren al entrar directo.
- [ ] Una dirección que no existe enseña la página de error con sus estilos.
- [ ] Registro, login y Google; el progreso sigue tras salir y volver a entrar.
- [ ] El email de recuperación enlaza a `https://pythonlearningdashboard.com/#/restablecer?...`.
- [ ] La consola ejecuta Python, y la web abre sin conexión tras la primera visita.
- [ ] `https://pld-api.onrender.com/api/v1/ready` responde `ok`.

```powershell
Resolve-DnsName pythonlearningdashboard.com -Type A -Server 1.1.1.1
Resolve-DnsName www.pythonlearningdashboard.com -Type CNAME -Server 8.8.8.8
curl.exe -sI https://www.pythonlearningdashboard.com
curl.exe -sI -X OPTIONS https://pld-api.onrender.com/api/v1/users/me -H "Origin: https://pythonlearningdashboard.com" -H "Access-Control-Request-Method: GET" -H "Access-Control-Request-Headers: x-pld-session"
```

## 7. Si algo falla

| Síntoma | Causa probable | Qué hacer |
|---|---|---|
| «Domain's DNS record could not be retrieved» en Pages | Propagación (hasta 24 h) | Esperar. No cambies los registros |
| No aparece el certificado | GitHub aún no lo ha emitido | Pasadas 24 h, quitar y volver a poner el dominio en Settings → Pages |
| La web carga, pero no deja entrar | Falta el origen en `CORS_ORIGINS` | Paso 2; en la consola del navegador se ve el error de CORS |
| Google dice `origin_mismatch` | Google tarda en aplicar el cambio (de 5 minutos a varias horas) | Esperar y revisar los orígenes del cliente |
| La API no arranca tras cambiar variables | `CORS_ORIGINS` no es JSON válido | Corregir el valor; Render mantiene la versión anterior mientras tanto |

**Vuelta atrás:** Settings → Pages → *Remove* el dominio; la dirección antigua vuelve a servir la web, y su progreso local sigue allí. Después,
revierte el PR y devuelve `FRONTEND_URL` a `https://marbi8891.github.io/python-learning-dashboard`. El DNS se puede dejar: con el dominio
verificado, nadie más puede usarlo en GitHub Pages.
