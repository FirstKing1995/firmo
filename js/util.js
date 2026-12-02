/* Firmo — utilidades comuns */
(function () {
  const U = {};

  U.id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  U.agora = () => new Date().toISOString();
  U.hoje = () => U.dataISO(new Date());
  U.dataISO = (d) => {
    const x = new Date(d);
    return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
  };
  U.somarDias = (iso, dias) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + Number(dias || 0)); return U.dataISO(d); };
  U.somarMeses = (iso, meses) => { const d = new Date(iso + 'T12:00:00'); d.setMonth(d.getMonth() + Number(meses || 0)); return U.dataISO(d); };
  U.dataBR = (iso) => { if (!iso) return ''; const [a, m, d] = String(iso).slice(0, 10).split('-'); return `${d}/${m}/${a}`; };
  U.diasEntre = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 86400000);

  U.num = (v) => {
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    if (v == null || v === '') return 0;
    let s = String(v).trim().replace(/[^\d,.-]/g, '');
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    const n = parseFloat(s);
    return isFinite(n) ? n : 0;
  };
  U.r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
  U.dinheiro = (n) => (Number(n) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  U.numBR = (n, casas = 2) => (Number(n) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: casas });

  U.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  U.soDigitos = (s) => String(s || '').replace(/\D/g, '');
  U.normal = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

  U.telefoneWa = (tel) => {
    let d = U.soDigitos(tel);
    if (!d) return '';
    if (d.length <= 11) d = '55' + d;
    return d;
  };
  U.abrirWhatsApp = (tel, texto) => {
    const n = U.telefoneWa(tel);
    const url = 'https://wa.me/' + n + '?text=' + encodeURIComponent(texto);
    window.open(url, '_blank', 'noopener');
  };

  /* valor por extenso (reais e centavos) */
  const UN = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
  const DZ = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
  const CT = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];
  function ate999(n) {
    if (n === 0) return '';
    if (n === 100) return 'cem';
    const c = Math.floor(n / 100), r = n % 100, p = [];
    if (c) p.push(CT[c]);
    if (r) {
      if (r < 20) p.push(UN[r]);
      else { const d = Math.floor(r / 10), u = r % 10; p.push(u ? DZ[d] + ' e ' + UN[u] : DZ[d]); }
    }
    return p.join(' e ');
  }
  function inteiro(n) {
    if (n === 0) return 'zero';
    const grupos = [['', ''], ['mil', 'mil'], ['milhão', 'milhões'], ['bilhão', 'bilhões']];
    const partes = []; let i = 0;
    while (n > 0 && i < grupos.length) {
      const g = n % 1000;
      if (g) {
        let t = (i === 1 && g === 1) ? 'mil' : ate999(g) + (i ? ' ' + (g === 1 ? grupos[i][0] : grupos[i][1]) : '');
        partes.unshift({ t, g });
      }
      n = Math.floor(n / 1000); i++;
    }
    return partes.map((p, k) => {
      if (k === 0) return p.t;
      const liga = (p.g < 100 || p.g % 100 === 0) ? ' e ' : ' ';
      return liga + p.t;
    }).join('');
  }
  U.extenso = (valor) => {
    const v = U.r2(Math.abs(valor));
    const r = Math.floor(v), c = Math.round((v - r) * 100);
    const partes = [];
    if (r) partes.push(inteiro(r) + (r === 1 ? ' real' : (r % 1000000 === 0 ? ' de reais' : ' reais')));
    if (c) partes.push(inteiro(c) + (c === 1 ? ' centavo' : ' centavos'));
    return partes.length ? partes.join(' e ') : 'zero real';
  };

  /* imagem: reduz e devolve dataURL (JPEG) */
  U.reduzirImagem = (arquivo, lado = 600, qualidade = 0.8) => new Promise((ok, erro) => {
    const leitor = new FileReader();
    leitor.onerror = erro;
    leitor.onload = () => {
      const img = new Image();
      img.onerror = erro;
      img.onload = () => {
        const esc = Math.min(1, lado / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * esc); c.height = Math.round(img.height * esc);
        const g = c.getContext('2d');
        g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
        g.drawImage(img, 0, 0, c.width, c.height);
        ok(c.toDataURL('image/jpeg', qualidade));
      };
      img.src = leitor.result;
    };
    leitor.readAsDataURL(arquivo);
  });

  /* avisos e janelas */
  let tAviso;
  U.aviso = (txt) => {
    const el = document.getElementById('aviso');
    el.textContent = txt; el.hidden = false;
    clearTimeout(tAviso); tAviso = setTimeout(() => { el.hidden = true; }, 2800);
  };
  U.abrirJanela = (titulo, html, aoMontar) => {
    const camada = document.getElementById('camada');
    camada.innerHTML = `<div class="janela" role="dialog" aria-modal="true"><div class="janela-topo"><h2>${U.esc(titulo)}</h2><button class="fechar" type="button" aria-label="Fechar">${window.IC ? IC.x : 'x'}</button></div><div class="janela-corpo">${html}</div></div>`;
    camada.hidden = false;
    const fechar = () => { camada.hidden = true; camada.innerHTML = ''; };
    camada.querySelector('.fechar').onclick = fechar;
    camada.onclick = (e) => { if (e.target === camada) fechar(); };
    if (aoMontar) aoMontar(camada.querySelector('.janela-corpo'), fechar);
    return fechar;
  };
  U.confirmar = (texto, rotuloSim = 'Confirmar', perigo = false) => new Promise((ok) => {
    U.abrirJanela('Confirme', `<p>${U.esc(texto)}</p><div class="botoes"><button class="btn linha" data-r="0">Voltar</button><button class="btn ${perigo ? 'perigo' : ''}" data-r="1">${U.esc(rotuloSim)}</button></div>`, (el, fechar) => {
      el.querySelectorAll('[data-r]').forEach((b) => { b.onclick = () => { fechar(); ok(b.dataset.r === '1'); }; });
    });
  });

  /* formulário -> objeto */
  U.lerForm = (form) => {
    const o = {};
    form.querySelectorAll('[name]').forEach((el) => {
      if (el.type === 'checkbox') o[el.name] = el.checked;
      else o[el.name] = el.value;
    });
    return o;
  };

  window.U = U;
})();
