const MAX_BODY_BYTES = 64 * 1024;

function jsonResponse(statusCode, payload) {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload)
  };
}

exports.handler = async event => {
  if (event.httpMethod !== 'POST') {
    return jsonResponse(405, { ok: false, error: 'Method not allowed.' });
  }

  const webhookUrl = process.env.GOOGLE_SHEETS_WEBHOOK_URL;
  if (!webhookUrl) {
    return jsonResponse(503, { ok: false, error: 'Google Sheets logging is not configured.' });
  }

  const body = event.body || '';
  if (Buffer.byteLength(body, 'utf8') > MAX_BODY_BYTES) {
    return jsonResponse(413, { ok: false, error: 'Order request is too large.' });
  }

  let order;
  try {
    order = JSON.parse(body);
  } catch {
    return jsonResponse(400, { ok: false, error: 'Invalid order payload.' });
  }

  if (
    !order ||
    typeof order !== 'object' ||
    typeof order.orderId !== 'string' ||
    typeof order.customerName !== 'string' ||
    !Array.isArray(order.items) ||
    !Number.isFinite(order.totalAmount)
  ) {
    return jsonResponse(400, { ok: false, error: 'Order payload is missing required fields.' });
  }

  try {
    const upstream = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(order)
    });
    const responseText = await upstream.text();
    let payload;

    try {
      payload = JSON.parse(responseText);
    } catch {
      return jsonResponse(502, {
        ok: false,
        error: `Google Sheets webhook returned HTTP ${upstream.status} with an unexpected response.`
      });
    }

    if (!upstream.ok) {
      return jsonResponse(502, {
        ok: false,
        error: payload?.error || `Google Sheets webhook returned HTTP ${upstream.status}.`
      });
    }

    if (!payload?.ok) {
      return jsonResponse(502, {
        ok: false,
        error: payload?.error || 'Google Sheets webhook returned an unexpected response.'
      });
    }

    return jsonResponse(200, payload);
  } catch {
    return jsonResponse(502, {
      ok: false,
      error: 'Unable to reach the Google Sheets webhook.'
    });
  }
};
