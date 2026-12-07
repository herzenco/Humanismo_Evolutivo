import {
  PRIVACY_PATH,
  legalDates,
  legalFlags,
  legalMarkers,
  legalPlaceholders,
  resolvedOrMarker,
} from '@/config/legal';

export type Inline =
  | string
  | { strong: string }
  | { em: string }
  | { marker: string }
  | { link: string; href: string };

export type Block =
  | { type: 'p'; parts: Inline[] }
  | { type: 'ul'; items: Inline[][] }
  | { type: 'h2'; parts: Inline[] }
  | { type: 'h3'; parts: Inline[] };

export type LegalDocument = {
  id: 'integral' | 'terms' | 'simplified';
  title: string;
  subtitle: string[];
  updatedLine: string;
  blocks: Block[];
};

type Flags = typeof legalFlags;

const p = (...parts: Inline[]): Block => ({ type: 'p', parts });
const ul = (...items: Inline[][]): Block => ({ type: 'ul', items });
const h2 = (...parts: Inline[]): Block => ({ type: 'h2', parts });
const h3 = (...parts: Inline[]): Block => ({ type: 'h3', parts });
const marker = (value: string | null, label: string): Inline => {
  const resolved = resolvedOrMarker(value, label);
  return resolved === label ? { marker: label } : resolved;
};

export function inlineText(part: Inline) {
  if (typeof part === 'string') return part;
  if ('strong' in part) return part.strong;
  if ('em' in part) return part.em;
  if ('marker' in part) return part.marker;
  return part.link;
}

export function visibleText(document: LegalDocument) {
  const lines = [document.title, ...document.subtitle, document.updatedLine];
  for (const block of document.blocks) {
    if (block.type === 'ul') lines.push(...block.items.map(item => item.map(inlineText).join('')));
    else lines.push(block.parts.map(inlineText).join(''));
  }
  return lines.join('\n');
}

function responsibleSentence(): Inline[] {
  return [
    'Fundación Humanismo Evolutivo (',
    marker(legalPlaceholders.legalForm, legalMarkers.legalForm),
    ') , con domicilio para oír y recibir todo tipo de notificaciones el ubicado en: ',
    marker(legalPlaceholders.notificationAddress, legalMarkers.notificationAddress),
    '  y con número de RFC ',
    marker(legalPlaceholders.rfc, legalMarkers.rfc),
    ', es responsable del uso y protección de datos personales.',
  ];
}

export const secondaryPurposeConsentWording =
  'Finalidades secundarias que requieren su consentimiento: Gestionar la comunicación y participación en programas, eventos y actividades de la Fundación; brindar información sobre proyectos, publicaciones y campañas sociales, educativas o culturales; mercadotecnia, publicidad o prospección comercial y en específico; Invitarlo a eventos, foros, reuniones organizadas por la Fundación.';

const thirdPartySourcesPhrase =
  'así mismo, obtenemos información a través de otras fuentes permitidas por la ley, tales como transferencias de terceros, tanto del territorio nacional como del extranjero';

export function integralNotice(flags: Flags = legalFlags): LegalDocument {
  const professional = marker(legalPlaceholders.professionalOrAcademicData, legalMarkers.professionalOrAcademicData);
  const blocks: Block[] = [
    p('En Fundación Humanismo Evolutivo, estamos comprometidos con la protección de los datos personales de nuestros beneficiarios, colaboradores, aliados y visitantes del sitio web www.humanismoevolutivo.com , conforme a lo establecido en la vigente Ley Federal de Protección de Datos Personales en Posesión de Particulares (LFPDPPP) así como del Reglamento de 2011 y los Lineamientos del Aviso de Privacidad (DOF 17 de enero del 2013) vigentes en tanto se publica el reglamento nuevo y no contravengan la vigente LFPDPPP.'),
    p('La presente Política de Privacidad describe cómo recabamos, utilizamos, protegemos y, en su caso, compartimos la información personal que obtenemos a través de este sitio y de otros medios electrónicos relacionados con nuestras actividades.'),
    h2({ strong: 'I. Responsable.' }),
    p(...responsibleSentence()),
    h2({ strong: 'II. Datos personales que recabamos para tratamiento.' }),
    p('Podemos solicitar y conservar los siguientes datos personales:'),
    ul(
      ['Nombre completo y datos de contacto (correo electrónico, número telefónico).'],
      ['Información profesional o académica (en caso de colaboraciones o proyectos), como: ', professional],
      ['Datos de identificación digital (cookies, dirección IP, tipo de navegador, ubicación aproximada).'],
      ['En caso de donaciones: información necesaria para procesar pagos de manera segura, gestionada por proveedores certificados.'],
    ),
  ];

  const sensitive = legalPlaceholders.sensitiveData?.trim();
  if (sensitive) {
    blocks.push(h3({ strong: 'Datos sensibles' }), p(sensitive));
  }

  blocks.push(
    h2({ strong: 'III. Finalidades del tratamiento de los datos.' }),
    h3({ strong: 'Finalidades primarias:' }),
    ul(
      ['Registro en nuestra base datos.'],
      ['Cumplir obligaciones legales y administrativas derivadas de nuestras operaciones.'],
      ['Integrar el expediente de identificación y concentración de información general.'],
      ['Mejorar la experiencia de navegación y el funcionamiento del sitio web.'],
    ),
    h3({ strong: 'Finalidades secundarias que requieren su consentimiento:' }),
    ul(
      ['Gestionar la comunicación y participación en programas, eventos y actividades de la Fundación.'],
      ['Brindar información sobre proyectos, publicaciones y campañas sociales, educativas o culturales.'],
      ['Mercadotecnia, publicidad o prospección comercial y en específico.'],
      ['Invitarlo a eventos, foros, reuniones organizadas por la Fundación.'],
    ),
    p('Los Datos serán tratados de conformidad con la Ley Federal de Protección de Datos Personales (en adelante La Ley), su Reglamento, los Lineamientos del Aviso de Privacidad y demás disposiciones complementarias vigentes y que no contravengan la vigente Ley.'),
    h3({ strong: 'Negativa al tratamiento de finalidades no primarias.' }),
    p('En caso de que no desee que sus datos personales sean tratados para alguna o todas las finalidades no primarias (secundarias), usted podrá manifestar la oposición correspondiente a la dirección de correo electrónico humanismoevolutivo@gmail.com : indicando en el asunto del correo la leyenda: “Oposición a finalidades no primarias del tratamiento de datos de Fundación Humanismo Evolutivo”, y en el texto del correo: su nombre completo, relación con Fundación Humanismo Evolutivo, en su caso, número de cuenta de alumno, así como aquellos datos personales vinculados a su solicitud y la negativa al tratamiento de los datos personales respecto de alguna o todas las finalidades secundarias.'),
    p('La negativa para el uso de sus datos personales para estas finalidades no será motivo para que se le nieguen los servicios y/o productos que solicita o contrata con nosotros, quedando a salvo sus derechos a la revocación del consentimiento u oposición, en términos de lo establecido en los numerales VIII y IX del presente aviso de privacidad integral.'),
    h2({ strong: 'IV. Limitación de uso o divulgación de datos personales.' }),
    p('Para limitar el uso o divulgación de sus datos personales, deberá presentar su solicitud a través de la dirección de correo electrónico: humanismoevolutivo@gmail.com  indicando en el asunto del correo la leyenda: “', { em: 'Limitación al Uso o divulgación de datos personales-Fundación Humanismo Evolutivo”' }, ', proporcionando en el texto del correo, los siguientes datos personales de identificación:'),
    ul(
      ['Nombre del titular de los datos personales;'],
      ['Número de cuenta o afiliación, en su caso, asignado por la Fundación.'],
      ['Identificación oficial con fotografía que lo acredite como el titular de los datos personales;'],
      ['En su caso, poder que lo acredite como representante del titular;'],
      ['Correo electrónico para recibir la respuesta;'],
      ['Especificar si desea limitar el uso o limitar la divulgación de su información'],
      ['Descripción clara y precisa de los datos personales motivo de dicha petición y propósito de su solicitud.'],
    ),
    p('Asimismo, en caso de que usted no desee recibir publicidad de nuestra parte, podrá inscribirse al Registro Público para Evitar Publicidad. Para más información recomendamos consultar el portal electrónico siguiente: ', { strong: 'http://repep.profeco.gob.mx/' }),
    h2({ strong: 'Transferencia de datos personales.' }),
    p('Fundación Humanismo Evolutivo no comparte, vende ni alquila datos personales a terceros.'),
    p('Solo se podrán transferir datos cuando:'),
    ul(
      ['Exista obligación legal o requerimiento de una autoridad competente.'],
      ['Sea necesario para cumplir con servicios relacionados con los fines de la Fundación (por ejemplo, proveedores de alojamiento web, envío de correos o procesamiento de pagos), quienes están obligados por contrato a mantener la confidencialidad de la información.'],
    ),
    p('Los datos se almacenan en servidores seguros con medidas técnicas, administrativas y físicas para prevenir el acceso no autorizado, la pérdida o el uso indebido.'),
    h3({ strong: 'Aceptación de transferencia de datos personales.' }),
    p('Si usted no manifiesta su oposición para que sus datos personales sean transferidos, se entenderá que otorga su consentimiento para ello.'),
    p('Para manifestar su oposición a la transferencia de sus datos en los casos en los que sea necesario su consentimiento, deberá presentar su solicitud a través de la siguiente dirección de correo electrónico: humanismoevolutivo@gmail.com  indicando en el asunto del correo la leyenda: “', { em: 'Oposición a la Transferencia de Datos Personales – Fundación Humanismo Evolutivo”' }, ', proporcionando en el texto del correo, los siguientes datos personales de identificación:'),
    ul(
      ['Nombre del titular de los datos personales;'],
      ['Número de cuenta o afiliación, en su caso, proporcionado por la Fundación.'],
      ['Identificación oficial con fotografía que lo acredite como el titular de los datos personales;'],
      ['En su caso, poder que lo acredite como representante del titular;'],
      ['Correo electrónico para recibir la respuesta;'],
      ['Descripción clara y precisa de los datos personales motivo de dicha petición y propósito de su solicitud;'],
    ),
    h2({ strong: 'V. Ejercicio de derechos ARCO.' }),
    p('El titular de los datos podrá ejercer sus derechos ARCO (acceso, rectificación, cancelación u oposición) enviando una solicitud al correo electrónico:'),
    p({ strong: 'humanismoevolutivo@gmail.com' }),
    p('La solicitud deberá incluir:'),
    ul(
      ['Nombre del titular de los datos personales;'],
      ['Número de cuenta o afiliación, en su caso, asignado por la Fundación.'],
      ['Identificación oficial con fotografía que lo acredite como el titular de los datos personales;'],
      ['En su caso, poder que lo acredite como representante del titular;'],
      ['Correo electrónico para recibir la respuesta;'],
      ['El derecho ARCO que se pretende ejercer;'],
      ['Descripción clara y precisa de los datos personales motivo de dicha petición y propósito de su solicitud;'],
    ),
    p('Las solicitudes serán atendidas en un plazo máximo de 20 días hábiles, la respuesta se enviará a la dirección de correo señalada en su solicitud; si la solicitud es procedente, la misma se hará efectiva dentro de los 15 días hábiles siguientes a la fecha en que se comunique la respuesta correspondiente, esto, conforme a la legislación mexicana en materia de protección de datos personales.'),
    p('Los datos personales se conservarán únicamente durante el tiempo necesario para cumplir las finalidades descritas en esta política o conforme a las disposiciones legales aplicables.'),
    p('Una vez cumplida la finalidad, los datos serán eliminados o anonimizados de forma segura.'),
    h3({ strong: 'Para revocación de su consentimiento.' }),
    p('El titular podrá revocar su consentimiento para el tratamiento de sus datos personales o limitar su uso con fines específicos, enviando una solicitud al correo humanismoevolutivo@gmail.com , indicando en el asunto del correo la leyenda: “Revocación de consentimiento para el tratamiento de datos personales-Fundación Humanismo Evolutivo”, proporcionando en el texto del correo, los siguientes datos personales de identificación:'),
    ul(
      ['Nombre del titular de los datos personales;'],
      ['Número de cuenta o afiliación, en su caso, asignado por la Fundación.'],
      ['Identificación oficial con fotografía que lo acredite como el titular de los datos personales;'],
      ['En su caso, poder que lo acredite como representante del titular;'],
      ['Correo electrónico para recibir la respuesta;'],
      ['Datos personales vinculados a su solicitud.'],
    ),
    p('Las solicitudes serán atendidas en un plazo máximo de 20 días hábiles, la respuesta se enviará a la dirección de correo señalada en su solicitud; si la solicitud es procedente, la misma se hará efectiva dentro de los 15 días hábiles siguientes a la fecha en que se comunique la respuesta correspondiente, esto, conforme a la legislación mexicana en materia de protección de datos personales.'),
    p('La revocación no tendrá efectos retroactivos sobre el tratamiento previamente realizado con base en el consentimiento otorgado.'),
    h2({ strong: 'VI. Aviso de modificaciones a este aviso de privacidad.' }),
    p('La Fundación podrá modificar en cualquier momento esta Política de Privacidad para adaptarla a nuevas disposiciones legales o a cambios en sus prácticas internas.'),
    p('Las actualizaciones se publicarán en www.humanismoevolutivo.com  con la fecha de última modificación visible en la parte superior del documento.'),
    h2({ strong: 'VII. Seguridad Informática' }),
    p(
      'Para las finalidades señaladas en el presente aviso de privacidad, Fundación Humanismo Evolutivo, recaba datos personales de distintas formas: cuando el titular los proporciona directamente o mediante nuestros servicios en línea; cuando acude a nuestros eventos o entrevistas',
      flags.thirdPartyDataSources ? `; ${thirdPartySourcesPhrase}` : '',
      '.',
    ),
    p('La confidencialidad de los datos está garantizada y los mismos están protegidos por medidas de seguridad administrativas, técnicas y físicas, para evitar su daño, pérdida, alteración, destrucción, uso, acceso o divulgación indebida.'),
    p('Únicamente las personas autorizadas tendrán acceso a sus Datos.'),
  );

  if (flags.thirdPartySiteLinks) {
    blocks.push(
      p('El sitio web puede contener enlaces a otros portales o plataformas de terceros. Fundación Humanismo Evolutivo no se responsabiliza por las prácticas de privacidad ni por el contenido de dichos sitios.'),
      p('Se recomienda revisar sus políticas antes de proporcionar información personal.'),
    );
  }

  if (flags.cookiesParagraph) {
    blocks.push(
      p('El sitio web humanismoevolutivo.com utiliza cookies y tecnologías de seguimiento para analizar el tráfico, personalizar contenidos y mejorar la experiencia del usuario.'),
      p('Los datos personales que recabamos a través de estas tecnologías son los siguientes:'),
      ul(
        ['Información sobre la dirección IP/nombre de dominio del visitante;'],
        ['Sitios web que hagan referencia a su sitio;'],
        ['Comportamiento y tiempo de estadía en el sitio web;'],
        ['Páginas navegadas;'],
        ['Herramientas utilizadas;'],
        ['Código postal;'],
        ['Tipo de navegador; y,'],
        ['Sistema operativo.'],
      ),
      p('El visitante puede configurar su navegador para rechazar o eliminar cookies; sin embargo, algunas funcionalidades del sitio podrían verse afectadas.'),
    );
  }

  blocks.push(
    h2({ strong: 'VIII. Aceptación de los términos' }),
    p('El uso de este sitio web implica la aceptación plena de esta Política de Privacidad.'),
    p('Si el usuario no está de acuerdo con los términos aquí establecidos, deberá abstenerse de utilizar el sitio o de proporcionar información personal.'),
  );

  return {
    id: 'integral',
    title: 'Política de Privacidad',
    subtitle: ['Fundación Humanismo Evolutivo', 'Transpersonal'],
    updatedLine: `Última actualización: ${resolvedOrMarker(legalPlaceholders.integralNoticeUpdatedAt, legalMarkers.integralNoticeUpdatedAt)}`,
    blocks,
  };
}

export function simplifiedNotice(): LegalDocument {
  const blocks: Block[] = [
    p(...responsibleSentence()),
    h2({ strong: '¿Qué datos recabamos?' }),
    p('nombre completo y datos de contacto (correo electrónico, número telefónico), información profesional o datos de identificación digital (cookies, dirección IP, tipo de navegador, ubicación aproximada); en caso de donaciones: información necesaria para procesar pagos de manera segura, gestionada por proveedores certificados.'),
  ];
  const sensitive = legalPlaceholders.sensitiveData?.trim();
  if (sensitive) {
    blocks.push(p(`Existe la posibilidad de recabar en algún momento algunos datos sensibles como: ${sensitive} , para los cuales solicitaremos de tu consentimiento expreso.`));
  }
  blocks.push(
    h2({ strong: '¿Para qué las usamos?' }),
    p({ strong: 'Finalidades primarias, necesarias para el servicio:' }, ' Registro en nuestra base datos; cumplir obligaciones legales y administrativas derivadas de nuestras operaciones; integrar el expediente de identificación y concentración de información general; mejorar la experiencia de navegación y el funcionamiento del sitio web.'),
    p({ strong: 'Finalidades secundarias que requieren su consentimiento:' }, ' Gestionar la comunicación y participación en programas, eventos y actividades de la Fundación; brindar información sobre proyectos, publicaciones y campañas sociales, educativas o culturales; mercadotecnia, publicidad o prospección comercial y en específico; Invitarlo a eventos, foros, reuniones organizadas por la Fundación.'),
    p('Si no desea que sus datos sean tratados para las finalidades secundarias puede manifestarlo escribiendo al humanismoevolutivo@gmail.com'),
    h2({ strong: '¿Dónde puedo consultar el Aviso Integral?' }),
    p('Puede consultar nuestro ', { link: 'Aviso de Privacidad Integral', href: PRIVACY_PATH }, ' en nuestra página web www.humanismoevolutivo.com y en nuestro domicilio.'),
  );
  return {
    id: 'simplified',
    title: 'AVISO DE PRIVACIDAD SIMPLIFICADO',
    subtitle: [],
    updatedLine: `Última actualización: ${legalDates.simplifiedNotice}.`,
    blocks,
  };
}

export function termsDocument(): LegalDocument {
  return {
    id: 'terms',
    title: 'Términos y Condiciones de Uso',
    subtitle: ['Fundación Humanismo Evolutivo', 'Transpersonal'],
    updatedLine: `Última actualización: ${legalDates.terms}`,
    blocks: [
      p('El presente documento establece los Términos y Condiciones de Uso del sitio web www.humanismoevolutivo.com  (en adelante, "el Sitio"), propiedad de Fundación Humanismo Evolutivo (en adelante, "la Fundación").'),
      p('La utilización de este sitio y de cualquiera de las aplicaciones del mismo constituye el pleno y expreso consentimiento por parte del usuario (en adelante “el usuario”) para observar y sujetarse respecto de cada uno de los términos y condiciones que aquí se contienen, así como respecto de las políticas de privacidad, políticas de seguridad y, en su caso, cualesquiera otros documentos que conformen parte o regulen la participación del usuario en este sitio. En el supuesto que cualquiera de los términos a los que habrá de sujetarse el usuario cuando acceda a este sitio sean contrarios a sus intereses, deberá abstenerse de hacer uso de este.'),
      h2({ strong: '1.Objeto del Sitio' }),
      p('El Sitio tiene como finalidad difundir la misión, visión, actividades, proyectos y contenidos educativos, culturales, sociales y de desarrollo humano promovidos por Fundación Humanismo Evolutivo.'),
      p('Asimismo, puede servir como medio de comunicación, contacto, registro o colaboración con la Fundación y sus programas.'),
      h2({ strong: '2.Aceptación de los Términos' }),
      p('El acceso, navegación y uso del Sitio implica la aceptación expresa e incondicional de los presentes Términos y Condiciones, así como de la Política de Privacidad publicada en el mismo.'),
      p('El Usuario reconoce haber leído y comprendido estos documentos antes de utilizar el Sitio.'),
      h2({ strong: '3.Uso permitido' }),
      p('El Usuario se compromete a utilizar el Sitio y sus contenidos de manera responsable, ética y conforme a la ley, evitando cualquier acción que pueda:'),
      ul(
        ['Dañar, sobrecargar, inutilizar o afectar el funcionamiento del Sitio.'],
        ['Suplantar la identidad de otras personas o instituciones.'],
        ['Introducir virus, programas maliciosos o cualquier código informático destinado a alterar los sistemas del Sitio o de terceros.'],
        ['Utilizar los contenidos del Sitio con fines comerciales, políticos o contrarios a la misión de la Fundación.'],
      ),
      p({ strong: 'La Fundación se reserva el derecho de restringir o cancelar el acceso al Sitio a cualquier Usuario que infrinja estas condiciones.' }),
      h2({ strong: '4.Propiedad intelectual' }),
      p('Todo el contenido del Sitio - incluyendo textos, imágenes, fotografías, gráficos, logotipos, videos, audios, documentos, materiales descargables y diseños - es propiedad de Fundación Humanismo Evolutivo o se utiliza con la autorización correspondiente de sus titulares.'),
      p('Queda estrictamente prohibida, ya sea en forma total o parcial, su reproducción, distribución, modificación o uso sin autorización previa y por escrito de la Fundación.'),
      p('El uso legítimo de los materiales está limitado a fines informativos, educativos y no comerciales, siempre citando la fuente "Fundación Humanismo Evolutivo".'),
      h2({ strong: '5.Enlaces externos' }),
      p('El Sitio puede contener enlaces a sitios de terceros con el fin de facilitar el acceso a información adicional.'),
      p('La Fundación no controla ni se hace responsable del contenido, políticas o prácticas de privacidad de dichos sitios.'),
      p('La inclusión de estos enlaces no implica patrocinio, respaldo o asociación alguna con los responsables de dichos portales.'),
      h2({ strong: '6.Donaciones y colaboraciones' }),
      p('En caso de que el Sitio ofrezca opciones para realizar donaciones en línea, éstas se efectuarán mediante plataformas seguras y certificadas.'),
      p('La Fundación no almacena información financiera ni bancaria de los donantes.'),
      p('El Usuario deberá revisar las políticas de privacidad y condiciones de las plataformas de pago antes de realizar cualquier transacción.'),
      p('Todas las donaciones son voluntarias y destinadas a los fines sociales, culturales y educativos establecidos en los estatutos de la Fundación.'),
      h2({ strong: '7.Responsabilidad' }),
      p('La Fundación no garantiza que el Sitio funcione sin interrupciones o errores técnicos, aunque realiza esfuerzos razonables para mantenerlo en buen estado y actualizado.'),
      p('El uso del Sitio se realiza bajo la responsabilidad del Usuario.'),
      p('La Fundación no será responsable de daños o perjuicios derivados del uso o imposibilidad de uso del Sitio, ni de los contenidos proporcionados por terceros.'),
      h2({ strong: '8.Protección de datos personales' }),
      p('El tratamiento de los datos personales recabados a través del Sitio se rige por la Política de Privacidad disponible en www.humanismoevolutivo.com'),
      p('Al utilizar el Sitio, el Usuario acepta expresamente el tratamiento de sus datos conforme a lo establecido en dicha política.'),
      h2({ strong: '9.Modificaciones' }),
      p('La Fundación podrá modificar en cualquier momento los presentes Términos y Condiciones.'),
      p('Cualquier cambio será publicado en esta misma sección, indicando la fecha de actualización.'),
      p('El uso continuado del Sitio después de los cambios constituye la aceptación de los nuevos términos.'),
      h2({ strong: '10.Legislación aplicable y jurisdicción' }),
      p('Estos Términos y Condiciones se rigen por las leyes de los Estados Unidos Mexicanos.'),
      p('Cualquier controversia que derive de la interpretación o aplicación de los mismos será resuelta ante los tribunales competentes de Quintana Roo, México, renunciando las partes a cualquier otro fuero que pudiera corresponderles por razón de su domicilio presente o futuro.'),
      h2({ strong: '11.Contacto' }),
      p('Para cualquier duda, comentario o solicitud relacionada con estos Términos y Condiciones, el Usuario puede escribir a:'),
      p({ strong: 'humanismoevolutivo@gmail.com' }),
      p('www.humanismoevolutivo.com'),
    ],
  };
}

const draftTokens = ['checar', 'CHECAR', 'pendiente', '<mark', '~~'];

/** Drafting notes that must not survive into rendered legal text. Markers are allowed. */
export function legalDraftMarks(text: string) {
  const withoutMarkers = text.replace(/\[PENDIENTE:[^\]]*\]/g, '');
  return draftTokens.filter(token => withoutMarkers.includes(token) || ((token === '<mark' || token === '~~') && text.includes(token)));
}
