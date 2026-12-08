import { bindings, defineConfig, triggers } from "cf/config";

/**
 * FindIt AI - Configuración multiambiente
 *
 * Ambientes (seleccionados con --mode):
 *   development (default en cf dev) → findit-ai-dev  / findit-ai-db-dev
 *   qa          (cf dev/deploy --mode qa)  → findit-ai-qa   / findit-ai-db-qa
 *   production  (default en vite build)    → findit-ai-prod / findit-ai-db-prod
 *
 * UUIDs reales obtenidos de Cloudflare (ver docs/infraestructura.md).
 */

interface D1DatabaseRef {
	name: string;
	id: string;
}

interface KVNamespaceRef {
	id: string;
}

interface R2BucketRef {
	name: string;
}

const D1_DATABASES: Record<Environment, D1DatabaseRef> = {
	development: {
		name: "findit-ai-db-dev",
		id: "92d4f582-c96c-4153-a5fc-9ec2b9fe72a9",
	},
	qa: {
		name: "findit-ai-db-qa",
		id: "e5cb0986-b93b-4804-b6f4-68a626cdd56b",
	},
	production: {
		name: "findit-ai-db-prod",
		id: "134eb1f9-82a4-4857-85b1-572b113be6c3",
	},
};

const KV_NAMESPACES: Record<Environment, KVNamespaceRef> = {
	development: {
		id: "5545114bd6a44e82abd165e28e349e8f",
	},
	qa: {
		id: "aa6bd03c9334440e9a77843fccedbb8f",
	},
	production: {
		id: "7cf86efba02d4834914d1b174bf86dbe",
	},
};

const R2_BUCKETS: Record<Environment, R2BucketRef> = {
	development: {
		name: "findit-images-dev",
	},
	qa: {
		name: "findit-images-qa",
	},
	production: {
		name: "findit-images-prod",
	},
};

const WORKER_NAMES: Record<Environment, string> = {
	development: "findit-ai-dev",
	qa: "findit-ai-qa",
	production: "findit-ai-prod",
};

const ENVIRONMENT_SETTINGS: Record<Environment, { environment: string; logLevel: string }> = {
	development: { environment: "development", logLevel: "debug" },
	qa: { environment: "qa", logLevel: "info" },
	production: { environment: "production", logLevel: "warn" },
};

const TURNSTILE_SITE_KEYS: Record<Environment, string> = {
	development: "0x4AAAAAAGlrKZJ4NNqAgVqu", // findit-turnstile-dev (remoto)
	qa: "0x4AAAAAAGlrKuDir4j_815Q", // findit-turnstile-qa
	production: "0x4AAAAAAGlrKzJnXynYVSMH", // findit-turnstile-prod
};

type Environment = "development" | "qa" | "production";

/**
 * Resuelve el ambiente desde el mode con el que se evalúa la configuración.
 * En Vite, `vite dev` usa "development" y `vite build` usa "production".
 * `qa` solo se activa explícitamente con --mode qa.
 */
function resolveEnvironment(mode: string | undefined): Environment {
	if (mode === "qa") {
		return "qa";
	}
	if (mode === "production") {
		return "production";
	}
	return "development";
}

export default defineConfig(({ mode }) => {
	const environment = resolveEnvironment(mode);
	const d1 = D1_DATABASES[environment];
	const kv = KV_NAMESPACES[environment];
	const r2 = R2_BUCKETS[environment];
	const settings = ENVIRONMENT_SETTINGS[environment];
	const turnsiteSiteKey = TURNSTILE_SITE_KEYS[environment];

	return {
		worker: {
			name: WORKER_NAMES[environment],
			compatibilityDate: "2024-12-01",
			compatibilityFlags: ["nodejs_compat"],
			entrypoint: "src/index.ts",
			// Rutas de API siempre las procesa el Worker (evita el 404 de /api/*)
			assets: {
				notFoundHandling: "single-page-application",
				runWorkerFirst: ["/api/*", "/images/*", "/admin.html"],
			},
			observability: {
				enabled: true,
			},
			// Cron trigger para archivar reportes antiguos (ejecución diaria a las 2 AM UTC)
			triggers: [
				triggers.scheduled({ schedule: "0 2 * * *" }),
			],
			env: {
				// Binding D1: cada ambiente apunta a su propia base
				DB: bindings.d1({ name: d1.name, id: d1.id }),
				// Workers KV para caché
				CACHE: bindings.kv({ id: kv.id }),
				// R2 Object Storage para imágenes
				IMAGES: bindings.r2({ name: r2.name }),
				// Static assets
				ASSETS: bindings.assets(),
				// Variables de ambiente
				ENVIRONMENT: bindings.text(settings.environment),
				LOG_LEVEL: bindings.text(settings.logLevel),
				// Turnstile site key (pública)
				TURNSTILE_SITE_KEY: bindings.text(turnsiteSiteKey),
				// NOTA: Las siguientes variables secretas deben configurarse manualmente:
				// - ADMIN_SECRET: Secreto para autenticación de admin
				// - SESSION_SECRET: Clave para firmar sesiones
				// - TURNSTILE_SECRET_KEY: Clave secreta de Turnstile (diferente por ambiente)
				//
				// Configurar con:
				//   cf workers secrets update ADMIN_SECRET --text "tu-secreto-aqui" --mode development
				//   cf workers secrets update SESSION_SECRET --text "tu-secreto-aqui" --mode development
				//   cf workers secrets update TURNSTILE_SECRET_KEY --text "tu-clave-aqui" --mode development
				//
				// Y repetir para --mode qa y --mode production
				//
				// ALLOW_TEST_USER: Se configura SOLO para cf dev local mediante .dev.vars
				// NUNCA debe estar en despliegues remotos por seguridad
			},
		},
	};
});
