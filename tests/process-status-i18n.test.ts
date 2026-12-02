import assert from 'node:assert/strict';
import test from 'node:test';
import { createI18n } from 'vue-i18n';
import { processStatusMessages } from '../packages/front-core/src/i18n/process-status.ts';

test('process status labels follow the selected locale while state keys stay stable', () => {
  const i18n = createI18n({
    legacy: false,
    locale: 'pt-BR',
    messages: { en: { processStatus: processStatusMessages.en }, 'pt-BR': { processStatus: processStatusMessages['pt-BR'] } },
  });
  const state = 'LastFailed';
  assert.equal(i18n.global.t(`processStatus.states.${state}`), 'Última execução falhou');
  assert.equal(i18n.global.t('processStatus.executionCount', 2), '2 execuções');
  i18n.global.locale.value = 'en';
  assert.equal(i18n.global.t(`processStatus.states.${state}`), 'Last Failed');
  assert.equal(i18n.global.t('processStatus.executionCount', 1), '1 execution');
});
