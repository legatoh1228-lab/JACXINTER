export type AppRoute =
  | 'shop'
  | 'pricing'
  | 'how-it-works'
  | 'account-statement'
  | 'profile'
  | 'login'
  | 'register'
  | 'admin'
  | 'admin-print';

export type BrandGroup = 'JAC Motors';

export type VehicleCategory =
  | 'SUVs'
  | 'Sedanes'
  | 'Pick-Ups'
  | 'Camiones';

export type PaymentFrequency = 'semanal' | 'quincenal' | 'mensual';

export type ApplicantType = 'natural' | 'juridica';

export type CreditDecisionStatus = 'En revisión' | 'Aprobada' | 'Aplazada' | 'Negada';

export type PaymentStatus = 'Pagada' | 'En revisión' | 'Pendiente';

export type TransmissionType = 'Automática' | 'Sincrónica';

export type FuelType = 'Gasolina' | 'Diésel' | 'Eléctrico';

export type AvailabilityStatus = 'Entrega Inmediata' | 'Reserva VIP' | 'Bajo Pedido';

export interface VehicleColorOption {
  name: string;
  hex: string;
  darkCheck?: boolean;
}

export interface VehicleDetailedSpecs {
  motor: [string, string][];
  chasis: [string, string][];
  dimensiones: [string, string][];
  equipamiento: [string, string][];
}

export interface LlevateloPlanInfo {
  planName: string;
  segment: 'Vehículos Personales' | 'Comerciales';
  pagoInicial: number;
  partesInicial: number;
  cuotasMensuales: number;
  montoCuota: number;
  flyerImageUrl: string;
  concesionario?: string;
}

export interface Vehicle {
  id: string;
  name: string;
  marca?: BrandGroup;
  brand: VehicleCategory;
  catalogLine?: 'PASAJEROS' | 'COMERCIALES' | 'MOTOCICLETAS' | 'CARGUEROS';
  brochureCode?: string;
  llevateloPlan?: LlevateloPlanInfo;
  subtitle: string;
  year?: number;
  transmission?: TransmissionType;
  fuelType?: FuelType;
  powerHp?: number;
  warranty?: string;
  availability?: AvailabilityStatus;
  featuredTag?: string;
  highlights?: string[];
  listPrice?: number;
  corporateDiscountPct?: number;
  price: number;
  inicial?: number;
  cuotasPrimeras24?: number;
  cuotasUltimas6?: number;
  totalCuotasMensuales?: number;
  refQuotaLabel: string;
  imageUrl: string;
  heroImageUrl?: string;
  isFullSceneImage?: boolean;
  specs: string;
  colors?: VehicleColorOption[];
  detailedSpecs?: VehicleDetailedSpecs;
  active: boolean;
}

export interface TestDriveBooking {
  id: string;
  folio: string;
  vehicleId: string;
  vehicleName: string;
  clientName: string;
  clientPhone: string;
  vipToken: string;
  oficina: string;
  date: string;
  timeSlot: string;
  notes?: string;
  status: 'Confirmada' | 'Pendiente' | 'Completada';
  createdAt: string;
}

export interface CreditRequirementItem {
  id: string;
  text: string;
  subItems?: string[];
}

export interface CreditRequirementGroup {
  type: ApplicantType;
  title: string;
  badge: string;
  intro: string;
  items: CreditRequirementItem[];
  note: string;
}

export interface PaymentRecord {
  id: string;
  installmentLabel: string;
  date: string;
  amountUsd: number;
  amountBs: string;
  method: string;
  status: PaymentStatus;
  receiptCode?: string;
  reference?: string;
}

export type RecaudoDocKey = 'cedula' | 'rif' | 'licencia' | 'certificadoMedico';

export interface UploadedRecaudoFile {
  name: string;
  mimeType: string;
  dataUrl: string;
  uploadedAt: string;
}

export interface ExpedienteFormData {
  applicantType: ApplicantType;
  fullName: string;
  cedula: string;
  phone: string;
  address: string;
  housingType: string;
  dependents: number;
  educationLevel: string;
  maritalStatus: string;
  occupation: string;
  companyName: string;
  monthlyIncome: string;
  monthlyExpenses: string;
  refPersonal1: string;
  refPersonal2: string;
  primaryBank: string;
  spouseInfo: string;
  // Jurídica fields
  businessName: string;
  mercantileRegistry: string;
  legalRepresentative: string;
  suppliersInfo: string;
  checkedRecaudos: Record<string, boolean>;
  uploadedDocuments?: Partial<Record<RecaudoDocKey, UploadedRecaudoFile>>;
  signatureDataUrl: string | null;
}

export interface AdminExpediente {
  id: string;
  clientName: string;
  vipToken: string;
  documentId: string;
  model: string;
  price: number;
  planLabel: string;
  formsLabel: string;
  applicantType: ApplicantType;
  status: CreditDecisionStatus;
  approvedAmount: string;
  approvedTerm: string;
  observations: string;
  oficina: string;
  updatedAt: string;
}

export interface VipTokenRecord {
  token: string;
  holderName: string;
  cedula: string;
  email?: string;
  phone?: string;
  oficina?: string;
  status: 'Activo' | 'Canjeado';
  batch: string;
}

export interface RegisterVipPayload {
  fullName: string;
  phone: string;
  password: string;
}

export interface AdminDictamen {
  expedienteId: string;
  estatus: 'Aprobada' | 'Aplazada' | 'Negada';
  monto: string;
  plazo: string;
  obs: string;
}

export interface SiteConfig {
  heroImageUrl: string;
  heroEyebrow: string;
  heroTitleLight: string;
  heroTitleBold: string;
  heroOverlayOpacity: number;
  pageBgStyle: 'atmosphere' | 'white' | 'soft-gray' | 'soft-blue' | 'custom';
  pageBgImageUrl: string;
  pageBgOpacity: number;
  promoBannerEnabled: boolean;
  promoBannerText: string;
  spotlightEnabled: boolean;
  spotlightEyebrow: string;
  spotlightTitle: string;
  spotlightModelIds: [string, string];
  trustPillarsEnabled: boolean;
  advisorSectionEnabled: boolean;
  floatingWhatsappEnabled: boolean;
  defaultCatalogSort: 'official' | 'inicial-asc' | 'inicial-desc';
  whatsappNumber: string;
  advisorName: string;
  businessHours: string;
  locationLabel: string;
}

export interface VehiclePlanNumbers {
  /** [dia1Firma, 5CuotasMensuales, previoEntrega] */
  compraDirecta?: [number, number, number];
  /** [empatateFirma, 12CuotasMensuales, previoEntrega] */
  pagoFacil?: [number, number, number];
  /** [cuota1Firma, cuota2PrevioEntrega] */
  travesia?: [number, number];
  /** [cuota1Firma, cuota2_30Dias, cuota3PrevioEntrega] */
  travesia3?: [number, number, number];
  /** [firma, 6PagosMensuales, cuotaEspecialPreEntrega, 20CuotasFijas] */
  facilito?: [number, number, number, number];
  /** [firma, 5PagosInicial30, cuotaEspecialPreEntrega, 15CuotasOrdinarias] */
  llevateloFiao?: [number, number, number, number];
  /** Plan IDs disabled/hidden for this specific vehicle */
  disabledPlans?: string[];
}

export interface PersistedAppState {
  vipToken: string;
  vipVerified: boolean;
  clientName: string;
  clientCedula: string;
  clientPhone: string;
  clientEmail?: string;
  employeeDepartment: string;
  employeeRole: string;
  employeeCode: string;
  corporateCreditLimit: number;
  payrollDeductionEnabled: boolean;
  selectedModel: string;
  selectedBrand: VehicleCategory;
  selectedPrice: number;
  selectedInicialPct: number;
  selectedFreq: PaymentFrequency;
  selectedPeriods: number;
  selectedQuota: number;
  selectedOficina: string;
  expedienteSubmitted: boolean;
  expedienteStatus: CreditDecisionStatus;
  expedienteForm: ExpedienteFormData;
  payments: PaymentRecord[];
  vehicles: Vehicle[];
  deletedVehicleIds?: string[];
  planOverrides?: Record<string, VehiclePlanNumbers>;
  bcvRate?: number;
  pickupOffices?: string[];
  favoriteIds: string[];
  testDrives: TestDriveBooking[];
  adminExpedientes: AdminExpediente[];
  vipTokens: VipTokenRecord[];
  activeDictamen: AdminDictamen;
  adminUser: string | null;
  siteConfig: SiteConfig;
}
