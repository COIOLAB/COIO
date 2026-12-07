/**
 * Order & Excel (Google Sheets) configuration.
 *
 * To automatically log every placed order into your Google Sheet / Excel workbook:
 * 1. Open Google Sheets and create a spreadsheet.
 * 2. Go to Extensions -> Apps Script and paste the code from `google-apps-script/Code.gs`.
 * 3. Deploy -> New deployment -> Web app (Execute as: Me, Who has access: Anyone).
 * 4. Copy the Web App URL and paste it into `googleSheetsWebhookUrl` below.
 */
export const ORDER_CONFIG = {
  whatsappNumber: '918097315540',
  currencySymbol: '₹',
  currencyCode: 'INR',
  googleSheetsWebhookUrl: 'https://script.google.com/macros/s/AKfycbyfM1752nWbD3puuanydzmbUkatbTIm6iuJouNgd0EO0Tvjl9is9Ip3GKylCul6SWG0wA/exec'
};
