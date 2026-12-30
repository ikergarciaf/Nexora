import LegalDocument from '../components/LegalDocument';

export default function LegalNoticePage() {
  return <LegalDocument title="Aviso legal" introduction="Información del prestador de Nexora. Los campos entre corchetes deben completarse antes de publicar este aviso como definitivo."
    sections={[
      { title: 'Identificación del prestador', text: 'Titular [nombre legal o razón social]. NIF [identificador fiscal]. Domicilio profesional [dirección completa]. Contacto [correo de contacto]. Datos registrales [si corresponde].' },
      { title: 'Actividad', text: 'Nexora ofrece herramientas de gestión administrativa para clínicas, incluidas agenda, equipo y datos de contacto. La disponibilidad y las condiciones se detallan en la oferta contratada.' },
      { title: 'Uso del sitio', text: 'Utiliza el sitio de forma lícita y facilita información veraz. Las marcas y contenidos pertenecen a sus titulares. Las condiciones del servicio regulan la contratación y el uso de la plataforma.' },
      { title: 'Consultas', text: 'Para consultas sobre el sitio utiliza [correo de contacto]. Para cuestiones de protección de datos utiliza [correo de privacidad].' },
    ]} />;
}
