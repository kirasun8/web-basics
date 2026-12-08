import { ParseError } from './errors.js';

export function parseTransactionLine(input) {
  const trimmed = input.trim();
  if (!trimmed) {
    throw new ParseError('Порожній рядок', { start: 0, end: input.length });
  }

  const regex = /^([+-])(\d+(?:\.\d{1,2})?)\s+([^\s"]+)(?:\s+"([^"]*)")?$/;
  const match = trimmed.match(regex);

  if (!match) {
    throw new ParseError(
      'Невірний формат. Очікується: +|-<сума> <категорія> ["нотатка"]',
      { start: 0, end: trimmed.length },
    );
  }

  const [, sign, amountStr, category, note] = match;
  const amount = Number(amountStr);

  if (amount <= 0) {
    throw new ParseError('Сума має бути більшою за нуль', { start: 1, end: 1 + amountStr.length });
  }

  return {
    kind: sign === '+' ? 'income' : 'expense',
    amount,
    category: category.toLowerCase(),
    note: note || undefined,
  };
}