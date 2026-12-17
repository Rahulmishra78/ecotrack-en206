import { escapeHtml, formatCategory } from './charts.js';
import { icon } from './icons.js';
import { emptyState, kpiCard, pageHeader } from './ui.js';

export function renderProgress(ctx) {
  const { state } = ctx;
  if (!state.user) {
    return (
      pageHeader({
        title: 'My Progress',
        subtitle: 'Personal challenge participation, verification milestones, and reward history.',
      }) +
      emptyState({
        iconName: 'progress',
        title: 'Sign in to track My Progress',
        description: 'View your joined challenges, verified activity milestones, and earned reward points.',
        ctaHtml: `<button class="btn btn-primary" data-nav="auth">${icon('auth')} Sign In / Switch Account</button>`,
      })
    );
  }

  const challenges = state.challenges || [];
  const rewards = state.rewards || { balance: 0, transactions: [] };
  const activities = state.activities || [];
  const completed = challenges.filter((c) => c.participation?.status === 'completed');
  const joined = challenges.filter((c) => c.participation);
  const completionPct = challenges.length > 0 ? Math.round((completed.length / challenges.length) * 100) : 0;

  let savedTarget = null;
  try {
    const raw = localStorage.getItem(`ecotrack_target_${state.user.id}`);
    if (raw) savedTarget = JSON.parse(raw);
  } catch {
    savedTarget = null;
  }

  return `
    ${pageHeader({
      title: 'My Progress',
      subtitle: 'Track your sustainability targets, challenge verification rate, and earned reward points.',
      actionsHtml: `
        <button class="btn btn-secondary btn-sm" data-nav="recommendations">${icon('recommendations')} Set Target</button>
        <button class="btn btn-primary btn-sm" data-nav="challenges">${icon('challenges')} Open Challenges</button>
      `,
    })}

    <div class="grid-4" style="margin-bottom:1.25rem;">
      ${kpiCard({
        label: 'Challenge Completion',
        value: `${completionPct}%`,
        iconName: 'progress',
        note: `${completed.length} of ${challenges.length} verified`,
      })}
      ${kpiCard({
        label: 'Joined Challenges',
        value: String(joined.length),
        iconName: 'challenges',
        note: 'Active & completed',
      })}
      ${kpiCard({
        label: 'Reward Points',
        value: `${rewards.balance} pts`,
        iconName: 'points',
        badgeHtml: '<span class="badge badge-points">Server-Issued</span>',
      })}
      ${kpiCard({
        label: 'Logged Records',
        value: String(activities.length),
        iconName: 'history',
        note: 'Persisted in SQLite',
      })}
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">Challenge Progress</h2>
          <span class="badge badge-verified">Human-Reviewed</span>
        </div>
        ${
          challenges.length === 0
            ? emptyState({ iconName: 'progress', title: 'No challenges available', description: 'Check back when administrators publish new challenges.' })
            : challenges
                .map((c) => {
                  const status = c.participation?.status || 'not_joined';
                  const pct = status === 'completed' ? 100 : status === 'submitted' ? 65 : status === 'joined' ? 30 : 0;
                  return `
                  <div style="margin-bottom:0.95rem;">
                    <div style="display:flex; justify-content:space-between; font-size:0.88rem; margin-bottom:0.3rem; gap:0.5rem;">
                      <span><strong>${escapeHtml(c.title)}</strong> (${escapeHtml(formatCategory(c.category))})</span>
                      <span>+${c.points} pts · ${escapeHtml(status.replace('_', ' '))}</span>
                    </div>
                    <div style="width:100%; height:9px; background:#E8F3EC; border-radius:999px; overflow:hidden;">
                      <div style="width:${pct}%; height:100%; background:${status === 'completed' ? 'var(--fresh)' : 'var(--amber)'}; border-radius:999px;"></div>
                    </div>
                  </div>
                `;
                })
                .join('')
        }
      </div>

      <div class="card">
        <div class="card-header">
          <h2 class="card-title">Personal Target &amp; Reward Achievements</h2>
          <span class="badge badge-points">Milestones</span>
        </div>
        <div class="factor-box" style="margin-top:0; margin-bottom:1rem;">
          <strong>Monthly Personal Target</strong>
          <div class="form-hint" style="margin-top:0.25rem;">
            ${
              savedTarget?.monthly_kg
                ? `Active target: ${Number(savedTarget.monthly_kg).toFixed(2)} kg CO₂e/month (focus: ${escapeHtml(formatCategory(savedTarget.focus || 'electricity'))})`
                : 'No personal monthly target set yet. Configure one on Sustainability Recommendations.'
            }
          </div>
        </div>
        ${
          rewards.transactions.length === 0
            ? emptyState({
                iconName: 'points',
                title: 'No reward achievements yet',
                description: 'Submit challenge evidence for admin review to earn your first verified reward achievement.',
              })
            : rewards.transactions
                .map(
                  (tx) => `
                <div class="settings-row">
                  <div>
                    <strong>${escapeHtml(tx.reason)}</strong>
                    <div class="form-hint">${escapeHtml(tx.created_at)} · Issued by ${escapeHtml(tx.issued_by_name || 'Admin')}</div>
                  </div>
                  <span class="badge badge-points">+${tx.points_delta} pts</span>
                </div>
              `
                )
                .join('')
        }
      </div>
    </div>
  `;
}

export function bindProgressEvents(root, ctx) {
  root.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => ctx.navigate(btn.dataset.nav));
  });
}
