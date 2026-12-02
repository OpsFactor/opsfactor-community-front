/** Labels for Supply Plan file import; file types remain canonical API values. */
export const supplyPlanImportMessages = {
  en: {
    description: 'Description', network: 'Supply network version', chooseNetwork: 'Choose a supply network version',
    profile: 'Execution profile', chooseProfile: 'Choose an execution profile', optionalProfile: 'Execution profile (optional)', noProfile: 'No execution profile',
    demand: 'Reference Demand Plan (optional)', noDemand: 'No reference Demand Plan', bucket: 'Bucket size',
    daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly', period: 'Plan start period',
    subdaily: 'Date-only files do not support subdaily calendar periods.', selectProfile: 'Select an execution profile to define the first-period bucket.',
    planFiles: 'Plan files', chooseFiles: 'Choose at least one XLSX file.',
    freightHint: 'Freight requires the Distribution Plan file. Use the freight template for the three allocation sheets.',
    files: { production: 'Production Plan', distribution: 'Distribution Plan', freight: 'Freight Plan', 'fulfilled-demand': 'Fulfilled Demand', inventory: 'Inventory Plan' },
    downloadTemplateFor: 'Download {name} template', downloading: 'Downloading…', downloadTemplate: 'Download template',
    removeFile: 'Remove {name} file', remove: 'Remove',
    requiredDescription: 'Description is required.', requiredNetwork: 'Supply network version is required.', requiredProfile: 'Execution profile is required.',
    requiredPeriod: 'Select the plan start period.', freightUnavailable: 'Freight Plan import is unavailable in this edition.',
    freightNeedsDistribution: 'Select a Distribution Plan file to import freight.', invalidFile: 'Select a non-empty XLSX file for {name}.',
    requiredFile: 'Select at least one XLSX file to import.', missingResult: 'The server did not return the ID of the imported Supply Plan.',
    result: 'Imported plan ID: {id}', invalidWorkbook: 'The server did not return an XLSX workbook.',
  },
  'pt-BR': {
    description: 'Descrição', network: 'Versão da rede de suprimentos', chooseNetwork: 'Selecione uma versão da rede de suprimentos',
    profile: 'Perfil de execução', chooseProfile: 'Selecione um perfil de execução', optionalProfile: 'Perfil de execução (opcional)', noProfile: 'Sem perfil de execução',
    demand: 'Plano de demanda de referência (opcional)', noDemand: 'Sem plano de demanda de referência', bucket: 'Granularidade',
    daily: 'Diário', weekly: 'Semanal', monthly: 'Mensal', period: 'Período inicial do plano',
    subdaily: 'Arquivos com apenas datas não aceitam períodos de calendário menores que um dia.', selectProfile: 'Selecione um perfil de execução para definir a granularidade do primeiro período.',
    planFiles: 'Arquivos do plano', chooseFiles: 'Selecione pelo menos um arquivo XLSX.',
    freightHint: 'O frete exige o arquivo do plano de distribuição. Use o modelo de frete para as três planilhas de alocação.',
    files: { production: 'Plano de produção', distribution: 'Plano de distribuição', freight: 'Plano de frete', 'fulfilled-demand': 'Demanda atendida', inventory: 'Plano de estoque' },
    downloadTemplateFor: 'Baixar modelo de {name}', downloading: 'Baixando…', downloadTemplate: 'Baixar modelo',
    removeFile: 'Remover arquivo de {name}', remove: 'Remover',
    requiredDescription: 'A descrição é obrigatória.', requiredNetwork: 'A versão da rede de suprimentos é obrigatória.', requiredProfile: 'O perfil de execução é obrigatório.',
    requiredPeriod: 'Selecione o período inicial do plano.', freightUnavailable: 'A importação de plano de frete não está disponível nesta edição.',
    freightNeedsDistribution: 'Selecione um arquivo de plano de distribuição para importar o frete.', invalidFile: 'Selecione um arquivo XLSX não vazio para {name}.',
    requiredFile: 'Selecione pelo menos um arquivo XLSX para importar.', missingResult: 'O servidor não retornou o ID do plano de suprimentos importado.',
    result: 'ID do plano importado: {id}', invalidWorkbook: 'O servidor não retornou uma planilha XLSX.',
  },
};

export type SupplyPlanImportBucket = 'Daily' | 'Weekly' | 'Monthly';

export const supplyPlanImportFileSlots = [
  { type: 'production', field: 'productionFile', label: 'Production Plan' },
  { type: 'distribution', field: 'distributionFile', label: 'Distribution Plan' },
  { type: 'freight', field: 'freightFile', label: 'Freight Plan' },
  { type: 'fulfilled-demand', field: 'fulfilledDemandFile', label: 'Fulfilled Demand' },
  { type: 'inventory', field: 'inventoryFile', label: 'Inventory Plan' },
] as const;

type SupplyPlanImportFileSlot = typeof supplyPlanImportFileSlots[number];
export type SupplyPlanImportFileType = SupplyPlanImportFileSlot['type'];
export type SupplyPlanImportFileField = SupplyPlanImportFileSlot['field'];

export interface SupplyPlanImportDraft {
  description: string;
  referencePeriod: string;
  timeBucket: SupplyPlanImportBucket;
  supplyNetworkVersionId: string;
  demandPlanId: string;
  executionProfileId: string;
  files: Partial<Record<SupplyPlanImportFileField, File>>;
}

export const supplyPlanImportPath = '/api/secured/planning/supply/import-from-files';
export const supplyPlanImportWorkbookType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

export function createSupplyPlanImportDraft(referencePeriod: string): SupplyPlanImportDraft {
  return {
    description: '',
    referencePeriod,
    timeBucket: 'Daily',
    supplyNetworkVersionId: '',
    demandPlanId: '',
    executionProfileId: '',
    files: {},
  };
}

export function buildSupplyPlanImportFormData(draft: SupplyPlanImportDraft, supportsFreight: boolean, locale = 'en', requireExecutionProfile = false): FormData {
  const messages = supplyPlanImportMessages[locale === 'pt-BR' ? 'pt-BR' : 'en'];
  const description = draft.description.trim();
  if (!description) throw new Error(messages.requiredDescription);
  if (!draft.supplyNetworkVersionId) throw new Error(messages.requiredNetwork);
  if (requireExecutionProfile && !draft.executionProfileId) throw new Error(messages.requiredProfile);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.referencePeriod)) {
    throw new Error(messages.requiredPeriod);
  }
  if (draft.files.freightFile) {
    if (!supportsFreight) throw new Error(messages.freightUnavailable);
    if (!draft.files.distributionFile) throw new Error(messages.freightNeedsDistribution);
  }

  const form = new FormData();
  form.set('description', description);
  form.set('referencePeriod', draft.referencePeriod);
  if (!requireExecutionProfile) form.set('timeBucket', draft.timeBucket);
  form.set('supplyNetworkVersionId', draft.supplyNetworkVersionId);
  if (draft.demandPlanId) form.set('demandPlanId', draft.demandPlanId);
  if (draft.executionProfileId) form.set('executionProfileId', draft.executionProfileId);

  let selectedFileCount = 0;
  for (const { field, type } of supplyPlanImportFileSlots) {
    const file = draft.files[field];
    if (!file) continue;
    if (!file.size || !/\.xlsx$/i.test(file.name)) {
      throw new Error(messages.invalidFile.replace('{name}', messages.files[type]));
    }
    form.set(field, file, file.name);
    selectedFileCount++;
  }
  if (!selectedFileCount) throw new Error(messages.requiredFile);

  return form;
}

export function formatSupplyPlanImportResult(result: { supplyPlanId: number }, locale = 'en'): string {
  const messages = supplyPlanImportMessages[locale === 'pt-BR' ? 'pt-BR' : 'en'];
  if (!Number.isSafeInteger(result?.supplyPlanId) || result.supplyPlanId <= 0) {
    throw new Error(messages.missingResult);
  }
  return messages.result.replace('{id}', String(result.supplyPlanId));
}

export async function saveSupplyPlanImportWorkbook(response: Response, type: SupplyPlanImportFileType, locale = 'en'): Promise<void> {
  const messages = supplyPlanImportMessages[locale === 'pt-BR' ? 'pt-BR' : 'en'];
  const workbook = await response.blob();
  if (!workbook.size || ![supplyPlanImportWorkbookType, 'application/octet-stream'].includes(workbook.type)) {
    throw new Error(messages.invalidWorkbook);
  }

  const url = URL.createObjectURL(workbook);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `supply-plan-${type}-upload-template.xlsx`;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}
