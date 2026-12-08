import { randomUUID } from 'node:crypto';
import { parseTransactionLine } from '@finbook/parser';
import { DomainError } from './errors.js';

export class LedgerService {
  constructor(repo, events, clock = { now: () => new Date() }) {
    this.repo = repo;
    this.events = events;
    this.clock = clock;
  }

  async ensureWallet(name, currency = 'UAH') {
    const existing = await this.repo.getWallet(name);
    if (existing) return existing;

    const wallet = {
      name,
      currency: currency.toUpperCase(),
      createdAt: this.clock.now(),
    };
    await this.repo.createWallet(wallet);
    await this.events.emit('wallet.created', { wallet });
    return wallet;
  }

  async createWallet(name, currency = 'UAH') {
    if (!/^[a-zA-Z0-9_-]{1,32}$/.test(name)) {
      throw new DomainError('Некоректна назва гаманця', 'VALIDATION');
    }
    const existing = await this.repo.getWallet(name);
    if (existing) {
      throw new DomainError(`Гаманець '${name}' вже існує`, 'CONFLICT');
    }
    return this.ensureWallet(name, currency);
  }

  async listWallets() {
    return this.repo.listWallets();
  }

  async recordLine(walletName, line) {
    const wallet = await this.repo.getWallet(walletName);
    if (!wallet) {
      throw new DomainError(`Гаманець '${walletName}' не знайдено`, 'NOT_FOUND');
    }

    const parsed = parseTransactionLine(line);
    const tx = {
      id: randomUUID().slice(0, 8),
      walletName,
      kind: parsed.kind,
      amount: parsed.amount,
      category: parsed.category,
      note: parsed.note,
      createdAt: this.clock.now(),
    };

    await this.repo.addTransaction(tx);
    const balance = await this.getBalance(walletName);

    await this.events.emit('transaction.recorded', { transaction: tx, newBalance: balance });

    if (tx.kind === 'expense') {
      await this.checkBudget(walletName, tx.category);
    }

    return { tx, balance };
  }

  async setCategoryLimit(walletName, category, limit) {
    if (Number.isNaN(limit) || limit <= 0) {
      throw new DomainError('Ліміт має бути додатнім числом', 'VALIDATION');
    }
    await this.repo.setBudget({ walletName, category: category.toLowerCase(), limit });
  }

  async getBalance(walletName) {
    const txs = await this.repo.listTransactions(walletName);
    return txs.reduce((acc, tx) => (tx.kind === 'income' ? acc + tx.amount : acc - tx.amount), 0);
  }

  async getStats(walletName) {
    const txs = await this.repo.listTransactions(walletName);
    const budgets = await this.repo.listBudgets(walletName);

    const spentByCat = new Map();
    let balance = 0;

    for (const tx of txs) {
      if (tx.kind === 'income') {
        balance += tx.amount;
      } else {
        balance -= tx.amount;
        spentByCat.set(tx.category, (spentByCat.get(tx.category) ?? 0) + tx.amount);
      }
    }

    const allCategories = new Set([...spentByCat.keys(), ...budgets.map((b) => b.category)]);
    const categories = Array.from(allCategories).map((cat) => {
      const spent = spentByCat.get(cat) ?? 0;
      const limit = budgets.find((b) => b.category === cat)?.limit ?? null;
      return {
        category: cat,
        spent,
        limit,
        remaining: limit !== null ? limit - spent : null,
      };
    });

    return { balance, categories };
  }

  async getHistory(walletName, limit = 10) {
    return this.repo.listTransactions(walletName, limit);
  }

  async checkBudget(walletName, category) {
    const budgets = await this.repo.listBudgets(walletName);
    const budget = budgets.find((b) => b.category === category);
    if (!budget) return;

    const txs = await this.repo.listTransactions(walletName);
    const spent = txs
      .filter((t) => t.kind === 'expense' && t.category === category)
      .reduce((sum, t) => sum + t.amount, 0);

    if (spent > budget.limit) {
      await this.events.emit('budget.exceeded', {
        walletName,
        category,
        spent,
        limit: budget.limit,
      });
    }
  }
}