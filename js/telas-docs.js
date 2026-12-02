/* Firmo — documentos: orçamento, OS, pedido e venda (lista, editor, detalhe, pagamento, PDF) */
(function () {
  window.T = window.T || { rotas: {} };
  const rota = (nome, fn) => { T.rotas[nome] = fn; };
  const num4 = (n) => String(n || 0).padStart(4, '0');

  T.linhaDoc = (d, nomeCli, pags) => {
    const t = R.totais(d).total;
    const saldo = R.contaComoVenda(d) && pags ? R.saldoDoc(d, pags) : 0;
    return `<button class="linha-item" data-ir="#/doc/${d.id}">${IC[R.TIPOS[d.tipo].icone]}
      <span class="meio"><span class="titulo">${U.esc(nomeCli)}</span>
      <span class="detalhe">${R.TIPOS[d.tipo].nome} ${num4(d.numero)} · ${U.dataBR(d.data)} · <span class="etq ${R.corStatus(d.status)}">${U.esc(d.status)}</span></span></span>
      <span class="valor">${U.dinheiro(t)}${saldo > 0.009 && saldo < t - 0.009 ? `<br><small class="mini">falta ${U.dinheiro(saldo)}</small>` : ''}</span></button>`;
  };

  /* ---------- lista ---------- */
  rota('docs', async (el, [filtro]) => {
    App.titulo(null);
    const mods = App.emp.modulos || [];
    const tipos = ['orcamento', 'os', 'pedido', 'venda'].filter((t) => mods.includes(t));
    const atual = filtro && tipos.includes(filtro) ? filtro : 'todos';
    const [docs, clientes, pags] = await Promise.all([DB.todos('documentos'), DB.todos('clientes'), DB.todos('pagamentos')]);
    const nomeCli = (id) => { const c = clientes.find((k) => k.id === id); return c ? c.nome : 'Sem cliente'; };
    el.innerHTML = `<h1>Documentos</h1>
      <div class="abas">${['todos', ...tipos].map((t) => `<button data-f="${t}" class="${t === atual ? 'ativo' : ''}">${t === 'todos' ? 'Todos' : R.TIPOS[t].nome + 's'}</button>`).join('')}</div>
      <div class="busca">${IC.busca}<input id="q" placeholder="Buscar por cliente ou número"></div>
      <div class="lista" id="lista"></div>
      <div class="botoes">${tipos.map((t) => `<button class="btn sec" data-ir="#/doc/novo/${t}">${IC.soma} ${R.TIPOS[t].nome}</button>`).join('')}</div>`;
    const lista = el.querySelector('#lista');
    const desenhar = () => {
      const q = U.normal(el.querySelector('#q').value);
      const r = docs.filter((d) => (atual === 'todos' || d.tipo === atual))
        .filter((d) => !q || U.normal(nomeCli(d.clienteId) + ' ' + d.numero + ' ' + (d.titulo || '')).includes(q))
        .sort((a, b) => (b.data || '').localeCompare(a.data || '') || (b.numero || 0) - (a.numero || 0));
      lista.innerHTML = r.length ? r.map((d) => T.linhaDoc(d, nomeCli(d.clienteId), pags)).join('') : `<div class="vazio">${IC.doc}<div>Nenhum documento.</div></div>`;
      App.ligarLinks(lista);
    };
    el.querySelectorAll('[data-f]').forEach((b) => { b.onclick = () => App.ir('#/docs/' + b.dataset.f); });
    el.querySelector('#q').oninput = desenhar;
    desenhar(); App.ligarLinks(el.querySelector('.botoes'));
  });

  /* ---------- escolher cliente ---------- */
  T.escolherCliente = () => new Promise(async (ok) => {
    const clientes = (await DB.todos('clientes')).sort((a, b) => a.nome.localeCompare(b.nome));
    const temContatos = 'contacts' in navigator && 'select' in navigator.contacts;
    U.abrirJanela('Cliente', `
      <div class="busca">${IC.busca}<input id="q" placeholder="Buscar cliente"></div>
      <div class="botoes" style="margin-top:0;margin-bottom:12px"><button class="btn sec" id="novo">${IC.soma} Novo cliente</button>${temContatos ? `<button class="btn linha" id="contatos">${IC.cliente} Dos contatos</button>` : ''}</div>
      <div class="lista" id="l"></div>
      <button class="link" id="sem" style="margin-top:10px">Continuar sem cliente</button>`, (j, fechar) => {
      const desenhar = () => {
        const q = U.normal(j.querySelector('#q').value);
        const r = clientes.filter((c) => !q || U.normal(c.nome + ' ' + (c.telefone || '')).includes(q)).slice(0, 60);
        j.querySelector('#l').innerHTML = r.map((c) => `<button class="linha-item" data-id="${c.id}">${IC.cliente}<span class="meio"><span class="titulo">${U.esc(c.nome)}</span><span class="detalhe">${U.esc(c.telefone || '')}</span></span></button>`).join('') || '<div class="vazio">Nenhum cliente ainda.</div>';
        j.querySelectorAll('[data-id]').forEach((b) => { b.onclick = () => { fechar(); ok(clientes.find((c) => c.id === b.dataset.id)); }; });
      };
      j.querySelector('#q').oninput = desenhar; desenhar();
      j.querySelector('#sem').onclick = () => { fechar(); ok(null); };
      j.querySelector('#novo').onclick = () => {
        const nome = j.querySelector('#q').value;
        j.innerHTML = `<form id="f"><div class="campo"><label>Nome</label><input name="nome" required value="${U.esc(nome)}"></div>
          <div class="campo"><label>WhatsApp</label><input name="telefone" inputmode="tel"></div>
          <button class="btn cheio">Salvar cliente</button></form>`;
        j.querySelector('[name=nome]').focus();
        j.querySelector('#f').onsubmit = async (e) => { e.preventDefault(); const c = await DB.salvar('clientes', U.lerForm(e.target)); fechar(); ok(c); };
      };
      const ct = j.querySelector('#contatos');
      if (ct) ct.onclick = async () => {
        try {
          const [c] = await navigator.contacts.select(['name', 'tel'], { multiple: false });
          if (!c) return;
          const novo = await DB.salvar('clientes', { nome: (c.name && c.name[0]) || 'Cliente', telefone: (c.tel && c.tel[0]) || '' });
          fechar(); ok(novo);
        } catch (e) { U.aviso('Não foi possível abrir os contatos.'); }
      };
    });
  });

  /* ---------- escolher item ---------- */
  T.escolherItem = () => new Promise(async (ok) => {
    const [itens, movs] = await Promise.all([DB.todos('itens'), DB.todos('movimentos')]);
    itens.sort((a, b) => a.nome.localeCompare(b.nome));
    U.abrirJanela('Adicionar item', `
      <div class="busca">${IC.busca}<input id="q" placeholder="Buscar produto ou serviço"></div>
      <button class="btn sec cheio" id="avulso" style="margin-bottom:12px">${IC.soma} Item avulso (digitar)</button>
      <div class="lista" id="l"></div>`, (j, fechar) => {
      const desenhar = () => {
        const q = U.normal(j.querySelector('#q').value);
        const r = itens.filter((i) => !q || U.normal(i.nome + ' ' + (i.categoria || '') + ' ' + (i.codigo || '')).includes(q)).slice(0, 80);
        j.querySelector('#l').innerHTML = r.map((i) => `<button class="linha-item" data-id="${i.id}">${IC.caixa}<span class="meio"><span class="titulo">${U.esc(i.nome)}</span><span class="detalhe">${U.esc(i.categoria || '')}${i.controlaEstoque ? ` · estoque ${U.numBR(R.estoqueItem(i.id, movs))}` : ''}</span></span><span class="valor">${U.dinheiro(i.preco)}<small class="mini">/${R.nomeUnidade(i.un || 'un')}</small></span></button>`).join('') || '<div class="vazio">Nenhum item cadastrado. Use o item avulso ou cadastre em Produtos e serviços.</div>';
        j.querySelectorAll('[data-id]').forEach((b) => { b.onclick = () => { const i = itens.find((x) => x.id === b.dataset.id); fechar(); ok({ itemId: i.id, desc: i.nome + (i.descricao ? ' - ' + i.descricao : ''), un: i.un || 'un', qtd: 1, preco: U.num(i.preco) }); }; });
      };
      j.querySelector('#q').oninput = desenhar; desenhar();
      j.querySelector('#avulso').onclick = () => { fechar(); ok({ desc: j.querySelector('#q').value || '', un: 'un', qtd: 1, preco: 0 }); };
    });
  });

  /* ---------- editor ---------- */
  async function editor(el, doc, voltar) {
    const emp = App.emp;
    const tipo = R.TIPOS[doc.tipo];
    const ramo = R.RAMOS[emp.ramo || 'equipamento'];
    let cliente = doc.clienteId ? await DB.pegar('clientes', doc.clienteId) : null;
    App.titulo((doc.numero ? 'Editar ' : (tipo.g === 'a' ? 'Nova ' : 'Novo ')) + tipo.nome.toLowerCase(), voltar);
    doc.linhas = doc.linhas || [];
    doc.condicao = doc.condicao || { tipo: 'avista', forma: 'Pix' };
    if (doc.tipo === 'os') doc.os = doc.os || { garantiaDias: emp.garantiaPadrao || 90 };

    const html = () => {
      const t = R.totais(doc);
      const c = doc.condicao;
      return `
      <div class="cartao">
        <span class="rotulo">Cliente</span>
        <button class="linha-item" id="cli" style="box-shadow:none;border:1.5px solid var(--linha);margin-top:6px">${IC.cliente}<span class="meio"><span class="titulo">${cliente ? U.esc(cliente.nome) : 'Escolher cliente'}</span>${cliente && cliente.telefone ? `<span class="detalhe">${U.esc(cliente.telefone)}</span>` : ''}</span>${IC.seta}</button>
        ${doc.tipo !== 'venda' ? `<div class="campo" style="margin-top:12px"><label>Referente a (opcional)</label><input data-k="titulo" value="${U.esc(doc.titulo)}" placeholder="${doc.tipo === 'pedido' ? 'Ex.: Bolo de aniversário' : 'Ex.: Instalação elétrica da cozinha'}"></div>` : ''}
      </div>
      ${doc.tipo === 'os' ? `<div class="cartao"><h3>${ramo.nome}</h3>
        <div class="campo"><label>Descrição</label><input data-os="objeto" value="${U.esc(doc.os.objeto)}" placeholder="Ex.: Geladeira duplex"></div>
        <div class="tres">${ramo.campos.map((cp, i) => `<div class="campo"><label>${cp}</label><input data-os="c${i}" value="${U.esc(doc.os['c' + i])}"></div>`).join('')}</div>
        <div class="campo"><label>Relato do cliente / defeito</label><textarea data-os="defeito">${U.esc(doc.os.defeito)}</textarea></div>
        <div class="campo"><label>Checklist de entrada</label><textarea data-os="checklist" placeholder="Ex.: Sem riscos, liga, acompanha controle">${U.esc(doc.os.checklist)}</textarea></div>
      </div>` : ''}
      <div class="cartao"><h3>Itens</h3>
        <div id="linhas">${doc.linhas.map((l, i) => `
          <div class="doc-linha">
            <div class="campo" style="margin:0;grid-column:1/-1"><input data-l="${i}" data-c="desc" value="${U.esc(l.desc)}" placeholder="Descrição"></div>
            <div class="${l.un === 'm2' ? 'tres' : 'tres'}" style="grid-column:1/-1">
              ${l.un === 'm2'
                ? `<div class="campo" style="margin:0"><label>Largura (m)</label><input data-l="${i}" data-c="larg" inputmode="decimal" value="${U.esc(l.larg || '')}"></div>
                   <div class="campo" style="margin:0"><label>Altura (m)</label><input data-l="${i}" data-c="alt" inputmode="decimal" value="${U.esc(l.alt || '')}"></div>
                   <div class="campo" style="margin:0"><label>Peças</label><input data-l="${i}" data-c="pecas" inputmode="numeric" value="${U.esc(l.pecas || 1)}"></div>`
                : `<div class="campo" style="margin:0"><label>Qtd</label><input data-l="${i}" data-c="qtd" inputmode="decimal" value="${U.esc(l.qtd)}"></div>`}
              <div class="campo" style="margin:0"><label>Unidade</label><select data-l="${i}" data-c="un">${R.UNIDADES.map((u) => `<option value="${u[0]}" ${l.un === u[0] ? 'selected' : ''}>${u[1]}</option>`).join('')}</select></div>
              <div class="campo" style="margin:0"><label>Valor (R$)</label><input data-l="${i}" data-c="preco" inputmode="decimal" value="${U.esc(String(l.preco).replace('.', ','))}"></div>
            </div>
            <div class="acoes-linha"><span class="mini">${l.un === 'm2' ? U.numBR(R.qtdLinha(l)) + ' m² · ' : ''}Total ${U.dinheiro(R.totalLinha(l))}</span><button class="link" data-tira="${i}" style="margin-left:auto;color:var(--perigo)">Remover</button></div>
          </div>`).join('') || '<p class="mini">Nenhum item ainda.</p>'}</div>
        <button class="btn sec cheio" id="addItem" style="margin-top:8px">${IC.soma} Adicionar item</button>
        <div class="duas" style="margin-top:12px">
          <div class="campo"><label>Desconto</label><div style="display:flex;gap:6px"><input data-k="desconto" inputmode="decimal" value="${U.esc(doc.desconto || '')}"><select data-k="descontoTipo" style="width:76px"><option value="R$" ${doc.descontoTipo !== '%' ? 'selected' : ''}>R$</option><option value="%" ${doc.descontoTipo === '%' ? 'selected' : ''}>%</option></select></div></div>
          <div class="campo"><label>${doc.tipo === 'pedido' || doc.tipo === 'venda' ? 'Taxa de entrega' : 'Acréscimo'}</label><input data-k="acrescimo" inputmode="decimal" value="${U.esc(doc.acrescimo || '')}"></div>
        </div>
        <div class="totais">
          ${t.desconto || t.acrescimo ? `<div><span>Subtotal</span><span>${U.dinheiro(t.subtotal)}</span></div>` : ''}
          ${t.desconto ? `<div><span>Desconto</span><span>- ${U.dinheiro(t.desconto)}</span></div>` : ''}
          ${t.acrescimo ? `<div><span>${doc.tipo === 'pedido' || doc.tipo === 'venda' ? 'Entrega' : 'Acréscimo'}</span><span>${U.dinheiro(t.acrescimo)}</span></div>` : ''}
          <div class="total"><span>Total</span><span>${U.dinheiro(t.total)}</span></div>
        </div>
      </div>
      <div class="cartao"><h3>Pagamento</h3>
        <div class="abas">
          <button type="button" data-cond="avista" class="${c.tipo === 'avista' ? 'ativo' : ''}">À vista</button>
          <button type="button" data-cond="parcelado" class="${c.tipo === 'parcelado' ? 'ativo' : ''}">Entrada + parcelas</button>
          <button type="button" data-cond="prazo" class="${c.tipo === 'prazo' ? 'ativo' : ''}">${doc.tipo === 'venda' || doc.tipo === 'pedido' ? 'Fiado / a prazo' : 'A prazo'}</button>
        </div>
        <div class="campo"><label>Forma</label><select data-c2="forma">${R.FORMAS.map((f) => `<option ${c.forma === f ? 'selected' : ''}>${f}</option>`).join('')}</select></div>
        ${c.tipo === 'parcelado' ? `<div class="duas">
            <div class="campo"><label>Entrada (R$)</label><input data-c2="entrada" inputmode="decimal" value="${U.esc(c.entrada || '')}"></div>
            <div class="campo"><label>Nº de parcelas</label><input data-c2="nParcelas" inputmode="numeric" value="${U.esc(c.nParcelas || 2)}"></div>
            <div class="campo"><label>1º vencimento</label><input type="date" data-c2="primeiroVenc" value="${U.esc(c.primeiroVenc || U.somarMeses(doc.data || U.hoje(), 1))}"></div>
            <div class="campo"><label>Intervalo</label><select data-c2="intervalo"><option value="mensal">Mensal</option><option value="quinzenal" ${c.intervalo === 'quinzenal' ? 'selected' : ''}>Quinzenal</option><option value="semanal" ${c.intervalo === 'semanal' ? 'selected' : ''}>Semanal</option></select></div>
          </div><p class="mini">${R.parcelas(doc).map((p) => `${p.entrada ? 'Entrada' : p.n + 'ª'} ${U.dinheiro(p.valor)} em ${U.dataBR(p.venc)}`).join(' · ')}</p>` : ''}
        ${c.tipo === 'prazo' ? `<div class="campo"><label>Vencimento</label><input type="date" data-c2="vencimento" value="${U.esc(c.vencimento || U.somarDias(doc.data || U.hoje(), 30))}"></div>` : ''}
        ${(doc.tipo === 'venda' || doc.tipo === 'pedido' || doc.tipo === 'os') && !doc.numero && c.tipo === 'avista' ? `<div class="checks"><label><input type="checkbox" id="recebido" ${doc.tipo === 'venda' ? 'checked' : ''}> Já recebi o pagamento</label></div>` : ''}
      </div>
      <div class="cartao">
        <div class="duas">
          <div class="campo"><label>Data</label><input type="date" data-k="data" value="${U.esc(doc.data)}"></div>
          ${doc.tipo === 'orcamento' ? `<div class="campo"><label>Validade (dias)</label><input data-k="validadeDias" inputmode="numeric" value="${U.esc(doc.validadeDias)}"></div>` : ''}
          ${doc.tipo === 'pedido' || doc.tipo === 'os' || doc.tipo === 'orcamento' ? `<div class="campo"><label>${doc.tipo === 'pedido' ? 'Data de entrega' : 'Prazo de execução'}</label><input type="date" data-k="dataEntrega" value="${U.esc(doc.dataEntrega)}"></div>` : ''}
          ${doc.tipo === 'pedido' ? `<div class="campo"><label>Horário</label><input type="time" data-k="horaEntrega" value="${U.esc(doc.horaEntrega)}"></div>` : ''}
          ${doc.tipo === 'os' ? `<div class="campo"><label>Garantia (dias)</label><input data-os="garantiaDias" inputmode="numeric" value="${U.esc(doc.os.garantiaDias)}"></div>` : ''}
        </div>
        ${doc.tipo === 'os' ? `<div class="campo"><label>Serviço realizado</label><textarea data-os="realizado">${U.esc(doc.os.realizado)}</textarea></div>` : ''}
        <div class="campo"><label>Observações</label><textarea data-k="obs">${U.esc(doc.obs)}</textarea></div>
      </div>
      <button class="btn cheio" id="salvar">${IC.check} Salvar ${tipo.nome.toLowerCase()}</button>`;
    };

    const ler = () => {
      el.querySelectorAll('[data-k]').forEach((i) => { doc[i.dataset.k] = i.value; });
      el.querySelectorAll('[data-os]').forEach((i) => { doc.os[i.dataset.os] = i.value; });
      el.querySelectorAll('[data-c2]').forEach((i) => { doc.condicao[i.dataset.c2] = i.value; });
      el.querySelectorAll('[data-l]').forEach((i) => {
        const l = doc.linhas[+i.dataset.l]; const c = i.dataset.c;
        l[c] = ['qtd', 'preco', 'larg', 'alt', 'pecas'].includes(c) ? U.num(i.value) : i.value;
      });
    };
    const desenhar = () => {
      const y = window.scrollY; el.innerHTML = html(); window.scrollTo(0, y); ligar();
    };
    const ligar = () => {
      el.querySelector('#cli').onclick = async () => { ler(); const c = await T.escolherCliente(); if (c !== undefined) { cliente = c; doc.clienteId = c ? c.id : ''; desenhar(); } };
      el.querySelector('#addItem').onclick = async () => { ler(); const l = await T.escolherItem(); if (l) { doc.linhas.push(l); desenhar(); } };
      el.querySelectorAll('[data-tira]').forEach((b) => { b.onclick = () => { ler(); doc.linhas.splice(+b.dataset.tira, 1); desenhar(); }; });
      el.querySelectorAll('[data-cond]').forEach((b) => { b.onclick = () => { ler(); doc.condicao.tipo = b.dataset.cond; desenhar(); }; });
      el.querySelectorAll('[data-l][data-c="un"], [data-k="descontoTipo"], [data-c2="intervalo"], [data-c2="primeiroVenc"]').forEach((s) => { s.onchange = () => { ler(); desenhar(); }; });
      el.querySelectorAll('[data-l]:not(select), [data-k="desconto"], [data-k="acrescimo"], [data-c2="entrada"], [data-c2="nParcelas"]').forEach((i) => { i.onchange = () => { ler(); desenhar(); }; });
      el.querySelector('#salvar').onclick = async () => {
        ler();
        if (!doc.linhas.length) { U.aviso('Adicione pelo menos um item.'); return; }
        const recebidoAgora = el.querySelector('#recebido') && el.querySelector('#recebido').checked;
        const novo = !doc.numero;
        if (novo) doc.numero = await DB.proximoNumero(doc.tipo);
        const salvo = await DB.salvar('documentos', doc);
        await T.atualizarEstoqueDoc(salvo);
        if (novo && recebidoAgora) {
          await DB.salvar('pagamentos', { docId: salvo.id, clienteId: salvo.clienteId || '', valor: R.totais(salvo).total, data: salvo.data || U.hoje(), forma: salvo.condicao.forma || 'Pix', seq: 1 });
        }
        U.aviso(R.TIPOS[salvo.tipo].nome + (R.TIPOS[salvo.tipo].g === 'a' ? ' salva.' : ' salvo.'));
        App.ir('#/doc/' + salvo.id, true);
      };
    };
    desenhar();
  }

  /* estoque acompanha o documento (vendas, pedidos e OS não canceladas) */
  T.atualizarEstoqueDoc = async (doc) => {
    if (!['venda', 'pedido', 'os'].includes(doc.tipo)) return;
    const movs = (await DB.todos('movimentos')).filter((m) => m.docId === doc.id);
    for (const m of movs) await DB.excluir('movimentos', m.id);
    if (!R.cancelado(doc) && !doc.excluido) await R.movimentarEstoque(doc, -1, R.TIPOS[doc.tipo].nome + ' ' + num4(doc.numero));
  };

  rota('doc', async (el, params) => {
    if (params[0] === 'novo') {
      const tipo = R.TIPOS[params[1]] ? params[1] : 'orcamento';
      const doc = { tipo, status: R.statusInicial(tipo), data: U.hoje(), linhas: [], condicao: { tipo: tipo === 'venda' ? 'avista' : 'avista', forma: 'Pix' } };
      if (tipo === 'orcamento') doc.validadeDias = App.emp.validadePadrao || 7;
      const cliId = new URLSearchParams(location.hash.split('?')[1] || '').get('cliente');
      if (cliId) doc.clienteId = cliId;
      return editor(el, doc, '#/inicio');
    }
    const doc = await DB.pegar('documentos', params[0]);
    if (!doc) { el.innerHTML = '<div class="vazio">Documento não encontrado.</div>'; return; }
    if (params[1] === 'editar') return editor(el, doc, '#/doc/' + doc.id);
    return detalhe(el, doc);
  });

  /* ---------- detalhe ---------- */
  async function detalhe(el, doc) {
    const emp = App.emp;
    const tipo = R.TIPOS[doc.tipo];
    App.titulo(`${tipo.nome} ${num4(doc.numero)}`, '#/docs');
    const cliente = doc.clienteId ? await DB.pegar('clientes', doc.clienteId) : null;
    const pags = (await DB.todos('pagamentos')).filter((p) => p.docId === doc.id).sort((a, b) => (a.data || '').localeCompare(b.data || ''));
    const t = R.totais(doc);
    const conta = R.contaComoVenda(doc);
    const sit = R.situacao(doc, pags);
    const mods = emp.modulos || [];
    const destinos = doc.tipo === 'orcamento' ? ['os', 'pedido', 'venda'].filter((x) => mods.includes(x)) : [];

    el.innerHTML = `
      <div class="cartao">
        <div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start">
          <div><h1 style="margin:0">${U.esc(cliente ? cliente.nome : 'Sem cliente')}</h1>
          <div class="mini">${tipo.nome} ${num4(doc.numero)} · ${U.dataBR(doc.data)}${doc.dataEntrega ? ` · ${doc.tipo === 'pedido' ? 'entrega' : 'prazo'} ${U.dataBR(doc.dataEntrega)}${doc.horaEntrega ? ' ' + doc.horaEntrega : ''}` : ''}</div>
          ${doc.titulo ? `<div class="sub" style="margin:6px 0 0">${U.esc(doc.titulo)}</div>` : ''}</div>
          <div style="text-align:right"><div style="font-size:22px;font-weight:800">${U.dinheiro(t.total)}</div>
          ${conta && sit.saldo > 0.009 ? `<div class="etq ${sit.atrasado ? 'perigo' : 'alerta'}">falta ${U.dinheiro(sit.saldo)}</div>` : conta ? '<div class="etq ok">pago</div>' : ''}</div>
        </div>
        <div class="abas" style="margin-top:14px">${tipo.status.map((s) => `<button data-st="${s}" class="${doc.status === s ? 'ativo' : ''}">${s}</button>`).join('')}</div>
        ${doc.convertidoEm ? `<p class="mini">Este orçamento virou <a href="#/doc/${doc.convertidoEm}">outro documento</a>.</p>` : ''}
        ${doc.origem ? `<p class="mini">Gerado a partir do <a href="#/doc/${doc.origem}">orçamento</a>.</p>` : ''}
        <div class="botoes">
          <button class="btn" id="enviar">${IC.compartilhar} Enviar PDF</button>
          <button class="btn sec" id="ver">${IC.pdf} Ver PDF</button>
        </div>
        <div class="botoes" style="margin-top:8px">
          ${cliente && cliente.telefone ? `<button class="btn linha" id="whats">${IC.whats} Mensagem</button>` : ''}
          <button class="btn linha" id="editar">${IC.editar} Editar</button>
        </div>
        ${destinos.length && doc.status === 'aprovado' && !doc.convertidoEm ? `<div class="botoes">${destinos.map((d) => `<button class="btn sec" data-conv="${d}">Gerar ${R.TIPOS[d].nome.toLowerCase()}</button>`).join('')}</div>` : ''}
      </div>
      <div class="cartao"><h3>Itens</h3>${(doc.linhas || []).map((l) => `
        <div class="doc-linha"><span>${U.esc(l.desc)}<br><small class="mini">${U.numBR(R.qtdLinha(l))} ${R.nomeUnidade(l.un || 'un')} x ${U.dinheiro(l.preco)}</small></span><b>${U.dinheiro(R.totalLinha(l))}</b></div>`).join('')}
        <div class="totais">${t.desconto ? `<div><span>Desconto</span><span>- ${U.dinheiro(t.desconto)}</span></div>` : ''}${t.acrescimo ? `<div><span>Acréscimo</span><span>${U.dinheiro(t.acrescimo)}</span></div>` : ''}<div class="total"><span>Total</span><span>${U.dinheiro(t.total)}</span></div></div>
      </div>
      ${conta ? `<div class="cartao"><h3>Pagamentos</h3>
        ${sit.parcelas.length > 1 ? `<div class="lista" style="margin-bottom:10px">${sit.parcelas.map((p) => `<div style="display:flex;justify-content:space-between;font-size:14px"><span>${p.entrada ? 'Entrada' : p.n + 'ª parcela'} · ${U.dataBR(p.venc)}</span><span>${U.dinheiro(p.valor)} <span class="etq ${p.estado === 'pago' ? 'ok' : p.estado === 'atrasado' ? 'perigo' : 'alerta'}">${p.estado}</span></span></div>`).join('')}</div>` : ''}
        ${pags.length ? pags.map((p) => `<div class="doc-linha"><span>${U.dataBR(p.data)} · ${U.esc(p.forma || '')}${p.obs ? '<br><small class="mini">' + U.esc(p.obs) + '</small>' : ''}</span><span><b>${U.dinheiro(p.valor)}</b> <button class="link" data-recibo="${p.id}">Recibo</button> <button class="link" data-tirapag="${p.id}" style="color:var(--perigo)">Excluir</button></span></div>`).join('') : '<p class="mini">Nenhum pagamento registrado.</p>'}
        <div class="botoes">${sit.saldo > 0.009 ? `<button class="btn" id="receber">${IC.dinheiro} Registrar pagamento</button>${cliente && cliente.telefone ? `<button class="btn linha" id="cobrar">${IC.whats} Cobrar</button>` : ''}` : `<button class="btn sec" id="reciboTotal">${IC.recibo} Recibo do total</button>`}</div>
      </div>` : ''}
      ${doc.os ? `<div class="cartao"><h3>${R.RAMOS[emp.ramo || 'equipamento'].nome}</h3><p>${U.esc(doc.os.objeto || '')}</p>${doc.os.defeito ? `<p class="mini">Defeito: ${U.esc(doc.os.defeito)}</p>` : ''}${doc.os.realizado ? `<p class="mini">Realizado: ${U.esc(doc.os.realizado)}</p>` : ''}</div>` : ''}
      ${doc.obs ? `<div class="cartao"><h3>Observações</h3><p class="sub" style="margin:0">${U.esc(doc.obs)}</p></div>` : ''}
      <div class="botoes"><button class="btn linha" id="duplicar">${IC.copiar} Duplicar</button><button class="btn perigo" id="excluir">${IC.lixo} Excluir</button></div>`;

    const gerar = () => PDF.documento(doc, cliente, emp);
    const on = (id, fn) => { const b = el.querySelector('#' + id); if (b) b.onclick = fn; };
    const marcarEnviado = async () => { if (doc.tipo === 'orcamento' && doc.status === 'rascunho') { doc.status = 'enviado'; doc.enviadoEm = U.hoje(); await DB.salvar('documentos', doc); } };

    on('ver', () => { try { PDF.abrir(gerar()); } catch (e) { U.aviso(e.message); } });
    on('enviar', async () => {
      try {
        const r = await PDF.compartilhar(gerar(), PDF.nomeArquivo(doc), `${tipo.nome} ${num4(doc.numero)} - ${emp.nome || ''}`);
        if (r !== 'cancelado') { await marcarEnviado(); U.aviso(r === 'baixado' ? 'PDF baixado. Anexe no WhatsApp.' : 'Enviado.'); App.ir('#/doc/' + doc.id, true); }
      } catch (e) { U.aviso(e.message); }
    });
    on('whats', async () => {
      const linhas = (doc.linhas || []).map((l) => `- ${l.desc}: ${U.dinheiro(R.totalLinha(l))}`).join('\n');
      const txt = `Olá, ${cliente.nome.split(' ')[0]}! Segue o ${tipo.nome.toLowerCase()} nº ${num4(doc.numero)}${doc.titulo ? ' (' + doc.titulo + ')' : ''}:\n\n${linhas}\n\nTotal: ${U.dinheiro(t.total)}${doc.tipo === 'orcamento' && doc.validadeDias ? `\nVálido até ${U.dataBR(U.somarDias(doc.data, doc.validadeDias))}` : ''}${emp.pix ? `\nPix: ${emp.pix}` : ''}\n\n${emp.nome || ''}`;
      U.abrirWhatsApp(cliente.telefone, txt); await marcarEnviado();
    });
    on('editar', () => App.ir('#/doc/' + doc.id + '/editar'));
    el.querySelectorAll('[data-st]').forEach((b) => {
      b.onclick = async () => {
        doc.status = b.dataset.st;
        if (doc.status === 'enviado' && !doc.enviadoEm) doc.enviadoEm = U.hoje();
        await DB.salvar('documentos', doc); await T.atualizarEstoqueDoc(doc);
        App.ir('#/doc/' + doc.id, true);
      };
    });
    el.querySelectorAll('[data-conv]').forEach((b) => {
      b.onclick = async () => {
        const destino = b.dataset.conv;
        const novo = {
          tipo: destino, status: R.statusInicial(destino), data: U.hoje(), clienteId: doc.clienteId, titulo: doc.titulo,
          linhas: JSON.parse(JSON.stringify(doc.linhas || [])), desconto: doc.desconto, descontoTipo: doc.descontoTipo, acrescimo: doc.acrescimo,
          condicao: Object.assign({}, doc.condicao), obs: doc.obs, dataEntrega: doc.dataEntrega, origem: doc.id
        };
        if (destino === 'os') novo.os = { garantiaDias: emp.garantiaPadrao || 90 };
        novo.numero = await DB.proximoNumero(destino);
        const salvo = await DB.salvar('documentos', novo);
        await T.atualizarEstoqueDoc(salvo);
        doc.convertidoEm = salvo.id; await DB.salvar('documentos', doc);
        U.aviso(R.TIPOS[destino].nome + (R.TIPOS[destino].g === 'a' ? ' criada.' : ' criado.'));
        App.ir('#/doc/' + salvo.id);
      };
    });
    on('receber', () => T.registrarPagamento(doc, cliente, sit, pags));
    on('cobrar', () => T.cobrar(cliente, [{ doc, sit }]));
    on('reciboTotal', async () => { try { await PDF.compartilhar(PDF.recibo(doc, cliente, emp, null), PDF.nomeArquivo(doc, 'recibo'), 'Recibo'); } catch (e) { U.aviso(e.message); } });
    el.querySelectorAll('[data-recibo]').forEach((b) => {
      b.onclick = async () => {
        const p = Object.assign({}, pags.find((x) => x.id === b.dataset.recibo), { _todos: pags });
        p.seq = pags.indexOf(pags.find((x) => x.id === b.dataset.recibo)) + 1;
        try { await PDF.compartilhar(PDF.recibo(doc, cliente, emp, p), PDF.nomeArquivo(doc, 'recibo').replace('.pdf', `-${p.seq}.pdf`), 'Recibo'); } catch (e) { U.aviso(e.message); }
      };
    });
    el.querySelectorAll('[data-tirapag]').forEach((b) => {
      b.onclick = async () => { if (await U.confirmar('Excluir este pagamento?', 'Excluir', true)) { await DB.excluir('pagamentos', b.dataset.tirapag); App.ir('#/doc/' + doc.id, true); } };
    });
    on('duplicar', async () => {
      const copia = JSON.parse(JSON.stringify(doc));
      ['id', 'numero', 'criado', 'atualizado', 'convertidoEm', 'origem', 'enviadoEm'].forEach((k) => delete copia[k]);
      copia.status = R.statusInicial(doc.tipo); copia.data = U.hoje();
      copia.numero = await DB.proximoNumero(doc.tipo);
      const s = await DB.salvar('documentos', copia); await T.atualizarEstoqueDoc(s);
      App.ir('#/doc/' + s.id + '/editar');
    });
    on('excluir', async () => {
      if (!(await U.confirmar(`Excluir ${tipo.nome.toLowerCase()} ${num4(doc.numero)}? Os pagamentos dele também saem.`, 'Excluir', true))) return;
      for (const p of pags) await DB.excluir('pagamentos', p.id);
      doc.excluido = true; await T.atualizarEstoqueDoc(doc);
      await DB.excluir('documentos', doc.id);
      U.aviso('Excluído.'); App.ir('#/docs');
    });
    App.ligarLinks(el);
  }

  /* ---------- pagamento ---------- */
  T.registrarPagamento = (doc, cliente, sit, pags) => {
    const emp = App.emp;
    const sugestao = sit.proxima ? Math.min(sit.proxima.falta, sit.saldo) : sit.saldo;
    U.abrirJanela('Registrar pagamento', `<form id="f">
      <p class="sub">Saldo: <b>${U.dinheiro(sit.saldo)}</b>. Pode ser qualquer valor: parcial, a parcela ou tudo.</p>
      <div class="duas"><div class="campo"><label>Valor (R$)</label><input name="valor" inputmode="decimal" value="${String(U.r2(sugestao)).replace('.', ',')}" required></div>
      <div class="campo"><label>Data</label><input type="date" name="data" value="${U.hoje()}"></div></div>
      <div class="campo"><label>Forma</label><select name="forma">${R.FORMAS.map((f) => `<option ${(doc.condicao || {}).forma === f ? 'selected' : ''}>${f}</option>`).join('')}</select></div>
      <div class="campo"><label>Observação</label><input name="obs"></div>
      <div class="checks"><label><input type="checkbox" name="recibo" checked> Gerar recibo agora</label></div>
      <button class="btn cheio" style="margin-top:12px">Registrar</button></form>`, (j, fechar) => {
      j.querySelector('#f').onsubmit = async (e) => {
        e.preventDefault();
        const o = U.lerForm(e.target);
        const valor = U.r2(U.num(o.valor));
        if (valor <= 0) { U.aviso('Informe o valor.'); return; }
        const p = await DB.salvar('pagamentos', { docId: doc.id, clienteId: doc.clienteId || '', valor, data: o.data || U.hoje(), forma: o.forma, obs: o.obs, seq: pags.length + 1 });
        fechar();
        if (o.recibo) {
          try { await PDF.compartilhar(PDF.recibo(doc, cliente, emp, Object.assign({}, p, { _todos: pags.concat(p) })), PDF.nomeArquivo(doc, 'recibo').replace('.pdf', `-${p.seq}.pdf`), 'Recibo'); } catch (err) { U.aviso(err.message); }
        }
        U.aviso('Pagamento registrado.');
        App.ir(location.hash, true);
      };
    });
  };

  /* ---------- cobrança pelo WhatsApp (um ou vários documentos do mesmo cliente) ---------- */
  T.cobrar = (cliente, lista) => {
    const emp = App.emp;
    if (!cliente || !cliente.telefone) { U.aviso('Cadastre o WhatsApp do cliente.'); return; }
    const total = U.r2(lista.reduce((s, x) => s + x.sit.saldo, 0));
    const partes = lista.map(({ doc, sit }) => {
      const itens = (doc.linhas || []).slice(0, 6).map((l) => `  ${l.desc} (${U.dinheiro(R.totalLinha(l))})`).join('\n');
      const venc = sit.proxima ? `, vencimento ${U.dataBR(sit.proxima.venc)}` : '';
      return `${R.TIPOS[doc.tipo].nome} de ${U.dataBR(doc.data)}: falta ${U.dinheiro(sit.saldo)}${venc}${sit.atrasado ? ' (em atraso)' : ''}\n${itens}`;
    }).join('\n\n');
    const txt = `Olá, ${cliente.nome.split(' ')[0]}! Tudo bem? Passando o resumo do que está em aberto:\n\n${partes}\n\nTotal em aberto: ${U.dinheiro(total)}${emp.pix ? `\nPix: ${emp.pix}${emp.pixNome ? ' (' + emp.pixNome + ')' : ''}` : ''}\n\nQualquer dúvida, é só chamar.\n${emp.nome || ''}`;
    U.abrirWhatsApp(cliente.telefone, txt);
  };
})();
