/*
 * Firmo — sincronização com a planilha do cliente (Google Sheets), local-first.
 *
 * - Login: Google Identity Services, escopo drive.file (o app só enxerga os arquivos que ele criou).
 * - A planilha "Firmo - dados" é criada no Drive do cliente, uma aba por tabela.
 * - Sincronizar = ler todas as abas (1 chamada), juntar com o aparelho pelo id
 *   (vence o registro com "atualizado" mais novo) e regravar as abas (1 chamada).
 * - Sem GOOGLE_CLIENT_ID em js/config.js, nada disso liga: o sistema fica só no aparelho.
 *
 * ATENÇÃO: ainda não testado com uma conta real (falta criar o app OAuth da BRASA).
 */
(function () {
  const ESCOPO = 'https://www.googleapis.com/auth/drive.file';
  const NOME_PLANILHA = 'Firmo - dados';
  const CHAVE = 'firmo-planilha';
  const LIMITE_CELULA = 49000;

  let token = null, expira = 0, cliente = null, pendente = false, rodando = false, tempo = null, ouvindo = false;
  // o acesso vale cerca de 1 hora: guardado só nesta aba, para não pedir login a cada recarga
  try { const t = JSON.parse(sessionStorage.getItem('firmo-token') || 'null'); if (t && t.expira > Date.now()) { token = t.token; expira = t.expira; } } catch (e) { /* */ }
  const st = () => JSON.parse(localStorage.getItem(CHAVE) || 'null');
  const salvarSt = (o) => localStorage.setItem(CHAVE, JSON.stringify(Object.assign(st() || {}, o)));

  function carregarGis() {
    if (window.google && google.accounts && google.accounts.oauth2) return Promise.resolve();
    return new Promise((ok, erro) => {
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
      s.onload = ok; s.onerror = () => erro(new Error('Não foi possível falar com o Google. Confira a internet.'));
      document.head.appendChild(s);
    });
  }

  async function pedirToken(silencioso) {
    await carregarGis();
    return new Promise((ok, erro) => {
      cliente = google.accounts.oauth2.initTokenClient({
        client_id: FIRMO_CONFIG.GOOGLE_CLIENT_ID,
        scope: ESCOPO,
        callback: (r) => {
          if (r.error) { erro(new Error('O Google não liberou o acesso.')); return; }
          token = r.access_token; expira = Date.now() + (Number(r.expires_in) || 3600) * 1000 - 60000;
          sessionStorage.setItem('firmo-token', JSON.stringify({ token, expira }));
          ok(token);
        },
        error_callback: () => erro(new Error('Login cancelado.'))
      });
      cliente.requestAccessToken({ prompt: silencioso ? '' : 'consent' });
    });
  }
  const tokenValido = () => token && Date.now() < expira;

  async function api(url, opcoes = {}) {
    if (!tokenValido()) throw new Error('Entre com o Google de novo para sincronizar.');
    const r = await fetch(url, Object.assign({}, opcoes, { headers: Object.assign({ Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, opcoes.headers || {}) }));
    if (!r.ok) { const t = await r.text(); throw new Error('Google respondeu ' + r.status + ': ' + t.slice(0, 160)); }
    return r.status === 204 ? null : r.json();
  }

  async function acharPlanilha() {
    const q = encodeURIComponent(`name='${NOME_PLANILHA}' and mimeType='application/vnd.google-apps.spreadsheet' and trashed=false`);
    const r = await api(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,modifiedTime)&orderBy=modifiedTime desc`);
    return r.files && r.files[0] ? r.files[0].id : null;
  }
  async function criarPlanilha() {
    const r = await api('https://sheets.googleapis.com/v4/spreadsheets', {
      method: 'POST',
      body: JSON.stringify({ properties: { title: NOME_PLANILHA, locale: 'pt_BR' }, sheets: DB.TABELAS.map((t) => ({ properties: { title: t } })) })
    });
    return r.spreadsheetId;
  }

  /* registro <-> linha */
  const PRIMEIRAS = ['id', 'atualizado', 'excluido'];
  function paraLinhas(registros) {
    const chaves = new Set();
    registros.forEach((r) => Object.keys(r).forEach((k) => chaves.add(k)));
    const cab = PRIMEIRAS.concat([...chaves].filter((k) => !PRIMEIRAS.includes(k)).sort());
    const linhas = registros.map((r) => cab.map((k) => {
      let v = r[k];
      if (v == null) return '';
      if (typeof v === 'object') v = JSON.stringify(v);
      if (typeof v === 'string' && v.length > LIMITE_CELULA) return '';
      return v;
    }));
    return [cab].concat(linhas);
  }
  function deLinhas(valores) {
    if (!valores || valores.length < 2) return [];
    const cab = valores[0];
    return valores.slice(1).filter((l) => l[0]).map((l) => {
      const o = {};
      cab.forEach((k, i) => {
        let v = l[i];
        if (v === '' || v == null) return;
        if (typeof v === 'string' && /^[[{]/.test(v)) { try { v = JSON.parse(v); } catch (e) { /* texto */ } }
        if (k === 'excluido') v = v === true || v === 'TRUE' || v === 'true';
        o[k] = v;
      });
      return o;
    });
  }

  async function sincronizar() {
    const s = st();
    if (!s || !s.planilha) throw new Error('Nenhuma planilha ligada.');
    if (rodando) return;
    rodando = true; mostrarEstado('sincronizando');
    try {
      const ranges = DB.TABELAS.map((t) => 'ranges=' + encodeURIComponent(t)).join('&');
      const lido = await api(`https://sheets.googleapis.com/v4/spreadsheets/${s.planilha}/values:batchGet?${ranges}&valueRenderOption=UNFORMATTED_VALUE`);
      const dados = [];
      for (let i = 0; i < DB.TABELAS.length; i++) {
        const t = DB.TABELAS[i];
        const remoto = deLinhas((lido.valueRanges[i] || {}).values);
        const local = await DB.todos(t, true);
        const mapa = new Map(local.map((r) => [r.id, r]));
        for (const r of remoto) {
          const l = mapa.get(r.id);
          if (!l || String(r.atualizado || '') > String(l.atualizado || '')) {
            await DB.salvar(t, r, { silencioso: true, manterData: true });
            mapa.set(r.id, r);
          }
        }
        dados.push({ range: t, values: paraLinhas([...mapa.values()]) });
      }
      // regrava as abas (limpa antes para não sobrar linha velha)
      await api(`https://sheets.googleapis.com/v4/spreadsheets/${s.planilha}/values:batchClear`, { method: 'POST', body: JSON.stringify({ ranges: DB.TABELAS }) });
      await api(`https://sheets.googleapis.com/v4/spreadsheets/${s.planilha}/values:batchUpdate`, { method: 'POST', body: JSON.stringify({ valueInputOption: 'RAW', data: dados }) });
      pendente = false;
      salvarSt({ ultima: Date.now() });
      if (window.App && App.emp === null) await App.recarregarEmpresa();
    } finally { rodando = false; mostrarEstado(); }
  }

  /* entrar: devolve true se a planilha já tinha uma empresa (cliente voltando ou outro aparelho) */
  async function entrar() {
    if (!FIRMO_CONFIG.GOOGLE_CLIENT_ID) throw new Error('A ligação com o Google ainda não está configurada.');
    await pedirToken(false);
    let id = await acharPlanilha();
    if (!id) id = await criarPlanilha();
    salvarSt({ planilha: id, urlPlanilha: `https://docs.google.com/spreadsheets/d/${id}` });
    await sincronizar();
    ouvir();
    return !!(await DB.empresa());
  }

  function desligar() { localStorage.removeItem(CHAVE); sessionStorage.removeItem('firmo-token'); token = null; expira = 0; clearInterval(tempo); mostrarEstado(); }

  function agendar() {
    clearInterval(tempo);
    tempo = setInterval(() => { if (pendente && tokenValido() && navigator.onLine) sincronizar().catch(() => mostrarEstado()); }, FIRMO_CONFIG.SINC_INTERVALO);
  }

  let espera = null;
  function iniciar() {
    if (!FIRMO_CONFIG.GOOGLE_CLIENT_ID || !st()) return;
    ouvir();
    // ao abrir, puxa o que mudou em outros aparelhos (se o acesso ainda vale)
    if (tokenValido() && navigator.onLine) setTimeout(() => sincronizar().then(() => window.App && App.desenhar && App.desenhar()).catch(() => mostrarEstado()), 800);
  }
  function ouvir() {
    if (ouvindo) return;
    ouvindo = true;
    DB.aoMudar(() => {
      pendente = true; mostrarEstado();
      clearTimeout(espera);
      espera = setTimeout(() => { if (tokenValido() && navigator.onLine) sincronizar().catch(() => mostrarEstado()); }, 4000);
    });
    window.addEventListener('online', () => { if (pendente && tokenValido()) sincronizar().catch(() => mostrarEstado()); });
    agendar();
  }

  function mostrarEstado(fase) {
    const el = document.getElementById('topo-sinc');
    if (!el) return;
    if (!window.App || App.modo === 'demo' || !FIRMO_CONFIG.GOOGLE_CLIENT_ID) { el.innerHTML = ''; return; }
    const s = st();
    if (!s) { el.innerHTML = `${IC.nuvemOff}<span>neste aparelho</span>`; el.onclick = () => App.ir('#/admin/dados'); return; }
    let txt = 'salvo';
    if (fase === 'sincronizando') txt = 'salvando...';
    else if (!navigator.onLine) txt = 'sem internet';
    else if (pendente && !tokenValido()) txt = 'toque para salvar';
    else if (pendente) txt = 'pendente';
    el.innerHTML = `${IC.nuvem}<span>${txt}</span>`;
    el.onclick = async () => {
      try { if (!tokenValido()) await pedirToken(true); await sincronizar(); U.aviso('Sincronizado.'); }
      catch (e) { U.aviso(e.message); }
    };
  }

  window.SINC = {
    entrar, sincronizar, desligar, iniciar, mostrarEstado,
    estado: () => Object.assign({ ligado: !!st() }, st() || {})
  };
})();
