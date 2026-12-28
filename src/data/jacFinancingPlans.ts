import { Vehicle, VehiclePlanNumbers } from '../types';

export type JacPlanId =
  | 'llevatelo-2027'
  | 'compra-directa'
  | 'pago-facil'
  | 'travesia'
  | 'travesia-3-pagos'
  | 'facilito'
  | 'llevatelo-fiao';

export interface JacPlanMeta {
  id: JacPlanId;
  name: string;
  shortName: string;
  family: 'Plan 2027' | 'Compra Directa' | 'CrediJAC';
  badge: string;
  tagline: string;
  deliveryNote: string;
  sourcePdf: string;
}

export interface PlanScheduleStep {
  label: string;
  timing: string;
  count: number;
  unitAmountUsd: number;
  subtotalUsd: number;
  highlight?: boolean;
}

export interface OfficialPlanQuote {
  planId: JacPlanId;
  meta: JacPlanMeta;
  upfrontUsd: number;
  upfrontLabel: string;
  monthlyQuotaUsd: number | null;
  monthlyQuotaLabel: string;
  preDeliveryUsd: number;
  totalUsd: number;
  totalPaymentsCount: number;
  steps: PlanScheduleStep[];
  summaryText: string;
}

type PdfPlanNumbers = VehiclePlanNumbers;

export const JAC_OFFICIAL_PLANS_META: Record<JacPlanId, JacPlanMeta> = {
  'llevatelo-2027': {
    id: 'llevatelo-2027',
    name: 'Plan Llévatelo de Una 2027',
    shortName: 'Llévatelo de Una',
    family: 'Plan 2027',
    badge: 'Inicial en 5 partes',
    tagline: 'Pagas entrada (fraccionable en 5 partes) y el resto en 30 cuotas mensuales fijas.',
    deliveryNote: 'Programa JAC Obelisco 2027 · 30 cuotas mensuales',
    sourcePdf: 'Llévatelo de Una 2027 (JAC Obelisco)',
  },
  'compra-directa': {
    id: 'compra-directa',
    name: 'Compra Directa (5 Cuotas)',
    shortName: 'Compra Directa',
    family: 'Compra Directa',
    badge: 'Día 1: $999,99',
    tagline: 'Arrancas con $999,99 a la firma, 5 cuotas mensuales consecutivas y pago previo a la entrega.',
    deliveryNote: 'Sin financiamiento post-entrega · 6 meses',
    sourcePdf: 'Catalogo Compra Directa.pdf',
  },
  'pago-facil': {
    id: 'pago-facil',
    name: 'Compra Directa · Pago Fácil',
    shortName: 'Pago Fácil',
    family: 'Compra Directa',
    badge: '12 cuotas mensuales',
    tagline: 'Empátate con $999,99 a la firma, 12 cuotas consecutivas mensuales y pago previo a la entrega.',
    deliveryNote: 'Plan programado a 12 meses sin intereses bancarios',
    sourcePdf: 'Compra Directa Pago Facil.pdf',
  },
  travesia: {
    id: 'travesia',
    name: 'Compra Directa · Travesía',
    shortName: 'Travesía (2 Pagos)',
    family: 'Compra Directa',
    badge: '2 pagos directos',
    tagline: 'Esquema ágil en 2 pagos: Cuota 1 a la firma del contrato y Cuota 2 previo a la entrega.',
    deliveryNote: 'Menor desembolso acumulado en compra directa',
    sourcePdf: 'Catalogo Compra Directa Travesia.pdf',
  },
  'travesia-3-pagos': {
    id: 'travesia-3-pagos',
    name: 'Compra Directa · Travesía 3 Pagos',
    shortName: 'Travesía 3 Pagos',
    family: 'Compra Directa',
    badge: '3 cuotas iguales',
    tagline: 'Divide el valor total en 3 cuotas iguales: firma del contrato, a los 30 días y previo a la entrega.',
    deliveryNote: '3 desembolsos equivalentes de corto plazo',
    sourcePdf: 'Catalo Compra Directa Travesia 3 Pagos.pdf',
  },
  facilito: {
    id: 'facilito',
    name: 'CrediJAC · Facilito de JAC',
    shortName: 'Facilito de JAC',
    family: 'CrediJAC',
    badge: '20 cuotas post-entrega',
    tagline: 'Cuota a la firma + 6 pagos mensuales pre-entrega + cuota especial + 20 cuotas fijas mensuales.',
    deliveryNote: 'Cuota mensual uniforme antes y después de la entrega',
    sourcePdf: 'Compra Directa CrediJac Facilito de Jac.pdf',
  },
  'llevatelo-fiao': {
    id: 'llevatelo-fiao',
    name: 'CrediJAC · Llévatelo Fiao',
    shortName: 'Llévatelo Fiao',
    family: 'CrediJAC',
    badge: 'Inicial 30% + 15 cuotas',
    tagline: 'Cuota a la firma + 5 pagos (Inicial 30%) + cuota especial previo a entrega + 15 cuotas ordinarias.',
    deliveryNote: 'Financiamiento directo a 15 cuotas ordinarias post-entrega',
    sourcePdf: 'Compra Directa CrediJac Llevatelo Fiao.pdf',
  },
};

export const JAC_PLAN_ORDER: JacPlanId[] = [
  'llevatelo-2027',
  'facilito',
  'llevatelo-fiao',
  'compra-directa',
  'pago-facil',
  'travesia',
  'travesia-3-pagos',
];

export const JAC_LEGAL_DISCLAIMER =
  'Los montos indicados en el cronograma de pago son referenciales ya que están sujetos a variación de sus valores como flete, seguro, impuesto al valor agregado (IVA), IGTF y gastos de nacionalización, los cuales pueden variar en el proceso de compra de las unidades.';

/**
 * Montos exactos extraídos de los 6 catálogos PDF oficiales de JAC Motors Venezuela.
 * TODO: Actualizar aquí cualquier variación de tarifa oficial en futuros brochures PDF.
 */
const PDF_PLANS_BY_VEHICLE_ID: Record<string, PdfPlanNumbers> = {
  'jac-js2-arena-sport-mt': {
    compraDirecta: [999.99, 2943.13, 2943.13],
    pagoFacil: [999.99, 1322.7, 3092.57],
    facilito: [799.18, 799.18, 2887.92, 799.18],
    llevateloFiao: [993.95, 993.95, 3621.0, 927.67],
    travesia: [16779.3, 3077.7],
    travesia3: [6986.7, 6986.7, 6986.7],
  },
  'jac-js2-arena-sport-at': {
    compraDirecta: [999.99, 3200.68, 3200.67],
    pagoFacil: [999.99, 1441.48, 3320.63],
    facilito: [899.05, 899.05, 3081.96, 899.05],
    llevateloFiao: [1097.82, 1097.82, 3943.69, 1024.61],
    travesia: [18128.4, 3293.5],
    travesia3: [7537.3, 7537.3, 7537.3],
  },
  'jac-js2-arena-pro': {
    compraDirecta: [999.99, 3508.49, 3508.49],
    pagoFacil: [999.99, 1583.45, 3593.21],
    facilito: [999.08, 999.08, 3330.5, 999.08],
    llevateloFiao: [1227.65, 1227.65, 4347.05, 1145.79],
    travesia: [19856.3, 3570.0],
    travesia3: [8242.6, 8242.6, 8242.6],
  },
  'jac-js4-nevado-mt': {
    compraDirecta: [999.99, 3912.83, 3912.82],
    pagoFacil: [999.99, 1769.93, 3951.26],
    facilito: [1099.09, 1099.09, 3622.14, 1099.09],
    llevateloFiao: [1318.53, 1318.53, 4629.4, 1230.61],
    travesia: [22157.9, 3938.3],
    travesia3: [9182.0, 9182.0, 9182.0],
  },
  'jac-js4-nevado-at': {
    compraDirecta: [999.99, 4507.22, 4507.22],
    pagoFacil: [999.99, 2044.07, 4477.61],
    facilito: [1323.12, 1323.12, 4203.67, 1323.12],
    llevateloFiao: [1599.81, 1599.81, 5503.28, 1493.13],
    // Referenciales calculados con el factor oficial JAC respecto a Compra Directa
    travesia: [25372.4, 4464.5],
    travesia3: [10497.6, 10497.6, 10497.6],
  },
  'jac-sedan-elite': {
    // Referenciales calculados con los factores oficiales JAC 2027 (base JS4 AT / Sedán Elite)
    compraDirecta: [999.99, 4502.0, 4502.0],
    pagoFacil: [999.99, 2041.7, 4472.4],
    facilito: [1321.6, 1321.6, 4198.8, 1321.6],
    llevateloFiao: [1598.0, 1598.0, 5496.9, 1491.4],
    travesia: [25343.0, 4459.3],
    travesia3: [10485.4, 10485.4, 10485.4],
  },
  'jac-js6-tepuy-pro': {
    compraDirecta: [999.99, 5350.59, 5350.58],
    pagoFacil: [999.99, 2433.03, 5224.42],
    facilito: [1499.01, 1499.01, 4787.28, 1499.01],
    llevateloFiao: [1924.02, 1924.02, 6510.52, 1795.72],
    travesia: [30111.1, 5210.8],
    travesia3: [12428.0, 12428.0, 12428.0],
  },
  'jac-js8-savanna': {
    compraDirecta: [999.99, 5698.29, 5698.29],
    pagoFacil: [999.99, 2593.39, 5532.32],
    facilito: [1599.31, 1599.31, 5096.24, 1599.31],
    llevateloFiao: [1924.0, 1924.0, 6510.49, 1795.71],
    travesia: [31982.1, 5510.1],
    travesia3: [13191.7, 13191.7, 13191.7],
  },
  'jac-t6-venezolana-4x2-mt': {
    compraDirecta: [999.99, 4117.99, 4117.99],
    pagoFacil: [999.99, 1861.17, 4173.45],
    facilito: [1119.08, 1119.08, 3633.16, 1119.08],
    llevateloFiao: [1402.62, 1402.62, 4937.65, 1309.09],
    travesia: [21763.5, 3922.2],
    travesia3: [9037.5, 9037.5, 9037.5],
  },
  'jac-t6-venezolana-4x2-diesel': {
    compraDirecta: [999.99, 3978.18, 3978.18],
    pagoFacil: [999.99, 1796.69, 4049.65],
    facilito: [1149.81, 1149.81, 3730.19, 1149.81],
    llevateloFiao: [1445.89, 1445.89, 5072.1, 1349.48],
    travesia: [22438.1, 4030.1],
    travesia3: [9312.9, 9312.9, 9312.9],
  },
  'jac-t8-venezolana-pro': {
    compraDirecta: [999.99, 5110.91, 5110.9],
    pagoFacil: [999.99, 2351.6, 5115.08],
    facilito: [1629.63, 1629.63, 4760.26, 1629.63],
    llevateloFiao: [1835.39, 1835.39, 6282.19, 1713.01],
    travesia: [29599.7, 5176.0],
    travesia3: [12235.9, 12235.9, 12235.9],
  },
  'jac-t9-limited-at': {
    compraDirecta: [999.99, 6392.14, 6392.13],
    pagoFacil: [999.99, 2910.03, 6187.25],
    facilito: [1999.45, 1999.45, 5771.5, 1999.45],
    llevateloFiao: [2188.13, 2188.13, 7378.07, 2042.22],
    travesia: [36630.4, 6300.9],
    travesia3: [15105.4, 15105.4, 15105.4],
  },
  'jac-t9-aventura-4x4': {
    compraDirecta: [999.99, 6339.55, 6339.54],
    pagoFacil: [999.99, 2885.77, 6140.68],
    facilito: [1899.16, 1899.16, 5686.11, 1899.16],
    llevateloFiao: [2181.62, 2181.62, 7357.85, 2036.15],
    travesia: [36036.7, 6205.9],
    travesia3: [14863.1, 14863.1, 14863.1],
  },
  'jac-t9-aventura-pro-limited': {
    compraDirecta: [999.99, 8875.7, 8875.69],
    pagoFacil: [999.99, 4055.46, 8386.49],
    facilito: [2199.49, 2199.49, 6907.8, 2199.49],
    llevateloFiao: [2614.38, 2614.38, 8702.35, 2440.06],
    travesia: [44530.5, 7564.9],
    travesia3: [18329.8, 18329.8, 18329.8],
  },
  'jac-x100-ferretero-16t': {
    compraDirecta: [999.99, 2975.33, 2975.32],
    pagoFacil: [999.99, 1334.17, 3161.6],
    facilito: [1049.36, 1049.36, 2854.34, 1049.36],
    llevateloFiao: [1186.66, 1186.66, 4266.72, 1107.54],
    travesia: [16222.3, 3035.6],
    travesia3: [6775.9, 6775.9, 6775.9],
  },
  'jac-urban-chasis-3t': {
    compraDirecta: [999.99, 3888.91, 3888.9],
    pagoFacil: [999.99, 1755.52, 3970.59],
    facilito: [1199.06, 1199.06, 3733.78, 1199.06],
    llevateloFiao: [1446.33, 1446.33, 5073.44, 1349.89],
    travesia: [22463.1, 4034.1],
    travesia3: [9323.1, 9323.1, 9323.1],
  },
  'jac-urban-ferretero-3t': {
    compraDirecta: [999.99, 4131.31, 4131.31],
    pagoFacil: [999.99, 1867.32, 4185.24],
    facilito: [1299.12, 1299.12, 3923.8, 1299.12],
    llevateloFiao: [1576.16, 1576.16, 5476.81, 1471.06],
    travesia: [23784.2, 4245.5],
    travesia3: [9862.3, 9862.3, 9862.3],
  },
  'jac-doble-cabina-ferretero-3t': {
    compraDirecta: [999.99, 4606.85, 4606.84],
    pagoFacil: [999.99, 2086.64, 4606.34],
    facilito: [1499.38, 1499.38, 4323.53, 1499.38],
    llevateloFiao: [1749.27, 1749.27, 6014.62, 1632.63],
    travesia: [26563.4, 4690.1],
    travesia3: [10996.6, 10996.6, 10996.6],
  },
  'jac-6ton-chasis': {
    compraDirecta: [999.99, 5579.47, 5579.47],
    pagoFacil: [999.99, 2541.88, 5480.41],
    facilito: [1719.84, 1719.84, 5119.28, 1719.84],
    llevateloFiao: [2134.44, 2134.44, 7211.26, 1992.11],
    travesia: [32349.1, 5615.9],
    travesia3: [13358.0, 13358.0, 13358.0],
  },
  'jac-6ton-ferretero': {
    compraDirecta: [999.99, 5797.29, 5797.28],
    pagoFacil: [999.99, 2735.13, 5851.46],
    facilito: [1809.81, 1809.81, 5461.34, 1809.81],
    llevateloFiao: [2268.6, 2268.6, 7628.07, 2117.33],
    travesia: [34727.0, 5996.3],
    travesia3: [14328.5, 14328.5, 14328.5],
  },
};

function fmtUsd(val: number): string {
  return (
    '$' +
    val.toLocaleString('es-VE', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}

function round2(n: number): number {
  return Number(n.toFixed(2));
}

function buildFallbackPdfNumbers(vehicle: Vehicle): PdfPlanNumbers {
  // Base referencial proporcional a Compra Directa (~72% del total financiado a 30 meses)
  const baseCdTotal = Math.max(12000, round2(vehicle.price * 0.72));
  const dia1 = 999.99;
  const cdCuota = round2((baseCdTotal - dia1) / 6);
  const pfTotal = round2(baseCdTotal * 1.07);
  const pfPrevio = round2(pfTotal * 0.155);
  const pfCuota = round2((pfTotal - dia1 - pfPrevio) / 12);
  const facTotal = round2(baseCdTotal * 1.31);
  const facEspecial = round2(facTotal * 0.118);
  const facCuota = round2((facTotal - facEspecial) / 27);
  const fiaoTotal = round2(baseCdTotal * 1.26);
  const fiaoEspecial = round2(fiaoTotal * 0.154);
  const fiaoInicialCuota = round2((fiaoTotal * 0.254) / 6);
  const fiaoOrd = round2((fiaoTotal - fiaoEspecial - 6 * fiaoInicialCuota) / 15);
  const travTotal = round2(baseCdTotal * 1.064);
  const trav1 = round2(travTotal * 0.849);
  const trav2 = round2(travTotal - trav1);
  const trav3 = round2((travTotal * 1.055) / 3);
  return {
    compraDirecta: [dia1, cdCuota, cdCuota],
    pagoFacil: [dia1, pfCuota, pfPrevio],
    facilito: [facCuota, facCuota, facEspecial, facCuota],
    llevateloFiao: [fiaoInicialCuota, fiaoInicialCuota, fiaoEspecial, fiaoOrd],
    travesia: [trav1, trav2],
    travesia3: [trav3, trav3, trav3],
  };
}

export function getBasePdfPlanNumbers(vehicle: Vehicle): VehiclePlanNumbers {
  return PDF_PLANS_BY_VEHICLE_ID[vehicle.id] ?? buildFallbackPdfNumbers(vehicle);
}

export function getOfficialPlansForVehicle(
  vehicle: Vehicle,
  planOverrides?: Record<string, VehiclePlanNumbers>,
): OfficialPlanQuote[] {
  const quotes: OfficialPlanQuote[] = [];
  const basePdf = getBasePdfPlanNumbers(vehicle);
  const override = planOverrides?.[vehicle.id];
  const pdf: VehiclePlanNumbers = override ? { ...basePdf, ...override } : basePdf;
  const disabled = new Set(override?.disabledPlans ?? []);

  // 1. Plan Llévatelo de Una 2027
  if (vehicle.llevateloPlan && !disabled.has('llevatelo-2027')) {
    const ldu = vehicle.llevateloPlan;
    const total = round2(ldu.pagoInicial + ldu.cuotasMensuales * ldu.montoCuota);
    const parteInicial = round2(ldu.pagoInicial / ldu.partesInicial);
    quotes.push({
      planId: 'llevatelo-2027',
      meta: JAC_OFFICIAL_PLANS_META['llevatelo-2027'],
      upfrontUsd: ldu.pagoInicial,
      upfrontLabel: `Pagas ${fmtUsd(ldu.pagoInicial)} (fraccionable en ${ldu.partesInicial} partes de ${fmtUsd(parteInicial)})`,
      monthlyQuotaUsd: ldu.montoCuota,
      monthlyQuotaLabel: `${ldu.cuotasMensuales} cuotas × ${fmtUsd(ldu.montoCuota)}/mes`,
      preDeliveryUsd: 0,
      totalUsd: total,
      totalPaymentsCount: ldu.cuotasMensuales + 1,
      steps: [
        {
          label: `Entrada ("Pagas y te lo llevas de una")`,
          timing: `Fraccionable en ${ldu.partesInicial} partes (${fmtUsd(parteInicial)} c/u)`,
          count: 1,
          unitAmountUsd: ldu.pagoInicial,
          subtotalUsd: ldu.pagoInicial,
          highlight: true,
        },
        {
          label: `${ldu.cuotasMensuales} Cuotas Mensuales Fijas`,
          timing: 'Mensuales consecutivas',
          count: ldu.cuotasMensuales,
          unitAmountUsd: ldu.montoCuota,
          subtotalUsd: round2(ldu.cuotasMensuales * ldu.montoCuota),
        },
      ],
      summaryText: `Plan Llévatelo de Una 2027 (${ldu.segment}): Pagas ${fmtUsd(ldu.pagoInicial)} (inicial en ${ldu.partesInicial} partes) + ${ldu.cuotasMensuales} cuotas mensuales de ${fmtUsd(ldu.montoCuota)} (Total ref.: ${fmtUsd(total)})`,
    });
  }

  // 2. CrediJAC · Facilito de JAC
  if (pdf?.facilito && !disabled.has('facilito')) {
    const [firma, preMensual, cuotaEspecial, postMensual] = pdf.facilito;
    const total = round2(firma + 6 * preMensual + cuotaEspecial + 20 * postMensual);
    quotes.push({
      planId: 'facilito',
      meta: JAC_OFFICIAL_PLANS_META.facilito,
      upfrontUsd: firma,
      upfrontLabel: `Cuota a la firma: ${fmtUsd(firma)}`,
      monthlyQuotaUsd: postMensual,
      monthlyQuotaLabel: `20 cuotas fijas × ${fmtUsd(postMensual)}/mes`,
      preDeliveryUsd: cuotaEspecial,
      totalUsd: total,
      totalPaymentsCount: 28,
      steps: [
        {
          label: 'Cuota a la Firma del Contrato',
          timing: 'Día 1 · Firma de contrato',
          count: 1,
          unitAmountUsd: firma,
          subtotalUsd: firma,
          highlight: true,
        },
        {
          label: '6 Pagos Mensuales Pre-Entrega',
          timing: 'Meses 1 a 6 (previo a entrega)',
          count: 6,
          unitAmountUsd: preMensual,
          subtotalUsd: round2(6 * preMensual),
        },
        {
          label: 'Cuota Especial Pre-Entrega',
          timing: 'Al momento previo a la entrega',
          count: 1,
          unitAmountUsd: cuotaEspecial,
          subtotalUsd: cuotaEspecial,
          highlight: true,
        },
        {
          label: '20 Cuotas Fijas Mensuales',
          timing: 'Post-entrega (CrediJAC)',
          count: 20,
          unitAmountUsd: postMensual,
          subtotalUsd: round2(20 * postMensual),
        },
      ],
      summaryText: `CrediJAC Facilito de JAC: Firma ${fmtUsd(firma)} + 6 pagos mensuales de ${fmtUsd(preMensual)} + Cuota Especial Pre-Entrega ${fmtUsd(cuotaEspecial)} + 20 cuotas fijas de ${fmtUsd(postMensual)} (Total ref.: ${fmtUsd(total)})`,
    });
  }

  // 3. CrediJAC · Llévatelo Fiao
  if (pdf?.llevateloFiao && !disabled.has('llevatelo-fiao')) {
    const [firma, pagosInicial, cuotaEspecial, ordinarias] = pdf.llevateloFiao;
    const total = round2(firma + 5 * pagosInicial + cuotaEspecial + 15 * ordinarias);
    quotes.push({
      planId: 'llevatelo-fiao',
      meta: JAC_OFFICIAL_PLANS_META['llevatelo-fiao'],
      upfrontUsd: firma,
      upfrontLabel: `Cuota a la firma: ${fmtUsd(firma)}`,
      monthlyQuotaUsd: ordinarias,
      monthlyQuotaLabel: `15 cuotas ordinarias × ${fmtUsd(ordinarias)}/mes`,
      preDeliveryUsd: cuotaEspecial,
      totalUsd: total,
      totalPaymentsCount: 22,
      steps: [
        {
          label: 'Cuota a la Firma del Contrato',
          timing: 'Día 1 · Firma de contrato',
          count: 1,
          unitAmountUsd: firma,
          subtotalUsd: firma,
          highlight: true,
        },
        {
          label: '5 Pagos Inicial 30%',
          timing: 'Mensuales consecutivos (completan 30%)',
          count: 5,
          unitAmountUsd: pagosInicial,
          subtotalUsd: round2(5 * pagosInicial),
        },
        {
          label: 'Cuota Especial Previo a la Entrega',
          timing: 'Previo a la entrega de la unidad',
          count: 1,
          unitAmountUsd: cuotaEspecial,
          subtotalUsd: cuotaEspecial,
          highlight: true,
        },
        {
          label: '15 Cuotas Ordinarias Mensuales',
          timing: 'Post-entrega (CrediJAC)',
          count: 15,
          unitAmountUsd: ordinarias,
          subtotalUsd: round2(15 * ordinarias),
        },
      ],
      summaryText: `CrediJAC Llévatelo Fiao: Firma ${fmtUsd(firma)} + 5 pagos de ${fmtUsd(pagosInicial)} (Inicial 30%) + Cuota Especial ${fmtUsd(cuotaEspecial)} + 15 cuotas ordinarias de ${fmtUsd(ordinarias)} (Total ref.: ${fmtUsd(total)})`,
    });
  }

  // 4. Compra Directa (5 cuotas)
  if (pdf?.compraDirecta && !disabled.has('compra-directa')) {
    const [dia1, cincoCuotas, previoEntrega] = pdf.compraDirecta;
    const total = round2(dia1 + 5 * cincoCuotas + previoEntrega);
    quotes.push({
      planId: 'compra-directa',
      meta: JAC_OFFICIAL_PLANS_META['compra-directa'],
      upfrontUsd: dia1,
      upfrontLabel: `Día 1 a la firma: ${fmtUsd(dia1)}`,
      monthlyQuotaUsd: cincoCuotas,
      monthlyQuotaLabel: `5 cuotas × ${fmtUsd(cincoCuotas)}/mes`,
      preDeliveryUsd: previoEntrega,
      totalUsd: total,
      totalPaymentsCount: 7,
      steps: [
        {
          label: 'Día 1 · Firma del Contrato Inicial',
          timing: 'A la firma del contrato',
          count: 1,
          unitAmountUsd: dia1,
          subtotalUsd: dia1,
          highlight: true,
        },
        {
          label: '5 Cuotas Mensuales Consecutivas',
          timing: 'Meses 1 a 5',
          count: 5,
          unitAmountUsd: cincoCuotas,
          subtotalUsd: round2(5 * cincoCuotas),
        },
        {
          label: 'Pago Previo a la Entrega',
          timing: 'Contra entrega de la unidad',
          count: 1,
          unitAmountUsd: previoEntrega,
          subtotalUsd: previoEntrega,
          highlight: true,
        },
      ],
      summaryText: `Compra Directa: Día 1 ${fmtUsd(dia1)} + 5 cuotas mensuales de ${fmtUsd(cincoCuotas)} + Previo a entrega ${fmtUsd(previoEntrega)} (Total ref.: ${fmtUsd(total)})`,
    });
  }

  // 5. Pago Fácil (12 cuotas)
  if (pdf?.pagoFacil && !disabled.has('pago-facil')) {
    const [empatate, doceCuotas, previoEntrega] = pdf.pagoFacil;
    const total = round2(empatate + 12 * doceCuotas + previoEntrega);
    quotes.push({
      planId: 'pago-facil',
      meta: JAC_OFFICIAL_PLANS_META['pago-facil'],
      upfrontUsd: empatate,
      upfrontLabel: `Empátate con ${fmtUsd(empatate)}`,
      monthlyQuotaUsd: doceCuotas,
      monthlyQuotaLabel: `12 cuotas × ${fmtUsd(doceCuotas)}/mes`,
      preDeliveryUsd: previoEntrega,
      totalUsd: total,
      totalPaymentsCount: 14,
      steps: [
        {
          label: 'Empátate · Firma del Contrato',
          timing: 'A la firma del contrato',
          count: 1,
          unitAmountUsd: empatate,
          subtotalUsd: empatate,
          highlight: true,
        },
        {
          label: '12 Cuotas Consecutivas y Mensuales',
          timing: 'Meses 1 a 12',
          count: 12,
          unitAmountUsd: doceCuotas,
          subtotalUsd: round2(12 * doceCuotas),
        },
        {
          label: 'Pago Previo a la Entrega',
          timing: 'Previo a la entrega de la unidad',
          count: 1,
          unitAmountUsd: previoEntrega,
          subtotalUsd: previoEntrega,
          highlight: true,
        },
      ],
      summaryText: `Compra Directa Pago Fácil: Firma ${fmtUsd(empatate)} + 12 cuotas mensuales de ${fmtUsd(doceCuotas)} + Previo a entrega ${fmtUsd(previoEntrega)} (Total ref.: ${fmtUsd(total)})`,
    });
  }

  // 6. Travesía (2 pagos)
  if (pdf?.travesia && !disabled.has('travesia')) {
    const [cuota1, cuota2] = pdf.travesia;
    const total = round2(cuota1 + cuota2);
    quotes.push({
      planId: 'travesia',
      meta: JAC_OFFICIAL_PLANS_META.travesia,
      upfrontUsd: cuota1,
      upfrontLabel: `Cuota 1 a la firma: ${fmtUsd(cuota1)}`,
      monthlyQuotaUsd: null,
      monthlyQuotaLabel: `2 pagos directos (sin cuotas mensuales)`,
      preDeliveryUsd: cuota2,
      totalUsd: total,
      totalPaymentsCount: 2,
      steps: [
        {
          label: 'Pago Cuota 1',
          timing: 'A la firma del contrato',
          count: 1,
          unitAmountUsd: cuota1,
          subtotalUsd: cuota1,
          highlight: true,
        },
        {
          label: 'Pago Cuota 2',
          timing: 'Previo a la entrega',
          count: 1,
          unitAmountUsd: cuota2,
          subtotalUsd: cuota2,
          highlight: true,
        },
      ],
      summaryText: `Compra Directa Travesía: Cuota 1 (firma) ${fmtUsd(cuota1)} + Cuota 2 (previo a entrega) ${fmtUsd(cuota2)} (Total ref.: ${fmtUsd(total)})`,
    });
  }

  // 7. Travesía 3 Pagos
  if (pdf?.travesia3 && !disabled.has('travesia-3-pagos')) {
    const [c1, c2, c3] = pdf.travesia3;
    const total = round2(c1 + c2 + c3);
    quotes.push({
      planId: 'travesia-3-pagos',
      meta: JAC_OFFICIAL_PLANS_META['travesia-3-pagos'],
      upfrontUsd: c1,
      upfrontLabel: `Cuota 1 a la firma: ${fmtUsd(c1)}`,
      monthlyQuotaUsd: c2,
      monthlyQuotaLabel: `3 pagos iguales de ${fmtUsd(c1)}`,
      preDeliveryUsd: c3,
      totalUsd: total,
      totalPaymentsCount: 3,
      steps: [
        {
          label: 'Pago Cuota 1',
          timing: 'A la firma del contrato',
          count: 1,
          unitAmountUsd: c1,
          subtotalUsd: c1,
          highlight: true,
        },
        {
          label: 'Pago Cuota 2',
          timing: 'A los 30 días',
          count: 1,
          unitAmountUsd: c2,
          subtotalUsd: c2,
        },
        {
          label: 'Pago Cuota 3',
          timing: 'Previo a la entrega',
          count: 1,
          unitAmountUsd: c3,
          subtotalUsd: c3,
          highlight: true,
        },
      ],
      summaryText: `Compra Directa Travesía 3 Pagos: 3 cuotas iguales de ${fmtUsd(c1)} (Firma / 30 días / Previo entrega · Total ref.: ${fmtUsd(total)})`,
    });
  }

  return quotes;
}

export function countPlansForVehicle(
  vehicle: Vehicle,
  planOverrides?: Record<string, VehiclePlanNumbers>,
): number {
  return getOfficialPlansForVehicle(vehicle, planOverrides).length;
}
