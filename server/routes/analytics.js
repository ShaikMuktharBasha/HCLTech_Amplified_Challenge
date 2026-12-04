import { getDb } from '../db/database.js';
import { requireAuth } from '../middleware/auth.js';
import { generateId } from '../utils/crypto.js';
import { sendJson } from '../utils/http.js';

function computeStreakDays(activityDatesSet) {
  let streak = 0;
  const today = new Date();
  for (let i = 0; i < 365; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    if (activityDatesSet.has(key)) {
      streak += 1;
    } else if (i > 0) {
      break;
    }
  }
  return streak;
}

export async function handleAnalyticsRoutes(req, res, pathname) {
  const db = getDb();

  if (req.method === 'GET' && pathname === '/api/analytics/summary') {
    const user = requireAuth(req, res);
    if (!user) return true;

    const activities = db.prepare(`
      SELECT activity_type, entity_id, study_minutes, created_at
      FROM learning_activity
      WHERE user_id = ?
      ORDER BY created_at DESC
    `).all(user.id);

    const completedModules = db.prepare("SELECT COUNT(*) AS count FROM user_progress WHERE user_id = ? AND status = 'completed'").get(user.id)?.count || 0;
    const passedQuizzes = db.prepare('SELECT COUNT(*) AS count FROM quiz_attempts WHERE user_id = ? AND passed = 1').get(user.id)?.count || 0;
    const projectCount = db.prepare('SELECT COUNT(*) AS count FROM project_submissions WHERE user_id = ?').get(user.id)?.count || 0;
    const profile = db.prepare('SELECT weekly_hours FROM learner_profiles WHERE user_id = ?').get(user.id);

    const totalMinutes = activities.reduce((sum, a) => sum + (a.study_minutes || 0), 0);
    const dayMap = new Map();
    const activityDates = new Set();

    for (const a of activities) {
      const day = String(a.created_at).slice(0, 10);
      activityDates.add(day);
      dayMap.set(day, (dayMap.get(day) || 0) + (a.study_minutes || 0));
    }

    const streakDays = computeStreakDays(activityDates);

    // Build last 14 days calendar
    const calendar = [];
    const today = new Date();
    let weeklyMinutes = 0;
    for (let i = 13; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dateStr = d.toISOString().slice(0, 10);
      const mins = dayMap.get(dateStr) || 0;
      if (i < 7) weeklyMinutes += mins;
      calendar.push({ date: dateStr, minutes: mins });
    }

    // Unlock achievements based on real evidence
    const awardIf = (code, cond) => {
      if (!cond) return;
      db.prepare(`
        INSERT OR IGNORE INTO user_achievements (id, user_id, achievement_code)
        VALUES (?, ?, ?)
      `).run(generateId(), user.id, code);
    };
    awardIf('first_module', completedModules >= 1);
    awardIf('quiz_passer', passedQuizzes >= 1);
    awardIf('project_builder', projectCount >= 1);
    awardIf('streak_3', streakDays >= 3);

    const earnedRows = db.prepare('SELECT achievement_code, earned_at FROM user_achievements WHERE user_id = ?').all(user.id);
    const targetHours = parseInt((profile?.weekly_hours || '5-10').split('-')[0], 10) || 5;

    return sendJson(res, 200, {
      totalMinutes,
      weeklyMinutes,
      weeklyTargetMinutes: targetHours * 60,
      streakDays,
      completedModules,
      passedQuizzes,
      projectCount,
      calendar,
      achievements: earnedRows,
      recentActivity: activities.slice(0, 10)
    });
  }

  return false;
}
