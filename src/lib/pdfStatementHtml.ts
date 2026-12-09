import type {
  LendingProfile,
  LoanAgreement,
  LoanPayment,
} from '../types'
import {
  calculateAgreementBalances,
  formatCalendarDayDisplay,
  formatStatusBadge,
  isCasualAgreement,
  toNairobiCalendarDay,
} from './lendingFinance'
import { formatCurrency } from './finance'

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function formatDateTimeDisplay(input?: string | null): string {
  if (!input) return '-'
  const day = toNairobiCalendarDay(input)
  return formatCalendarDayDisplay(day)
}

export type StatementPdfInput = {
  agreement: LoanAgreement
  payments: LoanPayment[]
  profile?: LendingProfile | null
  accountOwnerName?: string
  accountEmail?: string
  accountPhone?: string
  accountMpesaNumber?: string
  emergencyContact?: {
    name?: string
    phone?: string
    relationship?: string
  }
  currency?: string
  generatedAt?: Date
}

/**
 * Generates print-ready A4 HTML for a Loan Agreement Statement branded with
 * the user's Business / Lending Profile settings.
 *
 * Financial & privacy guarantees:
 * - Preserves and displays both Original Contractual Due Date and Active/Rolled-Over Due Date.
 * - Details Principal, Interest, Late Penalties, Rollovers, Renewals, Total Paid, and Remaining Balance.
 * - Strictly EXCLUDES private internal backdate audit metadata (recordedAt / isBackdated / audit entry timestamps).
 */
export function buildAgreementStatementHtml(input: StatementPdfInput): string {
  const { agreement, payments, profile } = input
  const currency = input.currency || agreement.currencyCode || 'KES'
  const generatedAt = input.generatedAt ?? new Date()
  const balances = calculateAgreementBalances(agreement, payments, generatedAt)
  const badge = formatStatusBadge(balances.derivedStatus)
  const isCasual = isCasualAgreement(agreement)

  // Business / Lending Profile Identity
  const isCompany = profile?.profileType === 'company' && Boolean(profile?.companyName?.trim())
  const issuerPrimaryName = isCompany
    ? String(profile?.companyName || '').trim()
    : (String(profile?.ownerName || '').trim() || String(profile?.companyName || '').trim() || input.accountOwnerName || 'XpenseTracker Financier')
  const issuerSubline = isCompany && profile?.ownerName?.trim()
    ? `Managed by ${profile.ownerName.trim()}`
    : (profile?.profileType === 'company' ? 'Business Lending Profile' : 'Individual Lending Profile')
  const issuerPhone = String(profile?.mobileNumber || input.accountPhone || '').trim()
  const issuerEmail = String(profile?.emailAddress || input.accountEmail || '').trim()
  const issuerAddress = String(profile?.officeAddress || '').trim()
  const issuerTaxId = String(profile?.businessIdentifier || '').trim()
  const issuerMpesa = String(input.accountMpesaNumber || '').trim()
  const emergencyName = String(input.emergencyContact?.name || '').trim()
  const emergencyPhone = String(input.emergencyContact?.phone || '').trim()
  const emergencyRel = String(input.emergencyContact?.relationship || '').trim()
  const emergencyLine = emergencyName
    ? `${emergencyName}${emergencyRel ? ` (${emergencyRel})` : ''}${emergencyPhone ? ` • ${emergencyPhone}` : ''}`
    : ''

  const counterpartyRole = agreement.direction === 'lent' ? 'Borrower / Client' : 'Lender / Financier'
  const agreementTypeLabel = isCasual
    ? `Casual Personal Record${agreement.relationship ? ` (${agreement.relationship})` : ''}`
    : 'Formal Loan Agreement'

  const originalDueDisplay = formatDateTimeDisplay(agreement.originalDueDate || agreement.dueDate)
  const activeDueDisplay = formatDateTimeDisplay(agreement.dueDate)
  const hasDueDateShift = Boolean(
    agreement.originalDueDate &&
    agreement.dueDate &&
    originalDueDisplay !== activeDueDisplay
  )
  const generatedDisplay = formatCalendarDayDisplay(toNairobiCalendarDay(generatedAt))

  // Chronological repayments
  const agreementPayments = payments
    .filter((p) => p.agreementId === agreement.id)
    .sort((a, b) => new Date(a.paymentDate).getTime() - new Date(b.paymentDate).getTime())

  // Chronological rollovers (strictly customer-facing fields ONLY — NO recordedAt / isBackdated!)
  const rollovers = Array.isArray(agreement.rolloverHistory)
    ? [...agreement.rolloverHistory].sort((a, b) => a.effectiveDate.localeCompare(b.effectiveDate))
    : []

  const renewals = Array.isArray(agreement.renewalHistory)
    ? [...agreement.renewalHistory].sort((a, b) => a.version - b.version)
    : []

  const interestLabel =
    agreement.interestType === 'simple' && agreement.interestRate
      ? `${agreement.interestRate}% (${(agreement.interestCalculationPeriod || 'per_month').replace(/_/g, ' ')})`
      : agreement.interestType === 'fixed'
        ? `Fixed (${formatCurrency(balances.agreedInterestAmount, currency)})`
        : '0% (No Interest)'

  const statusPillBg =
    balances.derivedStatus === 'overdue'
      ? '#fee2e2'
      : balances.derivedStatus === 'settled'
        ? '#e2e8f0'
        : balances.derivedStatus === 'due_soon'
          ? '#fef3c7'
          : '#dcfce7'
  const statusPillColor =
    balances.derivedStatus === 'overdue'
      ? '#b91c1c'
      : balances.derivedStatus === 'settled'
        ? '#334155'
        : balances.derivedStatus === 'due_soon'
          ? '#92400e'
          : '#166534'

  const rolloverRowsHtml = rollovers.length > 0
    ? `
      <section class="section">
        <div class="section-head">
          <h2>Rollover &amp; Late Penalty Schedule</h2>
          <span>${rollovers.length} ${rollovers.length === 1 ? 'rollover' : 'rollovers'} applied</span>
        </div>
        <table class="data-table">
          <thead>
            <tr>
              <th>Effective Date</th>
              <th>Due Date Extension</th>
              <th>Calculation Basis</th>
              <th class="num">Penalty Added</th>
            </tr>
          </thead>
          <tbody>
            ${rollovers.map((rec) => `
              <tr>
                <td class="nowrap">${escapeHtml(formatDateTimeDisplay(rec.effectiveDate))}</td>
                <td>
                  <strong>${escapeHtml(formatDateTimeDisplay(rec.previousDueDate))} &rarr; ${escapeHtml(formatDateTimeDisplay(rec.newDueDate))}</strong>
                  <div class="muted">${rec.extension === '1_month' ? '+1 Month Rollover' : '+1 Week Rollover'} (${rec.daysInput}d overdue)</div>
                </td>
                <td>
                  <div>${escapeHtml(rec.calculationSummary)}</div>
                  ${rec.reason ? `<div class="muted">${escapeHtml(rec.reason)}</div>` : ''}
                </td>
                <td class="num strong amber">${escapeHtml(formatCurrency(rec.calculatedPenalty, currency))}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </section>
    `
    : ''

  const renewalRowsHtml = renewals.length > 0
    ? `
      <section class="section">
        <div class="section-head">
          <h2>Agreement Renewal History</h2>
          <span>Version ${agreement.agreementVersion || 1}</span>
        </div>
        <table class="data-table">
          <thead>
            <tr>
              <th>Version</th>
              <th>Effective Date</th>
              <th>Revised Due Date</th>
              <th>Adjustments</th>
            </tr>
          </thead>
          <tbody>
            ${renewals.map((rec) => {
              const adj: string[] = []
              if (rec.additionalInterestAmount > 0) {
                adj.push(`+${formatCurrency(rec.additionalInterestAmount, currency)} interest`)
              }
              if (rec.waivedPenaltyAmount > 0) {
                adj.push(`Waived ${formatCurrency(rec.waivedPenaltyAmount, currency)}${rec.waiverReason ? ` (${rec.waiverReason})` : ''}`)
              }
              if (adj.length === 0) adj.push('Schedule extended with preserved balances')
              return `
                <tr>
                  <td class="strong">v${rec.version}</td>
                  <td class="nowrap">${escapeHtml(formatDateTimeDisplay(rec.effectiveDate))}</td>
                  <td>${escapeHtml(formatDateTimeDisplay(rec.previousDueDate))} &rarr; <strong>${escapeHtml(formatDateTimeDisplay(rec.newDueDate))}</strong></td>
                  <td>
                    <div>${escapeHtml(adj.join(' • '))}</div>
                    ${rec.notes ? `<div class="muted">${escapeHtml(rec.notes)}</div>` : ''}
                  </td>
                </tr>
              `
            }).join('')}
          </tbody>
        </table>
      </section>
    `
    : ''

  const paymentRowsHtml = agreementPayments.length > 0
    ? agreementPayments.map((pay) => `
        <tr>
          <td class="nowrap">${escapeHtml(formatDateTimeDisplay(pay.paymentDate))}</td>
          <td>
            <div class="strong">${escapeHtml(pay.paymentMethod || 'Payment')}</div>
            ${pay.referenceNumber ? `<div class="muted">Ref: ${escapeHtml(pay.referenceNumber)}</div>` : ''}
            ${pay.notes ? `<div class="muted">${escapeHtml(pay.notes)}</div>` : ''}
          </td>
          <td class="num">${escapeHtml(formatCurrency(pay.principalComponent, currency))}</td>
          <td class="num">${escapeHtml(formatCurrency(pay.interestComponent, currency))}</td>
          <td class="num">${escapeHtml(formatCurrency(pay.penaltyComponent || 0, currency))}</td>
          <td class="num strong green">${escapeHtml(formatCurrency(pay.amount, currency))}</td>
        </tr>
      `).join('')
    : `
      <tr>
        <td colspan="6" class="empty-cell">No repayments have been recorded against this agreement yet.</td>
      </tr>
    `

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<title>Loan Agreement Statement — ${escapeHtml(agreement.agreementReference)}</title>
<style>
  @page {
    size: A4 portrait;
    margin: 14mm;
  }
  * {
    box-sizing: border-box;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  body {
    margin: 0;
    padding: 0;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, Arial, sans-serif;
    font-size: 11px;
    line-height: 1.45;
    color: #0f172a;
    background: #ffffff;
  }
  .page {
    width: 100%;
    max-width: 100%;
  }
  .top-accent {
    height: 5px;
    width: 100%;
    background: linear-gradient(90deg, #4338ca, #6366f1);
    border-radius: 3px;
    margin-bottom: 16px;
  }
  .header-row {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 18px;
    padding-bottom: 14px;
    border-bottom: 1.5px solid #e2e8f0;
    margin-bottom: 16px;
  }
  .issuer-name {
    font-size: 20px;
    font-weight: 800;
    letter-spacing: -0.02em;
    color: #0f172a;
    margin: 0 0 2px;
  }
  .issuer-sub {
    font-size: 10.5px;
    font-weight: 600;
    color: #4f46e5;
    margin: 0 0 6px;
  }
  .issuer-meta {
    font-size: 10px;
    color: #475569;
    line-height: 1.5;
  }
  .doc-block {
    text-align: right;
    flex-shrink: 0;
  }
  .doc-title {
    font-size: 13px;
    font-weight: 800;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #334155;
    margin: 0 0 4px;
  }
  .doc-ref {
    font-size: 15px;
    font-weight: 800;
    color: #4338ca;
    margin: 0 0 6px;
  }
  .status-pill {
    display: inline-block;
    padding: 3px 10px;
    border-radius: 999px;
    font-size: 9.5px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    background: ${statusPillBg};
    color: ${statusPillColor};
  }
  .doc-date {
    margin-top: 6px;
    font-size: 10px;
    color: #64748b;
  }
  .info-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
    margin-bottom: 16px;
  }
  .info-card {
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    padding: 11px 13px;
    background: #f8fafc;
  }
  .info-card h3 {
    margin: 0 0 8px;
    font-size: 9.5px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.07em;
    color: #64748b;
  }
  .kv {
    display: flex;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 4px;
    font-size: 10.5px;
  }
  .kv:last-child { margin-bottom: 0; }
  .kv-k { color: #64748b; }
  .kv-v { font-weight: 700; color: #0f172a; text-align: right; }
  .kpi-strip {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 8px;
    margin-bottom: 16px;
  }
  .kpi-box {
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    padding: 9px 10px;
    background: #ffffff;
  }
  .kpi-box.highlight {
    background: #eef2ff;
    border-color: #c7d2fe;
  }
  .kpi-label {
    font-size: 9px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: #64748b;
    margin-bottom: 3px;
  }
  .kpi-val {
    font-size: 13px;
    font-weight: 800;
    color: #0f172a;
    font-variant-numeric: tabular-nums;
  }
  .kpi-box.highlight .kpi-label { color: #4338ca; }
  .kpi-box.highlight .kpi-val { color: #312e81; }
  .section {
    margin-bottom: 16px;
    page-break-inside: avoid;
  }
  .section-head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    margin-bottom: 7px;
  }
  .section-head h2 {
    margin: 0;
    font-size: 11px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: #334155;
  }
  .section-head span {
    font-size: 10px;
    color: #64748b;
    font-weight: 600;
  }
  .data-table {
    width: 100%;
    border-collapse: collapse;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    overflow: hidden;
  }
  .data-table th {
    background: #f1f5f9;
    color: #334155;
    font-size: 9.5px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    text-align: left;
    padding: 8px 10px;
    border-bottom: 1px solid #cbd5e1;
  }
  .data-table td {
    padding: 8px 10px;
    border-bottom: 1px solid #e2e8f0;
    vertical-align: top;
    font-size: 10.5px;
    color: #1e293b;
  }
  .data-table tr:last-child td {
    border-bottom: none;
  }
  .data-table tfoot td {
    background: #f8fafc;
    font-weight: 800;
    border-top: 1.5px solid #cbd5e1;
    color: #0f172a;
  }
  .num {
    text-align: right !important;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .nowrap { white-space: nowrap; }
  .strong { font-weight: 700; }
  .muted { font-size: 9.5px; color: #64748b; margin-top: 2px; }
  .green { color: #059669; }
  .amber { color: #b45309; }
  .empty-cell {
    text-align: center;
    color: #64748b;
    padding: 16px !important;
    font-style: italic;
  }
  .notes-box {
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    padding: 10px 12px;
    background: #f8fafc;
    font-size: 10.5px;
    color: #334155;
  }
  .footer {
    margin-top: 20px;
    padding-top: 10px;
    border-top: 1px solid #e2e8f0;
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 9px;
    color: #64748b;
  }
</style>
</head>
<body>
  <div class="page">
    <div class="top-accent"></div>

    <!-- Business Settings Header -->
    <div class="header-row">
      <div>
        <h1 class="issuer-name">${escapeHtml(issuerPrimaryName)}</h1>
        <p class="issuer-sub">${escapeHtml(issuerSubline)}</p>
        <div class="issuer-meta">
          ${issuerAddress ? `<div>${escapeHtml(issuerAddress)}</div>` : ''}
          ${issuerPhone || issuerEmail ? `<div>${escapeHtml([issuerPhone, issuerEmail].filter(Boolean).join('  •  '))}</div>` : ''}
          ${issuerMpesa ? `<div>Primary M-PESA: <strong>${escapeHtml(issuerMpesa)}</strong></div>` : ''}
          ${issuerTaxId ? `<div>Business / Tax ID: <strong>${escapeHtml(issuerTaxId)}</strong></div>` : ''}
          ${emergencyLine ? `<div>Secondary Contact: ${escapeHtml(emergencyLine)}</div>` : ''}
        </div>
      </div>
      <div class="doc-block">
        <div class="doc-title">Loan Agreement Statement</div>
        <div class="doc-ref">${escapeHtml(agreement.agreementReference)}</div>
        <span class="status-pill">${escapeHtml(badge.label)}</span>
        <div class="doc-date">Issued: ${escapeHtml(generatedDisplay)} &bull; v${agreement.agreementVersion || 1}</div>
      </div>
    </div>

    <!-- Counterparty & Contractual Dates -->
    <div class="info-grid">
      <div class="info-card">
        <h3>${escapeHtml(counterpartyRole)}</h3>
        <div class="kv"><span class="kv-k">Name</span><span class="kv-v">${escapeHtml(agreement.counterpartyName)}</span></div>
        ${agreement.counterpartyPhone ? `<div class="kv"><span class="kv-k">Phone</span><span class="kv-v">${escapeHtml(agreement.counterpartyPhone)}</span></div>` : ''}
        ${agreement.counterpartyEmail ? `<div class="kv"><span class="kv-k">Email</span><span class="kv-v">${escapeHtml(agreement.counterpartyEmail)}</span></div>` : ''}
        <div class="kv"><span class="kv-k">Category</span><span class="kv-v">${escapeHtml(agreementTypeLabel)}</span></div>
      </div>
      <div class="info-card">
        <h3>Schedule &amp; Terms</h3>
        <div class="kv"><span class="kv-k">Agreement Date</span><span class="kv-v">${escapeHtml(formatDateTimeDisplay(agreement.agreementDate))}</span></div>
        <div class="kv"><span class="kv-k">Original Due Date</span><span class="kv-v">${escapeHtml(originalDueDisplay)}</span></div>
        ${hasDueDateShift ? `<div class="kv"><span class="kv-k">Current Active Due Date</span><span class="kv-v" style="color:#4338ca;">${escapeHtml(activeDueDisplay)}</span></div>` : ''}
        <div class="kv"><span class="kv-k">Interest Terms</span><span class="kv-v">${escapeHtml(interestLabel)}</span></div>
        <div class="kv"><span class="kv-k">Frequency</span><span class="kv-v">${escapeHtml((agreement.repaymentFrequency || 'one_time').replace(/_/g, ' ').toUpperCase())}</span></div>
      </div>
    </div>

    <!-- Executive Balance KPIs -->
    <div class="kpi-strip">
      <div class="kpi-box">
        <div class="kpi-label">Principal</div>
        <div class="kpi-val">${escapeHtml(formatCurrency(balances.principalAmount, currency))}</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">Interest</div>
        <div class="kpi-val">${escapeHtml(formatCurrency(balances.agreedInterestAmount, currency))}</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">Penalties</div>
        <div class="kpi-val amber">${escapeHtml(formatCurrency(balances.penaltyAmount, currency))}</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">Total Paid</div>
        <div class="kpi-val green">${escapeHtml(formatCurrency(balances.totalPaid, currency))}</div>
      </div>
      <div class="kpi-box highlight">
        <div class="kpi-label">Remaining Balance</div>
        <div class="kpi-val">${escapeHtml(formatCurrency(balances.totalRemaining, currency))}</div>
      </div>
    </div>

    <!-- Component Breakdown Ledger -->
    <section class="section">
      <div class="section-head">
        <h2>Balance Breakdown Summary</h2>
        <span>Repayment Progress: ${balances.progressPercent}%</span>
      </div>
      <table class="data-table">
        <thead>
          <tr>
            <th>Component</th>
            <th class="num">Total Charged</th>
            <th class="num">Amount Paid</th>
            <th class="num">Remaining Balance</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td class="strong">Principal</td>
            <td class="num">${escapeHtml(formatCurrency(balances.principalAmount, currency))}</td>
            <td class="num green">${escapeHtml(formatCurrency(balances.principalPaid, currency))}</td>
            <td class="num strong">${escapeHtml(formatCurrency(balances.remainingPrincipal, currency))}</td>
          </tr>
          <tr>
            <td class="strong">Agreed Interest</td>
            <td class="num">${escapeHtml(formatCurrency(balances.agreedInterestAmount, currency))}</td>
            <td class="num green">${escapeHtml(formatCurrency(balances.interestPaid, currency))}</td>
            <td class="num strong">${escapeHtml(formatCurrency(balances.remainingInterest, currency))}</td>
          </tr>
          <tr>
            <td class="strong">Late Payment Penalties</td>
            <td class="num amber">${escapeHtml(formatCurrency(balances.penaltyAmount, currency))}</td>
            <td class="num green">${escapeHtml(formatCurrency(balances.penaltyPaid, currency))}</td>
            <td class="num strong amber">${escapeHtml(formatCurrency(balances.remainingPenalty, currency))}</td>
          </tr>
        </tbody>
        <tfoot>
          <tr>
            <td>Total Obligation</td>
            <td class="num">${escapeHtml(formatCurrency(balances.totalObligation, currency))}</td>
            <td class="num green">${escapeHtml(formatCurrency(balances.totalPaid, currency))}</td>
            <td class="num">${escapeHtml(formatCurrency(balances.totalRemaining, currency))}</td>
          </tr>
        </tfoot>
      </table>
    </section>

    ${rolloverRowsHtml}
    ${renewalRowsHtml}

    <!-- Detailed Payment History -->
    <section class="section">
      <div class="section-head">
        <h2>Repayment History</h2>
        <span>${agreementPayments.length} ${agreementPayments.length === 1 ? 'payment' : 'payments'}</span>
      </div>
      <table class="data-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Method &amp; Reference</th>
            <th class="num">Principal</th>
            <th class="num">Interest</th>
            <th class="num">Penalty</th>
            <th class="num">Total Paid</th>
          </tr>
        </thead>
        <tbody>
          ${paymentRowsHtml}
        </tbody>
      </table>
    </section>

    ${agreement.notes ? `
      <section class="section">
        <div class="section-head">
          <h2>Agreement Notes</h2>
        </div>
        <div class="notes-box">${escapeHtml(agreement.notes)}</div>
      </section>
    ` : ''}

    <div class="footer">
      <span>${escapeHtml(issuerPrimaryName)} &bull; Ref: ${escapeHtml(agreement.agreementReference)}</span>
      <span>A4 Statement generated on ${escapeHtml(generatedDisplay)}</span>
    </div>
  </div>
</body>
</html>`
}
