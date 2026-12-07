import { createI18n } from 'vue-i18n';
import type { App } from 'vue';
import { navigationPt, processStatusMessages, planHistoryMessages, dataOperationsMessages, periodPickerMessages, commonMessages } from '@opsfactor/front-core';
import { requestJson } from '@/services/api/request';

type Locale = 'pt-BR' | 'en';
interface LocalePreference { locale: Locale | null; effectiveLocale: Locale }
interface InterfaceSettings { defaultLocale: Locale }

const messages = {
  en: {
    processStatus: processStatusMessages.en,
    planHistory: planHistoryMessages.en,
    dataOpsShared: dataOperationsMessages.en,
    periodPicker: periodPickerMessages.en,
    dataOps: { catalog: 'Catalog', catalogDescription: 'Choose a theme, group, section, and topic. Options unavailable in the current edition remain visible and locked.', theme: 'Theme', group: 'Group', section: 'Section', topic: 'Topic', about: 'About this data', dataset: 'Dataset', initialDate: 'Initial date', finalDate: 'Final date', exportScope: 'Export scope', period: 'Plan period', full: 'Complete dataset', selectedScope: 'Selected download scope', clear: 'Clear all', demandPlan: 'Demand Plan', supplyPlan: 'Supply Plan', selectDemand: 'Select a Demand Plan', selectSupply: 'Select a Supply Plan', selectPeriod: 'Choose a plan period', loadingDemand: 'Loading Demand Plans…', loadingSupply: 'Loading Supply Plans…', loadingPeriods: 'Loading plan periods…', import: 'Import', importing: 'Importing…', delete: 'Delete', deleting: 'Deleting…', deletePermanently: 'Delete permanently', unavailable: 'Unavailable topic', unavailableDescription: 'This topic is not available in the current edition.', csvStandard: 'CSV standard', csvLocale: 'CSV system locale' },
    dataOpsActions: { importNamed: 'Import {name}', deleteNamed: 'Delete {name}', warning: 'This operation permanently removes the published {name} dataset and cannot be undone.', confirmation: 'This permanently removes the selected {name} dataset. Review the warning above before confirming.', supports: 'This Community workspace supports {operations}.', and: 'and' },
    dataNotices: { loadPlans: 'Unable to load plans', loadSupply: 'Unable to load Supply Plans.', downloadDone: 'Download completed', downloaded: '{name} file exported.', downloadFailed: 'Download failed', downloadError: 'Unable to download the selected data.', importDone: 'Import completed', importFailed: 'Import failed', operationFailed: 'The data operation failed.', fileOnly: 'Only file uploads are available from this workspace.', deleteOnly: 'Only published deletion operations are available from this workspace.', deleteDone: 'Delete completed', deleteFailed: 'Delete failed', deleteError: 'Unable to delete the selected data.' },
    search: { label: 'Search', placeholder: 'Search modules, pages, business terms', matches: 'Page matches', quick: 'Quick navigation', module: 'Module', page: 'Page', legacy: 'Legacy', empty: 'No pages matched the current search.' },
    common: commonMessages.en,
    language: { title: 'Language', default: 'Use global default', runtime: 'Use runtime default', portuguese: 'Português (Brasil)', english: 'English', saving: 'Saving…' },
    login: { signIn: 'Sign in', username: 'Username', password: 'Password', submit: 'Sign in', localAccount: 'Local account', welcome: 'Welcome back', withPassword: 'Sign in with password', title: 'Sign in to OpsFactor', credentials: 'Enter the credentials managed in this environment.', chooseMethod: 'Choose how you want to continue.', userPassword: 'Username and password', localHint: 'Use your local OpsFactor account', organizationHint: 'Use your organization’s identity provider', opsfactorHint: 'Use your OpsFactor managed identity', another: 'Choose another sign-in method', demand: 'Demand', supply: 'Supply', execution: 'Execution', failed: 'Login failed', rejected: 'The backend rejected the provided credentials. Verify the values and try again.', ended: 'Session ended', cleared: 'Your session credentials were cleared successfully.', missingCredentials: 'Enter both username and password.', invalidCredentials: 'Invalid username or password.' },
    forecast: { movingAverage: 'Moving Average', rollingMovingAverage: 'Rolling Moving Average', exponentialSmoothing: 'Exponential Smoothing', seasonalNaive: 'Seasonal Naive', budget: 'Budget as Forecast', select: 'Select forecast model' },
  },
  'pt-BR': {
    processStatus: processStatusMessages['pt-BR'],
    planHistory: planHistoryMessages['pt-BR'],
    dataOpsShared: dataOperationsMessages['pt-BR'],
    periodPicker: periodPickerMessages['pt-BR'],
    dataOps: { catalog: 'Catálogo', catalogDescription: 'Escolha um tema, grupo, seção e tópico. As opções indisponíveis nesta edição permanecem visíveis e bloqueadas.', theme: 'Tema', group: 'Grupo', section: 'Seção', topic: 'Tópico', about: 'Sobre estes dados', dataset: 'Conjunto de dados', initialDate: 'Data inicial', finalDate: 'Data final', exportScope: 'Escopo da exportação', period: 'Período do plano', full: 'Conjunto completo', selectedScope: 'Escopo selecionado para download', clear: 'Limpar tudo', demandPlan: 'Plano de demanda', supplyPlan: 'Plano de suprimento', selectDemand: 'Selecione um plano de demanda', selectSupply: 'Selecione um plano de suprimento', selectPeriod: 'Selecione um período do plano', loadingDemand: 'Carregando planos de demanda…', loadingSupply: 'Carregando planos de suprimento…', loadingPeriods: 'Carregando períodos do plano…', import: 'Importar', importing: 'Importando…', delete: 'Excluir', deleting: 'Excluindo…', deletePermanently: 'Excluir permanentemente', unavailable: 'Tópico indisponível', unavailableDescription: 'Este tópico não está disponível nesta edição.', csvStandard: 'CSV padrão', csvLocale: 'CSV na configuração regional do sistema' },
    dataOpsActions: { importNamed: 'Importar {name}', deleteNamed: 'Excluir {name}', warning: 'Esta operação remove permanentemente o conjunto de dados {name} e não pode ser desfeita.', confirmation: 'Esta operação remove permanentemente o conjunto de dados {name}. Confira o aviso antes de confirmar.', supports: 'Esta área da edição Community permite {operations}.', and: 'e' },
    dataNotices: { loadPlans: 'Não foi possível carregar os planos', loadSupply: 'Não foi possível carregar os planos de suprimento.', downloadDone: 'Download concluído', downloaded: 'Arquivo de {name} exportado.', downloadFailed: 'Falha no download', downloadError: 'Não foi possível baixar os dados selecionados.', importDone: 'Importação concluída', importFailed: 'Falha na importação', operationFailed: 'A operação de dados falhou.', fileOnly: 'Esta área permite apenas importações de arquivos.', deleteOnly: 'Esta área permite apenas operações de exclusão disponíveis.', deleteDone: 'Exclusão concluída', deleteFailed: 'Falha na exclusão', deleteError: 'Não foi possível excluir os dados selecionados.' },
    search: { label: 'Buscar', placeholder: 'Buscar módulos, páginas e termos de negócio', matches: 'Páginas encontradas', quick: 'Navegação rápida', module: 'Módulo', page: 'Página', legacy: 'Legado', empty: 'Nenhuma página encontrada para esta busca.' },
    common: commonMessages['pt-BR'],
    navigation: navigationPt,
    navigationSections: { planning: 'Planejamento', visibility: 'Visibilidade', analytics: 'Análises', configuration: 'Configuração', 'production-planning': 'Planejamento de produção', 'distribution-planning': 'Planejamento de distribuição', monitoring: 'Monitoramento', operations: 'Operações', 'commercial-planning': 'Planejamento comercial', assistant: 'Assistente', 'core-configuration': 'Configurações principais', 'supporting-screens': 'Telas de apoio', 'access-and-views': 'Acesso e visões' },
    language: { title: 'Idioma', default: 'Usar padrão global', runtime: 'Usar padrão do ambiente', portuguese: 'Português (Brasil)', english: 'English', saving: 'Salvando…' },
    login: { signIn: 'Entrar', username: 'Usuário', password: 'Senha', submit: 'Entrar', localAccount: 'Conta local', welcome: 'Boas-vindas', withPassword: 'Entrar com senha', title: 'Entrar na OpsFactor', credentials: 'Informe as credenciais deste ambiente.', chooseMethod: 'Escolha como deseja continuar.', userPassword: 'Usuário e senha', localHint: 'Use sua conta local da OpsFactor', organizationHint: 'Use o provedor de identidade da sua organização', opsfactorHint: 'Use sua identidade OpsFactor', another: 'Escolher outro método de acesso', demand: 'Demanda', supply: 'Suprimento', execution: 'Execução', failed: 'Falha no acesso', rejected: 'As credenciais foram recusadas. Confira os dados e tente novamente.', ended: 'Sessão encerrada', cleared: 'As credenciais da sessão foram removidas.', missingCredentials: 'Informe o usuário e a senha.', invalidCredentials: 'Usuário ou senha inválidos.' },
    forecast: { movingAverage: 'Média móvel', rollingMovingAverage: 'Média móvel deslizante', exponentialSmoothing: 'Suavização exponencial', seasonalNaive: 'Previsão sazonal ingênua', budget: 'Orçamento como previsão', select: 'Selecione o modelo de previsão' },
  },
};

export const i18n = createI18n({ legacy: false, locale: 'pt-BR', fallbackLocale: 'en', missingWarn: false, fallbackWarn: false, messages });
let defaultLocale: Locale = 'pt-BR';
// Respostas de sessões ou escolhas anteriores não podem sobrescrever a ação mais recente.
let preferenceRevision = 0;
let globalRefreshRevision = 0;
let anonymousLocale = true;

function applyLocale(locale: Locale) {
  i18n.global.locale.value = locale;
  document.documentElement.lang = locale;
}

/** Prefer the browser language while no user preference is available. */
function browserLocale(): Locale {
  if (typeof window === 'undefined') return defaultLocale;
  for (const language of window.navigator.languages ?? [window.navigator.language]) {
    const primary = language.toLowerCase().split('-')[0];
    if (primary === 'pt') return 'pt-BR';
    if (primary === 'en') return 'en';
  }
  return defaultLocale;
}

export function installI18n(app: App) {
  app.use(i18n);
}

export async function bootstrapLocale() {
  const settings = await requestJson<InterfaceSettings>('/api/open/interface-settings');
  defaultLocale = settings.defaultLocale;
  if (anonymousLocale) applyLocale(browserLocale());
}

/** Reconsulta o padrão global e a preferência após alterar parâmetros administrativos. */
export async function refreshLocaleAfterGlobalChange() {
  const revision = ++preferenceRevision;
  const globalRevision = ++globalRefreshRevision;
  anonymousLocale = false;
  const [settings, preference] = await Promise.all([
    requestJson<InterfaceSettings>('/api/open/interface-settings'),
    requestJson<LocalePreference>('/api/secured/configuration/user/interface/locale'),
  ]);
  if (globalRevision !== globalRefreshRevision) return;
  defaultLocale = settings.defaultLocale;
  if (revision === preferenceRevision) {
    applyLocale(preference.effectiveLocale);
  } else if (anonymousLocale) {
    // Uma saída durante a atualização deve recuperar o idioma anônimo.
    applyLocale(browserLocale());
  }
}

export async function loadLocalePreference() {
  anonymousLocale = false;
  const revision = ++preferenceRevision;
  const preference = await requestJson<LocalePreference>('/api/secured/configuration/user/interface/locale');
  if (revision === preferenceRevision) applyLocale(preference.effectiveLocale);
  return preference;
}

export async function saveLocalePreference(locale: Locale | null) {
  anonymousLocale = false;
  const revision = ++preferenceRevision;
  const preference = await requestJson<LocalePreference>('/api/secured/configuration/user/interface/locale', {
    method: 'PUT', body: JSON.stringify({ locale }), headers: { 'Content-Type': 'application/json' },
  });
  if (revision === preferenceRevision) applyLocale(preference.effectiveLocale);
  return preference;
}

export function resetLocalePreference() {
  anonymousLocale = true;
  preferenceRevision += 1;
  applyLocale(browserLocale());
}
