/* Firmo — clientes, produtos/serviços (com estoque) e a receber / fiado */
(function () {
  window.T = window.T || { rotas: {} };
  const rota = (nome, fn) => { T.rotas[nome] = fn; };

  /* ---------- clientes ---------- */
  rota('clientes', async (el) => {
    App.titulo(null);
    const [clientes, docs, pags] = await Promise.all([DB.todos('clientes'), DB.todos('documentos'), DB.todos('pagamentos')]);
    clientes.sort((a, b) => a.nome.localeCompare(b.nome));
    const saldoCli = (id) => docs.filter((d) => d.clienteId === id && R.contaComoVenda(d)).reduce((s, d) => s + Math.max(0, R.saldoDoc(d, pags)), 0);
    el.innerHTML = `<h1>Clientes</h1>
      <div class="busca">${IC.busca}<input id="q" placeholder="Buscar por nome ou telefone"></div>
      <button class="btn sec cheio" data-ir="#/cliente/novo" style="margin-bottom:12px">${IC.soma} Novo cliente</button>
      <div class="lista" id="l"></div>`;
    const desenhar = () => {
      const q = U.normal(el.querySelector('#q').value);
      const r = clientes.filter((c) => !q || U.normal(c.nome + ' ' + (c.telefone || '')).includes(q));
      el.querySelector('#l').innerHTML = r.map((c) => { const s = saldoCli(c.id); return `<button class="linha-item" data-ir="#/cliente/${c.id}">${IC.cliente}<span class="meio"><span class="titulo">${U.esc(c.nome)}</span><span class="detalhe">${U.esc(c.telefone || '')}</span></span>${s > 0.009 ? `<span class="valor" style="color:var(--alerta)">${U.dinheiro(s)}</span>` : ''}</button>`; }).join('') || `<div class="vazio">${IC.cliente}<div>Nenhum cliente.</div></div>`;
      App.ligarLinks(el.querySelector('#l'));
    };
    el.querySelector('#q').oninput = desenhar; desenhar(); App.ligarLinks(el);
  });

  rota('cliente', async (el, [id, modo]) => {
    const novo = id === 'novo';
    const c = novo ? {} : await DB.pegar('clientes', id);
    if (!c) { el.innerHTML = '<div class="vazio">Cliente não encontrado.</div>'; return; }
    if (novo || modo === 'editar') {
      App.titulo(novo ? 'Novo cliente' : 'Editar cliente', novo ? '#/clientes' : '#/cliente/' + id);
      el.innerHTML = `<form class="cartao" id="f">
        <div class="campo"><label>Nome</label><input name="nome" required value="${U.esc(c.nome)}"></div>
        <div class="duas"><div class="campo"><label>WhatsApp</label><input name="telefone" inputmode="tel" value="${U.esc(c.telefone)}"></div>
        <div class="campo"><label>CPF ou CNPJ</label><input name="documento" value="${U.esc(c.documento)}"></div></div>
        <div class="campo"><label>Endereço</label><input name="endereco" value="${U.esc(c.endereco)}"></div>
        <div class="campo"><label>E-mail</label><input name="email" type="email" value="${U.esc(c.email)}"></div>
        <div class="campo"><label>Anotações</label><textarea name="obs">${U.esc(c.obs)}</textarea></div>
        <button class="btn cheio">Salvar</button></form>`;
      el.querySelector('#f').onsubmit = async (e) => { e.preventDefault(); const s = await DB.salvar('clientes', Object.assign(c, U.lerForm(e.target))); U.aviso('Salvo.'); App.ir('#/cliente/' + s.id, true); };
      return;
    }
    App.titulo(c.nome, '#/clientes');
    const [docs, pags] = await Promise.all([DB.todos('documentos'), DB.todos('pagamentos')]);
    const meus = docs.filter((d) => d.clienteId === c.id).sort((a, b) => (b.data || '').localeCompare(a.data || ''));
    const abertos = meus.filter((d) => R.contaComoVenda(d)).map((d) => ({ doc: d, sit: R.situacao(d, pags) })).filter((x) => x.sit.saldo > 0.009);
    const saldo = abertos.reduce((s, x) => s + x.sit.saldo, 0);
    const comprado = meus.filter((d) => R.contaComoVenda(d)).reduce((s, d) => s + R.totais(d).total, 0);
    const mods = App.emp.modulos || [];
    el.innerHTML = `<div class="cartao"><h1 style="margin:0">${U.esc(c.nome)}</h1>
        <p class="mini">${[c.telefone, c.documento, c.endereco].filter(Boolean).map(U.esc).join(' · ')}</p>
        ${c.obs ? `<p class="sub">${U.esc(c.obs)}</p>` : ''}
        <div class="numeros" style="grid-template-columns:1fr 1fr"><div class="numero"><b>${U.dinheiro(comprado)}</b><span>Total comprado</span></div><div class="numero"><b style="color:${saldo > 0.009 ? 'var(--alerta)' : 'inherit'}">${U.dinheiro(saldo)}</b><span>Em aberto</span></div></div>
        <div class="botoes">${c.telefone ? `<button class="btn linha" id="whats">${IC.whats} WhatsApp</button>` : ''}${saldo > 0.009 && c.telefone ? `<button class="btn" id="cobrar">Cobrar tudo</button>` : ''}<button class="btn linha" data-ir="#/cliente/${c.id}/editar">${IC.editar} Editar</button></div>
        <div class="botoes">${['orcamento', 'os', 'pedido', 'venda'].filter((t) => mods.includes(t)).map((t) => `<button class="btn sec" data-ir="#/doc/novo/${t}?cliente=${c.id}">${IC.soma} ${R.TIPOS[t].nome}</button>`).join('')}</div>
      </div>
      <h2>Histórico</h2><div class="lista">${meus.map((d) => T.linhaDoc(d, R.TIPOS[d.tipo].nome + ' ' + String(d.numero).padStart(4, '0'), pags)).join('') || '<div class="vazio">Nada ainda.</div>'}</div>
      <div class="botoes" style="margin-top:20px"><button class="btn perigo" id="excluir">${IC.lixo} Excluir cliente</button></div>`;
    const on = (i, fn) => { const b = el.querySelector('#' + i); if (b) b.onclick = fn; };
    on('whats', () => U.abrirWhatsApp(c.telefone, `Olá, ${c.nome.split(' ')[0]}!`));
    on('cobrar', () => T.cobrar(c, abertos));
    on('excluir', async () => {
      if (meus.length) { U.aviso('Este cliente tem documentos. Exclua-os antes.'); return; }
      if (await U.confirmar('Excluir este cliente?', 'Excluir', true)) { await DB.excluir('clientes', c.id); App.ir('#/clientes'); }
    });
    App.ligarLinks(el);
  });

  /* ---------- produtos e serviços ---------- */
  rota('itens', async (el) => {
    App.titulo(null);
    const estoqueOn = (App.emp.modulos || []).includes('estoque');
    const [itens, movs] = await Promise.all([DB.todos('itens'), DB.todos('movimentos')]);
    itens.sort((a, b) => (a.categoria || '').localeCompare(b.categoria || '') || a.nome.localeCompare(b.nome));
    const valorEstoque = estoqueOn ? itens.filter((i) => i.controlaEstoque).reduce((s, i) => s + Math.max(0, R.estoqueItem(i.id, movs)) * U.num(i.custo || i.preco), 0) : 0;
    el.innerHTML = `<h1>Produtos e serviços</h1>
      ${estoqueOn ? `<p class="sub">Valor do estoque (pelo custo): <b>${U.dinheiro(valorEstoque)}</b></p>` : ''}
      <div class="busca">${IC.busca}<input id="q" placeholder="Buscar"></div>
      <button class="btn sec cheio" data-ir="#/item/novo" style="margin-bottom:12px">${IC.soma} Novo produto ou serviço</button>
      <div class="lista" id="l"></div>`;
    const desenhar = () => {
      const q = U.normal(el.querySelector('#q').value);
      const r = itens.filter((i) => !q || U.normal(i.nome + ' ' + (i.categoria || '') + ' ' + (i.codigo || '')).includes(q));
      el.querySelector('#l').innerHTML = r.map((i) => {
        const est = R.estoqueItem(i.id, movs);
        const baixo = i.controlaEstoque && U.num(i.minimo) > 0 && est <= U.num(i.minimo);
        return `<button class="linha-item" data-ir="#/item/${i.id}">${IC.caixa}<span class="meio"><span class="titulo">${U.esc(i.nome)}</span><span class="detalhe">${U.esc(i.categoria || '')}${estoqueOn && i.controlaEstoque ? ` · <span class="${baixo ? 'etq perigo' : ''}">estoque ${U.numBR(est)}</span>` : ''}</span></span><span class="valor">${U.dinheiro(i.preco)}</span></button>`;
      }).join('') || `<div class="vazio">${IC.caixa}<div>Cadastre o que você vende ou faz: entra no orçamento com um toque.</div></div>`;
      App.ligarLinks(el.querySelector('#l'));
    };
    el.querySelector('#q').oninput = desenhar; desenhar(); App.ligarLinks(el);
  });

  rota('item', async (el, [id]) => {
    const novo = id === 'novo';
    const it = novo ? { un: 'un' } : await DB.pegar('itens', id);
    if (!it) { el.innerHTML = '<div class="vazio">Item não encontrado.</div>'; return; }
    App.titulo(novo ? 'Novo item' : it.nome, '#/itens');
    const estoqueOn = (App.emp.modulos || []).includes('estoque');
    const movs = novo ? [] : (await DB.todos('movimentos')).filter((m) => m.itemId === it.id).sort((a, b) => (b.criado || '').localeCompare(a.criado || ''));
    const est = R.estoqueItem(it.id, movs);
    el.innerHTML = `<form class="cartao" id="f">
        <div class="campo"><label>Nome</label><input name="nome" required value="${U.esc(it.nome)}"></div>
        <div class="campo"><label>Descrição que sai no orçamento (opcional)</label><input name="descricao" value="${U.esc(it.descricao)}"></div>
        <div class="tres">
          <div class="campo"><label>Preço (R$)</label><input name="preco" inputmode="decimal" value="${U.esc(String(it.preco || '').replace('.', ','))}"></div>
          <div class="campo"><label>Custo (R$)</label><input name="custo" inputmode="decimal" value="${U.esc(String(it.custo || '').replace('.', ','))}"></div>
          <div class="campo"><label>Unidade</label><select name="un">${R.UNIDADES.map((u) => `<option value="${u[0]}" ${it.un === u[0] ? 'selected' : ''}>${u[1]}</option>`).join('')}</select></div>
        </div>
        <div class="duas"><div class="campo"><label>Categoria</label><input name="categoria" value="${U.esc(it.categoria)}"></div>
        <div class="campo"><label>Código (opcional)</label><input name="codigo" value="${U.esc(it.codigo)}"></div></div>
        ${estoqueOn ? `<div class="checks"><label><input type="checkbox" name="controlaEstoque" ${it.controlaEstoque ? 'checked' : ''}> Controlar estoque deste item</label></div>
          <div class="duas" style="margin-top:10px">${novo ? '<div class="campo"><label>Estoque inicial</label><input name="inicial" inputmode="decimal"></div>' : ''}
          <div class="campo"><label>Avisar quando chegar a</label><input name="minimo" inputmode="decimal" value="${U.esc(it.minimo || '')}"></div></div>` : ''}
        <button class="btn cheio" style="margin-top:12px">Salvar</button></form>
      ${!novo && estoqueOn && it.controlaEstoque ? `<div class="cartao"><h3>Estoque: ${U.numBR(est)} ${R.nomeUnidade(it.un)}</h3>
        <div class="botoes"><button class="btn sec" id="entrada">${IC.soma} Entrada</button><button class="btn linha" id="ajuste">Ajustar contagem</button></div>
        <div class="lista" style="margin-top:12px">${movs.slice(0, 15).map((m) => `<div style="display:flex;justify-content:space-between;font-size:14px"><span>${U.dataBR(m.data)} · ${U.esc(m.motivo || '')}</span><b style="color:${m.qtd < 0 ? 'var(--perigo)' : 'var(--ok)'}">${m.qtd > 0 ? '+' : ''}${U.numBR(m.qtd)}</b></div>`).join('')}</div></div>` : ''}
      ${!novo ? `<button class="btn perigo" id="excluir">${IC.lixo} Excluir item</button>` : ''}`;
    el.querySelector('#f').onsubmit = async (e) => {
      e.preventDefault();
      const o = U.lerForm(e.target);
      const dados = { nome: o.nome, descricao: o.descricao, preco: U.num(o.preco), custo: U.num(o.custo), un: o.un, categoria: o.categoria, codigo: o.codigo, controlaEstoque: !!o.controlaEstoque, minimo: U.num(o.minimo) };
      const s = await DB.salvar('itens', Object.assign(it, dados));
      if (novo && U.num(o.inicial)) await DB.salvar('movimentos', { itemId: s.id, qtd: U.num(o.inicial), motivo: 'Estoque inicial', data: U.hoje() });
      U.aviso('Salvo.'); App.ir(novo ? '#/itens' : '#/item/' + s.id, true);
    };
    const on = (i, fn) => { const b = el.querySelector('#' + i); if (b) b.onclick = fn; };
    const pedirQtd = (titulo, rotulo, aplicar) => U.abrirJanela(titulo, `<form id="g"><div class="campo"><label>${rotulo}</label><input name="q" inputmode="decimal" required></div><div class="campo"><label>Observação</label><input name="obs"></div><button class="btn cheio">Confirmar</button></form>`, (j, fechar) => {
      j.querySelector('#g').onsubmit = async (e) => { e.preventDefault(); const o = U.lerForm(e.target); await aplicar(U.num(o.q), o.obs); fechar(); App.ir('#/item/' + it.id, true); };
    });
    on('entrada', () => pedirQtd('Entrada de mercadoria', 'Quantidade que chegou', (q, obs) => DB.salvar('movimentos', { itemId: it.id, qtd: q, motivo: obs || 'Entrada', data: U.hoje() })));
    on('ajuste', () => pedirQtd('Ajustar contagem', 'Quantidade que tem agora', (q, obs) => DB.salvar('movimentos', { itemId: it.id, qtd: U.r2(q - est), motivo: obs || 'Ajuste de contagem', data: U.hoje() })));
    on('excluir', async () => { if (await U.confirmar('Excluir este item? Documentos antigos continuam com a descrição.', 'Excluir', true)) { await DB.excluir('itens', it.id); App.ir('#/itens'); } });
  });

  /* ---------- a receber e fiado ---------- */
  rota('receber', async (el, [aba]) => {
    App.titulo(null);
    const atual = aba || 'clientes';
    const [docs, pags, clientes] = await Promise.all([DB.todos('documentos'), DB.todos('pagamentos'), DB.todos('clientes')]);
    const abertos = docs.filter((d) => R.contaComoVenda(d)).map((d) => ({ doc: d, sit: R.situacao(d, pags) })).filter((x) => x.sit.saldo > 0.009);
    const total = abertos.reduce((s, x) => s + x.sit.saldo, 0);
    const atrasado = abertos.reduce((s, x) => s + x.sit.valorAtrasado, 0);
    const cli = (id) => clientes.find((c) => c.id === id);
    el.innerHTML = `<h1>A receber e fiado</h1>
      <div class="numeros" style="grid-template-columns:1fr 1fr"><div class="numero"><b>${U.dinheiro(total)}</b><span>Em aberto</span></div><div class="numero"><b style="color:${atrasado > 0 ? 'var(--perigo)' : 'inherit'}">${U.dinheiro(atrasado)}</b><span>Atrasado</span></div></div>
      <div class="abas" style="margin-top:14px"><button data-aba="clientes" class="${atual === 'clientes' ? 'ativo' : ''}">Por cliente</button><button data-aba="vencimentos" class="${atual === 'vencimentos' ? 'ativo' : ''}">Por vencimento</button></div>
      <div class="lista" id="l"></div>`;
    const l = el.querySelector('#l');
    if (atual === 'clientes') {
      const grupos = {};
      abertos.forEach((x) => { const k = x.doc.clienteId || '_'; (grupos[k] = grupos[k] || []).push(x); });
      const linhas = Object.entries(grupos).map(([k, lista]) => ({ k, lista, saldo: lista.reduce((s, x) => s + x.sit.saldo, 0), atrasado: lista.some((x) => x.sit.atrasado) })).sort((a, b) => b.saldo - a.saldo);
      l.innerHTML = linhas.map((g) => {
        const c = cli(g.k);
        return `<div class="linha-item" style="cursor:default">${IC.cliente}<span class="meio"><span class="titulo">${U.esc(c ? c.nome : 'Sem cliente')}</span><span class="detalhe">${g.lista.length} em aberto${g.atrasado ? ' · <span class="etq perigo">atrasado</span>' : ''}</span></span>
          <span class="valor">${U.dinheiro(g.saldo)}<br>${c && c.telefone ? `<button class="link" data-cobrar="${g.k}">Cobrar</button>` : ''} ${c ? `<button class="link" data-ir="#/cliente/${c.id}">Abrir</button>` : ''}</span></div>`;
      }).join('') || `<div class="vazio">${IC.check}<div>Ninguém te deve nada. Bom sinal.</div></div>`;
      l.querySelectorAll('[data-cobrar]').forEach((b) => { b.onclick = () => T.cobrar(cli(b.dataset.cobrar), grupos[b.dataset.cobrar]); });
    } else {
      const parcelas = [];
      abertos.forEach((x) => x.sit.parcelas.filter((p) => p.estado !== 'pago').forEach((p) => parcelas.push({ x, p })));
      parcelas.sort((a, b) => a.p.venc.localeCompare(b.p.venc));
      l.innerHTML = parcelas.map(({ x, p }) => {
        const c = cli(x.doc.clienteId);
        return `<button class="linha-item" data-ir="#/doc/${x.doc.id}">${IC.agenda}<span class="meio"><span class="titulo">${U.esc(c ? c.nome : 'Sem cliente')}</span><span class="detalhe">${U.dataBR(p.venc)} · ${p.entrada ? 'entrada' : p.n + 'ª parcela'} · <span class="etq ${p.estado === 'atrasado' ? 'perigo' : 'alerta'}">${p.estado}</span></span></span><span class="valor">${U.dinheiro(p.falta)}</span></button>`;
      }).join('') || `<div class="vazio">${IC.check}<div>Nada a vencer.</div></div>`;
    }
    el.querySelectorAll('[data-aba]').forEach((b) => { b.onclick = () => App.ir('#/receber/' + b.dataset.aba); });
    App.ligarLinks(l);
  });
})();
