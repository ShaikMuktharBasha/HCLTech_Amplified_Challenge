import { getDb } from '../db/database.js';
import { requireAuth } from '../middleware/auth.js';
import { sendJson } from '../utils/http.js';

const CAREER_SKILL_REQUIREMENTS = {
  frontend: [
    { skill: 'HTML5', required: 'Intermediate', priority: 'High' },
    { skill: 'CSS3', required: 'Intermediate', priority: 'High' },
    { skill: 'JavaScript', required: 'Advanced', priority: 'Critical' },
    { skill: 'DOM Manipulation', required: 'Intermediate', priority: 'High' },
    { skill: 'React', required: 'Intermediate', priority: 'High' },
    { skill: 'Git', required: 'Beginner', priority: 'Medium' }
  ],
  backend: [
    { skill: 'JavaScript', required: 'Intermediate', priority: 'High' },
    { skill: 'Node.js', required: 'Advanced', priority: 'Critical' },
    { skill: 'REST APIs', required: 'Advanced', priority: 'Critical' },
    { skill: 'SQL', required: 'Intermediate', priority: 'High' },
    { skill: 'PostgreSQL', required: 'Intermediate', priority: 'High' },
    { skill: 'Authentication', required: 'Intermediate', priority: 'High' }
  ],
  datascience: [
    { skill: 'Python', required: 'Advanced', priority: 'Critical' },
    { skill: 'Pandas', required: 'Intermediate', priority: 'High' },
    { skill: 'SQL', required: 'Intermediate', priority: 'High' },
    { skill: 'EDA', required: 'Intermediate', priority: 'Medium' },
    { skill: 'Data Cleaning', required: 'Intermediate', priority: 'High' }
  ],
  aiml: [
    { skill: 'Python', required: 'Advanced', priority: 'Critical' },
    { skill: 'Machine Learning', required: 'Intermediate', priority: 'Critical' },
    { skill: 'Gradient Descent', required: 'Intermediate', priority: 'High' },
    { skill: 'Neural Networks', required: 'Intermediate', priority: 'High' },
    { skill: 'NLP', required: 'Beginner', priority: 'Medium' }
  ]
};

const LEVEL_SCORE = {
  None: 0,
  Beginner: 35,
  Familiar: 45,
  Intermediate: 70,
  Advanced: 95,
  Verified: 80
};

export async function handleSkillsRoutes(req, res, pathname) {
  const db = getDb();

  if (req.method === 'GET' && pathname === '/api/skills/matrix') {
    const user = requireAuth(req, res);
    if (!user) return true;

    const profile = db.prepare('SELECT * FROM learner_profiles WHERE user_id = ?').get(user.id);
    const domain = (profile?.learning_domain || 'frontend').toLowerCase();
    const requirements = CAREER_SKILL_REQUIREMENTS[domain] || CAREER_SKILL_REQUIREMENTS.frontend;

    const userSkills = db.prepare('SELECT * FROM user_skills WHERE user_id = ?').all(user.id);
    const assessments = db.prepare('SELECT * FROM skill_assessments WHERE user_id = ? ORDER BY created_at DESC LIMIT 5').all(user.id);
    const allResources = db.prepare("SELECT id, title, provider, url, skills_json FROM learning_resources WHERE status = 'active'").all();

    const matrix = requirements.map(reqItem => {
      const match = userSkills.find(us => us.skill_name.toLowerCase() === reqItem.skill.toLowerCase());
      const isVerified = match && match.source === 'diagnostic_assessment' && match.verified_level === 'Verified';
      const needsStudy = match && match.source === 'diagnostic_assessment' && match.verified_level === 'Needs Study';

      let currentProficiency = 'Not Assessed';
      let currentScore = 0;
      let assessmentStatus = 'Unassessed';

      if (isVerified) {
        currentProficiency = 'Verified Baseline';
        currentScore = 75;
        assessmentStatus = 'Assessment-Verified';
      } else if (needsStudy) {
        currentProficiency = 'Beginner (Gap Detected)';
        currentScore = 20;
        assessmentStatus = 'Assessment-Verified (Gap)';
      } else if (match) {
        currentProficiency = `${match.self_assessed_level} (Self-Assessed)`;
        currentScore = LEVEL_SCORE[match.self_assessed_level] || 35;
        assessmentStatus = 'Self-Assessed Only';
      }

      const requiredScore = LEVEL_SCORE[reqItem.required] || 70;
      const gapScore = Math.max(0, requiredScore - currentScore);

      const recommendedResources = allResources
        .filter(r => {
          const skills = JSON.parse(r.skills_json || '[]');
          return skills.some(s => s.toLowerCase().includes(reqItem.skill.toLowerCase()) || reqItem.skill.toLowerCase().includes(s.toLowerCase()));
        })
        .slice(0, 2)
        .map(r => ({ id: r.id, title: r.title, provider: r.provider, url: r.url }));

      return {
        skill: reqItem.skill,
        currentProficiency,
        requiredProficiency: reqItem.required,
        gapScore,
        priority: reqItem.priority,
        assessmentStatus,
        recommendedResources
      };
    });

    return sendJson(res, 200, {
      domain,
      targetCareer: profile?.target_career || 'Software Engineer',
      matrix,
      recentAssessments: assessments.map(a => ({
        id: a.id,
        careerTrack: a.career_track,
        score: a.score,
        totalQuestions: a.total_questions,
        determinedLevel: a.determined_level,
        strengths: JSON.parse(a.strengths_json || '[]'),
        weaknesses: JSON.parse(a.weaknesses_json || '[]'),
        createdAt: a.created_at
      }))
    });
  }

  return false;
}
