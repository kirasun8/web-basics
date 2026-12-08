import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { ConsoleLogger, InMemoryEventBus } from '@finbook/common';
import { LedgerService } from '@finbook/ledger';
import { InMemoryLedgerRepository } from '@finbook/storage-memory';

const logger = new ConsoleLogger();
const events = new InMemoryEventBus();
const repo = new InMemoryLedgerRepository();
const ledger = new LedgerService(repo, events);

events.on('budget.exceeded', ({ category, spent, limit }) => {
  logger.warn(`УВАГА! Перевищено ліміт у категорії '${category}': витрачено ${spent}, ліміт ${limit}`);
});

let currentWallet = await ledger.ensureWallet(process.env.FINBOOK_WALLET || 'main', 'UAH');

const rl = readline.createInterface({ input, output });
console.log('FinBook CLI запущено. Введіть :help для списку команд або :q для виходу.');

while (true) {
  const line = await rl.question(`${currentWallet.name} (${currentWallet.currency})> `);
  const trimmed = line.trim();
  if (!trimmed) continue;

  try {
    if (trimmed.startsWith(':')) {
      const [cmd, ...args] = trimmed.slice(1).split(/\s+/);

      if (cmd === 'q' || cmd === 'quit') break;

      if (cmd === 'help') {
        console.log(`Команди:
  +|-<сума> <категорія> ["нотатка"]  - додати дохід або витрату (напр. -150 їжа "обід")
  :new <назва> [валюта]             - створити гаманець і перейти в нього
  :use <назва>                      - перемкнутися на гаманець
  :wallets                          - список гаманців
  :limit <категорія> <сума>         - встановити місячний ліміт
  :stats                            - звіт по витратах і лімітах
  :history [n]                      - останні транзакції
  :q                                - вихід`);
        continue;
      }

      if (cmd === 'new') {
        const [name, currency = 'UAH'] = args;
        if (!name) throw new Error('Вкажіть назву гаманця: :new <назва> [валюта]');
        currentWallet = await ledger.createWallet(name, currency);
        console.log(`Створено та обрано гаманець '${currentWallet.name}' (${currentWallet.currency})`);
        continue;
      }

      if (cmd === 'use') {
        const [name] = args;
        const wallets = await ledger.listWallets();
        const found = wallets.find((w) => w.name === name);
        if (!found) throw new Error(`Гаманець '${name}' не знайдено`);
        currentWallet = found;
        console.log(`Перемкнуто на '${currentWallet.name}'`);
        continue;
      }

      if (cmd === 'wallets') {
        const wallets = await ledger.listWallets();
        for (const w of wallets) {
          const mark = w.name === currentWallet.name ? '*' : ' ';
          const bal = await ledger.getBalance(w.name);
          console.log(`${mark} ${w.name} (${w.currency}): ${bal}`);
        }
        continue;
      }

      if (cmd === 'limit') {
        const [cat, amountStr] = args;
        if (!cat || !amountStr) throw new Error('Формат: :limit <категорія> <сума>');
        await ledger.setCategoryLimit(currentWallet.name, cat, Number(amountStr));
        console.log(`Ліміт для [${cat}] встановлено: ${amountStr} ${currentWallet.currency}`);
        continue;
      }

      if (cmd === 'stats') {
        const stats = await ledger.getStats(currentWallet.name);
        console.log(`Загальний баланс: ${stats.balance} ${currentWallet.currency}`);
        if (stats.categories.length === 0) {
          console.log('Витрат та лімітів ще немає.');
        } else {
          console.table(stats.categories);
        }
        continue;
      }

      if (cmd === 'history') {
        const limit = args[0] ? Number(args[0]) : 10;
        const history = await ledger.getHistory(currentWallet.name, limit);
        if (history.length === 0) {
          console.log('Історія порожня.');
        } else {
          console.table(
            history.map((h) => ({
              id: h.id,
              type: h.kind === 'income' ? '+' : '-',
              amount: h.amount,
              category: h.category,
              note: h.note ?? '',
            })),
          );
        }
        continue;
      }

      console.log(`Невідома команда :${cmd}. Введіть :help`);
    } else {
      const { tx, balance } = await ledger.recordLine(currentWallet.name, trimmed);
      const sign = tx.kind === 'income' ? '+' : '-';
      console.log(
        `Записано [${tx.id}]: ${sign}${tx.amount} ${currentWallet.currency} [${tx.category}] | Баланс: ${balance}`,
      );
    }
  } catch (err) {
    console.error(`Помилка (${err.name}): ${err.message}`);
  }
}

rl.close();