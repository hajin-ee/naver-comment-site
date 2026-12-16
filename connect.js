/**
 * 연결(토큰) 공통 — 다섯 페이지가 같이 쓴다. 토큰은 이 브라우저(localStorage)에만 저장한다.
 * - 연결 안 된 기기: 어느 페이지를 열든 그 자리에서 연결 (2026-12-16 사용자 요청: 다른 컴·휴대폰에서도 보기)
 * - 연결된 기기: '📱 다른 기기 연결' → QR / 링크. 토큰은 주소의 # 뒤에 담겨 서버로 전송되지 않고, 열리는 즉시 주소창에서 지운다.
 */
(() => {
  const REPO = 'naver-comment-cloud'
  const get = (k) => localStorage.getItem(k), q = (s, el = document) => el.querySelector(s)
  const save = (token, owner) => { localStorage.setItem('ncc.token', token); localStorage.setItem('ncc.owner', owner); localStorage.setItem('ncc.repo', REPO) }
  for (const k of ['ncc2.token', 'ncc2.owner']) localStorage.removeItem(k)   // 옛 두 번째 계정 연결

  async function check(token) {
    const h = { Authorization: `Bearer ${token}`, 'X-GitHub-Api-Version': '2022-11-28', Accept: 'application/vnd.github+json' }
    const me = await fetch('https://api.github.com/user', { headers: h })
    if (!me.ok) throw new Error('토큰이 맞지 않거나 만료됐어요. 다시 복사해 주세요')
    const owner = (await me.json()).login
    const r = await fetch(`https://api.github.com/repos/${owner}/${REPO}/contents/state`, { headers: h, cache: 'no-store' })
    if (!r.ok) throw new Error(`${owner} 계정에서 ${REPO} 저장소를 읽을 수 없어요. 저장소를 골랐는지 확인해 주세요`)
    return owner
  }

  // 다른 기기에서 넘어온 연결
  const m = location.hash.match(/^#c=([A-Za-z0-9_]+)\.([A-Za-z0-9-]+)$/)
  if (m) {
    history.replaceState(null, '', location.pathname + location.search)
    if (!get('ncc.token') || get('ncc.token') === m[1] || confirm('이 기기는 이미 연결돼 있어요. 새로 받은 연결로 바꿀까요?')) save(m[1], m[2])
  }

  const css = document.createElement('style')
  css.textContent = `
    .cx-btn { margin: 0; padding: 6px 11px; border: 1px dashed var(--line); border-radius: 999px; background: transparent; color: var(--sub); font: inherit; font-size: 13px; cursor: pointer; white-space: nowrap; }
    .cx-in { display: block; width: 100%; box-sizing: border-box; margin: 10px 0; padding: 11px; font: inherit; font-size: 16px; color: var(--ink); background: var(--bg); border: 1px solid var(--line); border-radius: 10px; }
    .cx-err { color: var(--bad); margin: 8px 0 0; }
    #setup a { color: var(--accent); }
    dialog.cx { width: min(360px, calc(100vw - 28px)); box-sizing: border-box; border: 1px solid var(--line); border-radius: 16px; background: var(--card); color: var(--ink); padding: 18px; text-align: center; }
    dialog.cx::backdrop { background: rgba(0,0,0,.55); }
    dialog.cx h2 { margin: 0 0 6px; font-size: 17px; color: var(--ink); }
    .cx-qr { background: #fff; border-radius: 12px; padding: 14px; margin: 12px auto; width: 250px; max-width: 100%; box-sizing: border-box; }
    .cx-qr svg { display: block; width: 100%; height: auto; }
    .cx-row { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; margin-top: 12px; }`
  document.head.append(css)

  if (!get('ncc.token') || !get('ncc.owner')) {
    const p = new URLSearchParams({ name: '블로그·카페 사이트', description: '내 사이트 전용', expires_in: '90', contents: 'write' })
    if (location.hostname.endsWith('.github.io')) p.set('target_name', location.hostname.split('.')[0])
    q('#setup').innerHTML = `<h1>이 기기 연결하기</h1>
      <div class="card"><b>이미 연결된 기기가 있으면 (제일 쉬움)</b>
        <div class="sub" style="margin-top:6px">그 기기에서 이 사이트를 열고 맨 위 <b>📱 다른 기기 연결</b>을 누르세요.<br>휴대폰은 나온 QR을 카메라로 찍고, 컴퓨터는 링크를 복사해 여기서 열면 끝이에요.</div></div>
      <div class="card" style="margin-top:12px"><b>처음이면 열쇠(토큰) 하나 만들기</b>
        <ol><li><a href="https://github.com/settings/personal-access-tokens/new?${p}" target="_blank" rel="noopener"><b>👉 토큰 만들기 화면 열기</b></a> <span class="sub">(hajin-ee 계정으로)</span></li>
          <li><b>Repository access → Only select repositories</b>에서 <code>naver-comment-cloud</code>, <code>naver-cafe-agent</code> 두 개 고르기</li>
          <li><b>Permissions</b>에 <code>Contents</code>가 <b>Read and write</b>인지 확인</li>
          <li>맨 아래 <b>Generate token</b> → 나온 글자를 복사해서 아래에 붙여넣기</li></ol>
        <input class="cx-in" id="cxTok" type="password" autocomplete="off" placeholder="github_pat_…" aria-label="토큰">
        <button class="primary" id="cxGo">연결</button><p class="cx-err" id="cxErr" role="alert"></p></div>`
    q('#cxGo').onclick = async () => {
      const token = q('#cxTok').value.trim(), err = q('#cxErr')
      if (!/^[A-Za-z0-9_]+$/.test(token)) { err.textContent = '토큰을 붙여넣어 주세요'; return }
      q('#cxGo').disabled = true; err.textContent = '확인 중…'
      try { save(token, await check(token)); location.reload() } catch (e) { err.textContent = e.message; q('#cxGo').disabled = false }
    }
    return
  }

  const nav = q('.nav')
  const btn = document.createElement('button'); btn.className = 'cx-btn'; btn.textContent = '📱 다른 기기 연결'
  nav.append(btn)
  const dlg = document.createElement('dialog'); dlg.className = 'cx'; document.body.append(dlg)
  const close = () => { dlg.close(); dlg.innerHTML = '' }   // QR을 화면에 남겨 두지 않는다
  btn.onclick = () => {
    const link = `${location.origin}${location.pathname}#c=${get('ncc.token')}.${get('ncc.owner')}`
    const qr = qrcode(0, 'M'); qr.addData(link, 'Byte'); qr.make()
    dlg.innerHTML = `<h2>다른 기기 연결</h2><div class="sub">휴대폰 카메라로 찍으면 바로 연결돼요</div>
      <div class="cx-qr">${qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true })}</div>
      <div class="sub">⚠️ 이 QR과 링크는 <b>열쇠 그 자체</b>예요. 내 기기에만 쓰고 남에게 보내지 마세요.</div>
      <div class="cx-row"><button id="cxCopy">링크 복사 (다른 컴용)</button><button class="primary" id="cxClose">닫기</button></div>
      <div class="cx-row"><button id="cxOut" style="color:var(--bad)">이 기기 연결 해제</button></div>`
    q('#cxCopy', dlg).onclick = async (e) => { try { await navigator.clipboard.writeText(link); e.target.textContent = '복사했어요 ✓' } catch { prompt('아래 링크를 복사하세요', link) } }
    q('#cxClose', dlg).onclick = close
    q('#cxOut', dlg).onclick = () => { if (confirm('이 브라우저에서 연결을 해제할까요?')) { for (const k of ['ncc.token', 'ncc.owner', 'ncc.repo']) localStorage.removeItem(k); location.reload() } }
    dlg.showModal()
  }
  dlg.addEventListener('cancel', () => { dlg.innerHTML = '' })
})()
