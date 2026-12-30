const fmt = (n) => `${new Intl.NumberFormat('ko-KR').format(Math.round(n || 0))}원`;
const fmtNum = (n) => new Intl.NumberFormat('ko-KR').format(Math.round(n || 0));
const parseNum = (v) => Number(String(v || '0').replace(/[^0-9.-]/g, '')) || 0;
const floor10 = (n) => (n > 0 ? Math.floor(n / 10) * 10 : 0);

function koreanWords(n) {
  const r = Math.round(Math.max(0, n || 0));
  if (r === 0) return '0원';
  const eok = Math.floor(r / 1e8);
  const man = Math.floor((r % 1e8) / 1e4);
  const won = r % 1e4;
  const parts = [];
  if (eok) parts.push(`${fmtNum(eok)}억`);
  if (man) parts.push(`${fmtNum(man)}만`);
  if (won) parts.push(`${fmtNum(won)}원`);
  return won ? parts.join(' ') : `${parts.join(' ')} 원`;
}

function progressiveTax(base) {
  if (base <= 0) return 0;
  if (base <= 14e6) return base * 0.06;
  if (base <= 50e6) return 840000 + (base - 14e6) * 0.15;
  if (base <= 88e6) return 6240000 + (base - 50e6) * 0.24;
  if (base <= 150e6) return 15360000 + (base - 88e6) * 0.35;
  if (base <= 300e6) return 37060000 + (base - 150e6) * 0.38;
  if (base <= 500e6) return 94060000 + (base - 300e6) * 0.4;
  if (base <= 1e9) return 174060000 + (base - 500e6) * 0.42;
  return 384060000 + (base - 1e9) * 0.45;
}

function calcSalary(annual, nonTax, dep, year) {
  const monthlyGross = Math.round(annual / 12);
  const taxable = Math.max(0, monthlyGross - nonTax);
  const npRate = year === 2026 ? 0.0475 : 0.05;
  const ltcRate = year === 2026 ? 0.1314 : 0.139;

  let np = 0;
  if (taxable > 0) {
    const base = Math.min(6590000, Math.max(410000, Math.floor(taxable / 1000) * 1000));
    np = floor10(base * npRate);
  }
  const hi = floor10(taxable * 0.03595);
  const ltc = floor10(hi * ltcRate);
  const ei = floor10(taxable * 0.009);

  let incTax = 0;
  if (taxable >= 1060000) {
    const ann = taxable * 12;
    let eid =
      ann <= 5e6
        ? ann * 0.7
        : ann <= 15e6
          ? 3500000 + (ann - 5e6) * 0.4
          : ann <= 45e6
            ? 7500000 + (ann - 15e6) * 0.15
            : ann <= 100e6
              ? 12000000 + (ann - 45e6) * 0.05
              : 14750000 + (ann - 100e6) * 0.02;
    eid = Math.min(20e6, eid);

    let spec = 0;
    if (dep === 1) {
      spec =
        ann <= 30e6
          ? 3100000 + ann * 0.04
          : ann <= 45e6
            ? 3100000 + ann * 0.04 - (ann - 30e6) * 0.05
            : ann <= 70e6
              ? 3100000 + ann * 0.015
              : ann <= 120e6
                ? 3100000 + ann * 0.005
                : 0;
    } else if (dep === 2) {
      spec =
        ann <= 30e6
          ? 3600000 + ann * 0.04
          : ann <= 45e6
            ? 3600000 + ann * 0.04 - (ann - 30e6) * 0.05
            : ann <= 70e6
              ? 3600000 + ann * 0.02
              : ann <= 120e6
                ? 3600000 + ann * 0.01
                : 0;
    } else {
      spec =
        ann <= 30e6
          ? 5000000 + ann * 0.07
          : ann <= 45e6
            ? 5000000 + ann * 0.07 - (ann - 30e6) * 0.05
            : ann <= 70e6
              ? 5000000 + ann * 0.05
              : ann <= 120e6
                ? 5000000 + ann * 0.03
                : 0;
      if (ann > 40e6) spec += (ann - 40e6) * 0.04;
    }
    const taxBase = Math.max(0, ann - eid - dep * 1500000 - np * 12 - spec);
    const calcTax = progressiveTax(taxBase);
    const rawCredit = calcTax <= 1300000 ? calcTax * 0.55 : 715000 + (calcTax - 1300000) * 0.3;
    const cap =
      ann <= 33e6
        ? 740000
        : ann <= 70e6
          ? Math.max(660000, 740000 - (ann - 33e6) * 0.008)
          : ann <= 120e6
            ? Math.max(500000, 660000 - (ann - 70e6) * 0.5)
            : Math.max(200000, 500000 - (ann - 120e6) * 0.5);
    incTax = floor10(Math.max(0, calcTax - Math.min(rawCredit, cap)) / 12);
  }
  const locTax = floor10(incTax * 0.1);
  const totalDed = np + hi + ltc + ei + incTax + locTax;
  return {
    monthlyGross,
    np,
    hiCare: hi + ltc,
    ei,
    tax: incTax + locTax,
    totalDed,
    net: Math.max(0, monthlyGross - totalDed),
  };
}

function calcFreelancer(amount, mode) {
  const fwd = (g) => {
    const it = floor10(g * 0.03);
    const lt = floor10(it * 0.1);
    return { gross: g, tax: it + lt, net: Math.max(0, g - it - lt) };
  };
  if (mode === 'gross_to_net') return fwd(amount);
  const approx = Math.round(amount / 0.967);
  if (fwd(approx).net === amount) return fwd(approx);
  for (let d = 1; d <= 40; d++) {
    if (fwd(approx + d).net === amount) return fwd(approx + d);
    if (fwd(Math.max(0, approx - d)).net === amount) return fwd(Math.max(0, approx - d));
  }
  return fwd(approx);
}

const state = {
  copyPayloads: { salary: '', fl: '', mw: '', fin: '' },
};

function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 1800);
}

function saveState(patch) {
  try {
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      chrome.storage.local.set(patch);
    } else {
      const prev = JSON.parse(localStorage.getItem('mt_ext') || '{}');
      localStorage.setItem('mt_ext', JSON.stringify({ ...prev, ...patch }));
    }
  } catch {
    // ignore storage errors
  }
}

function renderAll() {
  // 1. Salary
  const salYear = Number(document.getElementById('sal-year').value);
  const salDep = Number(document.getElementById('sal-dep').value);
  const salAnnual = Math.max(0, parseNum(document.getElementById('sal-annual').value));
  const salNontax = Math.max(0, parseNum(document.getElementById('sal-nontax').value));
  document.getElementById('sal-words').textContent = koreanWords(salAnnual);
  const s = calcSalary(salAnnual, salNontax, salDep, salYear);
  document.getElementById('sal-net').textContent = fmt(s.net);
  document.getElementById('sal-sub').textContent = `월 세전 ${fmt(s.monthlyGross)} · 공제 ${fmt(s.totalDed)}`;
  document.getElementById('sal-np').textContent = fmt(s.np);
  document.getElementById('sal-hi').textContent = fmt(s.hiCare);
  document.getElementById('sal-ei').textContent = fmt(s.ei);
  document.getElementById('sal-tx').textContent = fmt(s.tax);
  state.copyPayloads.salary = `[머니툴즈 ${salYear} 연봉] 연봉 ${koreanWords(salAnnual)} → 월 실수령 ${fmt(s.net)} (공제 ${fmt(s.totalDed)})`;

  // 2. Freelancer 3.3%
  const flMode = document.getElementById('fl-mode').value;
  const flAmt = Math.max(0, parseNum(document.getElementById('fl-amount').value));
  document.getElementById('fl-words').textContent = koreanWords(flAmt);
  const f = calcFreelancer(flAmt, flMode);
  if (flMode === 'gross_to_net') {
    document.getElementById('fl-lbl').textContent = '세전 계약 금액';
    document.getElementById('fl-res-lbl').textContent = '3.3% 공제 후 실수령액';
    document.getElementById('fl-res-main').textContent = fmt(f.net);
    document.getElementById('fl-res-sub').textContent = `원천징수 3.3%: -${fmt(f.tax)}`;
  } else {
    document.getElementById('fl-lbl').textContent = '원하는 실수령액';
    document.getElementById('fl-res-lbl').textContent = '청구할 세전 금액 (역산)';
    document.getElementById('fl-res-main').textContent = fmt(f.gross);
    document.getElementById('fl-res-sub').textContent = `3.3%(-${fmt(f.tax)}) 공제 후 입금 ${fmt(f.net)}`;
  }
  state.copyPayloads.fl = `[머니툴즈 3.3%] 세전 ${fmt(f.gross)} / 세금 -${fmt(f.tax)} / 실수령 ${fmt(f.net)}`;

  // 3. Minimum Wage
  const hourly = Math.max(0, parseNum(document.getElementById('mw-hourly').value));
  const daily = Math.max(0, Number(document.getElementById('mw-daily').value) || 0);
  const days = Math.max(0, Number(document.getElementById('mw-days').value) || 0);
  const weeklyH = daily * days;
  const holH = weeklyH >= 15 ? (Math.min(weeklyH, 40) / 40) * 8 : 0;
  const monthH = Math.round((weeklyH + holH) * (365 / 7 / 12));
  const monthPay = Math.round(hourly * monthH);
  const weekHolPay = Math.round(hourly * holH);
  document.getElementById('mw-warn').classList.toggle('hidden', hourly >= 10700);
  document.getElementById('mw-res-lbl').textContent = `월 예상 급여 (${holH > 0 ? '주휴 포함' : '주휴 미해당'} · ${monthH}시간)`;
  document.getElementById('mw-res-month').textContent = fmt(monthPay);
  document.getElementById('mw-res-sub').textContent = `1주 주휴수당 ${fmt(weekHolPay)} · 주 ${weeklyH}시간`;
  state.copyPayloads.mw = `[머니툴즈 시급계산] 시급 ${fmt(hourly)} (주 ${weeklyH}시간) → 월 ${fmt(monthPay)} (주휴 ${fmt(weekHolPay)}/주)`;

  // 4. Finance
  const finMode = document.getElementById('fin-mode').value;
  const finAmt = Math.max(0, parseNum(document.getElementById('fin-amt').value));
  const finRate = Math.max(0, Number(document.getElementById('fin-rate').value) || 0);
  const finYears = Math.max(1, Number(document.getElementById('fin-term').value) || 1);
  const finMonthly = Math.max(0, parseNum(document.getElementById('fin-monthly').value));
  document.getElementById('fin-words').textContent = koreanWords(finAmt);
  document.getElementById('fin-monthly-wrap').classList.toggle('hidden', finMode !== 'compound');

  if (finMode === 'loan') {
    document.getElementById('fin-amt-lbl').textContent = '대출 원금';
    document.getElementById('fin-rate-lbl').textContent = '연 이자율 (%)';
    const months = finYears * 12;
    const r = finRate / 100 / 12;
    const pay =
      r === 0 ? finAmt / months : (finAmt * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1);
    const totalInt = Math.max(0, Math.round(pay * months - finAmt));
    document.getElementById('fin-res-lbl').textContent = '매월 원리금균등 상환금';
    document.getElementById('fin-res-main').textContent = fmt(pay);
    document.getElementById('fin-res-sub').textContent = `총 이자 ${fmt(totalInt)} (${months}개월)`;
    state.copyPayloads.fin = `[머니툴즈 대출] ${koreanWords(finAmt)} / 연 ${finRate}% / ${finYears}년 → 월 ${fmt(pay)} (총이자 ${fmt(totalInt)})`;
  } else {
    document.getElementById('fin-amt-lbl').textContent = '초기 투자 원금';
    document.getElementById('fin-rate-lbl').textContent = '연 목표 수익률 (%)';
    const r = finRate / 100 / 12;
    let val = finAmt;
    let prin = finAmt;
    for (let m = 0; m < finYears * 12; m++) {
      val = val * (1 + r) + finMonthly;
      prin += finMonthly;
    }
    const profit = Math.max(0, Math.round(val - prin));
    document.getElementById('fin-res-lbl').textContent = `${finYears}년 후 예상 복리 자산`;
    document.getElementById('fin-res-main').textContent = fmt(val);
    document.getElementById('fin-res-sub').textContent = `원금 ${fmt(prin)} + 복리 수익 ${fmt(profit)}`;
    state.copyPayloads.fin = `[머니툴즈 복리] ${finYears}년 연 ${finRate}% → 최종 자산 ${fmt(val)} (수익 +${fmt(profit)})`;
  }

  saveState({ salAnnual, salYear, flAmt, hourly });
}

document.querySelectorAll('.tab-btn').forEach((btn) =>
  btn.addEventListener('click', () => {
    const key = btn.dataset.tab;
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
    document.querySelectorAll('.panel').forEach((p) => p.classList.toggle('hidden', p.id !== `tab-${key}`));
  })
);

document.querySelectorAll('[data-sal]').forEach((b) =>
  b.addEventListener('click', () => {
    document.getElementById('sal-annual').value = fmtNum(Number(b.dataset.sal));
    renderAll();
  })
);
document.querySelectorAll('[data-fl]').forEach((b) =>
  b.addEventListener('click', () => {
    document.getElementById('fl-amount').value = fmtNum(Number(b.dataset.fl));
    renderAll();
  })
);
document.querySelectorAll('[data-mw]').forEach((b) =>
  b.addEventListener('click', () => {
    document.getElementById('mw-hourly').value = fmtNum(Number(b.dataset.mw));
    renderAll();
  })
);

document.querySelectorAll('input, select').forEach((el) => {
  el.addEventListener('input', renderAll);
  if (el.getAttribute('inputmode') === 'numeric') {
    el.addEventListener('blur', () => {
      el.value = fmtNum(Math.max(0, parseNum(el.value)));
    });
  }
});

document.querySelectorAll('.copy-btn').forEach((btn) =>
  btn.addEventListener('click', async () => {
    const text = state.copyPayloads[btn.dataset.copy] || '';
    await navigator.clipboard?.writeText(text);
    showToast('클립보드에 복사되었습니다!');
  })
);

renderAll();
