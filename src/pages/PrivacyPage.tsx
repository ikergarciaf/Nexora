import LegalDocument from '../components/LegalDocument';

export default function PrivacyPage() {
  return <LegalDocument title="Información de privacidad"
    introduction="Borrador para la actividad en España. La identidad del titular, los plazos y los proveedores deben confirmarse antes de su publicación definitiva."
    sections={[
      { title: 'Responsable y contacto', text: '[Nombre legal del titular], NIF [NIF], con domicilio en [domicilio profesional]. Contacto de privacidad [correo]. Delegado de protección de datos [datos, si corresponde].' },
      { title: 'Cuentas y consultas comerciales', text: 'Nexora trata los datos de contacto de representantes y usuarios para atender solicitudes, gestionar cuentas, prestar el servicio y facturar. Las bases previstas son la ejecución del contrato o medidas precontractuales cuando procedan, las obligaciones legales y, cuando corresponda, el interés legítimo en gestionar la relación profesional. Deben confirmarse según cada tratamiento.' },
      { title: 'Datos gestionados por la clínica', text: 'La clínica determina las finalidades de la gestión de citas y datos de contacto de pacientes. Cuando Nexora trate esos datos por cuenta de la clínica, se aplicará el acuerdo de encargo correspondiente. La clínica debe informar a sus pacientes y determinar la base jurídica aplicable.' },
      { title: 'Información sanitaria', text: 'No introduzcas historias clínicas, diagnósticos ni recetas en el MVP. Incluso los datos de citas pueden revelar información sobre la salud. La clínica debe valorar ese riesgo y las condiciones legales aplicables antes de utilizar datos reales.' },
      { title: 'Destinatarios y conservación', text: 'Los proveedores efectivamente utilizados, sus funciones, ubicaciones y posibles transferencias internacionales se identificarán en [lista de proveedores aprobada]. Los datos se conservarán durante [plazos por finalidad] y, cuando proceda, durante los plazos legales exigibles.' },
      { title: 'Derechos y reclamaciones', text: 'Puedes solicitar acceso, rectificación, supresión, oposición, limitación y portabilidad cuando procedan escribiendo a [correo de privacidad]. También puedes reclamar ante la Agencia Española de Protección de Datos. Para datos gestionados por una clínica, contacta con esa clínica.' },
    ]} />;
}
