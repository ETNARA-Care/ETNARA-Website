# ETNARA Connect en etnaracare.com — vitrina pública (sin publicar)

Rama `connect-entradas` (PR #19). **Publicación pendiente de autorización de Rafa.**

## Qué trae
- `connect/index.html`: página de presentación de ETNARA Connect (familias, agencias y cuidadores independientes) con
  formulario «Avísame cuando abra». **No guarda datos**: abre el correo de la persona con el mensaje listo para
  contacto@etnaracare.com (igual que el formulario de demo del sitio). Pide no incluir información médica.
- Sección «ETNARA Connect» del inicio: «Próximamente», texto en futuro y entradas hacia `connect/#interes`.
- Sin registros, sin solicitudes de cuido, sin cobros y sin servidor nuevo.

## Publicación por etapas
1. **Etapa 0 (sin infraestructura):** fusionar #19 → queda en `https://etnaracare.com/connect/`.
2. **Etapa 1 (DNS):** `connect.etnaracare.com` sirve la misma página (repositorio de Pages propio con su CNAME, o
   redirección), y las entradas pasan a `https://connect.etnaracare.com/#interes`.
3. **Etapa 2:** el subdominio pasa a la aplicación de Connect en producción, en modo vitrina, y cada función se
   enciende cuando esté verificada.
