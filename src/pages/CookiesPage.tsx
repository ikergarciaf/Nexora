import LegalDocument from '../components/LegalDocument';

export default function CookiesPage() {
  return <LegalDocument title="Cookies y almacenamiento local"
    introduction="Inventario provisional del código de Nexora. La versión definitiva debe contrastarse con el sitio desplegado y los proveedores activados."
    sections={[
      { title: 'Almacenamiento de la aplicación', text: 'El navegador puede conservar preferencias como clinic-theme y nexora_cookie_consent. También se utilizan clinic_token, active_tenant_id, user_info, clinic-name y tenant_slug para la sesión y la clínica seleccionada. El almacenamiento local permanece hasta que la aplicación o el navegador lo eliminen.' },
      { title: 'Cookies de funcionamiento', text: 'La aplicación utiliza cookies relacionadas con la sesión y las solicitudes. El inventario final debe indicar su nombre, finalidad, titular y duración según el despliegue efectivo.' },
      { title: 'Servicios externos', text: 'Los servicios de pago u otros proveedores pueden utilizar tecnologías propias cuando se accede a ellos. Su alcance y condiciones se identificarán cuando estén habilitados. No se activarán tecnologías opcionales sin determinar previamente los requisitos de información y consentimiento aplicables.' },
      { title: 'Tus opciones', text: 'Puedes gestionar el almacenamiento desde los ajustes del navegador. Eliminar datos necesarios puede cerrar la sesión o restablecer preferencias. [Añadir el mecanismo de gestión de preferencias si se incorporan tecnologías opcionales].' },
    ]} />;
}
