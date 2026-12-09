import { createRepositories } from "@repo/db";

/**
 * Composición única de adaptadores de persistencia para el servidor del panel.
 * Las páginas y acciones inyectan este objeto en los casos de uso.
 */
export const repositories = createRepositories();
