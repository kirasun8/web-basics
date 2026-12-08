export class ParseError extends Error {
  constructor(message, span) {
    super(message);
    this.name = 'ParseError';
    this.span = span;
  }
}