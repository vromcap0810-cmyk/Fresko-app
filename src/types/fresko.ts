export type StorageLocation =
  | 'nevera_interior'
  | 'nevera_puerta'
  | 'congelador'
  | 'despensa';

export type FreezerPosition = 'arriba' | 'abajo';

export type MemberRole = 'administrador' | 'miembro';

export type FoodConsumptionState = 'cerrado' | 'abierto_parcial';

export type DoorSurface = 'congelador' | 'nevera';

export interface DoorMagnetPlacement {
  idLogro: string;
  superficie: DoorSurface;
}

export interface StructureConfig {
  baldasNevera: number; // 1..10
  baldasCongelador: number; // 1..10
  baldasDespensa: number; // 1..15
  posicionCongelador: FreezerPosition;
}

export interface FamilyMember {
  id: string;
  nombreUsuario: string;
  rol: MemberRole;
  joinedAt: string;
  tituloActivo?: string;
  insigniasFamilia: string[];
}

export interface FoodItem {
  id: string;
  nombreAlimento: string;
  ubicacionAlmacen: StorageLocation;
  numeroBalda: number;
  fechaCaducidad: string; // YYYY-MM-DD
  estadoConsumo?: FoodConsumptionState;
  abiertoAt?: string;
  fotoUrl?: string;
  addedByMemberId: string;
  addedByName: string;
  createdAt: string;
  aiNotes?: string;
}

export interface ShoppingItem {
  id: string;
  nombreAlimento: string;
  addedByName: string;
  comprado: boolean;
  createdAt: string;
  origen: 'consumo' | 'manual';
  ubicacionOrigen?: StorageLocation;
  baldaOrigen?: number;
  fotoUrl?: string;
}

export interface Achievement {
  id: string;
  numero: number; // 1..50, and 51 for Master Golden
  codigo: string;
  nombre: string;
  descripcion: string;
  descripcionInsigniaFamilia: string;
  recompensaIman: string;
  iconoIman: string;
  colorIman: string;
  esMaestroDorado?: boolean;
  desbloqueado: boolean;
  desbloqueadoAt?: string;
  desbloqueadoPor?: string;
}

export interface KitchenStats {
  alimentosRegistrados: number;
  alimentosConFoto: number;
  alimentosSinFoto: number;
  alimentosNeveraInterior: number;
  alimentosNeveraPuerta: number;
  alimentosCongelador: number;
  alimentosDespensa: number;
  consumosTotales: number;
  rescatadosCaducidad: number;
  recetasGeneradas: number;
  recetas15Min: number;
  recetas30Min: number;
  recetas45Min: number;
  comprasCompletadas: number;
  revisionesFrescura: number;
  personalizaciones: number;
  imanesColocadosMax: number;
}

export interface KitchenNotification {
  id: string;
  tipo:
    | 'miembro_unido'
    | 'miembro_salio'
    | 'admin_transferido'
    | 'caducidad'
    | 'logro'
    | 'consumo'
    | 'personalizacion';
  mensaje: string;
  createdAt: string;
}

export interface KitchenState {
  codigoCocina: string;
  createdAt: string;
  demoSeedVersion?: number;
  miembros: FamilyMember[];
  alimentos: FoodItem[];
  listaCompra: ShoppingItem[];
  logros: Achievement[];
  notificaciones: KitchenNotification[];
  configuracionEstructura: StructureConfig;
  imanesPuertaCongelador: string[]; // legacy/freezer magnet IDs
  imanesPuertas?: DoorMagnetPlacement[]; // magnets placed on freezer or fridge doors
  esLogroMaestroDorado: boolean;
  stats: KitchenStats;
}

export interface SessionInfo {
  token: string;
  memberId: string;
  nombreUsuario: string;
  codigoCocina: string;
}

export interface AIAlertOutput {
  hayAlerta: boolean;
  alimentosProximosACaducar: string[];
  alimentosAbiertosPorRevisar: string[];
  mensajeNotificacion: string;
}

export interface AIRecipeOutput {
  tituloReceta: string;
  tiempoMinutos: number;
  dificultad: string;
  ingredientesUsados: string[];
  pasos: string[];
}

export interface AIShoppingSuggestion {
  nombreAlimento: string;
  ubicacionOrigen: StorageLocation;
  baldaOrigen: number;
  alimentoFoto?: string | null;
}

export interface AIAchievementOutput {
  desbloqueado: boolean;
  numeroLogro: number;
  totalLogrosCompletados: number;
  nombreLogro: string;
  descripcionInsigniaFamilia: string;
  recompensaIman: string;
  esLogroMaestroDorado: boolean;
}

export interface FreskoAIResponse {
  esEntradaValida: boolean;
  mensajeError: string;
  alertaCaducidad: AIAlertOutput;
  recetaSugerida: AIRecipeOutput;
  listaCompraSugerida: AIShoppingSuggestion[];
  logroDesbloqueado: AIAchievementOutput;
}

export type WSEventPayload =
  | { type: 'kitchen:sync'; kitchen: KitchenState; notification?: KitchenNotification }
  | { type: 'kitchen:deleted'; mensaje: string }
  | { type: 'auth:ok' }
  | { type: 'auth:error'; mensaje: string };
