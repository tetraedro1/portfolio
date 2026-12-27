import type { JobId } from './types';

export interface Inside {
  what: string;
  /** The file and the marked stretch of it that is shown. */
  file: string;
  region: string;
  canFail: string[];
}

export const INSIDE: Record<JobId, Inside> = {
  piezas: {
    what: 'Son 196 entradas, 14 neuronas y dos respuestas, sin ninguna librería. De cada pieza que marcas saca 72 vistas giradas. Luego repasa 12.000 ejemplos: compara su respuesta con la tuya y corrige un poco cada peso.',
    file: 'src/jobs/parts/brain.ts',
    region: 'learn',
    canFail: [
      'Con pocas marcas puede acertar por casualidad. Por eso enseña sus fallos.',
      'Solo ha visto estos dos defectos: una pieza oxidada le parecería buena.',
    ],
  },
  tique: {
    what: 'El dinero se guarda en céntimos enteros, porque con decimales 0,1 + 0,2 no da 0,3 exacto. Esta función entiende un importe aunque cada uno lo escriba a su manera.',
    file: 'src/jobs/ticket/money.ts',
    region: 'toCents',
    canFail: [
      'Lee «1.234» como mil doscientos treinta y cuatro. Donde el punto separa los decimales, sería un error.',
      'Que las líneas sumen el total no demuestra que estén bien: dos errores pueden compensarse.',
    ],
  },
  taller: {
    what: 'El programa lo escribió una IA, así que la página no se fía de él: funciona en un marco aislado, sin acceso a esta web ni a internet.',
    file: 'src/jobs/workshop/recording.ts',
    region: 'sealed',
    canFail: [
      'Que vaya bien con los datos de ejemplo no prueba que vaya bien con los tuyos.',
      'Las pruebas de esta web añaden un gasto y comprueban que no se pierde ni un céntimo. El resto de sus botones no los prueba nadie.',
    ],
  },
};
