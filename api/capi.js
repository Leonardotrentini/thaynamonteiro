// Meta Conversions API — PageView server-side (deduplicado com o Pixel via event_id)
const PIXEL_ID = '1224020093618539';

function getCookie(header, name) {
  const m = (header || '').match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)'));
  return m ? decodeURIComponent(m[1]) : undefined;
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();
  const token = process.env.META_CAPI_TOKEN;
  if (!token) return res.status(500).json({ error: 'META_CAPI_TOKEN nao configurado' });

  let body = req.body || {};
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }

  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || undefined;
  const ua = req.headers['user-agent'];
  const cookies = req.headers.cookie;
  let fbc = getCookie(cookies, '_fbc');
  if (!fbc && body.fbclid) fbc = 'fb.1.' + Date.now() + '.' + body.fbclid;

  const payload = {
    data: [{
      event_name: 'PageView',
      event_time: Math.floor(Date.now() / 1000),
      event_id: body.event_id,
      action_source: 'website',
      event_source_url: body.url,
      user_data: {
        client_ip_address: ip,
        client_user_agent: ua,
        fbp: getCookie(cookies, '_fbp'),
        fbc: fbc
      }
    }]
  };

  try {
    const r = await fetch('https://graph.facebook.com/v21.0/' + PIXEL_ID + '/events?access_token=' + encodeURIComponent(token), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const j = await r.json();
    return res.status(r.ok ? 200 : 502).json(j);
  } catch (e) {
    return res.status(502).json({ error: String(e) });
  }
};
