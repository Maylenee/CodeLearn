// Kirim email lewat HTTP API (runtime edge tidak mendukung SMTP).
// Provider dipilih dari env yang tersedia (urutan prioritas):
//   GAS_MAIL_URL    -> Google Apps Script web app, kirim dari Gmail sendiri (100 email/hari, gratis, tanpa domain)
//   BREVO_API_KEY   -> Brevo (gratis 300 email/hari, cukup verifikasi 1 alamat pengirim)
//   RESEND_API_KEY  -> Resend (butuh domain terverifikasi untuk kirim ke alamat mana saja)
// EMAIL_FROM = alamat pengirim, mis. "CodeLearn <no-reply@domainmu.com>" atau cukup "no-reply@domainmu.com".

// Terima "Nama <a@b.com>", "Nama a@b.com", atau "a@b.com".
const parseFrom = (from) => {
  const str = String(from || '').trim();
  const m = /([^\s<>"]+@[^\s<>"]+)/.exec(str);
  const email = m ? m[1] : str;
  const name = (m ? str.replace(m[0], '') : '').replace(/[<>"]/g, '').trim() || 'CodeLearn';
  return { name, email };
};

export function hasMailer(env) {
  if (env.GAS_MAIL_URL && env.GAS_MAIL_SECRET) return true;
  return Boolean(env.EMAIL_FROM && (env.BREVO_API_KEY || env.RESEND_API_KEY));
}

export async function sendMail(env, { to, subject, html, text }) {
  if (!hasMailer(env)) {
    throw Object.assign(new Error('Layanan email belum dikonfigurasi (GAS_MAIL_URL + GAS_MAIL_SECRET, atau EMAIL_FROM + BREVO_API_KEY / RESEND_API_KEY).'), { status: 500 });
  }

  if (env.GAS_MAIL_URL && env.GAS_MAIL_SECRET) {
    // Apps Script membalas 302 ke googleusercontent; fetch mengikutinya otomatis.
    const res = await fetch(env.GAS_MAIL_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ secret: env.GAS_MAIL_SECRET, to, subject, html, text }),
    });
    const out = (await res.text().catch(() => '')).trim();
    if (!res.ok || out !== 'ok') throw new Error(`Apps Script mail gagal (${res.status}): ${out.slice(0, 200)}`);
    return;
  }

  let res;
  if (env.BREVO_API_KEY) {
    res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': env.BREVO_API_KEY, 'Content-Type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        sender: parseFrom(env.EMAIL_FROM),
        to: [{ email: to }],
        subject,
        htmlContent: html,
        textContent: text,
      }),
    });
  } else {
    res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: (({ name, email }) => `${name} <${email}>`)(parseFrom(env.EMAIL_FROM)), to: [to], subject, html, text }),
    });
  }

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Email provider ${res.status}: ${body.slice(0, 300)}`);
  }
}

// Template email OTP — selaras tema CodeLearn (kertas gading, hijau hutan).
export function otpEmail({ name, otp, minutes }) {
  const who = name ? `Halo ${name},` : 'Halo,';
  const digits = String(otp)
    .split('')
    .map(
      (d) =>
        `<span style="display:inline-block;width:42px;height:52px;line-height:52px;margin:0 3px;border:1px solid #cfc7b6;border-radius:8px;background:#ffffff;font:700 26px 'Courier New',monospace;color:#0e6e4b;text-align:center;">${d}</span>`
    )
    .join('');

  const html = `<!doctype html>
<html lang="id"><body style="margin:0;padding:0;background:#f8f6f1;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f8f6f1;padding:32px 12px;">
  <tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:460px;background:#ffffff;border:1px solid #e2dccf;border-radius:12px;font-family:'Plus Jakarta Sans',Segoe UI,Arial,sans-serif;color:#1a1d1a;">
      <tr><td style="padding:28px 28px 0;font-size:20px;font-weight:800;letter-spacing:-0.02em;">Code<span style="color:#14855c;">Learn</span></td></tr>
      <tr><td style="padding:18px 28px 0;font-size:15px;line-height:1.6;color:#433f38;">
        ${who}<br>Kami menerima permintaan reset password untuk akunmu. Masukkan kode berikut untuk melanjutkan:
      </td></tr>
      <tr><td align="center" style="padding:22px 28px 6px;">${digits}</td></tr>
      <tr><td align="center" style="padding:6px 28px 0;font-size:13px;color:#7d766a;">Berlaku selama ${minutes} menit.</td></tr>
      <tr><td style="padding:22px 28px 0;font-size:13px;line-height:1.6;color:#5d574d;">
        Jangan bagikan kode ini ke siapa pun, termasuk tim CodeLearn. Jika kamu tidak merasa meminta reset password, abaikan email ini — password kamu tetap aman.
      </td></tr>
      <tr><td style="padding:24px 28px 28px;"><div style="height:1px;background:#e2dccf;"></div>
        <p style="margin:14px 0 0;font-size:11px;color:#a59d8c;">CodeLearn · Platform belajar coding interaktif</p>
      </td></tr>
    </table>
  </td></tr>
</table>
</body></html>`;

  const text = `${who}\n\nKode reset password CodeLearn kamu: ${otp}\nBerlaku ${minutes} menit. Jangan bagikan kode ini ke siapa pun.\nJika kamu tidak meminta reset password, abaikan email ini.`;
  return { subject: `${otp} adalah kode reset password CodeLearn`, html, text };
}
