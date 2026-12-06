import type { Lang, Localized } from "@/lib/types";

/**
 * Q&A articles for the blog. Written as general information, not a diagnosis.
 * Each answer opens with a direct, short answer (for readers and for AI search
 * engines), followed by the detail.
 */
export interface Article {
  slug: string;
  /** Matches a category slug in data/categories.ts. */
  categorySlug: string;
  question: Localized;
  short: Localized;
  body: Record<Lang, string[]>;
}

export const articles: Article[] = [
  {
    slug: "check-engine-light",
    categorySlug: "general-repair",
    question: {
      en: "Why is my check engine light on?",
      es: "¿Por qué se enciende la luz de check engine?",
      pt: "Por que a luz do motor (check engine) acende?",
    },
    short: {
      en: "A steady light usually means a fault was stored by the engine computer. A flashing light means a serious misfire: reduce speed and get the car checked soon.",
      es: "Una luz fija suele indicar una falla guardada por la computadora del motor. Si parpadea, hay un fallo de encendido grave: reduce la velocidad y lleva el auto a revisar pronto.",
      pt: "Luz acesa fixa geralmente indica uma falha registrada pela central do motor. Luz piscando indica falha de ignição grave: reduza a velocidade e leve o carro para revisão logo.",
    },
    body: {
      en: [
        "The check engine light is tied to the car's diagnostic system. It can be triggered by something minor, like a loose gas cap, or by a failing oxygen sensor, spark plug or catalytic converter.",
        "Codes can be read with an OBD-II scanner. Many auto parts stores read them for free, and a shop can explain what the code means and whether the repair is urgent.",
        "Do not clear the light and ignore it. Clearing a code without fixing the cause hides the problem and can make the next diagnosis more expensive.",
      ],
      es: [
        "La luz de check engine está ligada al sistema de diagnóstico del auto. Puede encenderse por algo menor, como un tapón de gasolina suelto, o por un sensor de oxígeno, una bujía o un convertidor catalítico con falla.",
        "El código se lee con un escáner OBD-II. Muchas tiendas de autopartes lo leen gratis, y un taller puede explicarte qué significa y si la reparación es urgente.",
        "No borres la luz e ignores el problema. Borrar el código sin corregir la causa oculta la falla y puede encarecer el diagnóstico siguiente.",
      ],
      pt: [
        "A luz de injeção (check engine) está ligada ao sistema de diagnóstico do carro. Ela pode acender por algo simples, como uma tampa do tanque mal fechada, ou por um sensor de oxigênio, uma vela ou o catalisador com defeito.",
        "O código é lido com um scanner OBD-II. Muitas lojas de autopeças fazem a leitura gratuitamente, e uma oficina explica o que o código significa e se o conserto é urgente.",
        "Não apague a luz e ignore o problema. Apagar o código sem corrigir a causa esconde a falha e pode encarecer o próximo diagnóstico.",
      ],
    },
  },
  {
    slug: "ac-blows-warm-air",
    categorySlug: "ac-repair",
    question: {
      en: "Why does my car's air conditioning blow warm air?",
      es: "¿Por qué el aire acondicionado del auto sopla aire tibio?",
      pt: "Por que o ar-condicionado do carro sopra ar quente?",
    },
    short: {
      en: "The most common causes are low refrigerant from a leak, a failed compressor clutch or a blown fuse. In Florida's heat, a weak A/C is worth fixing early.",
      es: "Las causas más comunes son falta de refrigerante por una fuga, un embrague del compresor dañado o un fusible quemado. Con el calor de Florida, conviene arreglar el aire pronto.",
      pt: "As causas mais comuns são falta de gás por vazamento, embreagem do compressor com defeito ou fusível queimado. Com o calor da Flórida, vale resolver logo.",
    },
    body: {
      en: [
        "Refrigerant is not used up in a sealed system, so low refrigerant almost always means a leak. Topping it up without finding the leak only works for a short time.",
        "Other common causes are a failed compressor clutch, a blown fuse, a clogged cabin filter or a condenser blocked by debris. A technician can check pressures and find the leak with dye or an electronic detector.",
        "Avoid DIY recharge cans that contain sealants: they can damage the system and make the repair more expensive.",
      ],
      es: [
        "El refrigerante no se gasta en un sistema cerrado, así que casi siempre la falta indica una fuga. Rellenarlo sin encontrarla solo funciona por poco tiempo.",
        "Otras causas frecuentes son el embrague del compresor dañado, un fusible quemado, un filtro de cabina tapado o un condensador bloqueado por suciedad. Un técnico puede medir presiones y localizar la fuga con tinte o detector electrónico.",
        "Evita los botes de recarga con sellador: pueden dañar el sistema y encarecer la reparación.",
      ],
      pt: [
        "O gás do ar-condicionado não se consome em um circuito fechado, então quase sempre a falta indica vazamento. Completar sem achar o vazamento só resolve por pouco tempo.",
        "Outras causas comuns são embreagem do compressor com defeito, fusível queimado, filtro de cabine entupido ou condensador bloqueado por sujeira. Um técnico mede as pressões e localiza o vazamento com corante ou detector eletrônico.",
        "Evite as latas de recarga com selante: elas podem danificar o sistema e encarecer o conserto.",
      ],
    },
  },
  {
    slug: "why-brakes-squeal",
    categorySlug: "brakes",
    question: {
      en: "Why do my brakes squeal?",
      es: "¿Por qué chirrían mis frenos?",
      pt: "Por que os freios fazem barulho de chiado?",
    },
    short: {
      en: "Squealing is often a wear indicator built into the brake pad. If it comes with grinding, vibration or a softer pedal, have the brakes inspected right away.",
      es: "El chirrido suele ser el indicador de desgaste integrado en la pastilla. Si viene con rechinido, vibración o pedal más blando, revisa los frenos de inmediato.",
      pt: "O chiado geralmente é o indicador de desgaste embutido na pastilha. Se vier com rangido, vibração ou pedal mais mole, leve os freios para checar logo.",
    },
    body: {
      en: [
        "Many pads have a small metal tab that rubs the rotor when the friction material is low. It is designed to squeal as a warning.",
        "Squealing can also come from dust, moisture or glazed pads, especially after rain. It often goes away after a few stops.",
        "Grinding, pulling to one side or a soft pedal are signs of worn pads or rotors and should be checked the same day. Brakes are a safety system, so do not postpone.",
      ],
      es: [
        "Muchas pastillas tienen una pestaña metálica que roza el disco cuando el material de fricción está bajo. Está diseñada para chirriar como aviso.",
        "El chirrido también puede deberse a polvo, humedad o pastillas cristalizadas, sobre todo después de la lluvia. Muchas veces desaparece tras algunas frenadas.",
        "Rechinido fuerte, tirón hacia un lado o pedal blando indican pastillas o discos gastados y deben revisarse ese mismo día. Los frenos son seguridad: no lo pospongas.",
      ],
      pt: [
        "Muitas pastilhas têm uma lâmina metálica que raspa o disco quando o material de atrito está baixo. Ela foi feita para chiar como aviso.",
        "O chiado também pode vir de poeira, umidade ou pastilhas vitrificadas, principalmente depois da chuva. Muitas vezes some depois de algumas freadas.",
        "Rangido forte, puxada para um lado ou pedal mole indicam pastilhas ou discos gastos e devem ser vistos no mesmo dia. Freio é segurança: não adie.",
      ],
    },
  },
  {
    slug: "how-often-change-oil",
    categorySlug: "oil-change",
    question: {
      en: "How often should I change my oil?",
      es: "¿Cada cuánto debo cambiar el aceite?",
      pt: "De quanto em quanto tempo devo trocar o óleo?",
    },
    short: {
      en: "Follow the interval in your owner's manual. Many newer cars using synthetic oil list longer intervals than the old 3,000 miles, but the manual, the oil type and your driving conditions decide.",
      es: "Sigue el intervalo del manual del propietario. Muchos autos nuevos con aceite sintético tienen intervalos más largos que las antiguas 3.000 millas, pero decide el manual, el tipo de aceite y cómo conduces.",
      pt: "Siga o intervalo do manual do proprietário. Muitos carros novos com óleo sintético têm intervalos maiores que as antigas 3.000 milhas, mas o manual, o tipo de óleo e o uso decidem.",
    },
    body: {
      en: [
        "Check the owner's manual or the oil-life monitor on the dashboard. Both are written for your engine.",
        "Short trips, heavy stop-and-go traffic, towing and very hot weather count as severe conditions. Under them, change the oil before the normal interval. Florida's heat counts.",
        "Changing the oil filter with every oil change is standard practice. Keep your receipts: they help with warranty claims and resale.",
      ],
      es: [
        "Revisa el manual del propietario o el indicador de vida del aceite en el tablero. Ambos están hechos para tu motor.",
        "Los viajes cortos, el tráfico con muchas paradas, remolcar y el calor extremo son condiciones severas. En ellas conviene cambiar el aceite antes del intervalo normal. El calor de Florida cuenta.",
        "Cambiar el filtro en cada cambio de aceite es lo habitual. Guarda los recibos: sirven para garantías y para la reventa.",
      ],
      pt: [
        "Confira o manual do proprietário ou o indicador de vida útil do óleo no painel. Os dois são feitos para o seu motor.",
        "Viagens curtas, trânsito com muitas paradas, reboque e calor intenso são condições severas. Nelas, troque o óleo antes do intervalo normal. O calor da Flórida conta.",
        "Trocar o filtro junto com o óleo é o padrão. Guarde as notas: elas ajudam em garantia e na revenda.",
      ],
    },
  },
  {
    slug: "tire-pressure-light",
    categorySlug: "tires",
    question: {
      en: "Why is my tire pressure warning light on?",
      es: "¿Por qué se enciende la luz de presión de las llantas?",
      pt: "Por que a luz de pressão dos pneus acende?",
    },
    short: {
      en: "The light means at least one tire is underinflated, often by 25% or more. Check all four tires cold and fill to the pressure on the driver's door sticker. Florida's temperature swings also change pressure.",
      es: "La luz indica que al menos una llanta tiene poca presión, a menudo un 25% menos o más. Revisa las cuatro en frío e inflálas a la presión de la etiqueta de la puerta del conductor.",
      pt: "A luz indica que pelo menos um pneu está com pouca calibragem, muitas vezes 25% abaixo ou mais. Calibre os quatro com os pneus frios, na pressão da etiqueta da porta do motorista.",
    },
    body: {
      en: [
        "Tire pressure drops about 1 psi for every 10°F drop in temperature, so cold mornings often trigger the light. Check pressures before driving, when the tires are cold.",
        "If the light stays on after filling, or one tire keeps losing air, have it checked for a leak or a sensor fault.",
        "Use the pressure on the driver's door sticker, not the maximum printed on the tire sidewall.",
      ],
      es: [
        "La presión baja aproximadamente 1 psi por cada 10 °F que baja la temperatura, así que las mañanas frías suelen encender la luz. Mide la presión antes de salir, con las llantas frías.",
        "Si la luz sigue encendida tras inflar, o una llanta pierde aire constantemente, revisa si hay fuga o falla en el sensor.",
        "Usa la presión de la etiqueta de la puerta del conductor, no la máxima impresa en el costado de la llanta.",
      ],
      pt: [
        "A pressão cai cerca de 1 psi a cada 10 °F de queda de temperatura, por isso manhãs frias costumam acender a luz. Calibre antes de rodar, com os pneus frios.",
        "Se a luz continuar acesa após calibrar, ou um pneu perde ar sempre, verifique vazamento ou defeito no sensor.",
        "Use a pressão da etiqueta na porta do motorista, não o máximo impresso na lateral do pneu.",
      ],
    },
  },
  {
    slug: "car-pulls-to-one-side",
    categorySlug: "tires",
    question: {
      en: "Why does my car pull to one side?",
      es: "¿Por qué mi auto se va hacia un lado?",
      pt: "Por que o carro puxa para um lado?",
    },
    short: {
      en: "Common causes are uneven tire pressure or wear, a misalignment, or a brake that drags. If the pull gets worse when braking, it may be a brake or suspension problem and needs a prompt inspection.",
      es: "Las causas habituales son presión o desgaste desigual de las llantas, mala alineación o un freno que arrastra. Si el tirón empeora al frenar, puede ser de frenos o suspensión y conviene revisarlo pronto.",
      pt: "As causas comuns são pressão ou desgaste desigual dos pneus, desalinhamento ou freio arrastando. Se a puxada piora ao frear, pode ser freio ou suspensão e vale checar logo.",
    },
    body: {
      en: [
        "Start with the simple checks: equal tire pressure and even tread wear across each axle. Uneven wear often points to alignment.",
        "A sticking brake caliper makes one wheel run hotter and can pull the car toward that side. After a drive, carefully check whether one wheel is much hotter than the others.",
        "Worn ball joints, tie rods or control arm bushings can also cause pulling. A technician should inspect them.",
      ],
      es: [
        "Empieza por lo sencillo: misma presión y desgaste parejo en cada eje. El desgaste irregular suele indicar problema de alineación.",
        "Una pinza de freno trabada hace que una rueda se caliente más y puede jalar el auto hacia ese lado. Tras un recorrido, revisa con cuidado si una rueda está mucho más caliente que las demás.",
        "Rótulas, terminales de dirección o bujes desgastados también causan tirones. Un técnico debe revisarlos.",
      ],
      pt: [
        "Comece pelo simples: mesma pressão e desgaste parelho em cada eixo. Desgaste irregular costuma apontar para alinhamento.",
        "Pinça de freio presa faz uma roda esquentar mais e pode puxar o carro para aquele lado. Depois de rodar, verifique com cuidado se uma roda está bem mais quente que as outras.",
        "Pivôs, terminais de direção ou buchas desgastadas também causam puxada. Um técnico deve avaliar.",
      ],
    },
  },
  {
    slug: "battery-dies-overnight",
    categorySlug: "general-repair",
    question: { en: "Why does my car battery die overnight?", es: "¿Por qué se descarga la batería del auto por la noche?", pt: "Por que a bateria do carro descarrega de um dia para o outro?" },
    short: { en: "Usually a parasitic drain (something stays powered after the car is off), a weak or old battery, or an alternator that is not recharging it. A free battery and charging test at most auto parts stores can tell the difference.", es: "Por lo general, un consumo parásito (algo sigue con corriente con el auto apagado), una batería débil o vieja, o un alternador que no la recarga. Muchas tiendas de autopartes hacen una prueba gratis de batería y carga que distingue las causas.", pt: "Geralmente um consumo parasita (algo continua com energia com o carro desligado), uma bateria fraca ou velha, ou um alternador que não recarrega. Muitas lojas de autopeças fazem um teste gratuito de bateria e carga que diferencia as causas." },
    body: {
      en: ["A battery usually lasts three to five years, and heat in Florida shortens that. A battery that cranks slowly on cold mornings is a warning sign even if it still starts.", "Common drains are interior lights, a trunk or glovebox light that stays on, aftermarket accessories, and a faulty module. A shop can measure the draw with an ammeter to find the circuit.", "If the battery tests fine but the car still goes flat, the charging system is the next suspect. Do not keep jump-starting the car without finding the cause."],
      es: ["Una batería suele durar de tres a cinco años, y el calor de Florida lo acorta. Si arranca lenta en las mañanas frías, es una señal de alerta aunque todavía encienda.", "Consumos comunes: luces interiores, la luz de la cajuela o la guantera que queda encendida, accesorios instalados después de fábrica y algún módulo con falla. Un taller puede medir el consumo con un amperímetro para encontrar el circuito.", "Si la batería pasa la prueba pero el auto se descarga igual, lo siguiente a revisar es el sistema de carga. No sigas pasando corriente sin encontrar la causa."],
      pt: ["Uma bateria costuma durar de três a cinco anos, e o calor da Flórida encurta esse prazo. Se ela gira devagar nas manhãs frias, é um sinal de alerta mesmo que ainda pegue.", "Consumos comuns: luzes internas, luz do porta-malas ou do porta-luvas que fica acesa, acessórios instalados depois de fábrica e algum módulo com defeito. Uma oficina pode medir o consumo com um amperímetro para achar o circuito.", "Se a bateria passa no teste mas o carro continua descarregando, o próximo suspeito é o sistema de carga. Não fique dando partida com cabos sem achar a causa."],
    },
  },
  {
    slug: "transmission-slips",
    categorySlug: "general-repair",
    question: { en: "Why does my car jerk or slip when it shifts gears?", es: "¿Por qué el auto da tirones o patina al cambiar de marcha?", pt: "Por que o carro dá trancos ou patina ao trocar de marcha?" },
    short: { en: "Low or old transmission fluid, worn clutch packs or solenoids, or a software issue are the usual causes. A flashing or warning light, a burning smell or slipping under load means stop driving it hard and get it inspected now.", es: "Lo habitual es fluido de transmisión bajo o viejo, embragues o solenoides desgastados, o un problema de software. Si hay una luz de aviso, olor a quemado o patinaje al acelerar, deja de manejarlo fuerte y llévalo a revisar ya.", pt: "As causas habituais são óleo da transmissão baixo ou velho, discos de embreagem ou solenoides gastos, ou um problema de software. Se houver luz de alerta, cheiro de queimado ou patinação com carga, pare de forçar o carro e leve para revisão agora." },
    body: {
      en: ["Many modern transmissions do not have a dipstick, so a shop checks the fluid level and condition with a scan tool or a specific procedure. Dark or burnt-smelling fluid is a warning sign.", "Some cars need a software update or a relearn after a battery change. Ask whether the vehicle has any transmission service bulletins before paying for internal work.", "Transmission repairs can be costly, so a second opinion helps. Early diagnosis, when the problem is only fluid or a sensor, is usually far cheaper than a rebuild."],
      es: ["Muchas transmisiones modernas no tienen varilla, así que el taller revisa el nivel y el estado del fluido con un escáner o un procedimiento específico. Un fluido oscuro o con olor a quemado es señal de alerta.", "Algunos autos necesitan una actualización de software o un reajuste después de cambiar la batería. Pregunta si el modelo tiene boletines de servicio de transmisión antes de pagar una reparación interna.", "Las reparaciones de transmisión pueden ser caras, así que una segunda opinión ayuda. Un diagnóstico temprano, cuando el problema es solo de fluido o de un sensor, suele costar mucho menos que una reconstrucción."],
      pt: ["Muitos câmbios modernos não têm vareta, então a oficina confere o nível e o estado do óleo com um scanner ou um procedimento específico. Óleo escuro ou com cheiro de queimado é um sinal de alerta.", "Alguns carros precisam de atualização de software ou de reaprendizado depois da troca da bateria. Pergunte se o modelo tem boletins de serviço da transmissão antes de pagar um serviço interno.", "Reparos de câmbio podem ser caros, então uma segunda opinião ajuda. O diagnóstico cedo, quando o problema é só de óleo ou de um sensor, costuma sair muito mais barato que uma revisão completa."],
    },
  },
  {
    slug: "brake-fluid-change",
    categorySlug: "brakes",
    question: { en: "How often should brake fluid be changed?", es: "¿Cada cuánto debe cambiarse el líquido de frenos?", pt: "De quanto em quanto tempo deve-se trocar o fluido de freio?" },
    short: { en: "Many manufacturers recommend replacing brake fluid every two to three years, regardless of mileage, because the fluid absorbs moisture over time. Check your owner's manual for the exact interval.", es: "Muchos fabricantes recomiendan cambiar el líquido de frenos cada dos o tres años, sin importar el kilometraje, porque el líquido absorbe humedad con el tiempo. Revisa el manual del propietario para el intervalo exacto.", pt: "Muitos fabricantes recomendam trocar o fluido de freio a cada dois ou três anos, independentemente da quilometragem, porque ele absorve umidade com o tempo. Confira o manual do proprietário para o intervalo exato." },
    body: {
      en: ["Moisture lowers the fluid's boiling point. Under hard braking, moisture can boil and the pedal feels soft or spongy. Florida's humidity makes this a real concern.", "Brake fluid is checked against a reservoir level and a test strip or meter. Dark fluid is a sign it is due, even before the interval.", "A brake fluid flush is usually a quick, inexpensive service that is often done with a brake inspection or pad replacement."],
      es: ["La humedad baja el punto de ebullición del líquido. Con frenadas fuertes, el agua puede hervir y el pedal se siente blando o esponjoso. La humedad de Florida hace que esto sea un problema real.", "El líquido se revisa con el nivel del depósito y con una tira o medidor de prueba. Un líquido oscuro indica que toca cambiarlo, aunque no haya llegado al intervalo.", "Un cambio de líquido de frenos suele ser un servicio rápido y económico, y muchas veces se hace junto con la revisión de frenos o el cambio de pastillas."],
      pt: ["A umidade reduz o ponto de ebulição do fluido. Em frenagens fortes, a água pode ferver e o pedal fica mole ou esponjoso. A umidade da Flórida torna isso um problema real.", "O fluido é checado pelo nível do reservatório e com uma fita ou medidor de teste. Fluido escuro indica que está na hora da troca, mesmo antes do intervalo.", "A troca do fluido de freio costuma ser um serviço rápido e barato, feito junto com a revisão dos freios ou a troca das pastilhas."],
    },
  },
  {
    slug: "ac-bad-smell",
    categorySlug: "ac-repair",
    question: { en: "Why does my car air conditioning smell bad?", es: "¿Por qué huele mal el aire acondicionado del auto?", pt: "Por que o ar-condicionado do carro cheira mal?" },
    short: { en: "A musty smell usually comes from mold or bacteria on the evaporator or in a dirty cabin air filter. Replacing the cabin filter is often the first step; if the smell stays, the evaporator may need cleaning.", es: "Un olor a humedad suele venir de moho o bacterias en el evaporador o de un filtro de cabina sucio. Cambiar el filtro de cabina suele ser el primer paso; si el olor sigue, puede que haya que limpiar el evaporador.", pt: "Cheiro de mofo geralmente vem de fungos ou bactérias no evaporador ou de um filtro de cabine sujo. Trocar o filtro de cabine costuma ser o primeiro passo; se o cheiro continuar, o evaporador pode precisar de limpeza." },
    body: {
      en: ["Moisture collects in the evaporator when the A/C runs, and it can grow mold if it does not dry out. Running the fan for a minute before turning the car off helps dry the system.", "Cabin air filters are usually easy to access and inexpensive. Check the owner's manual for the location and the replacement interval, especially in humid, dusty or heavy-traffic conditions.", "A sweet smell can mean a coolant leak, and a sharp or burning smell can mean an electrical problem. Those need a technician, not a cleaning spray."],
      es: ["Cuando el A/C funciona, se acumula humedad en el evaporador, y puede formarse moho si no se seca. Dejar el ventilador encendido un minuto antes de apagar el auto ayuda a secar el sistema.", "El filtro de cabina suele ser fácil de cambiar y económico. Revisa el manual para su ubicación e intervalo, sobre todo con humedad, polvo o tráfico pesado.", "Un olor dulce puede indicar fuga de refrigerante, y un olor agudo o a quemado puede ser un problema eléctrico. Esos casos requieren un técnico, no solo un aerosol de limpieza."],
      pt: ["Quando o A/C funciona, a umidade se acumula no evaporador e pode formar mofo se não secar. Deixar o ventilador ligado por um minuto antes de desligar o carro ajuda a secar o sistema.", "O filtro de cabine costuma ser fácil de trocar e barato. Confira o manual para a localização e o intervalo, principalmente com umidade, poeira ou trânsito intenso.", "Cheiro doce pode indicar vazamento de líquido de arrefecimento, e cheiro forte ou de queimado pode ser problema elétrico. Esses casos pedem um técnico, não só um spray de limpeza."],
    },
  },
  {
    slug: "windshield-chip-repair",
    categorySlug: "auto-glass",
    question: { en: "Can a chip in my windshield be repaired?", es: "¿Se puede reparar una astilla en el parabrisas?", pt: "Dá para reparar uma pedra no para-brisa?" },
    short: { en: "Often yes. Small chips, roughly the size of a coin, that are not at the edge and not in the driver's direct line of sight can usually be repaired with resin. Cracks longer than a few inches or chips at the edge usually need replacement.", es: "Muchas veces sí. Las astillas pequeñas, del tamaño aproximado de una moneda, que no estén en el borde ni en la línea de visión directa del conductor, suelen repararse con resina. Las grietas de más de unos centímetros o las astillas en el borde suelen requerir reemplazo.", pt: "Muitas vezes, sim. Pedrinhas pequenas, do tamanho aproximado de uma moeda, que não estejam na borda nem na linha de visão direta do motorista, costumam ser reparadas com resina. Trincas com mais de alguns centímetros ou pedras na borda geralmente pedem a troca." },
    body: {
      en: ["Repair is quicker and cheaper than replacement, and it keeps the factory seal. Do it soon: temperature changes and road vibration can spread a chip into a crack.", "Replacement is needed when damage affects the driver's view, reaches the edge, or is in an area with cameras or sensors that must be recalibrated. Ask whether the vehicle has driver-assistance sensors behind the glass.", "Your insurance may cover glass work, sometimes with a low or no deductible. Check your policy before you book the service."],
      es: ["Reparar es más rápido y barato que reemplazar, y mantiene el sellado original. Hazlo pronto: los cambios de temperatura y la vibración pueden convertir la astilla en una grieta.", "Se necesita reemplazo cuando el daño afecta la visión del conductor, llega al borde o está en una zona con cámaras o sensores que deben recalibrarse. Pregunta si el auto tiene sensores de asistencia detrás del vidrio.", "Tu seguro puede cubrir trabajos de vidrio, a veces con deducible bajo o nulo. Revisa tu póliza antes de agendar el servicio."],
      pt: ["Reparar é mais rápido e barato que trocar, e mantém a vedação original. Faça logo: mudanças de temperatura e a vibração da estrada podem transformar a pedra em trinca.", "A troca é necessária quando o dano afeta a visão do motorista, chega à borda ou fica numa área com câmeras ou sensores que precisam de recalibração. Pergunte se o carro tem sensores de assistência atrás do vidro.", "O seu seguro pode cobrir serviços de vidro, às vezes com franquia baixa ou nula. Confira a apólice antes de agendar."],
    },
  },
  {
    slug: "engine-overheating",
    categorySlug: "general-repair",
    question: { en: "What should I do if my engine overheats?", es: "¿Qué debo hacer si el motor se sobrecalienta?", pt: "O que fazer se o motor superaquecer?" },
    short: { en: "Turn off the A/C, turn the heater on full, and pull over safely as soon as you can. Stop the engine and wait for it to cool before checking the coolant. Never open the radiator or reservoir cap while the engine is hot.", es: "Apaga el A/C, enciende la calefacción al máximo y detente en un lugar seguro lo antes posible. Apaga el motor y espera a que se enfríe antes de revisar el refrigerante. Nunca abras la tapa del radiador o del depósito con el motor caliente.", pt: "Desligue o A/C, ligue o aquecedor no máximo e pare em local seguro assim que possível. Desligue o motor e espere esfriar antes de checar o líquido de arrefecimento. Nunca abra a tampa do radiador ou do reservatório com o motor quente." },
    body: {
      en: ["Continuing to drive an overheating engine can warp the cylinder head or damage the head gasket, which turns a cheap fix into an expensive one.", "Common causes are low coolant from a leak, a failed thermostat, a stuck cooling fan, or a bad water pump. A shop can pressure-test the system to find leaks.", "If the temperature gauge rises again after you top up the coolant, do not drive it. Have it towed or inspected."],
      es: ["Seguir manejando con el motor sobrecalentado puede deformar la culata o dañar la junta, y una falla barata se vuelve cara.", "Causas comunes: poco refrigerante por una fuga, un termostato fallado, un ventilador que no gira o una bomba de agua en mal estado. Un taller puede hacer una prueba de presión del sistema para encontrar fugas.", "Si la aguja de temperatura sube otra vez después de rellenar el refrigerante, no sigas manejando. Llévalo en grúa o a revisar."],
      pt: ["Continuar rodando com o motor superaquecido pode empenar o cabeçote ou danificar a junta, e um conserto barato vira caro.", "Causas comuns: pouco líquido por vazamento, termostato com defeito, ventoinha que não liga ou bomba d'água ruim. Uma oficina pode fazer teste de pressão no sistema para achar vazamentos.", "Se o ponteiro da temperatura subir de novo depois de completar o líquido, não continue rodando. Leve de guincho ou para revisão."],
    },
  },
  {
    slug: "clunk-over-bumps",
    categorySlug: "suspension",
    question: { en: "Why does my car clunk over bumps?", es: "¿Por qué el auto hace un golpe al pasar baches?", pt: "Por que o carro faz barulho de 'toc' em lombadas e buracos?" },
    short: { en: "Worn suspension parts are the usual cause: sway bar links, shock absorbers or struts, ball joints, or rubber bushings. A clunk that gets worse over time or comes with a loose steering feel should be inspected soon.", es: "La causa habitual son piezas de suspensión gastadas: bieletas de barra estabilizadora, amortiguadores o amortiguadores tipo strut, rótulas o bujes de goma. Un golpe que empeora o viene con dirección floja conviene revisarlo pronto.", pt: "A causa habitual são peças de suspensão gastas: bieletas da barra estabilizadora, amortecedores ou coxins, pivôs ou buchas de borracha. Um toc que piora com o tempo ou vem com direção folgada deve ser checado logo." },
    body: {
      en: ["Rubber bushings dry out and crack with age and heat, which lets metal parts knock together. Sway bar links are a common, inexpensive source of a single clunk.", "Ask the shop to check the suspension under load and on a lift. A technician can often find the source by moving each part by hand.", "Worn ball joints and tie rods affect steering and tire wear, so they should not wait. Ask for a quote on the parts that are actually worn, not a full replacement by default."],
      es: ["Los bujes de goma se resecan y agrietan con el tiempo y el calor, y eso permite que piezas metálicas golpeen entre sí. Las bieletas de barra estabilizadora son una causa común y económica de un golpe.", "Pide al taller que revise la suspensión con el auto en el elevador y con carga. Un técnico suele encontrar el origen moviendo cada pieza a mano.", "Rótulas y terminales de dirección gastados afectan la dirección y el desgaste de llantas, así que no conviene esperar. Pide presupuesto de las piezas realmente gastadas, no un reemplazo completo por defecto."],
      pt: ["Buchas de borracha ressecam e racham com o tempo e o calor, e as peças metálicas passam a bater umas nas outras. As bieletas da barra estabilizadora são uma causa comum e barata de um toc.", "Peça à oficina para checar a suspensão no elevador e com o carro sob carga. Um técnico costuma achar a origem movendo cada peça com a mão.", "Pivôs e terminais de direção gastos afetam a direção e o desgaste dos pneus, então não devem esperar. Peça orçamento das peças realmente gastas, e não uma troca completa por padrão."],
    },
  },
];
