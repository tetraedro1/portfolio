import type { Case } from './types';

/**
 * Real projects, told with what went wrong. Every figure was checked against the
 * code on 27 December 2026; do not change one without checking it again.
 */
export const CASES: Case[] = [
  {
    id: 'pantalla',
    problem:
      'Tengo más de mil fichas en un juego de móvil que no deja exportarlas. La app que usaba para leerlas tardaba unos 19 segundos en cada una, se dejaba datos y duplicaba filas.',
    decisions: [
      'Leer la imagen de la pantalla en el PC, sin depender de otra app.',
      'Comprobar cada lectura con la fórmula del juego. Si no cuadra, no se guarda: un hueco es mejor que un dato inventado.',
      'Que se recupere sola si algo se cierra.',
    ],
    failure:
      'La captura rápida a veces se queda congelada y devuelve una imagen antigua, sin avisar. Ahora, si nada cambia durante 1,2 segundos, el programa la compara con otra captura, más lenta y fiable.',
    result:
      'Lee cada ficha en unos 2 segundos. En el último ensayo, con cierres y cortes provocados a propósito, terminó sola, con 1.095 fichas de 1.095 iguales a las del juego.',
    proof: '1.095 fichas de 1.095',
    madeWith: ['C#', '.NET 10', 'OCR de Windows', 'JavaScript'],
    tests: 'más de 300 pruebas',
    ai: [
      'Escribió casi todo el código y las pruebas.',
      'Midió tiempos y propuso cómo leer cada pantalla.',
    ],
    me: [
      'Decidí sustituir la app anterior y qué tenía que mejorar.',
      'Prohibí que escaneara o borrara por su cuenta.',
      'La probé con mi propia colección y señalé lo que no cuadraba.',
    ],
    links: [],
    whyPrivate: 'El juego no permite automatizarlo. Lo hice para mí y no lo distribuyo.',
  },
  {
    id: 'bot',
    problem:
      'Un servicio publica avisos de compra y venta a cualquier hora. Quería que un programa los siguiera con mis reglas, sin estar yo delante, y que un error no me costara dinero.',
    decisions: [
      'Si un dato es dudoso, no opera y me avisa.',
      'Lo que cuenta es lo que ha pasado en la plataforma, no lo que diga el aviso.',
      'Nada llega a producción sin pasar las pruebas y una búsqueda de claves filtradas.',
    ],
    failure:
      'El historial restaba dos veces las comisiones y no sumaba todas las posiciones: los resultados salían mal. Desde entonces, cada cambio delicado se ensaya antes con el estado real sobre una plataforma simulada.',
    result: 'Funciona 24 horas al día en la nube, con 404 pruebas automáticas.',
    proof: '404 pruebas',
    madeWith: ['Python', 'WebSocket', 'Docker', 'GitHub Actions'],
    tests: '404 pruebas',
    ai: ['Escribió la mayor parte del código.', 'Buscó casos raros y los convirtió en pruebas.'],
    me: [
      'Puse las reglas: cuánto arriesgar, cuándo entrar y cuándo no.',
      'Exigí que cada cambio llevara su prueba.',
      'Comparé sus operaciones con las reales.',
    ],
    links: [],
    whyPrivate: 'Mueve dinero real.',
  },
  {
    id: 'equipo',
    problem:
      'En Ingeniería del Software II, seis compañeros construimos un sistema para gestionar pruebas de radiología: citas, agendas, informes. Es un proyecto de clase, no lo usa ningún hospital.',
    decisions: [
      'Escribir cada decisión de arquitectura con su motivo, para no discutirla dos veces.',
      'Fijar cómo se calcula cada métrica antes de programarla.',
    ],
    failure:
      'Mis informes necesitaban datos de módulos ya cerrados. Cambiar sus contratos rompía las pruebas de mis compañeros, así que añadí consultas con una respuesta vacía por defecto. También abrí tareas que ya tenía otro compañero, y las cerré.',
    result:
      'Mis dos partes, los informes operativos y las estadísticas globales, se integraron con sus pruebas.',
    proof: 'se integraron con sus pruebas',
    madeWith: ['Java 21', 'Maven', 'JUnit', 'GitHub Actions'],
    tests: null,
    ai: [
      'Ayudó a implementar, con la norma del equipo: la IA implementa, el humano diseña y audita.',
    ],
    me: [
      'Redacté las actas y ocho decisiones de arquitectura.',
      'Hice los informes operativos y las estadísticas globales.',
    ],
    links: [
      { text: 'Repositorio del equipo', url: 'https://github.com/ruben-ab99/ISO26-ISO2-3C1.02' },
      {
        text: 'Mis informes operativos (PR 98)',
        url: 'https://github.com/ruben-ab99/ISO26-ISO2-3C1.02/pull/98',
      },
      {
        text: 'Mis estadísticas globales (PR 99)',
        url: 'https://github.com/ruben-ab99/ISO26-ISO2-3C1.02/pull/99',
      },
    ],
  },
];
