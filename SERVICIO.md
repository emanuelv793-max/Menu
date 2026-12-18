# Domus · Guía de servicio para el primer local

## Dos puestos para empezar

- En cocina, deja abierta la vista **Cocina** (`/admin`). Activa el sonido y comprueba el volumen antes del servicio.
- En el mostrador, deja abierta **Sala** (`/admin/sala`). Desde ahí se puede abrir **Caja** (`/admin/cashier`) en otra pestaña si hace falta. Un segundo camarero también puede abrir Sala en su móvil.
- El propietario puede gestionar precios, disponibilidad, QR y ventas desde su propio dispositivo con rol `admin`. El rol `staff` permite cocina, sala y caja. Si solo una persona debe cobrar, separa ese permiso antes de entregar cuentas al resto del equipo.

## De la comanda al cobro

1. **Cliente.** Escanea el QR, confirma el número de mesa y revisa los cambios antes de enviar. Si falla la confirmación, pregunta al personal antes de repetir.
2. **Cocina.** Pulsa **Preparar** al empezar. Cuando falte poco, pulsa **Avisar a sala**. Si hay un retraso, cancela el aviso. Pulsa **Marcar listo** al dejar todos los platos del pedido en el pase.
3. **Sala.** Revisa primero **Listos para servir**. Comprueba mesa, referencia, cantidades y notas con cocina. Los minutos se cuentan desde que se marcó listo. A partir de tres minutos, el tiempo se resalta. **Próximos a salir** indica un aviso de cocina. **En cocina** agrupa el resto. Si hay varias comandas para una mesa, se entregan por separado.
4. **Entrega.** Una persona se responsabiliza de cada comanda. Pulsa **Marcar entregado** al dejarla en la mesa. Usa **Entregados** para consultar el historial del día. Si cocina marcó un pedido listo por error, puede devolverlo a preparación antes de la entrega.
5. **Cuenta.** Pulsa **Ver cuenta** en la comanda o busca la mesa en **Caja**. Recarga, revisa los pedidos y pulsa **Imprimir precuenta**. El navegador abre la impresión del dispositivo. La precuenta es informativa.
6. **Cobro.** Comprueba que no falta ninguna ronda. Efectúa el cobro con la caja o el terminal habitual y registra el importe y el método en Domus. Un pago parcial deja saldo abierto. Comprueba que la mesa se ha cerrado al completar el total. La facturación y el justificante definitivo se gestionan con el sistema del local.
7. **Cierre.** Contrasta efectivo y tarjeta con **Datos**. Revisa las mesas abiertas antes de cerrar el turno.

## Antes del primer servicio

- Usa un proyecto de Supabase exclusivo del local, con cuentas individuales. Verifica los permisos del administrador y del personal.
- Revisa precios, opciones, ingredientes y disponibilidad con el responsable del restaurante. Decide quién confirma alergias y cambios especiales con el cliente.
- Imprime los QR de **Mesas QR** desde el dominio definitivo. Escanea cada uno en el propio local y verifica que abre la mesa correcta. Los QR de demo abren simulaciones independientes.
- Ensaya desde tres dispositivos reales. Envía dos rondas a una mesa y otra comanda a una segunda mesa. Comprueba avisos, entrega, precuenta, pago parcial, cierre y reapertura de mesa. Verifica que los cambios llegan sin recargar.
- Prueba la impresora con una cuenta larga. Comprueba el ancho del papel, los importes y los saltos de página.
- Si aparece un error de sincronización, contrasta la última comanda entre sala y cocina. Pasa temporalmente a comandas numeradas en papel y al TPV habitual. Reconcilia pedidos y cobros antes de retomar el sistema. No repitas un cobro sin comprobarlo.
