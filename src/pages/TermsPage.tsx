import LegalDocument from '../components/LegalDocument';

export default function TermsPage() {
  return <LegalDocument title="Condiciones del servicio"
    introduction="Propuesta de condiciones para contratación profesional en España. Su contenido requiere aprobación del titular y revisión antes de aceptar clientes."
    sections={[
      { title: '1. Prestador y cliente', text: 'El servicio lo presta [nombre legal, NIF y domicilio], con contacto en [correo]. Contrata la clínica identificada en la oferta, mediante una persona con capacidad para representarla.' },
      { title: '2. Servicio contratado', text: 'Nexora facilita la gestión administrativa de citas, contactos, equipo y servicios. La oferta identificará el plan, las funciones disponibles y los servicios adicionales acordados. El acompañamiento y el diseño web requieren definir su alcance y entrega.' },
      { title: '3. Prueba gratuita', text: 'Cuando esté disponible, la prueba dura 14 días desde el alta y no requiere tarjeta. Al finalizar no se produce un cargo automático por la prueba. Para continuar, la clínica debe elegir un plan y confirmar la contratación.' },
      { title: '4. Precio y renovación', text: 'Antes de confirmar la compra se mostrarán el importe, la periodicidad y los impuestos aplicables. La suscripción de pago se inicia al confirmar la contratación y se renueva según el periodo elegido. [Confirmar precios, impuestos y reglas definitivas de renovación].' },
      { title: '5. Cancelación y datos', text: 'La clínica podrá gestionar su suscripción mediante el portal habilitado. [Definir fecha efectiva de cancelación, reembolsos, acceso posterior, exportación y plazos de devolución o supresión de datos].' },
      { title: '6. Uso y responsabilidades', text: 'La clínica debe utilizar el servicio conforme a la normativa aplicable y facilitar información veraz. El MVP no está destinado a historias clínicas, diagnósticos ni recomendaciones médicas. El tratamiento por cuenta de la clínica se regulará mediante el acuerdo de encargo.' },
      { title: '7. Soporte y reclamaciones', text: 'El soporte se prestará conforme a [horario, canal y alcance acordados]. Para consultas o reclamaciones escribe a [correo]. [Definir legislación y mecanismo de resolución de controversias tras revisión profesional].' },
    ]} />;
}
