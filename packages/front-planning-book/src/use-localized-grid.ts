import { computed, nextTick, ref, shallowRef, watch, type Ref } from 'vue';
import { AG_GRID_LOCALE_BR, AG_GRID_LOCALE_EN } from '@ag-grid-community/locale';
import type { GridApi, GridState } from 'ag-grid-community';

/** O AG Grid lê o idioma apenas na criação; preserva seu estado ao recriá-lo. */
export function useLocalizedGrid<T>(gridApi: Ref<GridApi<T> | null>, locale: Ref<string>) {
  const gridLocale = ref(locale.value);
  const initialState = shallowRef<GridState>();
  const restoringState = ref(false);
  const localeText = computed(() => gridLocale.value === 'pt-BR' ? AG_GRID_LOCALE_BR : AG_GRID_LOCALE_EN);

  function applyLocale() {
    if (gridLocale.value === locale.value) return;
    const api = gridApi.value;
    if (api && !api.isDestroyed()) {
      // Espera o editor concluir para não descartar a alteração do usuário.
      if (api.getEditingCells().length) return;
      initialState.value = api.getState();
      restoringState.value = true;
      gridApi.value = null;
    }
    gridLocale.value = locale.value;
  }

  // A perda de foco do editor pode concluir a gravação após o clique que mudou
  // o idioma. Aguarda essa etapa antes de recriar a grade.
  watch(locale, () => { setTimeout(applyLocale, 0); });
  function editingStopped() { void nextTick(applyLocale); }
  function restored() { restoringState.value = false; }
  return { gridLocale, localeText, initialState, restoringState, editingStopped, restored };
}
