/**
 * ============================================================
 *  HSSC · CUSTOMER SERVICE DASHBOARD – Apps Script Web API
 * ============================================================
 *
 *  SHEETS MONG ĐỢI (đúng 6 sheet):
 *   1. dim_agents
 *   2. dim_channels
 *   3. fact_tickets
 *   4. fact_daily_volume
 *   5. fact_nps_surveys
 *   6. summary_by_agent
 *
 *  Xem README_CS.md
 *  ============================================================
 */

function doGet(e) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();

    const payload = {
      dim_agents:        readSheet(ss, 'dim_agents'),
      dim_channels:      readSheet(ss, 'dim_channels'),
      fact_tickets:      readSheet(ss, 'fact_tickets'),
      fact_daily_volume: readSheet(ss, 'fact_daily_volume'),
      fact_nps_surveys:  readSheet(ss, 'fact_nps_surveys'),
      summary_by_agent:  readSheet(ss, 'summary_by_agent'),
      meta: {
        source: 'google_sheets_live',
        spreadsheet_name: ss.getName(),
        company: 'Hoa Sen Support Center',
        last_updated: new Date().toISOString(),
        total_records: 0
      }
    };

    payload.meta.total_records = payload.fact_tickets.length;

    // Auto-compute SLA compliance and derive month
    payload.fact_tickets.forEach(t => {
      // SLA FRT: frt_minutes <= target_frt_minutes
      if (t.frt_minutes !== '' && t.target_frt_minutes !== '') {
        t.sla_frt_met = Number(t.frt_minutes) <= Number(t.target_frt_minutes);
      }
      // SLA Resolution only for resolved
      if (t.status === 'Resolved' || t.status === 'Closed (no response)') {
        if (t.resolution_hours !== '' && t.target_resolution_hours !== '') {
          t.sla_resolution_met = Number(t.resolution_hours) <= Number(t.target_resolution_hours);
        }
      }
      // Auto-derive month
      if (t.created_at && typeof t.created_at === 'string' && t.created_at.length >= 7) {
        t.month = t.created_at.substring(0, 7);
      }
    });

    return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      error: true, message: err.message, stack: err.stack
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

function readSheet(spreadsheet, sheetName) {
  const sheet = spreadsheet.getSheetByName(sheetName);
  if (!sheet) throw new Error('Không tìm thấy sheet: "' + sheetName + '"');
  const values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];
  const headers = values[0].map(h => String(h).trim());
  return values.slice(1).map(row => {
    const obj = {};
    headers.forEach((key, idx) => {
      let v = row[idx];
      if (v instanceof Date) v = Utilities.formatDate(v, 'UTC', 'yyyy-MM-dd HH:mm');
      if (v === null || v === undefined) v = '';
      obj[key] = v;
    });
    return obj;
  });
}

function testReadData() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ['dim_agents','dim_channels','fact_tickets','fact_daily_volume','fact_nps_surveys','summary_by_agent'].forEach(name => {
    try { Logger.log('✓ ' + name + ': ' + readSheet(ss, name).length + ' rows'); }
    catch (err) { Logger.log('✗ ' + name + ': ' + err.message); }
  });
}

function computeCSKPIs() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const tickets = readSheet(ss, 'fact_tickets');
  const nps = readSheet(ss, 'fact_nps_surveys');

  const total = tickets.length;
  const slaFrt = tickets.filter(t => Number(t.frt_minutes) <= Number(t.target_frt_minutes)).length;
  const resolved = tickets.filter(t => t.status === 'Resolved');
  const slaRes = resolved.filter(t => Number(t.resolution_hours) <= Number(t.target_resolution_hours)).length;
  const rated = tickets.filter(t => t.csat_score !== '' && t.csat_score != null);
  const avgCsat = rated.length ? rated.reduce((s,t) => s + Number(t.csat_score), 0) / rated.length : 0;

  const promoters = nps.filter(n => Number(n.nps_score) >= 9).length;
  const detractors = nps.filter(n => Number(n.nps_score) <= 6).length;
  const npsScore = nps.length ? (promoters - detractors) / nps.length * 100 : 0;

  Logger.log('=== CUSTOMER SERVICE KPIs ===');
  Logger.log('Total tickets: ' + total);
  Logger.log('SLA FRT: ' + (slaFrt/total*100).toFixed(1) + '% (target ≥90%)');
  Logger.log('SLA Resolution: ' + (slaRes/resolved.length*100).toFixed(1) + '% (target ≥85%)');
  Logger.log('CSAT avg: ' + avgCsat.toFixed(2) + '/5 (' + rated.length + ' ratings)');
  Logger.log('NPS: ' + (npsScore >= 0 ? '+' : '') + Math.round(npsScore) + ' (' + nps.length + ' responses)');
}

/**
 * Flag agents underperforming on CSAT - for coaching
 */
function auditUnderperformingAgents() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const summary = readSheet(ss, 'summary_by_agent');
  Logger.log('=== AGENTS NEEDING COACHING (CSAT < 3.5 hoặc SLA FRT < 80%) ===');
  summary.filter(a => Number(a.avg_csat_score) < 3.5 || Number(a.sla_frt_pct) < 80)
    .sort((a,b) => Number(a.avg_csat_score) - Number(b.avg_csat_score))
    .forEach(a => {
      Logger.log(a.agent_name + ' (' + a.team + ' · ' + a.level + ') · CSAT ' + a.avg_csat_score + '/5 · SLA FRT ' + a.sla_frt_pct + '% · FCR ' + a.fcr_pct + '% · ' + a.total_tickets + ' tickets');
    });
}

/**
 * Identify peak hours - for staffing decisions
 */
function analyzePeakHours() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const tickets = readSheet(ss, 'fact_tickets');
  const byHour = {};
  tickets.forEach(t => {
    const h = Number(t.hour_of_day);
    if (!isNaN(h)) byHour[h] = (byHour[h] || 0) + 1;
  });

  Logger.log('=== PEAK HOURS ===');
  Object.entries(byHour).sort((a,b) => Number(a[0]) - Number(b[0])).forEach(([h, c]) => {
    const bar = '█'.repeat(Math.round(c / Math.max(...Object.values(byHour)) * 30));
    Logger.log(h.padStart(2, '0') + 'h │ ' + bar + ' ' + c);
  });
}
