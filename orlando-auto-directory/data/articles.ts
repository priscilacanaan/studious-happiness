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
];
