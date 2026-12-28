import { expect, test } from 'vitest';

import { CHROME_CATALOG } from '../chromeCatalog.ts';
import type { Language } from '../languages.ts';
import { LANGUAGES } from '../languages.ts';

/** What the System and Accounts pages of a site say, in each language. */
const WORDS: Record<
  Language,
  { system: string; systemNote: string; accounts: string; accountsNote: string }
> = {
  en: {
    system: 'System',
    systemNote:
      'The health of the server, its logs, its requests and who may send them.',
    accounts: 'Accounts',
    accountsNote: 'The accounts that sign in here.',
  },
  fr: {
    system: 'Système',
    systemNote:
      'L’état du serveur, ses journaux, ses requêtes et qui peut en envoyer.',
    accounts: 'Comptes',
    accountsNote: 'Les comptes qui se connectent ici.',
  },
  de: {
    system: 'System',
    systemNote:
      'Der Zustand des Servers, seine Protokolle, seine Anfragen und wer sie senden darf.',
    accounts: 'Konten',
    accountsNote: 'Die Konten, die sich hier anmelden.',
  },
  es: {
    system: 'Sistema',
    systemNote:
      'El estado del servidor, sus registros, sus peticiones y quién puede enviarlas.',
    accounts: 'Cuentas',
    accountsNote: 'Las cuentas que inician sesión aquí.',
  },
  it: {
    system: 'Sistema',
    systemNote:
      'Lo stato del server, i suoi registri, le sue richieste e chi può inviarle.',
    accounts: 'Account',
    accountsNote: 'Gli account che accedono qui.',
  },
};

test('the System and Accounts pages of every site are worded in every language of the family', async () => {
  const read: Record<string, typeof WORDS.en> = {};
  for (const language of LANGUAGES) {
    // eslint-disable-next-line no-await-in-loop -- one chunk per language, read in turn
    await CHROME_CATALOG.load(language);
    read[language] = {
      system: CHROME_CATALOG.translate('operator.system', language),
      systemNote: CHROME_CATALOG.translate('operator.systemNote', language),
      accounts: CHROME_CATALOG.translate('account.accounts', language),
      accountsNote: CHROME_CATALOG.translate('operator.accountsNote', language),
    };
  }

  expect(read).toStrictEqual(WORDS);
});
