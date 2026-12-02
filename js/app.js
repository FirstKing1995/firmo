/* Firmo — partida, rotas e moldura (topo e barra inferior) */
(function () {
  const App = { emp: null, modo: 'real' };
  window.App = App;

  const misturar = (hex, alvo, p) => {
    const a = parseInt(hex.slice(1), 16), b = parseInt(alvo.slice(1), 16);
    const c = (s) => Math.round(((a >> s) & 255) * (1 - p) + ((b >> s) & 255) * p);
    return '#' + ((1 << 24) + (c(16) << 16) + (c(8) << 8) + c(0)).toString(16).slice(1);
  };
  App.aplicarTema = (emp) => {
    const cor = /^#[0-9a-f]{6}$/i.test((emp && emp.cor) || '') ? emp.cor : '#0f3d3a';
    const r = document.documentElement.style;
    r.setProperty('--cor', cor);
    r.setProperty('--cor-2', misturar(cor, '#ffffff', 0.15));
    r.setProperty('--cor-suave', misturar(cor, '#ffffff', 0.88));
    document.querySelector('meta[name="theme-color"]').setAttribute('content', cor);
  };

  App.recarregarEmpresa = async () => { App.emp = await DB.empresa(); App.aplicarTema(App.emp); montarMoldura(); };

  /* título: null = tela principal (mostra a marca); texto = subtela com botão voltar */
  let voltarPara = null;
  App.titulo = (texto, voltar) => {
    voltarPara = voltar || null;
    const marca = document.getElementById('topo-marca');
    const bv = document.getElementById('topo-voltar');
    if (texto) { marca.innerHTML = `<span>${U.esc(texto)}</span>`; bv.hidden = false; }
    else {
      const e = App.emp || {};
      marca.innerHTML = `${e.logo ? `<img src="${e.logo}" alt="">` : ''}<span>${U.esc(e.nome || 'Firmo')}</span>`;
      bv.hidden = true;
    }
    document.title = (texto ? texto + ' · ' : '') + ((App.emp && App.emp.nome) || 'Firmo');
  };

  App.ir = (hash, substituir) => {
    if (location.hash === hash) { desenhar(); return; }
    if (substituir) { history.replaceState(null, '', hash); desenhar(); } else location.hash = hash;
  };
  App.ligarLinks = (raiz) => {
    raiz.querySelectorAll('[data-ir]').forEach((b) => { b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); App.ir(b.dataset.ir); }; });
  };

  function abasBarra() {
    const mods = (App.emp && App.emp.modulos) || [];
    const perfil = (App.emp && App.emp.perfil) || 'prestador';
    const abas = [['#/inicio', 'inicio', 'Início'], ['#/docs', 'doc', perfil === 'loja' ? 'Vendas' : perfil === 'comida' ? 'Pedidos' : 'Documentos']];
    if (mods.includes('receber')) abas.push(['#/receber', 'caderno', 'A receber']);
    abas.push(['#/clientes', 'cliente', 'Clientes']);
    abas.push(['#/itens', 'caixa', perfil === 'prestador' ? 'Serviços' : 'Produtos']);
    abas.push(['#/mais', 'mais', 'Mais']);
    return abas;
  }

  function montarMoldura() {
    const barra = document.getElementById('barra');
    const topo = document.getElementById('topo');
    if (!App.emp) { barra.hidden = true; topo.hidden = true; document.getElementById('app').classList.add('sem-barra'); return; }
    topo.hidden = false; barra.hidden = false;
    document.getElementById('app').classList.remove('sem-barra');
    barra.innerHTML = abasBarra().map(([h, ic, rot]) => `<button data-h="${h}">${IC[ic]}<span>${rot}</span></button>`).join('');
    barra.querySelectorAll('button').forEach((b) => { b.onclick = () => App.ir(b.dataset.h); });
    document.getElementById('topo-voltar').innerHTML = IC.voltar;
    document.getElementById('topo-voltar').onclick = () => App.ir(voltarPara || '#/inicio');
    marcarBarra();
    SINC.mostrarEstado();
  }
  function marcarBarra() {
    const h = location.hash || '#/inicio';
    const raiz = '#/' + (h.slice(2).split(/[/?]/)[0] || 'inicio');
    const mapa = { '#/doc': '#/docs', '#/cliente': '#/clientes', '#/item': '#/itens', '#/admin': '#/mais' };
    const alvo = mapa[raiz] || raiz;
    document.querySelectorAll('#barra button').forEach((b) => b.classList.toggle('ativo', b.dataset.h === alvo));
  }

  async function desenhar() {
    const el = document.getElementById('app');
    let h = (location.hash || '').replace(/^#\/?/, '').split('?')[0];
    if (!App.emp && !['primeiro-uso'].includes(h)) h = 'boas-vindas';
    if (App.emp && (!h || h === 'boas-vindas' || h === 'primeiro-uso')) h = 'inicio';
    const partes = h.split('/');
    let nome = partes[0], params = partes.slice(1);
    if (nome === 'admin') { nome = 'admin/' + partes[1]; params = partes.slice(2); }
    const fn = T.rotas[nome] || T.rotas.inicio;
    try {
      el.innerHTML = '';
      await fn(el, params);
      if (!/^doc$/.test(nome) || params[0] !== 'novo') window.scrollTo(0, 0);
    } catch (e) {
      console.error(e);
      el.innerHTML = `<div class="vazio">${IC.alerta}<div>Algo deu errado nesta tela.</div><div class="mini">${U.esc(e.message)}</div></div>`;
    }
    marcarBarra();
  }
  App.desenhar = desenhar;

  App.sairDemo = () => { localStorage.removeItem('firmo-modo'); location.href = location.pathname; };

  async function iniciar() {
    const q = new URLSearchParams(location.search);
    const demo = q.get('demo');
    if (demo !== null) {
      App.modo = 'demo';
      await DB.abrir('firmo-demo');
      const perfil = R.PERFIS[demo] ? demo : 'prestador';
      const emp = await DB.empresa();
      if (!emp || emp.perfil !== perfil || q.has('novo')) { await DB.limparTudo(); await DEMO.carregar(perfil); }
      document.getElementById('faixa-demo').hidden = false;
      document.querySelector('[data-acao="sair-demo"]').onclick = App.sairDemo;
    } else {
      await DB.abrir('firmo');
      SINC.iniciar();
    }
    await App.recarregarEmpresa();
    window.addEventListener('hashchange', desenhar);
    await desenhar();
    if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  document.addEventListener('DOMContentLoaded', () => { iniciar().catch((e) => { console.error(e); document.getElementById('app').innerHTML = `<div class="vazio">Não foi possível abrir o Firmo neste navegador.<div class="mini">${U.esc(e.message)}</div></div>`; }); });
})();
