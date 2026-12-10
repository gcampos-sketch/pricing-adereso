# Actividad del Hub · Adopción interna

- Tab del Hub para las dos identidades corporativas aprobadas. El endpoint y el HTML niegan acceso fuera de esas identidades (incluido OAuth delegado). No cambia los permisos de otros módulos.
- Filtros de 7, 30 y 90 días por comercial y tipo de actividad. La identidad surge de la cuenta verificada por el servidor.
- Visitas por navegación, no tiempo en pantalla. Tarjeta girada y tarjeta marcada como practicada se guardan por separado. Marcar practicada es declaración de la persona, no evaluación comercial. Navegar y practicar no cambia HubSpot.
- Sólo se guardan IDs aleatorios de evento, identificador de cuenta, categoría de actividad, destino fijo y hora del servidor. No se guardan respuestas, búsquedas, clics arbitrarios, contenido de clientes, direcciones IP ni tokens. No reutiliza eventos de seguridad ni cargas de progreso personal. Sin retrocarga. No registra fuera del Hub.
- Aplicar la migración SQL del repositorio con roles restringidos antes de desplegar. Después de desplegar: comprobar acceso de los dos usuarios y denegación desde otra identidad de prueba, luego visitar una pestaña y marcar una práctica de prueba con cuenta autorizada. Verificar que no se duplica y que el reporte las separa.
- Confirmar nombre o ruta de Lucky si es una herramienta distinta de Wiki; no se atribuyen eventos por inferencia. El reporte actual cubre Wiki como entrada, Playbook y Sales Academy, práctica y subpestañas del Dashboard.
