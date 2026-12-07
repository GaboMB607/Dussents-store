import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import {
  COUNTRIES,
  DELIVERY_METHODS,
  PAYMENT_METHODS,
  seedPrices,
  type Country,
  type CountryCode,
  type DeliveryMethod,
  type DeliveryMethodId,
  type PaymentMethod,
  type PaymentMethodId,
  type RegionalPrice,
} from "./domain/catalogSeed.ts";
import type { CurrencyCode } from "./domain/money.ts";
import type { OrderStatus } from "./domain/orderState.ts";

// Almacén de la demo: un archivo JSON con escritura atómica y una cola para no pisar escrituras.
// La interfaz (readDb / mutateDb) es la frontera que se cambia por PostgreSQL + Prisma en producción.

export interface StatusEvent {
  status: OrderStatus;
  at: string;
  note?: string;
  actor: "system" | "customer" | "admin";
}

export interface Order {
  id: string;
  code: string;
  createdAt: string;
  updatedAt: string;
  status: OrderStatus;
  demo: boolean;
  country: CountryCode;
  currency: CurrencyCode;
  method: DeliveryMethodId;
  amount: number;
  /** Copia del precio y de las condiciones en el momento del pedido. */
  priceMinor: number;
  feesMinor: number;
  totalMinor: number;
  timingSnapshot: string;
  paymentMethod: PaymentMethodId;
  robloxUsername: string;
  email?: string;
  idempotencyKey: string;
  history: StatusEvent[];
  reviewed: boolean;
}

export interface Review {
  id: string;
  name: string;
  rating: number;
  comment: string;
  createdAt: string;
  status: "pending" | "approved" | "rejected";
  verified: boolean;
  demo: boolean;
  orderCode?: string;
  country?: CountryCode;
}

export interface AuditLog {
  id: string;
  at: string;
  actor: string;
  action: string;
  detail: string;
}

export interface FaqItem {
  id: string;
  q: string;
  a: string;
}

export interface Settings {
  supportHours: string;
  supportTimezone: string;
  deliveredRobuxClaim: string | null;
}

export interface Db {
  version: 1;
  countries: Country[];
  deliveryMethods: DeliveryMethod[];
  paymentMethods: PaymentMethod[];
  prices: RegionalPrice[];
  orders: Order[];
  reviews: Review[];
  faqs: FaqItem[];
  audit: AuditLog[];
  settings: Settings;
}

const DEMO_REVIEWS: Array<Pick<Review, "name" | "rating" | "comment" | "country">> = [
  { name: "Ma***R", rating: 5, comment: "Elegí Grupo, pagué por Nequi y en el panel vi cada cambio de estado.", country: "CO" },
  { name: "Va***M", rating: 5, comment: "Me explicaron lo del pendiente de 5 días del Gamepass antes de pagar.", country: "CO" },
  { name: "Sa***X", rating: 4, comment: "Tardó lo que decía la página. Me hubiera gustado un aviso por correo.", country: "CO" },
  { name: "La***z", rating: 5, comment: "Por fin una página que muestra el precio en pesos antes de pedir nada.", country: "CO" },
  { name: "Ju***7", rating: 5, comment: "Repetí el mismo paquete desde mi historial en dos clics.", country: "CO" },
  { name: "An***a", rating: 5, comment: "Pregunté por el chat a las 9 de la noche y me respondieron.", country: "CO" },
  { name: "Da***o", rating: 4, comment: "El Gamepass es más caro, pero entendí por qué con la tabla.", country: "CO" },
  { name: "Ke***n", rating: 5, comment: "Nunca me pidieron la contraseña. Solo el usuario de Roblox.", country: "CO" },
];

const DEFAULT_FAQS: FaqItem[] = [
  {
    id: "metodos",
    q: "¿Cómo funcionan los métodos de entrega?",
    a: "Por Grupo, te unes a nuestro grupo de Roblox y, cuando cumples el tiempo que Roblox exige, recibes los Robux desde el grupo. Por Gamepass, creas un Gamepass con el precio que te indicamos y nosotros lo compramos; Roblox cobra su comisión y deja los Robux como pendientes.",
  },
  {
    id: "plazo",
    q: "¿Cuánto tarda un pedido?",
    a: "Por Grupo, la entrega estimada es de 14 a 15 días. Por Gamepass, Roblox muestra los Robux como pendientes durante 5 días antes de que puedas usarlos. Cada paso queda registrado en tu panel de pedidos.",
  },
  {
    id: "pagos",
    q: "¿Qué métodos de pago aceptan?",
    a: "En Colombia: Nequi, Bancolombia, Binance (USDT) y PayPal (USD). En los demás países aparecen solo los métodos disponibles para ese país. En esta versión de demostración ningún pago es real.",
  },
  {
    id: "contrasena",
    q: "¿Necesitan mi contraseña de Roblox?",
    a: "No. Nunca pedimos tu contraseña, tu código de verificación ni las cookies de tu sesión. Solo tu nombre de usuario de Roblox. Si alguien te pide la contraseña en nuestro nombre, no se la des.",
  },
  {
    id: "pais",
    q: "¿Puedo comprar desde otro país?",
    a: "Puedes elegir México, Perú, Argentina, Brasil o Global en el selector. Los precios de cada país aparecen cuando Dussets los publica; mientras tanto el país muestra que aún no tiene precios.",
  },
  {
    id: "estado",
    q: "¿Cómo consulto el estado de mi pedido?",
    a: "Al crear el pedido recibes un código como DS-4K9P2Q. Escríbelo en Mis pedidos para ver en qué paso va. Los pedidos hechos desde este navegador aparecen solos en tu historial.",
  },
  {
    id: "problema",
    q: "¿Qué ocurre si tengo un problema con mi pedido?",
    a: "Escríbenos con tu código de pedido. Atendemos todos los días de 3:30 p. m. a 10:30 p. m., hora de Colombia. Revisamos el caso y el pedido queda marcado con su estado real, incluido el reembolso si corresponde.",
  },
  {
    id: "riesgos",
    q: "¿Qué riesgos debo conocer?",
    a: "Roblox tiene sus propias reglas sobre los Robux y puede cambiarlas. Lee los Términos de uso de Roblox antes de comprar. Dussets Store es una tienda independiente y no está afiliada ni respaldada por Roblox Corporation.",
  },
];

function seed(): Db {
  const now = Date.now();
  return {
    version: 1,
    countries: COUNTRIES,
    deliveryMethods: DELIVERY_METHODS,
    paymentMethods: PAYMENT_METHODS,
    prices: seedPrices(),
    orders: [],
    reviews: DEMO_REVIEWS.map((r, i) => ({
      ...r,
      id: `demo-${i + 1}`,
      createdAt: new Date(now - (i + 1) * 86_400_000 * 3).toISOString(),
      status: "approved" as const,
      verified: false,
      demo: true,
    })),
    faqs: DEFAULT_FAQS,
    audit: [],
    settings: {
      supportHours: "Todos los días de 3:30 p. m. a 10:30 p. m.",
      supportTimezone: "America/Bogota",
      // Cifra tomada de la referencia visual de Dussets. Cámbiala a null en /admin si no está confirmada.
      deliveredRobuxClaim: "300.000",
    },
  };
}

const DATA_FILE = path.resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.DATA_FILE ?? ".data/db.json");

// Sin caché en memoria: Next puede cargar este módulo varias veces (página, API), y el archivo
// es la única fuente de verdad. Para la demo, leer un JSON pequeño en cada petición es suficiente.
let seeding: Promise<Db> | null = null;
let queue: Promise<unknown> = Promise.resolve();

async function load(): Promise<Db> {
  try {
    return JSON.parse(await fs.readFile(DATA_FILE, "utf8")) as Db;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
    seeding ??= (async () => {
      const fresh = seed();
      await persist(fresh);
      return fresh;
    })().finally(() => {
      seeding = null;
    });
    return seeding;
  }
}

async function persist(db: Db): Promise<void> {
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
  const tmp = `${DATA_FILE}.${process.pid}.${crypto.randomUUID()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(db, null, 2), "utf8");
  await fs.rename(tmp, DATA_FILE);
}

/** Lectura: devuelve una copia para que nadie mute el estado fuera de mutateDb. */
export async function readDb(): Promise<Db> {
  await queue;
  return load();
}

/** Escritura serializada: la función recibe un borrador y lo que devuelve se entrega al llamador. */
export function mutateDb<T>(fn: (db: Db) => T | Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const draft = await load();
    const result = await fn(draft);
    await persist(draft);
    return result;
  });
  queue = run.catch(() => undefined);
  return run;
}

export function newId(prefix = ""): string {
  return prefix + crypto.randomUUID();
}

const CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
export function newOrderCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  let s = "";
  for (const b of bytes) s += CODE_ALPHABET[b % CODE_ALPHABET.length];
  return `DS-${s}`;
}

export function audit(db: Db, actor: string, action: string, detail: string): void {
  db.audit.unshift({ id: newId(), at: new Date().toISOString(), actor, action, detail });
  if (db.audit.length > 500) db.audit.length = 500;
}
