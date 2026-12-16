# Despliegue del frontend en Cloudflare Pages

El frontend sigue siendo una aplicación estática (HTML, CSS y JavaScript ES Modules). Este
proyecto incluye `frontend/_headers` para que Cloudflare Pages añada cabeceras HTTP que
GitHub Pages no permite configurar.

## Configuración

1. En Cloudflare, abre **Workers & Pages → Create → Pages → Connect to Git**.
2. Conecta `Marbi8891/python-learning-dashboard` y selecciona la rama `main`.
3. Configura el directorio raíz como `/`, el comando de compilación como
   `python3 scripts/web/vendor_pyodide.py frontend && python3 scripts/security/production_csp.py frontend`
   y el directorio de salida como `frontend`.
4. Usa una versión de Python 3 disponible en el entorno de compilación. Si el entorno no incluye
   Python, configura el build image o usa un build command equivalente con Python 3.
5. Comprueba que `https://<tu-proyecto>.pages.dev/_headers` no se publica como contenido
   visible. Cloudflare interpreta ese archivo durante el despliegue y aplica sus reglas a las
   respuestas.
6. Comprueba en las herramientas del navegador que la respuesta HTML contiene
   `Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options` y
   `X-Content-Type-Options`.
7. Prueba inicio de sesión, Google Identity, recuperación de contraseña, sincronización y
   ejecución Pyodide contra `https://pld-api.onrender.com`.

## Comprobación del proxy de Render

El limitador de autenticación identifica al cliente mediante `X-Forwarded-For` solo cuando
`TRUSTED_PROXY_HOPS` coincide con el número real de proxies de confianza. El código documenta
un proxy delante de la API de Render, pero el valor predeterminado es `0`. Antes de migrar,
comprueba en el panel de Render que `TRUSTED_PROXY_HOPS=1` corresponde a la topología activa.
No confíes en `X-Forwarded-For` con un valor distinto del número real de proxies: podría permitir
suplantar IPs o agrupar a todos los usuarios bajo la IP del proxy.

## No cambiar el dominio todavía

No se modifica el despliegue actual de GitHub Pages ni el dominio público en este PR. Mantén
GitHub Pages activo hasta que Cloudflare Pages esté conectado, el build haya terminado y las
pruebas de aceptación anteriores pasen. Después cambia el DNS o el dominio personalizado y
actualiza `FRONTEND_URL`, `CORS_ORIGINS` y los orígenes OAuth autorizados en Google Cloud.
No incluyas secretos en el frontend ni en variables de compilación públicas.

## Límites

- El backend de Render sigue siendo el responsable de autenticar usuarios y autorizar cada
  operación. Las cabeceras del frontend no sustituyen esos controles.
- HSTS se aplica cuando el sitio se sirve por HTTPS. No habilites `preload` hasta verificar
  todos los subdominios.
- La política CSP mantiene las excepciones necesarias para Google Identity y WebAssembly.
  Cualquier nueva integración externa debe añadirse de forma explícita y revisarse.
- Este archivo no cambia DNS, no crea una cuenta de Cloudflare y no migra el dominio por sí solo.
