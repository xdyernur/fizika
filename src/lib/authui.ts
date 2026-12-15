// Вход и регистрация (общий код для /login/ и двух страниц регистрации: ученик и учитель).
import { h, fill, busy, errText } from './dom';

export type Mode = 'login' | 'student' | 'teacher';
const REG = 'fz-reg'; // что человек выбрал на странице регистрации (роль, места, код класса) до подтверждения почты

export const loader = (text: string) => h('div', { class: 'loading', role: 'status' }, h('span', { class: 'spin', 'aria-hidden': 'true' }), h('span', {}, text));

const CAP = '<path d="M2 9l10-5 10 5-10 5-10-5z"/><path d="M6 11v5c3 2.5 9 2.5 12 0v-5"/><path d="M22 9v6"/>';
const ALERT = '<path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>';
const BOARD = '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M7 12l3-3 2 2 4-4"/><path d="M12 16v4M8 20h8"/>';
export async function mountAuth(app: HTMLElement, mode: Mode) {
  const L = JSON.parse(app.dataset.l!);
  const home = app.dataset.base!;
  const a = await import('./account');
  // Письма Firebase (подтверждение почты, сброс пароля) на языке страницы: так они реже попадают в спам.
  a.auth.languageCode = ['ru', 'en'].includes(document.documentElement.lang) ? document.documentElement.lang : 'kk';
  // После входа: туда, куда человек шёл (?next=/fizika/kk/5/), иначе в кабинет.
  const nx = new URLSearchParams(location.search).get('next') || '';
  const base = home.replace(/\/(kk|ru|en)$/, '');
  const safe = nx.startsWith(base + '/') && !nx.startsWith('//') && !/\/(login|register\/\w+)\/?$/.test(nx);
  const go = (role: string) => location.replace(safe ? nx : `${home}/${role === 'teacher' ? 'teacher' : 'cabinet'}/`);
  const msg = h('p', { class: 'msg err', role: 'alert' });
  const show = (...kids: (Node | string | null)[]) => { app.replaceChildren(...kids.filter(Boolean) as Node[]); };
  const fail = (e: any) => { msg.className = 'msg err'; msg.textContent = errText(e, L); };
  const pend = (): { role?: string; seats?: number; code?: string } => { try { return JSON.parse(localStorage.getItem(REG) || '{}'); } catch { return {}; } };
  const setPend = (v: object | null) => { try { v ? localStorage.setItem(REG, JSON.stringify(v)) : localStorage.removeItem(REG); } catch {} };
  const link = (href: string, text: string) => h('a', { class: 'linkb', href }, text);

  app.replaceChildren(loader(L.wait));
  let u: any;
  try { u = await a.waitUser(); } catch (e) { show(msg); return fail(e); }
  if (u) return next(u);
  mode === 'login' ? login('in') : register(mode);

  // Шаг после входа: подтверждение почты → роль (из страницы регистрации или выбором) → кабинет.
  async function next(u: any) {
    if (!a.verified(u)) return verify(u);
    show(loader(L.wait));
    try {
      const p = await a.getProfile(u.uid);
      if (p) { setPend(null); return go(p.role); }
      const r = pend();
      const name = (u.displayName || '').trim();
      if ((r.role === 'student' || (r.role === 'teacher' && r.seats)) && name) {
        const prof = await a.createProfile(u, r.role as any, name, r.role === 'teacher' ? r.seats : undefined);
        setPend(null);
        if (prof.role === 'student' && r.code) await a.joinClass(u, prof, r.code).catch(() => null);
        return go(prof.role);
      }
      roles(u);
    } catch (e) { show(msg); fail(e); }
  }

  function gBtn(text: string, before?: () => boolean) {
    const g: HTMLButtonElement = h('button', { class: 'gbtn', type: 'button', onclick: () => {
      msg.textContent = '';
      if (before && !before()) return;
      busy(g, async () => { try { const u = await a.googleSignIn(); if (u) await next(u); } catch (e) { fail(e); } });
    } }, gIcon(), text);
    return g;
  }
  function passFld(pass: HTMLInputElement) { return h('label', { class: 'fld' }, h('span', {}, L.pass, ' ', h('small', {}, `(${L.passHint})`)), pass); }

  // Страница входа: «Вход» и «Регистрация» (выбор: ученик или учитель → своя страница).
  function login(tab: 'in' | 'up') {
    msg.textContent = '';
    const seg = h('div', { class: 'seg', role: 'tablist' },
      h('button', { type: 'button', class: tab === 'in' ? 'on' : '', role: 'tab', 'aria-selected': String(tab === 'in'), onclick: () => login('in') }, L.login),
      h('button', { type: 'button', class: tab === 'up' ? 'on' : '', role: 'tab', 'aria-selected': String(tab === 'up'), onclick: () => login('up') }, L.register));
    if (tab === 'up') {
      const q = location.search;
      return show(seg, h('h2', {}, L.regAs), h('p', { class: 'sub' }, L.regAsP),
        h('div', { class: 'roles' },
          h('a', { class: 'role', href: `${home}/register/student/${q}` }, ico(CAP), h('div', {}, h('b', {}, L.student), h('span', {}, L.studentP))),
          h('a', { class: 'role t', href: `${home}/register/teacher/${q}` }, ico(BOARD), h('div', {}, h('b', {}, L.teacher), h('span', {}, L.teacherP)))));
    }
    const email = h('input', { class: 'inp', type: 'email', autocomplete: 'email', required: true, inputmode: 'email' });
    const pass = h('input', { class: 'inp', type: 'password', autocomplete: 'current-password', required: true, minLength: 6 });
    const submit = h('button', { class: 'btn', type: 'submit' }, L.doLogin);
    const f = h('form', { class: 'box', style: 'gap:14px', onsubmit: (e: Event) => { e.preventDefault(); busy(submit, async () => {
      msg.textContent = '';
      try { await next(await a.emailSignIn(email.value.trim(), pass.value)); } catch (e) { fail(e); }
    }); } },
      h('label', { class: 'fld' }, L.email, email), passFld(pass), msg, submit,
      h('button', { type: 'button', class: 'linkb', onclick: async () => {
        if (!email.value.includes('@')) { msg.className = 'msg err'; msg.textContent = L.errEmail; email.focus(); return; }
        try { await a.resetPassword(email.value.trim()); msg.className = 'msg ok'; msg.textContent = L.resetSent; } catch (e) { fail(e); }
      } }, L.forgot));
    show(seg, gBtn(L.google), h('div', { class: 'or' }, L.orEmail), f);
  }

  // Страница регистрации ученика или учителя.
  function register(role: 'student' | 'teacher') {
    msg.textContent = '';
    const T = role === 'teacher';
    const name = h('input', { class: 'inp', autocomplete: 'name', placeholder: L.namePh, maxLength: 60, required: true });
    const email = h('input', { class: 'inp', type: 'email', autocomplete: 'email', required: true, inputmode: 'email' });
    const pass = h('input', { class: 'inp', type: 'password', autocomplete: 'new-password', required: true, minLength: 6 });
    const seats = h('input', { class: 'inp', type: 'number', min: 1, max: 1000, inputmode: 'numeric', placeholder: '25' });
    const code = h('input', { class: 'inp code', maxLength: 8, autocomplete: 'off', autocapitalize: 'characters', spellcheck: false, placeholder: 'ABC123' });
    const submit = h('button', { class: 'btn', type: 'submit' }, L.doRegister);
    // Проверка полей, нужных для роли; запоминаем выбор до подтверждения почты.
    const ready = (needName: boolean) => {
      if (needName && !name.value.trim()) { msg.className = 'msg err'; msg.textContent = L.errName; name.focus(); return false; }
      const n = Math.round(Number(seats.value));
      if (T && !(n >= 1 && n <= 1000)) { msg.className = 'msg err'; msg.textContent = L.errSeats; seats.focus(); return false; }
      setPend(T ? { role, seats: n } : { role, code: a.normCode(code.value) || undefined });
      return true;
    };
    const f = h('form', { class: 'box', style: 'gap:14px', onsubmit: (e: Event) => { e.preventDefault(); msg.textContent = '';
      if (!ready(true)) return;
      busy(submit, async () => {
        try { await next(await a.emailSignUp(email.value.trim(), pass.value, name.value.trim())); } catch (e) { fail(e); }
      }); } },
      h('label', { class: 'fld' }, L.name, name),
      T ? h('label', { class: 'fld' }, L.seatsQ, h('small', {}, L.seatsHint), seats) : null,
      h('label', { class: 'fld' }, L.email, email), passFld(pass),
      T ? null : h('label', { class: 'fld' }, h('span', {}, L.code, ' ', h('small', {}, `(${L.codeOpt})`)), code),
      T ? h('p', { class: 'sub note' }, L.teacherNote) : null,
      msg, submit);
    show(
      h('div', { class: T ? 'reg-h t' : 'reg-h' }, ico(T ? BOARD : CAP), h('h2', {}, T ? L.regTeacher : L.regStudent)),
      gBtn(L.googleUp, () => ready(false)), h('div', { class: 'or' }, L.orEmail), f,
      h('div', { class: 'reg-links' },
        link(`${home}/login/${location.search}`, L.haveAcc),
        link(`${home}/register/${T ? 'student' : 'teacher'}/${location.search}`, T ? L.imStudent : L.imTeacher)));
  }

  function verify(u: any) {
    msg.textContent = '';
    const done = h('button', { class: 'btn', type: 'button', onclick: () => busy(done, async () => {
      try { await u.reload(); if (a.verified(a.auth.currentUser!)) { await a.auth.currentUser!.getIdToken(true); return next(a.auth.currentUser); }
        msg.className = 'msg err'; msg.textContent = L.notYet; } catch (e) { fail(e); }
    }) }, L.verifyDone);
    const again = h('button', { class: 'btn ghost', type: 'button', onclick: () => busy(again, async () => {
      try { await a.resendVerification(); msg.className = 'msg ok'; msg.textContent = L.resent; } catch (e) { fail(e); }
    }) }, L.verifyResend);
    show(h('h2', {}, L.verifyT), h('p', { class: 'sub' }, fill(L.verifyP, { email: u.email })),
      h('div', { class: 'warn', role: 'note' }, ico(ALERT), h('p', {}, h('b', {}, L.spamWarnT), ' ', L.spamTip)), msg, done, again,
      h('button', { type: 'button', class: 'linkb', onclick: async () => { await a.signOut(); mode === 'login' ? login('in') : register(mode); } }, L.logout));
  }

  // Запасной путь: вошёл через Google на странице входа, а профиля ещё нет.
  function roles(u: any) {
    msg.textContent = '';
    let role = '';
    const name = h('input', { class: 'inp', autocomplete: 'name', placeholder: L.namePh, maxLength: 60, value: u.displayName || '' });
    const seats = h('input', { class: 'inp', type: 'number', min: 1, max: 1000, inputmode: 'numeric', placeholder: '25' });
    const seatsF = h('label', { class: 'fld', hidden: true }, L.seatsQ, h('small', {}, L.seatsHint), seats);
    const pick = (r: string) => { role = r; seatsF.hidden = r !== 'teacher'; s.classList.toggle('on', r === 'student'); t.classList.toggle('on', r === 'teacher'); s.setAttribute('aria-pressed', String(r === 'student')); t.setAttribute('aria-pressed', String(r === 'teacher')); };
    const s = h('button', { type: 'button', class: 'role', 'aria-pressed': 'false', onclick: () => pick('student') }, ico(CAP), h('div', {}, h('b', {}, L.student), h('span', {}, L.studentP)));
    const t = h('button', { type: 'button', class: 'role t', 'aria-pressed': 'false', onclick: () => pick('teacher') }, ico(BOARD), h('div', {}, h('b', {}, L.teacher), h('span', {}, L.teacherP)));
    const ok = h('button', { class: 'btn', type: 'button', onclick: () => busy(ok, async () => {
      if (!role) { msg.className = 'msg err'; msg.textContent = L.roleT; return; }
      if (!name.value.trim()) { msg.className = 'msg err'; msg.textContent = L.errName; name.focus(); return; }
      const n = Math.round(Number(seats.value));
      if (role === 'teacher' && !(n >= 1 && n <= 1000)) { msg.className = 'msg err'; msg.textContent = L.errSeats; seats.focus(); return; }
      try { const p = await a.createProfile(u, role as any, name.value, role === 'teacher' ? n : undefined); setPend(null); go(p.role); } catch (e) { fail(e); }
    }) }, L.cont);
    const r = pend().role;
    if (r === 'student' || r === 'teacher') pick(r);
    show(h('h2', {}, L.roleT), h('p', { class: 'sub' }, L.roleP), h('div', { class: 'roles' }, s, t), h('label', { class: 'fld' }, L.name, name), seatsF, msg, ok);
  }
}

function ico(d: string) {
  const i = document.createElement('i'); i.setAttribute('aria-hidden', 'true');
  i.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  return i;
}
function gIcon() {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('width', '20'); s.setAttribute('height', '20'); s.setAttribute('viewBox', '0 0 48 48'); s.setAttribute('aria-hidden', 'true');
  s.innerHTML = '<path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/>';
  return s;
}
