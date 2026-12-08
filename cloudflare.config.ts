import { bindings, defineConfig } from "cf/config";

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
	const settings = ENVIRONMENT_SETTINGS[environment];

	return {
		worker: {
			name: WORKER_NAMES[environment],
			compatibilityDate: "2024-12-01",
			compatibilityFlags: ["nodejs_compat"],
			entrypoint: "src/index.ts",
			// Rutas de API siempre las procesa el Worker (evita el 404 de /api/*)
			assets: {
				notFoundHandling: "single-page-application",
				runWorkerFirst: ["/api/*"],
			},
			observability: {
				enabled: true,
			},
			env: {
				// Binding D1: cada ambiente apunta a su propia base
				DB: bindings.d1({ name: d1.name, id: d1.id }),
				// Static assets
				ASSETS: bindings.assets(),
				// Variables de ambiente
				ENVIRONMENT: bindings.text(settings.environment),
				LOG_LEVEL: bindings.text(settings.logLevel),
			},
		},
	};
});
