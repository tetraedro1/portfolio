import type { ViewId } from './types';

/** The front page. The crossed-out word and its correction are drawn by the red pen. */
export const CLAIM = { before: 'Programo con IA para hacerlo', wrong: 'rápido', right: 'bien' };

export const INTRO =
  'Estoy terminando Ingeniería Informática en la UCLM y busco mi primer trabajo. No tengo ' +
  'experiencia en empresa; tengo tres cosas hechas que funcionan y puedo explicarte cada decisión.';

/** For the CV: what the three cases have in common. */
export const WAY_OF_WORKING =
  'La IA escribe la mayor parte del código. Yo decido qué se hace, pongo los límites y ' +
  'compruebo que el resultado es verdad.';

/** Title, first line and the red note in the margin of every sheet. */
export const SHEETS: Record<
  Exclude<ViewId, 'inicio'>,
  { title: string; lead: string; margin: string }
> = {
  piezas: {
    title: 'Separar piezas buenas y malas',
    lead: 'Toca una pieza para decir si está bien; otra vez, si está mal. Con unas pocas marcas, una red neuronal separa el resto. Aprende aquí mismo, en tu navegador.',
    margin: 'Se va a equivocar. Lo importante es quién lo ve antes.',
  },
  tique: {
    title: 'Revisar lo que lee la IA',
    lead: 'Imagina que la IA ha pasado este tique a una tabla. Hay un importe mal leído: encuéntralo y corrígelo. Lo que cambies se queda en rojo.',
    margin: 'La suma la hago sin IA: un número no se adivina.',
  },
  taller: {
    title: 'Hacer una herramienta',
    lead: 'Una petición, dos cambios y un programa que funciona. Mira cómo lo escribió la IA y luego úsalo.',
    margin: 'Que funcione una vez no quiere decir que esté bien.',
  },
  pantalla: {
    title: 'Una app que lee la pantalla',
    lead: 'Un programa de Windows que lee miles de datos de la pantalla de un emulador de Android y comprueba cada uno.',
    margin: 'Un hueco es mejor que un dato inventado.',
  },
  bot: {
    title: 'Un bot que no puede pararse',
    lead: 'Un programa que sigue avisos de compra y venta con mis reglas, a cualquier hora y con dinero real.',
    margin: 'Si duda, que no haga nada y me avise.',
  },
  equipo: {
    title: 'Seis personas y un hospital',
    lead: 'El proyecto de Ingeniería del Software II: un sistema para gestionar pruebas de radiología.',
    margin: 'Un acuerdo sin escribir se discute dos veces.',
  },
  hoja: {
    title: 'Mi CV en una hoja',
    lead: 'Lo mismo que has visto, listo para imprimir o guardar.',
    margin: 'Sin barras de nivel: cada cosa, con el sitio donde la usé.',
  },
  cajon: {
    title: 'Cajón de inventos',
    lead: 'Pruebas y juegos hechos con la misma línea.',
    margin: 'Esto no sirve para nada. Por eso me gusta.',
  },
};
