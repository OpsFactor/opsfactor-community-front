/** Presentation strings for material statuses. */
export const materialStatusMessages = {
  "en": {
    "eyebrow": "Configuration",
    "title": "Material Status Catalog",
    "description": "Inspect the raw status names accepted by the service.",
    "allowed": "Allowed values, not effective lifecycle",
    "allowedHelp": "This explicit GET returns only the allowed status names. It does not load materials, resolve a lifecycle status or expose a material list.",
    "loading": "Loading catalog…",
    "load": "Load Material Status Catalog",
    "captured": "Catalog captured. Refresh is intentionally unavailable on this page.",
    "published": "Published statuses",
    "rawEnum": "Raw server enum",
    "empty": "The server published an empty Material Status catalog.",
    "loadHint": "Load the catalog to inspect the raw status enum.",
    "loadError": "Unable to load the Material Status catalog.",
    "notLaunched": "Not Launched",
    "new": "New",
    "regular": "Regular",
    "discontinued": "Discontinued"
  },
  "pt-BR": {
    "eyebrow": "Configuração",
    "title": "Catálogo de status de material",
    "description": "Consulte os status aceitos pelo serviço.",
    "allowed": "Valores permitidos, sem cálculo do ciclo de vida",
    "allowedHelp": "Esta consulta retorna apenas os status permitidos. Ela não carrega materiais, calcula o status de ciclo de vida nem exibe uma lista de materiais.",
    "loading": "Carregando catálogo…",
    "load": "Carregar catálogo de status de material",
    "captured": "Catálogo carregado. A atualização não está disponível nesta tela.",
    "published": "Status publicados",
    "rawEnum": "Valores do servidor",
    "empty": "O servidor publicou um catálogo de status de material vazio.",
    "loadHint": "Carregue o catálogo para consultar os status.",
    "loadError": "Não foi possível carregar o catálogo de status de material.",
    "notLaunched": "Não lançado",
    "new": "Novo",
    "regular": "Regular",
    "discontinued": "Descontinuado"
  }
} as const;
