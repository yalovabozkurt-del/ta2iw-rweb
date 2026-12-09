// TA2IW — yeni üye kaydı geldiğinde yöneticiye e-posta gönderir.
// Supabase Edge Function (Deno). Resend API kullanır.
//
// Kurulum:
//   1) https://resend.com adresinde ücretsiz hesap aç, API key al.
//   2) Supabase > Project Settings > Edge Functions > Secrets:
//        RESEND_API_KEY = re_...
//        ONAY_MAIL      = yalovabozkurt@gmail.com   (isteğe bağlı)
//   3) supabase functions deploy onay-bildirimi --no-verify-jwt
//   4) supabase secrets set ... (2. adım)
//
// Test:  curl -X POST https://<ref>.supabase.co/functions/v1/onay-bildirimi \
//          -H "Content-Type: application/json" \
//          -d '{"record":{"name":"Test","callsign":"TA2TEST","email":"a@b.c","city":"Yalova"}}'

const RESEND_URL = 'https://api.resend.com/emails';

interface Uye {
  name?: string;
  callsign?: string;
  email?: string | null;
  city?: string | null;
  created_at?: string;
}

function kacis(s: string): string {
  return String(s ?? '').replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string)
  );
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ ok: false, hata: 'POST bekleniyor' }), { status: 405 });
  }

  const apiKey = Deno.env.get('RESEND_API_KEY');
  const alici = Deno.env.get('ONAY_MAIL') ?? 'yalovabozkurt@gmail.com';
  const gonderen = Deno.env.get('GONDEREN') ?? 'TA2IW <onay@ta2iw.rweb.site>';

  if (!apiKey) {
    return new Response(JSON.stringify({ ok: false, hata: 'RESEND_API_KEY tanimli degil' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  let uye: Uye = {};
  try {
    const govde = await req.json();
    uye = (govde?.record ?? govde ?? {}) as Uye;
  } catch (_e) {
    return new Response(JSON.stringify({ ok: false, hata: 'gecersiz JSON' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const call = (uye.callsign ?? '-').toUpperCase();
  const ad = uye.name ?? '-';
  const eposta = uye.email ?? '-';
  const sehir = uye.city ?? '-';
  const tarih = (uye.created_at ?? new Date().toISOString()).slice(0, 10);

  const konu = `TA2IW üyelik onayı: ${call}`;
  const html = `
    <div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#141414">
      <h2 style="margin:0 0 4px;font-size:20px">Yeni üye kaydı</h2>
      <p style="margin:0 0 18px;color:#555;font-size:14px">TA2IW amatör telsiz rehberi — onay bekliyor</p>
      <table style="width:100%;border-collapse:collapse;font-size:15px">
        <tr><td style="padding:8px 0;color:#666">Ad Soyad</td><td style="padding:8px 0;font-weight:700">${kacis(ad)}</td></tr>
        <tr><td style="padding:8px 0;color:#666">Çağrı işareti</td><td style="padding:8px 0;font-weight:700;font-size:17px">${kacis(call)}</td></tr>
        <tr><td style="padding:8px 0;color:#666">E-posta</td><td style="padding:8px 0">${kacis(eposta)}</td></tr>
        <tr><td style="padding:8px 0;color:#666">Şehir</td><td style="padding:8px 0">${kacis(sehir)}</td></tr>
        <tr><td style="padding:8px 0;color:#666">Tarih</td><td style="padding:8px 0">${kacis(tarih)}</td></tr>
      </table>
      <p style="margin:24px 0 0">
        <a href="https://ta2iw.rweb.site/yonetim.html"
           style="display:inline-block;background:#e8332a;color:#fff;text-decoration:none;
                  padding:12px 22px;border-radius:8px;font-weight:700">
          Yönetim panelinde onayla
        </a>
      </p>
      <p style="margin:18px 0 0;font-size:12px;color:#888">
        Bu e-posta TA2IW kayıt formundan otomatik gönderildi.
      </p>
    </div>`;

  const metin =
    `Yeni kayıt onayı bekliyor\n\n` +
    `Ad Soyad : ${ad}\nÇağrı iş.: ${call}\nE-posta  : ${eposta}\n` +
    `Şehir    : ${sehir}\nTarih    : ${tarih}\n\n` +
    `Onaylamak için: https://ta2iw.rweb.site/yonetim.html\n`;

  const yanit = await fetch(RESEND_URL, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: gonderen,
      to: [alici],
      subject: konu,
      html,
      text: metin,
    }),
  });

  const sonuc = await yanit.text();
  return new Response(
    JSON.stringify({ ok: yanit.ok, durum: yanit.status, resend: sonuc }),
    { status: yanit.ok ? 200 : 502, headers: { 'Content-Type': 'application/json' } }
  );
});
