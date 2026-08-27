// GET /api/dashboard/league?userId=... -> leaderboard Weekly League (XP minggu ini)
// + nama league unik per user + Hall of Fame dari data progres REAL (tanpa dummy).
import { json, requireDb, currentWeekRange, displayName } from '../_shared.js';

// XP per baris progres (sama dengan XP_PER di _shared.js).
const XP = `(CASE kind WHEN 'lesson' THEN 10 WHEN 'exercise' THEN 15 WHEN 'quiz' THEN 20 ELSE 0 END)`;

const LEAGUE_ADJ = [
  'Crimson', 'Azure', 'Golden', 'Silver', 'Emerald', 'Ruby', 'Cobalt', 'Ivory',
  'Onyx', 'Amber', 'Violet', 'Jade', 'Coral', 'Slate', 'Bronze', 'Pearl',
];
const LEAGUE_NOUN = [
  'Falcons', 'Wolves', 'Titans', 'Phoenix', 'Dragons', 'Lynx', 'Comets', 'Owls',
  'Panthers', 'Eagles', 'Sharks', 'Foxes', 'Bears', 'Hawks', 'Lions', 'Otters',
];

function randomLeagueName() {
  const a = LEAGUE_ADJ[Math.floor(Math.random() * LEAGUE_ADJ.length)];
  const n = LEAGUE_NOUN[Math.floor(Math.random() * LEAGUE_NOUN.length)];
  return `${a} ${n}`;
}

async function ensureLeagueName(db, userId) {
  const { rows } = await db.execute(
    'SELECT league_name, league_tier FROM users WHERE id = ?',
    [userId]
  );
  const cur = rows[0];
  if (cur && cur.league_name) {
    return {
      leagueName: cur.league_name,
      leagueTier: Number(cur.league_tier) || 0,
    };
  }
  let name = randomLeagueName();
  for (let i = 0; i < 12; i++) {
    const { rows: taken } = await db.execute(
      'SELECT 1 FROM users WHERE league_name = ?',
      [name]
    );
    if (!taken.length) break;
    name = `${randomLeagueName()} ${Math.floor(Math.random() * 90 + 10)}`;
  }
  await db.execute('UPDATE users SET league_name = ? WHERE id = ?', [name, userId]);
  return { leagueName: name, leagueTier: 0 };
}

function entry(r, i, value, unit) {
  return {
    rank: i + 1,
    name: displayName(r),
    nickname: r.nickname || null,
    avatarStyle: r.avatar_style || null,
    value: Number(value) || 0,
    unit: unit || '',
  };
}

export const onRequestOptions = () => new Response(null, { status: 204 });

export const onRequestGet = async ({ request, env }) => {
  const url = new URL(request.url);
  const userId = url.searchParams.get('userId') || null;

  let db;
  try {
    db = requireDb(env);
  } catch (e) {
    return json({ error: e.message }, e.status || 500);
  }

  try {
    const { start, end } = currentWeekRange();

    const { rows: board } = await db.execute(
      `SELECT u.id AS userId,
              u.first_name, u.last_name, u.full_name, u.email, u.nickname, u.avatar_style, u.avatar_url, u.league_tier,
              COALESCE(SUM(CASE WHEN p.status='completed'
                AND substr(p.completed_at,1,10) BETWEEN ? AND ? THEN ${XP} ELSE 0 END), 0) AS weekly_xp,
              COALESCE(SUM(CASE WHEN p.status='completed' THEN ${XP} ELSE 0 END), 0) AS total_xp
       FROM users u
       LEFT JOIN progress p ON p.user_id = u.id
       GROUP BY u.id
       ORDER BY weekly_xp DESC, total_xp DESC
       LIMIT 20`,
      [start, end]
    );

    const leaderboard = board.map((r, i) => ({
      rank: i + 1,
      userId: r.userId,
        name: displayName(r),
        nickname: r.nickname || null,
        avatarUrl: r.avatar_url || null,
        avatarStyle: r.avatar_style || null,
        leagueTier: Number(r.league_tier) || 0,
      totalXp: Number(r.total_xp) || 0,
      weeklyXp: Number(r.weekly_xp) || 0,
      isCurrentUser: userId ? r.userId === userId : false,
    }));

    let currentUser = null;
    let leagueName = null;
    let leagueTier = 0;
    let nickname = null;
    let avatarStyle = null;

    if (userId) {
      const { rows: me } = await db.execute(
        `SELECT
           COALESCE(SUM(CASE WHEN status='completed'
             AND substr(completed_at,1,10) BETWEEN ? AND ? THEN ${XP} ELSE 0 END), 0) AS weekly_xp,
           COALESCE(SUM(CASE WHEN status='completed' THEN ${XP} ELSE 0 END), 0) AS total_xp
         FROM progress WHERE user_id = ?`,
        [start, end, userId]
      );
      const myWeekly = Number(me[0]?.weekly_xp) || 0;
      const myTotal = Number(me[0]?.total_xp) || 0;
      const { rows: rankRows } = await db.execute(
        `SELECT COUNT(*) AS cnt FROM (
            SELECT p.user_id, COALESCE(SUM(CASE WHEN p.status='completed'
              AND substr(p.completed_at,1,10) BETWEEN ? AND ? THEN ${XP} ELSE 0 END), 0) AS wxp
            FROM progress p
            GROUP BY p.user_id
          ) t WHERE t.wxp > ?`,
        [start, end, myWeekly]
      );
      const { rows: me0 } = await db.execute(
        'SELECT nickname, avatar_style FROM users WHERE id = ?',
        [userId]
      );
      nickname = me0[0]?.nickname || null;
      avatarStyle = me0[0]?.avatar_style || null;
      const lg = await ensureLeagueName(db, userId);
      leagueName = lg.leagueName;
      leagueTier = lg.leagueTier;

      currentUser = {
        nickname,
        avatarStyle,
        leagueName,
        leagueTier,
        weeklyXp: myWeekly,
        totalXp: myTotal,
        rank: Number(rankRows[0]?.cnt || 0) + 1,
      };
    }

    /* ---------- Hall of Fame dari data REAL ---------- */
    const hallOfFame = [];

    // Highest weekly XP (minggu ini)
    const topWeekly = board.filter((r) => Number(r.weekly_xp) > 0).slice(0, 3);
    hallOfFame.push({
      key: 'highest-xp',
      title: 'Highest weekly XP',
      icon: '🅆',
      unit: 'XP',
      entries: topWeekly.map((r, i) => entry(r, i, Number(r.weekly_xp) || 0, 'XP')),
    });

    // Top 10 finishes (total XP sepanjang waktu)
    const { rows: allTime } = await db.execute(
      `SELECT u.id, u.first_name, u.last_name, u.full_name, u.email, u.nickname, u.avatar_style,
              COALESCE(SUM(CASE WHEN p.status='completed' THEN ${XP} ELSE 0 END), 0) AS total_xp
       FROM users u
       LEFT JOIN progress p ON p.user_id = u.id
       GROUP BY u.id
       ORDER BY total_xp DESC
       LIMIT 10`,
      []
    );
    hallOfFame.push({
      key: 'top10-finishes',
      title: 'Top 10 finishes',
      icon: '🥇',
      unit: 'XP',
      entries: allTime
        .filter((r) => Number(r.total_xp) > 0)
        .slice(0, 10)
        .map((r, i) => entry(r, i, Number(r.total_xp) || 0, 'XP')),
    });

    // Weekly streaks (banyak minggu berbeda dengan progres selesai)
    const { rows: streaks } = await db.execute(
      `SELECT u.id, u.first_name, u.last_name, u.full_name, u.email, u.nickname, u.avatar_style,
              COUNT(DISTINCT strftime('%Y-W%W', p.completed_at)) AS weeks
       FROM users u
       LEFT JOIN progress p ON p.user_id = u.id AND p.status='completed' AND p.completed_at IS NOT NULL
       GROUP BY u.id
       ORDER BY weeks DESC
       LIMIT 10`,
      []
    );
    hallOfFame.push({
      key: 'weekly-streaks',
      title: 'Weekly streaks',
      icon: '⚡',
      unit: 'weeks',
      entries: streaks
        .filter((r) => Number(r.weeks) > 0)
        .slice(0, 10)
        .map((r, i) => entry(r, i, Number(r.weeks) || 0, 'weeks')),
    });

    // Breakout stars (top weekly XP — kategori "fame" lain)
    hallOfFame.push({
      key: 'breakout-stars',
      title: 'Breakout stars',
      icon: '⭐',
      unit: 'XP',
      entries: topWeekly.map((r, i) => entry(r, i, Number(r.weekly_xp) || 0, 'XP')),
    });

    return json({
      leaderboard,
      currentUser,
      hallOfFame,
      week: { start, end },
    });
  } catch (err) {
    console.error('[api/dashboard/league]', err);
    return json({ error: 'Internal error' }, 500);
  } finally {
    await db.close();
  }
};
