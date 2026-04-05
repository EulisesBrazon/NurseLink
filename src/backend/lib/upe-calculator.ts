import { UPE_DIURNO, UPE_NOCTURNO } from './constants';

export function calculateUPE(shift: 'diurno' | 'nocturno', baseUnits: number) {
  return shift === 'diurno' ? baseUnits * UPE_DIURNO : baseUnits * UPE_NOCTURNO;
}
