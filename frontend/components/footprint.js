import { escapeHtml, formatCategory, renderCategoryDonutChart, renderTrendBarChart } from './charts.js';
import { icon } from './icons.js';
import { emptyState, kpiCard, pageHeader } from './ui.js';

export function renderFootprint(ctx) {
  const { state } = ctx;
  if (!state.user) {
    return (
      pageHeader({
        title: 'My Footprint',
        subtitle: 'Detailed personal carbon breakdown across categories, sub-types, and time periods.',
      }) +
      emptyState({
        iconName: 'footprint',
        title: 'Sign in to view My Footprint',
        description: 'Inspect your personal category totals, sub-type intensity, and monthly emissions.',
        ctaHtml: `<button class="btn btn-primary" data-nav="auth">${icon('auth')} Sign In / Switch Account</button>`,
      })
    );
  }

  const activities = state.activities || [];
  const totalCo2e = activities.reduce((acc, r) => acc + Number(r.co2e_kg || 0), 0);

  const catMap = {};
  const subTypeMap = {};
  const monthMap = {};
  for (const r of activities) {
    const kg = Number(r.co2e_kg || 0);
    catMap[r.activity_type] = catMap[r.activity_type] || { activity_type: r.activity_type, co2e_kg: 0, count: 0 };
    catMap[r.activity_type].co2e_kg += kg;
    catMap[r.activity_type].count += 1;

    const sk = `${r.activity_type}|${r.sub_type}|${r.unit}`;
    subTypeMap[sk] = subTypeMap[sk] || {
      activity_type: r.activity_type,
      sub_type: r.sub_type,
      unit: r.unit,
      quantity: 0,
      co2e_kg: 0,
      count: 0,
    };
    subTypeMap[sk].quantity += Number(r.quantity || 0);
    subTypeMap[sk].co2e_kg += kg;
    subTypeMap[sk].count += 1;

    const month = String(r.activity_date).slice(0, 7);
    monthMap[month] = (monthMap[month] || 0) + kg;
  }

  const breakdown = Object.values(catMap)
    .map((c) => ({ ...c, share_pct: totalCo2e > 0 ? Math.round((c.co2e_kg / totalCo2e) * 1000) / 10 : 0 }))
    .sort((a, b) => b.co2e_kg - a.co2e_kg);
  const subTypes = Object.values(subTypeMap).sort((a, b) => b.co2e_kg - a.co2e_kg);
  const series = Object.entries(monthMap)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([period, co2e_kg]) => ({ period, co2e_kg }));

  return `
    ${pageHeader({
      title: 'My Footprint',
      subtitle: 'Complete personal footprint breakdown computed deterministically from your saved activity logs.',
      actionsHtml: `
        <button class="btn btn-secondary btn-sm" data-nav="history">${icon('history')} Activity History</button>
        <button class="btn btn-secondary btn-sm" data-nav="reports">${icon('reports')} Reports &amp; Export</button>
        <button class="btn btn-primary btn-sm" data-nav="calculator">${icon('plus')} Log Activity</button>
      `,
    })}

    <div class="grid-3" style="margin-bottom:1.25rem;">
      ${kpiCard({
        label: 'All-Time Estimated CO₂e',
        value: `${totalCo2e.toFixed(2)} kg`,
        iconName: 'footprint',
        badgeHtml: '<span class="badge badge-estimated">Estimated CO₂e</span>',
      })}
      ${kpiCard({
        label: 'Saved Records',
        value: String(activities.length),
        iconName: 'history',
        note: `${subTypes.length} active sub-type(s)`,
      })}
      ${kpiCard({
        label: 'Top Emission Source',
        value: breakdown[0] ? formatCategory(breakdown[0].activity_type) : 'None yet',
        iconName: 'recommendations',
        note: breakdown[0] ? `${breakdown[0].share_pct}% of footprint` : 'Log an activity first',
      })}
    </div>

    <div class="grid-2" style="margin-bottom:1.25rem;">
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">Category Share</h2>
          <span class="badge badge-estimated">Estimated CO₂e</span>
        </div>
        ${renderCategoryDonutChart(breakdown, totalCo2e)}
      </div>

      <div class="card">
        <div class="card-header">
          <h2 class="card-title">Monthly Footprint Totals</h2>
          <span class="badge badge-neutral">kg CO₂e</span>
        </div>
        ${renderTrendBarChart(series, { title: 'Monthly Footprint Bar Chart' })}
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h2 class="card-title">Consumption &amp; Emissions by Activity Sub-Type</h2>
        <button class="btn btn-secondary btn-sm" data-nav="factors">${icon('factors')} Factor Library</button>
      </div>
      ${
        subTypes.length === 0
          ? emptyState({
              iconName: 'footprint',
              title: 'No footprint records yet',
              description: 'Save an electricity or transport entry in the Carbon Tracker to build your footprint breakdown.',
              ctaHtml: `<button class="btn btn-primary btn-sm" data-nav="calculator">${icon('plus')} Log First Activity</button>`,
            })
          : `
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Category</th>
                <th>Activity Sub-Type</th>
                <th>Entries</th>
                <th>Total Quantity</th>
                <th>Total Estimated CO₂e</th>
                <th>Share</th>
              </tr>
            </thead>
            <tbody>
              ${subTypes
                .map((s) => {
                  const pct = totalCo2e > 0 ? ((s.co2e_kg / totalCo2e) * 100).toFixed(1) : '0.0';
                  return `
                  <tr>
                    <td><strong>${escapeHtml(formatCategory(s.activity_type))}</strong></td>
                    <td>${escapeHtml(s.sub_type.replace(/_/g, ' '))}</td>
                    <td>${s.count}</td>
                    <td>${s.quantity.toFixed(2)} ${escapeHtml(s.unit)}</td>
                    <td><strong>${s.co2e_kg.toFixed(2)} kg</strong></td>
                    <td>${pct}%</td>
                  </tr>
                `;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      `
      }
    </div>
  `;
}

export function bindFootprintEvents(root, ctx) {
  root.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => ctx.navigate(btn.dataset.nav));
  });
}
