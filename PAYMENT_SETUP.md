# UPI checkout setup

The checkout writes orders and UTR submissions to the existing `Orders` tab in the spreadsheet bound to `google-apps-script/Code.gs`.

## Configure

1. Open the Apps Script project bound to the COIO Orders spreadsheet and replace its existing code with `google-apps-script/Code.gs`.
2. Deploy a new **Web app** version. Set **Execute as** to the spreadsheet owner and access to **Anyone** so checkout customers can submit orders and UTRs. Copy the deployed `/exec` URL.
3. Set `ORDER_CONFIG.googleSheetsWebhookUrl` in `src/app/config/order.config.ts` to that URL.
4. Set `ORDER_CONFIG.merchantUpiId` to the merchant UPI ID. Confirm `merchantDisplayName` matches the merchant name registered with the UPI app.
5. Save and deploy the Angular site.

The script appends missing payment columns to the existing header and preserves all existing columns and rows. It adds `Payment Method`, `Payment Status`, `UTR Number`, `Payment Submitted At`, `Payment Verified At`, `Order Status`, and `Payment Access Token`.

## Manual verification

Customers can submit one UTR for an order. The script changes its payment status from `PENDING` to `SUBMITTED` and keeps order status `AWAITING_PAYMENT`. It cannot set a payment to `PAID`.

After verifying the actual bank or UPI credit, update the sheet manually:

- `Payment Status`: `PAID`
- `Order Status`: `CONFIRMED`
- `Payment Verified At`: current timestamp

Set `Payment Status` to `REJECTED` if verification fails.

## Security and operational notes

The random payment access token is a per-order bearer credential. It prevents a customer who only knows another order ID from submitting a UTR against it, and the endpoint never accepts an amount or row number for payment updates. Keep the token column private in the spreadsheet.

An Apps Script web app open to anyone is still a public endpoint. The browser is not a trusted source of order prices, and Apps Script cannot prove that an order is genuine or prevent all spam. Validate customer order totals and UPI credits manually. For server-verified catalog prices, abuse throttling, or stronger order creation controls, put order creation behind an authenticated trusted service.
