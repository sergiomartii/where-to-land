import { useState } from 'react';

const NSW_TRAINING = 'https://www.nsw.gov.au/business-and-economy/liquor-and-gaming/training/find-a-training-provider';
const SYDNEY_WHITE = 'https://www.edway.edu.au/courses/white-card/sydney';

const COURSES = {
  Queensland: [
    ['RSA · Servicio de alcohol', '26,99 AUD', 'Busca la unidad SITHFAB021 y el Statement of Attainment de un centro registrado. Queensland exige que el personal al que aplica la norma complete la formación en los 30 días siguientes al inicio del empleo.', 'https://www.business.qld.gov.au/industries/hospitality-tourism-sport/liquor-gaming/liquor/training/rsa/certification', 'https://galaxytraining.com.au/rsa-online', 'Galaxy Training'],
    ['RSG · Tareas de juego', '26,99 AUD', 'Para tareas de juego en establecimientos autorizados. Queensland exige completar la formación en los tres meses siguientes al inicio del empleo.', 'https://www.business.qld.gov.au/industries/hospitality-tourism-sport/liquor-gaming/liquor/training/gaming/rsg', 'https://galaxytraining.com.au/rsg-online/', 'Galaxy Training'],
    ['White Card · Construcción', '99 AUD', 'Completa la inducción de seguridad CPCWHS1001. La tarifa de ejemplo corresponde a una sesión presencial entre semana en Brisbane.', 'https://www.worksafe.qld.gov.au/licensing-and-registrations/work-health-and-safety-licences/what-licence-do-i-need/general-construction-induction', 'https://bluedogtraining.com.au/en-au/white-card-queensland', 'Blue Dog Training'],
  ],
  'New South Wales': [
    ['RSA · Servicio de alcohol', '149 AUD', 'Haz el curso específico de NSW con un proveedor aprobado. Después solicita la tarjeta de competencia. La tasa de la primera tarjeta está incluida en el curso.', 'https://www.nsw.gov.au/business-and-economy/liquor-and-gaming/training/competency-cards', 'https://galaxytraining.com.au/rsa-online-nsw/', 'Galaxy Training · RSA NSW'],
    ['RCG · Tareas de juego', '139 AUD', 'En NSW se llama Responsible Conduct of Gambling. Inscríbete con un proveedor aprobado y solicita la tarjeta o añade la acreditación a la que ya tengas.', 'https://www.nsw.gov.au/business-and-economy/liquor-and-gaming/training/responsible-conduct-gambling', 'https://www.shortcoursesau.edu.au/gaming-course/nsw/sydney', 'Short Courses Australia'],
    ['White Card · Construcción', '117 AUD', 'Completa CPCWHS1001 con un centro registrado. SafeWork NSW exige 100 puntos de identificación. Comprueba los documentos antes de reservar.', 'https://www.safework.nsw.gov.au/licences-and-registrations/white-cards', SYDNEY_WHITE, 'Edway · sesión presencial'],
  ],
  Victoria: [
    ['RSA · Servicio de alcohol', '51 AUD', 'Elige un curso aprobado por Liquor Control Victoria. Si ya tienes un RSA de otro estado, comprueba si puedes hacer el curso puente gratuito.', 'https://www.vic.gov.au/rsa-training', 'https://www.edway.edu.au/courses/rsa/melbourne', 'Edway · RSA Victoria'],
    ['RSG · Tareas de juego', 'Gratis', 'Victoria ofrece su propia formación y tiene un portal de inscripción específico. Completa el módulo en línea durante el primer mes y coordina el módulo presencial con el centro de trabajo dentro de los primeros seis meses.', 'https://www.vgccc.vic.gov.au/reminder-rsg-training-requirements', 'https://rsgonline.vic.gov.au/', 'Portal oficial RSG'],
    ['White Card · Construcción', '129 AUD', 'Reserva una inducción presencial CPCWHS1001 con un centro aprobado por WorkSafe Victoria. El ejemplo corresponde al centro de Melbourne CBD.', 'https://www.worksafe.vic.gov.au/construction-induction-training-white-card', 'https://www.edway.edu.au/courses/white-card/melbourne-cbd?mode=in-person&state=VIC&venue=melbourne-cbd', 'Edway · sesión presencial'],
  ],
};

const MOBILE = [
  ['amaysim', 'Optus', '22 AUD / 28 días', 'La opción más barata de esta tabla. Comprueba la red Optus en tu destino.',
    'https://www.amaysim.com.au/sim-plans/28-day-sim-plans/22-starter-pack', 'https://www.amaysim.com.au/about/coverage'],
  ['ALDI Mobile', 'Telstra mayorista', '28 AUD / 30 días', 'Opción económica si hay señal mayorista en tu dirección. Usa su propio mapa para zonas rurales.',
    'https://www.aldimobile.com.au/collections/5g-plans', 'https://www.aldimobile.com.au/pages/coverage'],
  ['Boost Mobile', 'Telstra prepago', '28 AUD / 28 días', 'Primera opción que comprobaría para una granja o un pueblo remoto si quieres gastar menos que con el plan Telstra de la tabla.',
    'https://boost.com.au/prepaid-plans/28-prepaid-plan', 'https://boost.com.au/coverage'],
  ['Optus', 'Optus', '39 AUD / 28 días', 'Consulta el mapa si te alojas en una ciudad o en un centro regional. Comprueba el precio de recarga al contratar.',
    'https://www.optus.com.au/prepaidplans', 'https://www.optus.com.au/living-network/coverage'],
  ['Vodafone', 'Vodafone / TPG', '40 AUD / 28 días', 'Comprueba la señal en tus direcciones y en los trayectos regionales que vayas a hacer.',
    'https://www.vodafone.com.au/prepaid/plans/40-plus', 'https://www.vodafone.com.au/network/coverage-checker'],
  ['Telstra', 'Telstra', '44 AUD / 28 días', 'Junto con Boost, es la primera red que comprobaría para zonas remotas. Busca la ubicación exacta en su mapa.',
    'https://www.telstra.com.au/prepaid/mobile-plans', 'https://www.telstra.com.au/coverage-networks/our-coverage'],
];

const BANK_ACCOUNTS = [
  ['NAB Classic Banking', '0 AUD al mes',
    'Sin depósito mínimo mensual. Para el proceso de recién llegados, NAB pide que el pasaporte y el visado sigan vigentes al menos seis meses desde la visita a la sucursal. Lleva también una dirección y un móvil australianos.',
    'https://www.nab.com.au/personal/banking-in-australia'],
  ['ING Orange Everyday', '0 AUD al mes',
    'Exige tener al menos 18 años, ser residente fiscal en Australia y disponer de dirección residencial y móvil australianos. Comprueba que cumples esas condiciones antes de solicitarla.',
    'https://www.ing.com.au/everyday-banking.html'],
  ['Westpac Choice', '0 AUD al mes si cumples una exención',
    'Exención durante los primeros 12 meses para nuevos llegados elegibles. También aplica, entre otros casos, si tienes menos de 41 años o ingresas al menos 2.000 AUD al mes. Cuota habitual de 5 AUD al mes.',
    'https://www.westpac.com.au/international-travel/new-to-australia/choice-new-arrivals/'],
  ['CommBank Everyday Smart Access', '0 AUD al mes si cumples una exención',
    'Exención inicial de 12 meses al solicitarla por el canal para recién llegados. También aplica, entre otros casos, si tienes menos de 30 años o ingresas al menos 2.000 AUD al mes. Cuota habitual de 4 AUD al mes.',
    'https://www.commbank.com.au/moving-to-australia.html'],
];

function BankingGuide() {
  return (
    <section aria-labelledby="banking-guide-heading">
      <h3 id="banking-guide-heading">Abre una cuenta bancaria para la nómina</h3>
      <ol>
        <li>Elige una cuenta corriente con tarjeta de débito. Si la verificación en línea no acepta tus documentos, acude a una sucursal.</li>
        <li>Lleva tu <strong>pasaporte original</strong> y la <strong>carta de concesión del visado 417 o 462</strong>. Ten a mano tu fecha de llegada, dirección en Australia, móvil, correo y número de identificación fiscal de cada país donde seas residente fiscal, si corresponde. Confirma si el banco acepta tu dirección temporal y si pide documentación adicional.</li>
        <li>Tras verificar tu identidad, activa la tarjeta y entrega el BSB y el número de cuenta a tu empleador para cobrar la nómina. Si todavía esperas tu TFN australiano, pregunta si puedes añadirlo después.</li>
      </ol>
      <aside className="notice" aria-labelledby="hostel-banking-heading">
        <h4 id="hostel-banking-heading">¿Estás viviendo en un hostal?</h4>
        <p>Tu <strong>dirección temporal</strong> indica dónde te alojas en Australia. Tu <strong>residencia fiscal</strong> depende de tu situación personal. Según la ATO, la mayoría de quienes llegan con una Working Holiday son residentes fiscales extranjeros. Declara al banco la residencia fiscal que te corresponda.</p>
        <ul>
          <li><strong>Si ya estás en Australia.</strong> Westpac admite una dirección australiana temporal en su solicitud para recién llegados. Pregunta si acepta tu hostal como domicilio y si la confirmación de reserva sirve como comprobante. Confirma cómo recibir la tarjeta si vas a mudarte pronto.</li>
          <li><strong>Si todavía estás preparando el viaje.</strong> CommBank permite iniciar la solicitud sin dirección australiana. Para tener acceso completo a la cuenta, tendrás que facilitar una dirección residencial australiana cuando verifiques tu identidad en sucursal. Pregunta allí si aceptan tu alojamiento temporal.</li>
        </ul>
        <p>Puedes hacer esta pregunta en la sucursal.</p>
        <blockquote lang="en">I’ve just arrived on a Working Holiday visa and I’m staying at a hostel. Can I use it as my temporary residential address? What proof do you need, and how can I receive my debit card?</blockquote>
        <p className="source-links">
          <a href="https://www.ato.gov.au/individuals-and-families/coming-to-australia-or-going-overseas/coming-to-australia/australian-residency-if-you-re-on-a-working-holiday-or-visit">Residencia fiscal · ATO</a>
          <a href="https://www.westpac.com.au/international-travel/new-to-australia/choice-new-arrivals/">Dirección temporal · Westpac</a>
          <a href="https://www.commbank.com.au/moving-to-australia.html">Apertura para recién llegados · CommBank</a>
        </p>
      </aside>
      <div className="grid">
        {BANK_ACCOUNTS.map(([name, fee, conditions, link]) => (
          <article className="zone" key={name}>
            <h4>{name}</h4>
            <p><strong>{fee}</strong></p>
            <p>{conditions}</p>
            <a href={link}>Consultar requisitos y solicitar {name}</a>
          </article>
        ))}
      </div>
      <p className="muted">Cuotas de mantenimiento consultadas el <time dateTime="2026-12-13">13 de diciembre de 2026</time>. Consulta por separado las tarifas de cajeros, pagos en otra moneda y transferencias internacionales.</p>
      <p className="source-links">
        <a href="https://moneysmart.gov.au/banking/transaction-accounts-and-debit-cards">Comparar comisiones · Moneysmart</a>
        <a href="https://www.commbank.com.au/banking/everyday-account-smart-access.html">Tarifas habituales de CommBank</a>
      </p>
    </section>
  );
}

function GuideTopic({ title, children }) {
  return (
    <details name="arrival-topics" className="guide-topic">
      <summary>{title}</summary>
      <div className="guide-topic-body">{children}</div>
    </details>
  );
}

function SuperGuide() {
  return (
    <section aria-labelledby="super-guide-heading">
      <h3 id="super-guide-heading">Superannuation y datos para tu primer trabajo</h3>
      <p>La <em>superannuation</em> o <em>super</em> es el ahorro para la jubilación. Si cumples los requisitos como empleado, también con una Working Holiday 417 o 462, tu empleador aporta a un fondo a tu nombre. La aportación mínima general es el 12 % de los ingresos que computan para la super.</p>
      <p className="source-links">
        <a href="https://www.ato.gov.au/individuals-and-families/super-for-individuals-and-families/super/temporary-residents-and-superannuation/how-superannuation-applies-to-temporary-residents">Super para residentes temporales · ATO</a>
        <a href="https://www.ato.gov.au/businesses-and-organisations/super-for-employers/about-payday-super">Tasa y normativa vigente · ATO</a>
      </p>
      <h4>Cómo elegir un fondo con la Working Holiday</h4>
      <ol>
        <li>Si ya tienes un fondo australiano, puedes indicar ese mismo fondo a tu nuevo empleador. Así evitas pagar comisiones en varias cuentas.</li>
        <li>Si buscas tu primer fondo, comprueba los requisitos de alta. Compara las comisiones fijas en AUD, las comisiones de inversión y el coste y la cobertura del seguro. Con un saldo pequeño, las comisiones fijas pesan más. Compara opciones de inversión similares y revisa cómo consultar tus aportaciones.</li>
        <li>Si eres elegible, comunica tu elección a la empresa. Si no eliges, el empleador consultará si ya tienes un fondo vinculado a tu nombre a través de la ATO. Si no hay ninguno, suele usar su fondo por defecto.</li>
      </ol>
      <p className="source-links">
        <a href="https://moneysmart.gov.au/how-super-works/choosing-a-super-fund">Cómo comparar fondos · Moneysmart</a>
        <a href="https://www.ato.gov.au/individuals-and-families/super-for-individuals-and-families/super/choosing-a-super-fund">Elección y fondo vinculado · ATO</a>
      </p>
      <h4>Qué datos dar a tu empleador</h4>
      <ul>
        <li><strong>Identidad y visado.</strong> Ten a mano tu pasaporte y los datos del 417 o 462 para acreditar tu derecho a trabajar.</li>
        <li><strong>Nómina e impuestos.</strong> Facilita el nombre del titular de la cuenta, el BSB y el número de cuenta. Completa la declaración de TFN e indica tu condición de Working Holiday Maker.</li>
        <li><strong>Fondo de super.</strong> Rellena el formulario de elección con el nombre y ABN del fondo, el USI del producto de super y tu número de afiliación. Pide esos datos a tu fondo. El USI de super identifica el producto al que irá el dinero. El USI de estudiante identifica tu formación.</li>
      </ul>
      <p className="source-links">
        <a href="https://www.fairwork.gov.au/starting-employment/before-starting-employment">Antes del primer empleo · Fair Work</a>
        <a href="https://www.ato.gov.au/forms-and-instructions/superannuation-standard-choice-form">Formulario de elección del fondo · ATO</a>
      </p>
      <p>Cuando salgas de Australia y tu visado temporal deje de estar vigente, podrías solicitar el DASP para recuperar la super si cumples los requisitos. Para una Working Holiday, la ATO aplica generalmente el 65 % a la parte imponible del pago.</p>
      <a href="https://www.ato.gov.au/individuals-and-families/super-for-individuals-and-families/super/temporary-residents-and-superannuation/departing-australia-superannuation-payment-dasp">Consultar requisitos y solicitar el DASP</a>
    </section>
  );
}

export function ArrivalGuide() {
  const [state, setState] = useState('Queensland');
  return (
    <section className="panel arrival-guide" aria-labelledby="arrival-guide-heading">
      <h2 id="arrival-guide-heading">Guía de llegada a Australia</h2>
      <p className="muted">Qué hacer los primeros días con una Working Holiday 417 o 462.</p>

      <GuideTopic title="Trámites y derecho a trabajar">
        <div className="grid">
          <article className="zone">
            <h4>Comprueba tu derecho a trabajar</h4>
            <p>Tu visado 417 o 462 vigente ya da derecho a trabajar con sus condiciones. Consulta VEVO con tu pasaporte y número de referencia. Revisa la regla de seis meses con un empleador y sus excepciones.</p>
            <p className="source-links">
              <a href="https://immi.homeaffairs.gov.au/visas/already-have-a-visa/check-visa-details-and-conditions">Consultar VEVO</a>
              <a href="https://immi.homeaffairs.gov.au/visa-conditions-subsite/Pages/permission-to-work-longer-than-6-months-with-one-employer.aspx">Regla de seis meses</a>
            </p>
          </article>
          <article className="zone">
            <h4>Solicita tu TFN</h4>
            <p>El Tax File Number es tu número fiscal. Pídelo gratis a la ATO cuando ya estés en Australia y completa la declaración de TFN cuando te contraten.</p>
            <a href="https://www.ato.gov.au/forms-and-instructions/tfn-application-for-permanent-migrants-and-temporary-visitors">Solicitar el TFN</a>
          </article>
        </div>
      </GuideTopic>
      <GuideTopic title="Banco y cuenta para la nómina">
        <BankingGuide />
      </GuideTopic>
      <GuideTopic title="Superannuation y primer trabajo">
        <SuperGuide />
      </GuideTopic>

      <GuideTopic title="Línea móvil y cobertura">
        <p>Un prepago te permite empezar con SIM física o eSIM si tu móvil es compatible. Ten a mano tu identificación para activarlo. Para un trabajo remoto, comprueba la dirección del alojamiento, la del trabajo y el trayecto. Pregunta al empleador qué red recibe allí.</p>
        <p className="source-links">
          <a href="https://www.acma.gov.au/id-checks-prepaid-mobiles">Identificación al activar un prepago</a>
          <a href="https://www.accc.gov.au/consumers/telecommunications-and-internet/choosing-a-mobile-phone-service">Cómo comparar cobertura · ACCC</a>
          <a href="https://www.accc.gov.au/by-industry/telecommunications-and-internet/mobile-services-regulation/mobile-infrastructure-report/mobile-infrastructure-report-2026">Informe de redes · ACCC</a>
        </p>
        <div className="grid">
          {MOBILE.map(([brand, network, price, advice, plan, coverage]) => (
            <article className="zone" key={brand}>
              <h4>{brand}</h4>
              <p><strong>{price}</strong> · {network}</p>
              <p>{advice}</p>
              <p className="source-links"><a href={plan}>Ver plan</a><a href={coverage}>Mapa de cobertura</a></p>
            </article>
          ))}
        </div>
        <p className="muted">Ejemplos de recarga sin descuentos iniciales. Los planes tienen distintas cantidades de datos y condiciones.</p>
      </GuideTopic>
      <GuideTopic title="Cursos y número de estudiante USI">
        <p>Busca el RSA si vas a servir alcohol, el RSG o RCG si el puesto implica tareas de juego y la White Card si vas a trabajar en una obra. Elige el estado donde trabajarás antes de pagar.</p>
        <aside className="notice" aria-labelledby="usi-heading">
          <h4 id="usi-heading">USI · Tu número de estudiante</h4>
          <p><strong>Necesitas un USI para obtener el certificado de cualquier curso de formación profesional reconocido a nivel nacional en Australia.</strong> Esto incluye cursos como el RSA, el RSG o RCG acreditado y la White Card. El Unique Student Identifier es gratuito y te sirve de por vida.</p>
          <ol>
            <li>Después de entrar en Australia, abre el portal oficial con tu pasaporte extranjero y tu visado australiano.</li>
            <li>Comprueba si ya tienes un USI. Si es tu primer curso y aún no tienes uno, créalo gratis.</li>
            <li>Guarda el número y facilítaselo al centro de formación cuando te lo pida. Si reservas desde fuera de Australia, avisa al centro de que lo aportarás al llegar.</li>
          </ol>
          <p className="source-links">
            <a href="https://www.usi.gov.au/students/create-your-usi">Crear mi USI gratis</a>
            <a href="https://www.usi.gov.au/students/find-your-usi">Recuperar mi USI</a>
            <a href="https://www.usi.gov.au/students/international-students-and-students-studying-overseas">USI con pasaporte extranjero</a>
          </p>
        </aside>
        <label className="field">Estado donde vas a trabajar
          <select value={state} onChange={event => setState(event.target.value)}>
            {Object.keys(COURSES).map(name => <option key={name}>{name}</option>)}
          </select>
        </label>
        <div className="grid" aria-label={`Cursos en ${state}`} role="group">
          {COURSES[state].map(([title, price, advice, rules, enrol, provider]) => (
            <article className="zone" key={title}>
              <h4>{title}</h4>
              <p><strong>{price}</strong></p>
              <p>{advice}</p>
              <p className="source-links"><a href={rules}>Requisitos oficiales</a><a href={enrol}>Inscripción · {provider}</a></p>
            </article>
          ))}
        </div>
        {state === 'New South Wales' && <p><a href={NSW_TRAINING}>Buscar proveedores aprobados de RSA y RCG en NSW</a></p>}
        {state === 'Victoria' && <p><a href="https://www.vic.gov.au/approved-rsa-course-providers">Buscar proveedores aprobados de RSA en Victoria</a></p>}
        <p className="muted">Precios publicados consultados el <time dateTime="2026-12-13">13 de diciembre de 2026</time>. Confirma el total, la modalidad y los requisitos de identificación al reservar.</p>
      </GuideTopic>
      <GuideTopic title="Certificados si cambias de estado">
        <section aria-labelledby="interstate-certificates-heading">
          <h3 id="interstate-certificates-heading">¿Qué certificados sirven si cambias de estado?</h3>
          <div className="grid">
            <article className="zone">
              <h4>White Card · Válida en toda Australia</h4>
              <p>Los estados y territorios reconocen una White Card válida emitida en otra jurisdicción australiana. Puedes usar la misma tarjeta al mudarte.</p>
              <a href="https://www.safeworkaustralia.gov.au/safety-topic/industry-and-business/construction/working-construction-site">Reconocimiento nacional · Safe Work Australia</a>
            </article>
            <article className="zone">
              <h4>RSA · Depende del estado y del puesto</h4>
              <p><strong>Queensland</strong> acepta el Statement of Attainment de la unidad nacional de RSA obtenido en otro estado. <strong>New South Wales</strong> admite certificados interestatales aprobados para ciertos trabajos temporales si cumples sus condiciones. Si te mudas permanentemente a NSW o trabajas en seguridad o como RSA marshal, necesitas completar el curso puente y obtener la tarjeta de competencia de NSW para reconocer tu RSA interestatal. <strong>Victoria</strong> exige el certificado local para los puestos sujetos a su norma y ofrece un curso puente gratuito a quienes cumplan los requisitos.</p>
              <p className="source-links">
                <a href="https://www.business.qld.gov.au/industries/hospitality-tourism-sport/liquor-gaming/liquor/training/rsa/certification">RSA en Queensland</a>
                <a href="https://www.nsw.gov.au/business-and-economy/liquor-and-gaming/training/rsa-bridging">Curso puente de NSW</a>
                <a href="https://www.vic.gov.au/rsa-training">Reconocimiento en Victoria</a>
              </p>
            </article>
            <article className="zone">
              <h4>RSG o RCG · Comprueba la acreditación local</h4>
              <p><strong>Queensland</strong> acepta el Statement of Attainment de la unidad nacional de juego responsable. <strong>New South Wales</strong> exige su RCG con un proveedor aprobado para trabajar con máquinas de juego. <strong>Victoria</strong> requiere sus propios módulos gratuitos para el personal al que aplica la norma. Antes de pagar un paquete RSA y RSG, comprueba la validez de cada certificado en el destino.</p>
              <p className="source-links">
                <a href="https://www.business.qld.gov.au/industries/hospitality-tourism-sport/liquor-gaming/liquor/training/gaming/rsg">RSG en Queensland</a>
                <a href="https://www.nsw.gov.au/business-and-economy/liquor-and-gaming/training/responsible-conduct-gambling">RCG en NSW</a>
                <a href="https://rsgonline.vic.gov.au/">Módulos de Victoria</a>
              </p>
            </article>
          </div>
        </section>
      </GuideTopic>

    </section>
  );
}
