import type { FoodConsumptionState, StorageLocation, StructureConfig } from '../types/fresko';

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDaysUntilExpiry(fechaCaducidad: string): number {
  const today = getTodayISO();
  const targetMs = new Date(`${fechaCaducidad}T00:00:00Z`).getTime();
  const todayMs = new Date(`${today}T00:00:00Z`).getTime();
  return Math.round((targetMs - todayMs) / (1000 * 60 * 60 * 24));
}

export interface FreshnessMeta {
  state: 'fresh' | 'warning' | 'expired';
  daysLeft: number;
  isOpened: boolean;
  needsEarlyReview: boolean;
  statusLabel: string;
  detailText: string;
  textColorClass: string;
  surfaceClass: string;
}

export function getFreshnessMeta(
  fechaCaducidad: string,
  estadoConsumo?: FoodConsumptionState
): FreshnessMeta {
  const daysLeft = getDaysUntilExpiry(fechaCaducidad);
  const isOpened = estadoConsumo === 'abierto_parcial';

  if (daysLeft < 0) {
    const absDays = Math.abs(daysLeft);
    return {
      state: 'expired',
      daysLeft,
      isOpened,
      needsEarlyReview: isOpened,
      statusLabel: isOpened ? 'Abierto · Caducado' : 'Caducado',
      detailText: absDays === 1 ? 'Hace 1 día' : `Hace ${absDays} días`,
      textColorClass: 'text-[#DC2626]',
      surfaceClass: 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]',
    };
  }

  // Los alimentos abiertos adelantan su revisión varios días antes de caducar (<= 7 días)
  if (isOpened && daysLeft <= 7) {
    return {
      state: 'warning',
      daysLeft,
      isOpened: true,
      needsEarlyReview: true,
      statusLabel: 'Abierto · Revisar estado',
      detailText:
        daysLeft === 0
          ? 'Caduca hoy (revisar)'
          : daysLeft === 1
            ? 'Caduca mañana (revisar)'
            : `Revisar estado · caduca en ${daysLeft} días`,
      textColorClass: 'text-[#D97706]',
      surfaceClass: 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]',
    };
  }

  if (daysLeft <= 3) {
    return {
      state: 'warning',
      daysLeft,
      isOpened,
      needsEarlyReview: false,
      statusLabel: 'Por caducar',
      detailText:
        daysLeft === 0
          ? 'Caduca hoy'
          : daysLeft === 1
            ? 'Caduca mañana'
            : `En ${daysLeft} días`,
      textColorClass: 'text-[#D97706]',
      surfaceClass: 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]',
    };
  }

  return {
    state: 'fresh',
    daysLeft,
    isOpened,
    needsEarlyReview: false,
    statusLabel: isOpened ? 'Abierto' : 'Fresco',
    detailText: isOpened ? `Abierto · En ${daysLeft} días` : `En ${daysLeft} días`,
    textColorClass: 'text-[#16A34A]',
    surfaceClass: 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]',
  };
}

export function formatStorageLocation(loc: StorageLocation): string {
  switch (loc) {
    case 'nevera_interior':
      return 'Nevera (interior)';
    case 'nevera_puerta':
      return 'Nevera (puerta)';
    case 'congelador':
      return 'Congelador';
    case 'despensa':
      return 'Despensa';
  }
}

export function getMaxShelvesForLocation(
  loc: StorageLocation,
  config: StructureConfig
): number {
  switch (loc) {
    case 'nevera_interior':
    case 'nevera_puerta':
      return config.baldasNevera;
    case 'congelador':
      return config.baldasCongelador;
    case 'despensa':
      return config.baldasDespensa;
  }
}

export function readAndValidateImageFile(
  file: File
): Promise<{ base64: string; mimeType: string; previewUrl: string }> {
  return new Promise((resolve, reject) => {
    const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedMimes.includes(file.type.toLowerCase())) {
      reject(new Error('Formato no permitido. Usa una imagen JPG, PNG o WEBP.'));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      reject(new Error('La imagen supera el tamaño máximo permitido de 5 MB.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('No se pudo leer la imagen seleccionada.'));
        return;
      }
      resolve({
        base64: result,
        mimeType: file.type.toLowerCase() === 'image/jpg' ? 'image/jpeg' : file.type.toLowerCase(),
        previewUrl: result,
      });
    };
    reader.onerror = () => {
      reject(new Error('Error al leer el archivo de imagen.'));
    };
    reader.readAsDataURL(file);
  });
}
