import { UPE_DIURNO, UPE_NOCTURNO } from '../lib/constants';

export const calculateUPE = (shift: 'diurno' | 'nocturno', base: number) => {
  return shift === 'diurno' ? base * UPE_DIURNO : base * UPE_NOCTURNO;
};
