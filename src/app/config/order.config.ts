/**
 * Order configuration.
 *
 * Automatic Google Sheets logging is intentionally disabled in the browser.
 * A webhook URL exposed in a public frontend can be abused by anyone and must
 * not be treated as an authenticated order submission endpoint.
 *
 * Enable order logging only after moving webhook submission to a trusted
 * backend that authenticates requests, validates prices/items server-side,
 * and applies rate limits.
 */
export const ORDER_CONFIG = {
  whatsappNumber: '918097315540',
  currencySymbol: '\u20B9',
  currencyCode: 'INR',
  googleSheetsWebhookUrl: '',
  merchantUpiId: '',
  merchantDisplayName: 'COIO',
  paymentInstructions: 'Pay the exact amount using UPI, then submit your UTR. Your payment will be verified manually.'
};
