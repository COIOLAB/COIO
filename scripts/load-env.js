const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const envPath = path.join(root, '.env');
const configPath = path.join(root, 'src/app/config/order.config.ts');
const values = {};

if (fs.existsSync(envPath)) {
  for (const rawLine of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const separator = line.indexOf('=');
    if (separator < 1) continue;
    const key = line.slice(0, separator).trim();
    const value = line.slice(separator + 1).trim().replace(/^(?:"([\s\S]*)"|'([\s\S]*)')$/, '$1$2');
    values[key] = value;
  }
}

const webhookUrl = (process.env.GOOGLE_SHEETS_WEBHOOK_URL || values.GOOGLE_SHEETS_WEBHOOK_URL || '')
  .trim()
  .replace(/^(?:"([\s\S]*)"|'([\s\S]*)')$/, '$1$2');
if (webhookUrl && !/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/.test(webhookUrl)) {
  throw new Error('GOOGLE_SHEETS_WEBHOOK_URL must be a Google Apps Script /exec URL.');
}
if (!webhookUrl) {
  console.warn('[load-env] GOOGLE_SHEETS_WEBHOOK_URL is not set; Google Sheets logging will be disabled.');
}

const config = `/** Generated from .env by scripts/load-env.js. */\nexport const ORDER_CONFIG = {\n  whatsappNumber: '918097315540',\n  currencySymbol: '₹',\n  currencyCode: 'INR',\n  googleSheetsWebhookUrl: ${JSON.stringify(webhookUrl)}\n};\n`;
fs.writeFileSync(configPath, config);
