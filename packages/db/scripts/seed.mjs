/**
 * Datos mínimos para poder operar el MVP:
 * - Almacén central de Pídelo.
 * - Categorías base del catálogo.
 *
 * Es idempotente: se puede ejecutar varias veces sin duplicar registros.
 *
 * Uso: pnpm db:seed
 */
import { randomUUID } from "node:crypto";
import pg from "pg";

const { Client } = pg;

const CATEGORIES = [
	{ slug: "alimentos", title: "Alimentos" },
	{ slug: "bebidas", title: "Bebidas" },
	{ slug: "aseo", title: "Aseo" },
	{ slug: "hogar", title: "Hogar" },
	{ slug: "otros", title: "Otros" },
];

const CENTRAL_WAREHOUSE = "Almacén central Pídelo";

/**
 * Zonas y tarifas ilustrativas mientras se cierran los valores reales de la
 * sección 11 del plan. El panel de operación permite crear zonas y ajustar
 * tramos sin tocar código.
 */
const DELIVERY_ZONES = [
	{
		name: "La Habana",
		rates: [
			{ min: 0, max: 2000, feeCents: 15000 },
			{ min: 2000, max: 5000, feeCents: 25000 },
			{ min: 5000, max: null, feeCents: 35000 },
		],
	},
];

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
	console.error("Falta DATABASE_URL. Ejecuta con el entorno cargado.");
	process.exit(1);
}

const client = new Client({ connectionString });

try {
	await client.connect();

	for (const category of CATEGORIES) {
		await client.query(
			'insert into "category" (id, slug, title) values ($1, $2, $3) on conflict (slug) do nothing',
			[randomUUID(), category.slug, category.title],
		);
	}

	await client.query(
		'insert into "warehouse" (id, name, active) values ($1, $2, true) on conflict (name) do nothing',
		[randomUUID(), CENTRAL_WAREHOUSE],
	);

	for (const zone of DELIVERY_ZONES) {
		await client.query(
			'insert into "delivery_zones" (id, name, active) values ($1, $2, true) on conflict (name) do nothing',
			[randomUUID(), zone.name],
		);

		const zoneRow = await client.query(
			'select id from "delivery_zones" where name = $1 limit 1',
			[zone.name],
		);
		const zoneId = zoneRow.rows[0]?.id;

		if (!zoneId) continue;

		for (const rate of zone.rates) {
			await client.query(
				`insert into "delivery_rates"
					(id, zone_id, min_weight_grams, max_weight_grams, fee_cents, active, valid_from)
					select $1, $2, $3, $4, $5, true, now()
					where not exists (
						select 1 from "delivery_rates"
						where zone_id = $2 and min_weight_grams = $3 and max_weight_grams is not distinct from $4 and active = true
					)`,
				[randomUUID(), zoneId, rate.min, rate.max, rate.feeCents],
			);
		}
	}

	const categories = await client.query(
		'select count(*)::int as total from "category"',
	);
	const warehouses = await client.query(
		'select count(*)::int as total from "warehouse"',
	);
	const zones = await client.query(
		'select count(*)::int as total from "delivery_zones"',
	);

	console.log(
		`Seed completo: ${categories.rows[0].total} categorías, ${warehouses.rows[0].total} almacén(es) y ${zones.rows[0].total} zona(s) de entrega.`,
	);
} catch (error) {
	console.error("No se pudo ejecutar el seed:", error);
	process.exitCode = 1;
} finally {
	await client.end();
}
