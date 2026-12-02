/**
 * Perspective 4 renders these native option labels from internal enum values.
 * Only presentation text is changed: value attributes and user column names
 * remain untouched, so Perspective continues to receive its canonical values.
 */
const aggregateLabels: Record<string, string> = {
  sum: 'Soma',
  'abs sum': 'Soma absoluta',
  any: 'Qualquer',
  avg: 'Média',
  count: 'Contagem',
  'distinct count': 'Contagem distinta',
  dominant: 'Mais frequente',
  first: 'Primeiro',
  high: 'Maior',
  low: 'Menor',
  max: 'Máximo',
  min: 'Mínimo',
  'high minus low': 'Maior menos menor',
  'last by index': 'Último por índice',
  'last minus first': 'Último menos primeiro',
  last: 'Último',
  mean: 'Média',
  median: 'Mediana',
  q1: 'Primeiro quartil',
  q3: 'Terceiro quartil',
  'pct sum parent': '% da soma do grupo superior',
  'pct sum total': '% da soma total',
  stddev: 'Desvio padrão',
  'sum abs': 'Soma absoluta',
  'sum not null': 'Soma de valores não nulos',
  unique: 'Único',
  var: 'Variância',
};

const rollupLabels: Record<string, string> = {
  Rollup: 'Hierárquico',
  Flat: 'Plano',
  Total: 'Total',
};

const filterOperatorLabels: Record<string, string> = {
  '==': 'Igual a',
  '!=': 'Diferente de',
  '>': 'Maior que',
  '>=': 'Maior ou igual a',
  '<': 'Menor que',
  '<=': 'Menor ou igual a',
  contains: 'Contém',
  'not contains': 'Não contém',
  'begins with': 'Começa com',
  'ends with': 'Termina com',
  in: 'Está em',
  'not in': 'Não está em',
  'is null': 'É nulo',
  'is not null': 'Não é nulo',
};

/** Keep localized labels in sync when Perspective replaces its settings controls. */
export function observePerspectiveSelectLabels(root: ShadowRoot, getLocale: () => string) {
  const refresh = () => {
    const portuguese = getLocale().toLowerCase().startsWith('pt');
    const updateOptions = (selector: string, labels: Record<string, string>) => {
      root.querySelectorAll<HTMLSelectElement>(selector).forEach((select) => {
        select.querySelectorAll<HTMLOptionElement>('option').forEach((option) => {
          // Preserve the user-defined column name in weighted-mean options.
          if (option.parentElement?.tagName === 'OPTGROUP') {
            const prefix = 'weighted mean by ';
            if (option.value.startsWith(prefix)) {
              const column = option.value.slice(prefix.length);
              const label = `${portuguese ? 'por' : 'by'} ${column}`;
              if (option.textContent !== label) option.textContent = label;
            }
            return;
          }
          const original = option.value;
          const label = portuguese ? labels[original] ?? original : original;
          if (option.textContent !== label) option.textContent = label;
        });
      });
    };
    updateOptions('#group_rollup_mode_selector', rollupLabels);
    updateOptions('.aggregate-selector select', aggregateLabels);
    updateOptions('select.filterop-selector', filterOperatorLabels);
    root.querySelectorAll<HTMLOptGroupElement>('.aggregate-selector optgroup').forEach((group) => {
      if (group.label === 'weighted mean' || group.label === 'Média ponderada') {
        group.label = portuguese ? 'Média ponderada' : 'weighted mean';
      }
    });
  };

  const observer = new MutationObserver((changes) => {
    // Ignore datagrid redraws; only controls in the settings panel need localization.
    if (changes.some((change) => {
      const node = change.target;
      const element = node instanceof Element ? node : node.parentElement;
      return Boolean(element?.closest('#top_panel')) || node === root
        || Array.from(change.addedNodes).some((added) =>
          added instanceof Element && (added.id === 'top_panel' || Boolean(added.querySelector('#top_panel'))));
    })) refresh();
  });
  observer.observe(root, { childList: true, subtree: true });
  refresh();
  return { refresh, disconnect: () => observer.disconnect() };
}
