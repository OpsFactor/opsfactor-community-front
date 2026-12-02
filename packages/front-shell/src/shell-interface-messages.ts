/** Shared interface labels used by the upload control and shell. */
export const shellInterfaceMessages = {
  en: {
    home: 'Workspace Home', quickActions: 'Quick actions', overview: 'Overview',
    data: 'Data', openingApi: 'Opening API Documentation',
    apiHelp: 'Opening the integration API documentation.', openSwagger: 'Open Swagger UI',
    dropFiles: 'Drop CSV or XLSX files here or <span class="filepond--label-action">browse</span>',
    invalidType: 'File type is not allowed', expectedTypes: 'Choose a supported file type',
    loading: 'Loading', loadError: 'Error during load', processing: 'Uploading',
    processed: 'Upload complete', processError: 'Error during upload',
    remove: 'Remove', retry: 'Retry', cancel: 'Cancel', undo: 'Undo',
  },
  'pt-BR': {
    home: 'Página inicial', quickActions: 'Ações rápidas', overview: 'Visão geral',
    data: 'Dados', openingApi: 'Abrindo documentação da API',
    apiHelp: 'Abrindo a documentação da API de integração.', openSwagger: 'Abrir Swagger UI',
    dropFiles: 'Arraste arquivos CSV ou XLSX aqui ou <span class="filepond--label-action">selecione</span>',
    invalidType: 'Tipo de arquivo não permitido', expectedTypes: 'Escolha um tipo de arquivo aceito',
    loading: 'Carregando', loadError: 'Erro ao carregar', processing: 'Enviando',
    processed: 'Envio concluído', processError: 'Erro no envio',
    remove: 'Remover', retry: 'Tentar novamente', cancel: 'Cancelar', undo: 'Desfazer',
  },
} as const;
