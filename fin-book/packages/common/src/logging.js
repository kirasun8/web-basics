export class ConsoleLogger {
  debug(msg, meta = '') {
    console.error(`[DEBUG] ${msg}`, meta);
  }
  info(msg, meta = '') {
    console.error(`[INFO] ${msg}`, meta);
  }
  warn(msg, meta = '') {
    console.error(`[WARN] ${msg}`, meta);
  }
  error(msg, meta = '') {
    console.error(`[ERROR] ${msg}`, meta);
  }
}