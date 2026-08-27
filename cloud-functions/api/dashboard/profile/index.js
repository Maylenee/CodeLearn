// GET/PUT /api/dashboard/profile?userId=... -> baca & update profil user.
import { json, requireDb, displayName } from '../_shared.js';

export const onRequestOptions = () => new Response(null, { status: 204 });

function publicUser(u) {
  if (!u) return null;
  let items = [];
  let equipped = [];
  try {
    items = u.avatar_items ? JSON.parse(u.avatar_items) : [];
    equipped = u.avatar_equipped ? JSON.parse(u.avatar_equipped) : [];
  } catch {}
  return {
    id: u.id,
    firstName: u.first_name,
    lastName: u.last_name,
    fullName: u.full_name,
    email: u.email,
    avatarUrl: u.avatar_url,
    nickname: u.nickname,
    avatarStyle: u.avatar_style,
    avatarItems: Array.isArray(items) ? items : [],
    avatarEquipped: Array.isArray(equipped) ? equipped : [],
    showProfile: !!Number(u.show_profile || 0),
    showCerts: !!Number(u.show_certs || 0),
    showSpaces: !!Number(u.show_spaces || 0),
    displayName: displayName(u),
  };
}

export const onRequestGet = async ({ request, env }) => {
  const url = new URL(request.url);
  const userId = url.searchParams.get('userId');
  if (!userId) return json({ error: 'userId wajib.' }, 400);

  let db;
  try {
    db = requireDb(env);
  } catch (e) {
    return json({ error: e.message }, e.status || 500);
  }

  try {
    const { rows } = await db.execute(
      'SELECT id, first_name, last_name, full_name, email, avatar_url, nickname, avatar_style, avatar_items, avatar_equipped, show_profile, show_certs, show_spaces FROM users WHERE id = ?',
      [userId]
    );
    if (!rows.length) return json({ error: 'User tidak ditemukan.' }, 404);
    return json({ user: publicUser(rows[0]) });
  } catch (err) {
    console.error('[api/dashboard/profile]', err);
    return json({ error: 'Internal error' }, 500);
  } finally {
    await db.close();
  }
};

export const onRequestPut = async ({ request, env }) => {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Body tidak valid.' }, 400);
  }

  const userId = body.userId || new URL(request.url).searchParams.get('userId');
  if (!userId) return json({ error: 'userId wajib.' }, 400);

  const { firstName, lastName, nickname, avatarStyle, avatarUrl, topicsOfInterest, leagueName, avatarItems, avatarEquipped, showProfile, showCerts, showSpaces } = body;
  const hasField =
    firstName !== undefined ||
    lastName !== undefined ||
    nickname !== undefined ||
    avatarStyle !== undefined ||
    topicsOfInterest !== undefined ||
    leagueName !== undefined ||
    avatarItems !== undefined ||
    avatarEquipped !== undefined ||
    showProfile !== undefined ||
    showCerts !== undefined ||
    showSpaces !== undefined;
  if (!hasField) {
    return json({ error: 'Tidak ada field yang diupdate.' }, 400);
  }

  let db;
  try {
    db = requireDb(env);
  } catch (e) {
    return json({ error: e.message }, e.status || 500);
  }

  try {
    const sets = [];
    const params = [];

    if (firstName !== undefined) {
      sets.push('first_name = ?');
      params.push(firstName || null);
    }
    if (lastName !== undefined) {
      sets.push('last_name = ?');
      params.push(lastName || null);
    }
    if (avatarStyle !== undefined) {
      sets.push('avatar_style = ?');
      params.push(avatarStyle || null);
    }
    if (topicsOfInterest !== undefined) {
      const arr = Array.isArray(topicsOfInterest) ? topicsOfInterest : [];
      sets.push('topics_of_interest = ?');
      params.push(JSON.stringify(arr));
    }
    // nickname unik antar user — tambahkan suffix acak bila bentrok.
    if (nickname !== undefined) {
      let finalNick = String(nickname || '').trim().toLowerCase() || null;
      if (finalNick) {
        for (let i = 0; i < 10; i++) {
          const { rows: taken } = await db.execute(
            'SELECT 1 FROM users WHERE nickname = ? AND id <> ?',
            [finalNick, userId]
          );
          if (!taken.length) break;
          finalNick = `${nickname}${Math.floor(Math.random() * 9000 + 1000)}`;
        }
      }
      sets.push('nickname = ?');
      params.push(finalNick);
    }
    // league_name unik antar user (bila di-custom).
    if (leagueName !== undefined) {
      let finalLeague = String(leagueName || '').trim() || null;
      if (finalLeague) {
        for (let i = 0; i < 10; i++) {
          const { rows: taken } = await db.execute(
            'SELECT 1 FROM users WHERE league_name = ? AND id <> ?',
            [finalLeague, userId]
          );
          if (!taken.length) break;
          finalLeague = `${leagueName} ${Math.floor(Math.random() * 90 + 10)}`;
        }
      }
      sets.push('league_name = ?');
      params.push(finalLeague);
    }
    // Avatar: daftar kosmetik yang diklaim & yang dipakai (JSON array).
    if (avatarItems !== undefined) {
      const arr = Array.isArray(avatarItems) ? avatarItems : [];
      sets.push('avatar_items = ?');
      params.push(JSON.stringify(arr));
    }
    if (avatarEquipped !== undefined) {
      const arr = Array.isArray(avatarEquipped) ? avatarEquipped : [];
      sets.push('avatar_equipped = ?');
      params.push(JSON.stringify(arr));
    }
    if (showProfile !== undefined) {
      sets.push('show_profile = ?');
      params.push(showProfile ? 1 : 0);
    }
    if (showCerts !== undefined) {
      sets.push('show_certs = ?');
      params.push(showCerts ? 1 : 0);
    }
    if (showSpaces !== undefined) {
      sets.push('show_spaces = ?');
      params.push(showSpaces ? 1 : 0);
    }
    if (avatarUrl !== undefined) {
      sets.push('avatar_url = ?');
      params.push(avatarUrl || null);
    }

    params.push(userId);
    await db.execute(
      `UPDATE users SET ${sets.join(', ')} WHERE id = ?`,
      params
    );
    const { rows } = await db.execute(
      'SELECT id, first_name, last_name, full_name, email, avatar_url, nickname, avatar_style, league_name, avatar_items, avatar_equipped FROM users WHERE id = ?',
      [userId]
    );
    return json({ user: publicUser(rows[0]) });
  } catch (err) {
    console.error('[api/dashboard/profile]', err);
    return json({ error: 'Internal error' }, 500);
  } finally {
    await db.close();
  }
};
