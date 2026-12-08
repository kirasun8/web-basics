export class InMemoryLedgerRepository {
  constructor() {
    this.wallets = new Map();
    this.transactions = [];
    this.budgets = [];
  }

  async createWallet(wallet) {
    this.wallets.set(wallet.name, wallet);
  }

  async getWallet(name) {
    return this.wallets.get(name) ?? null;
  }

  async listWallets() {
    return Array.from(this.wallets.values());
  }

  async addTransaction(tx) {
    this.transactions.unshift(tx);
  }

  async listTransactions(walletName, limit) {
    const list = this.transactions.filter((t) => t.walletName === walletName);
    return limit ? list.slice(0, limit) : list;
  }

  async setBudget(budget) {
    const idx = this.budgets.findIndex(
      (b) => b.walletName === budget.walletName && b.category === budget.category,
    );
    if (idx >= 0) {
      this.budgets[idx] = budget;
    } else {
      this.budgets.push(budget);
    }
  }

  async listBudgets(walletName) {
    return this.budgets.filter((b) => b.walletName === walletName);
  }
}