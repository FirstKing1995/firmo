/* Firmo — telas de base: boas-vindas, primeiro uso, início e "Mais" (admin) */
(function () {
  window.T = window.T || { rotas: {} };
  const rota = (nome, fn) => { T.rotas[nome] = fn; };

  const CORES = ['#0f3d3a', '#1f4e8c', '#5b2a86', '#8a1f3d', '#b3541e', '#2f6b2f', '#1b2422', '#7a5c00'];

  const ACOES = {
    'novo-orcamento': { rot: 'Novo orçamento', ic: 'doc', ir: '#/doc/novo/orcamento' },
    'nova-os': { rot: 'Nova OS', ic: 'os', ir: '#/doc/novo/os' },
    'novo-pedido': { rot: 'Novo pedido', ic: 'pedido', ir: '#/doc/novo/pedido' },
    'nova-venda': { rot: 'Venda rápida', ic: 'carrinho', ir: '#/doc/novo/venda' },
    receber: { rot: 'A receber e fiado', ic: 'caderno', ir: '#/receber' },
    clientes: { rot: 'Clientes', ic: 'cliente', ir: '#/clientes' },
    itens: { rot: 'Produtos e serviços', ic: 'caixa', ir: '#/itens' }
  };
  T.ACOES = ACOES;

  /* ---------- boas-vindas (sem dados ainda) ---------- */
  rota('boas-vindas', async (el) => {
    App.titulo(null);
    const temGoogle = !!FIRMO_CONFIG.GOOGLE_CLIENT_ID;
    el.innerHTML = `
      <section class="boas-vindas">
        <div class="marca-grande"><span class="selo">${IC.selo}</span>Firmo</div>
        <h1>Orçamentos, vendas, fiado e estoque do seu negócio, no celular.</h1>
        <ul class="vantagens">
          <li>${IC.check}<span>PDF com a sua logo, pronto para o WhatsApp.</span></li>
          <li>${IC.check}<span>Funciona sem internet e responde na hora.</span></li>
          <li>${IC.check}<span>Os dados ficam numa planilha no seu Google. São seus.</span></li>
        </ul>
        ${temGoogle
          ? `<button class="btn cheio" data-acao="google">${IC.google} Entrar com Google</button>
             <p class="mini centro">O Firmo cria a planilha no seu Google Drive e só enxerga os arquivos que ele mesmo criou.</p>`
          : `<button class="btn cheio" data-acao="comecar">Começar neste aparelho</button>
             <p class="mini centro">A ligação com a sua conta Google entra na próxima versão. Até lá, os dados ficam neste aparelho.</p>`}
        <button class="btn linha cheio" data-acao="demo">Ver a demonstração</button>
        <p class="mini centro"><a class="link" href="privacidade.html">Privacidade e termos</a></p>
      </section>`;
    el.querySelector('[data-acao="demo"]').onclick = () => {
      U.abrirJanela('Qual demonstração?', perfisHtml(), (j, fechar) => {
        j.querySelectorAll('[data-perfil]').forEach((b) => { b.onclick = () => { fechar(); location.href = '?demo=' + b.dataset.perfil; }; });
      });
    };
    const comecar = el.querySelector('[data-acao="comecar"]');
    if (comecar) comecar.onclick = () => App.ir('#/primeiro-uso');
    const g = el.querySelector('[data-acao="google"]');
    if (g) g.onclick = async () => {
      try {
        g.disabled = true;
        const achou = await SINC.entrar();
        if (achou) { await App.recarregarEmpresa(); App.ir('#/inicio'); }
        else App.ir('#/primeiro-uso');
      } catch (e) { U.aviso(e.message || 'Não foi possível entrar.'); g.disabled = false; }
    };
  });

  function perfisHtml(atual) {
    return `<div class="escolhas">${Object.entries(R.PERFIS).map(([k, p]) => `
      <button class="escolha ${atual === k ? 'ativa' : ''}" data-perfil="${k}" type="button">
        <span class="bola">${IC[p.icone]}</span><span><b>${p.nome}</b><small>${p.desc}</small></span>
      </button>`).join('')}</div>`;
  }

  /* ---------- primeiro uso: perfil, empresa, marca ---------- */
  rota('primeiro-uso', async (el) => {
    App.titulo(null);
    const estado = { perfil: null, nome: '', telefone: '', documento: '', cidade: '', cor: CORES[0], logo: '' };
    const passo1 = () => {
      el.innerHTML = `<p class="mini">Passo 1 de 3</p><h1>Qual é o seu tipo de negócio?</h1>
        <p class="sub">O Firmo liga só o que você usa. Dá para mudar depois em Mais > Módulos.</p>${perfisHtml(estado.perfil)}`;
      el.querySelectorAll('[data-perfil]').forEach((b) => { b.onclick = () => { estado.perfil = b.dataset.perfil; passo2(); }; });
    };
    const passo2 = () => {
      el.innerHTML = `<p class="mini">Passo 2 de 3</p><h1>Dados que saem no PDF</h1>
        <form class="cartao" id="f">
          <div class="campo"><label>Nome do negócio</label><input name="nome" required value="${U.esc(estado.nome)}" placeholder="Ex.: Silva Elétrica"></div>
          <div class="campo"><label>WhatsApp</label><input name="telefone" inputmode="tel" value="${U.esc(estado.telefone)}" placeholder="(11) 99999-9999"></div>
          <div class="duas">
            <div class="campo"><label>CPF ou CNPJ (opcional)</label><input name="documento" value="${U.esc(estado.documento)}"></div>
            <div class="campo"><label>Cidade</label><input name="cidade" value="${U.esc(estado.cidade)}"></div>
          </div>
          <div class="botoes"><button type="button" class="btn linha" id="volta">Voltar</button><button class="btn">Continuar</button></div>
        </form>`;
      el.querySelector('#volta').onclick = passo1;
      el.querySelector('#f').onsubmit = (e) => { e.preventDefault(); Object.assign(estado, U.lerForm(e.target)); passo3(); };
    };
    const passo3 = () => {
      el.innerHTML = `<p class="mini">Passo 3 de 3</p><h1>Sua marca</h1>
        <div class="cartao">
          <div class="campo"><span class="rotulo">Logo (opcional)</span>
            <div style="display:flex;gap:12px;align-items:center">
              <div class="logo-previa" id="prev">${estado.logo ? `<img src="${estado.logo}" class="logo-previa">` : IC.caixa}</div>
              <label class="btn sec">Escolher imagem<input type="file" accept="image/*" id="logo" hidden></label>
            </div></div>
          <div class="campo"><span class="rotulo">Cor principal</span><div class="cores">${CORES.map((c) => `<button type="button" style="background:${c}" data-cor="${c}" class="${c === estado.cor ? 'ativa' : ''}" aria-label="Cor ${c}"></button>`).join('')}</div></div>
          <div class="botoes"><button type="button" class="btn linha" id="volta">Voltar</button><button class="btn" id="fim">Pronto, começar</button></div>
        </div>`;
      el.querySelector('#volta').onclick = passo2;
      el.querySelector('#logo').onchange = async (e) => {
        const f = e.target.files[0]; if (!f) return;
        estado.logo = await U.reduzirImagem(f, 300, 0.85);
        el.querySelector('#prev').innerHTML = `<img src="${estado.logo}" class="logo-previa">`;
      };
      el.querySelectorAll('[data-cor]').forEach((b) => { b.onclick = () => { estado.cor = b.dataset.cor; el.querySelectorAll('[data-cor]').forEach((x) => x.classList.toggle('ativa', x === b)); App.aplicarTema({ cor: estado.cor }); }; });
      el.querySelector('#fim').onclick = async () => {
        const p = R.PERFIS[estado.perfil];
        await DB.salvarEmpresa(Object.assign({}, estado, {
          modulos: p.modulos.slice(), ramo: p.ramo, modeloPdf: 'faixa',
          textoOrcamento: 'Orçamento sujeito a alteração após a validade.',
          validadePadrao: 7
        }));
        await App.recarregarEmpresa();
        U.aviso('Tudo pronto.');
        App.ir('#/inicio');
      };
    };
    passo1();
  });

  /* ---------- início ---------- */
  rota('inicio', async (el) => {
    App.titulo(null);
    const emp = App.emp;
    const perfil = R.PERFIS[emp.perfil] || R.PERFIS.prestador;
    const [docs, pags, clientes, itens, movs] = await Promise.all([DB.todos('documentos'), DB.todos('pagamentos'), DB.todos('clientes'), DB.todos('itens'), DB.todos('movimentos')]);
    const mes = U.hoje().slice(0, 7);
    const vendidos = docs.filter((d) => R.contaComoVenda(d) && (d.data || '').slice(0, 7) === mes);
    const vendido = vendidos.reduce((s, d) => s + R.totais(d).total, 0);
    const recebido = pags.filter((p) => (p.data || '').slice(0, 7) === mes).reduce((s, p) => s + U.num(p.valor), 0);
    const abertos = docs.filter((d) => R.contaComoVenda(d)).map((d) => ({ d, s: R.situacao(d, pags) })).filter((x) => x.s.saldo > 0.009);
    const aReceber = abertos.reduce((s, x) => s + x.s.saldo, 0);

    const atencao = [];
    abertos.filter((x) => x.s.atrasado).slice(0, 4).forEach((x) => {
      const c = clientes.find((k) => k.id === x.d.clienteId);
      atencao.push({ ic: 'alerta', t: `${c ? c.nome : 'Cliente'} está com ${U.dinheiro(x.s.valorAtrasado)} atrasado`, ir: '#/doc/' + x.d.id });
    });
    const hoje = U.hoje(), amanha = U.somarDias(hoje, 1);
    docs.filter((d) => d.dataEntrega && (d.dataEntrega === hoje || d.dataEntrega === amanha) && !R.cancelado(d) && !['entregue', 'concluída'].includes(d.status))
      .slice(0, 4).forEach((d) => {
        const c = clientes.find((k) => k.id === d.clienteId);
        atencao.push({ ic: 'agenda', t: `${d.dataEntrega === hoje ? 'Hoje' : 'Amanhã'}${d.horaEntrega ? ' ' + d.horaEntrega : ''}: ${R.TIPOS[d.tipo].nome.toLowerCase()} de ${c ? c.nome : 'cliente'}`, ir: '#/doc/' + d.id });
      });
    docs.filter((d) => d.tipo === 'orcamento' && d.status === 'enviado' && U.diasEntre(d.enviadoEm || d.data, hoje) >= 3).slice(0, 3).forEach((d) => {
      const c = clientes.find((k) => k.id === d.clienteId);
      atencao.push({ ic: 'whats', t: `Orçamento de ${c ? c.nome : 'cliente'} sem resposta há ${U.diasEntre(d.enviadoEm || d.data, hoje)} dias`, ir: '#/doc/' + d.id });
    });
    if ((emp.modulos || []).includes('estoque')) {
      itens.filter((i) => i.controlaEstoque && U.num(i.minimo) > 0 && R.estoqueItem(i.id, movs) <= U.num(i.minimo)).slice(0, 3).forEach((i) => {
        atencao.push({ ic: 'caixa', t: `Estoque baixo: ${i.nome} (${U.numBR(R.estoqueItem(i.id, movs))})`, ir: '#/item/' + i.id });
      });
    }

    const recentes = docs.slice().sort((a, b) => (b.atualizado || '').localeCompare(a.atualizado || '')).slice(0, 5);
    const nomeCli = (id) => { const c = clientes.find((k) => k.id === id); return c ? c.nome : 'Sem cliente'; };

    el.innerHTML = `
      <h1>${new Date().getHours() < 12 ? 'Bom dia' : new Date().getHours() < 18 ? 'Boa tarde' : 'Boa noite'}</h1>
      <div class="grade-acoes">${perfil.inicio.filter((a) => ACOES[a]).map((a, i) => `
        <button class="acao-grande ${i === 0 ? 'principal' : ''}" data-ir="${ACOES[a].ir}"><span class="bola">${IC[ACOES[a].ic]}</span>${ACOES[a].rot}</button>`).join('')}
      </div>
      <div class="numeros">
        <div class="numero"><b>${U.dinheiro(vendido)}</b><span>Vendido no mês</span></div>
        <div class="numero"><b>${U.dinheiro(recebido)}</b><span>Recebido no mês</span></div>
        <div class="numero"><b>${U.dinheiro(aReceber)}</b><span>A receber</span></div>
      </div>
      ${atencao.length ? `<h2>Atenção</h2><div class="lista">${atencao.map((a) => `
        <button class="linha-item" data-ir="${a.ir}">${IC[a.ic]}<span class="meio"><span class="titulo" style="white-space:normal">${U.esc(a.t)}</span></span>${IC.seta}</button>`).join('')}</div>` : ''}
      <h2>Recentes</h2>
      ${recentes.length ? `<div class="lista">${recentes.map((d) => T.linhaDoc(d, nomeCli(d.clienteId), pags)).join('')}</div>`
        : `<div class="vazio">${IC.doc}<div>Nada por aqui ainda. Comece pelo botão verde lá em cima.</div></div>`}`;
    App.ligarLinks(el);
  });

  /* ---------- Mais (admin) ---------- */
  rota('mais', async (el) => {
    App.titulo(null);
    const itens = [
      ['#/admin/empresa', 'cliente', 'Dados da empresa', 'Nome, CNPJ, contatos e Pix que saem no PDF'],
      ['#/admin/marca', 'selo', 'Marca e modelo do PDF', 'Logo, cor e estilo do documento'],
      ['#/admin/textos', 'doc', 'Textos padrão', 'Validade, garantia e observações automáticas'],
      ['#/admin/modulos', 'config', 'Módulos e tipo de negócio', 'Ligar e desligar partes do sistema'],
      ['#/admin/dados', 'nuvem', 'Conta Google e backup', 'Sincronização, cópia de segurança e recomeçar']
    ];
    el.innerHTML = `<h1>Mais</h1><div class="lista">${itens.map((i) => `
      <button class="linha-item" data-ir="${i[0]}">${IC[i[1]]}<span class="meio"><span class="titulo">${i[2]}</span><span class="detalhe">${i[3]}</span></span>${IC.seta}</button>`).join('')}</div>
      <p class="mini centro" style="margin-top:24px">Firmo ${FIRMO_CONFIG.VERSAO} · <a class="link" href="privacidade.html">Privacidade e termos</a></p>`;
    App.ligarLinks(el);
  });

  rota('admin/empresa', async (el) => {
    App.titulo('Dados da empresa', '#/mais');
    const e = App.emp;
    el.innerHTML = `<form class="cartao" id="f">
      <div class="campo"><label>Nome do negócio</label><input name="nome" value="${U.esc(e.nome)}" required></div>
      <div class="duas">
        <div class="campo"><label>WhatsApp</label><input name="telefone" inputmode="tel" value="${U.esc(e.telefone)}"></div>
        <div class="campo"><label>E-mail</label><input name="email" type="email" value="${U.esc(e.email)}"></div>
      </div>
      <div class="duas">
        <div class="campo"><label>CPF ou CNPJ</label><input name="documento" value="${U.esc(e.documento)}"></div>
        <div class="campo"><label>Cidade</label><input name="cidade" value="${U.esc(e.cidade)}"></div>
      </div>
      <div class="campo"><label>Endereço</label><input name="endereco" value="${U.esc(e.endereco)}"></div>
      <div class="duas">
        <div class="campo"><label>Chave Pix</label><input name="pix" value="${U.esc(e.pix)}"></div>
        <div class="campo"><label>Nome no Pix</label><input name="pixNome" value="${U.esc(e.pixNome)}"></div>
      </div>
      <button class="btn cheio">Salvar</button></form>`;
    el.querySelector('#f').onsubmit = async (ev) => { ev.preventDefault(); await DB.salvarEmpresa(U.lerForm(ev.target)); await App.recarregarEmpresa(); U.aviso('Salvo.'); App.ir('#/mais'); };
  });

  rota('admin/marca', async (el) => {
    App.titulo('Marca e modelo do PDF', '#/mais');
    const e = App.emp;
    let logo = e.logo || '', cor = e.cor || CORES[0], modelo = e.modeloPdf || 'faixa';
    const desenhar = () => {
      el.innerHTML = `<div class="cartao">
        <div class="campo"><span class="rotulo">Logo</span>
          <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">
            <div class="logo-previa">${logo ? `<img src="${logo}" class="logo-previa">` : IC.caixa}</div>
            <label class="btn sec">Trocar<input type="file" accept="image/*" id="logo" hidden></label>
            ${logo ? '<button class="link" id="tira">Remover</button>' : ''}
          </div></div>
        <div class="campo"><span class="rotulo">Cor</span><div class="cores">${CORES.map((c) => `<button type="button" style="background:${c}" data-cor="${c}" class="${c === cor ? 'ativa' : ''}" aria-label="Cor ${c}"></button>`).join('')}
          <input type="color" id="corLivre" value="${cor}" style="width:38px;height:38px;border:0;padding:0;background:none" aria-label="Outra cor"></div></div>
        <div class="campo"><span class="rotulo">Modelo do PDF</span><div class="abas">
          <button type="button" data-modelo="faixa" class="${modelo === 'faixa' ? 'ativo' : ''}">Faixa colorida</button>
          <button type="button" data-modelo="limpo" class="${modelo === 'limpo' ? 'ativo' : ''}">Limpo</button></div></div>
        <div class="botoes"><button class="btn linha" id="ver">${IC.pdf} Ver exemplo</button><button class="btn" id="salvar">Salvar</button></div></div>`;
      el.querySelector('#logo').onchange = async (ev) => { const f = ev.target.files[0]; if (f) { logo = await U.reduzirImagem(f, 300, 0.85); desenhar(); } };
      const tira = el.querySelector('#tira'); if (tira) tira.onclick = () => { logo = ''; desenhar(); };
      el.querySelectorAll('[data-cor]').forEach((b) => { b.onclick = () => { cor = b.dataset.cor; App.aplicarTema({ cor }); desenhar(); }; });
      el.querySelector('#corLivre').onchange = (ev) => { cor = ev.target.value; App.aplicarTema({ cor }); desenhar(); };
      el.querySelectorAll('[data-modelo]').forEach((b) => { b.onclick = () => { modelo = b.dataset.modelo; desenhar(); }; });
      el.querySelector('#ver').onclick = () => {
        const emp = Object.assign({}, App.emp, { logo, cor, modeloPdf: modelo });
        const exemplo = { tipo: 'orcamento', numero: 1, data: U.hoje(), validadeDias: 7, linhas: [{ desc: 'Serviço de exemplo', un: 'un', qtd: 1, preco: 150 }, { desc: 'Material de exemplo', un: 'm2', larg: 2, alt: 1.3, preco: 45 }], condicao: { tipo: 'avista', forma: 'Pix' } };
        try { PDF.abrir(PDF.documento(exemplo, { nome: 'Cliente de exemplo', telefone: '(11) 90000-0000' }, emp)); } catch (err) { U.aviso(err.message); }
      };
      el.querySelector('#salvar').onclick = async () => { await DB.salvarEmpresa({ logo, cor, modeloPdf: modelo }); await App.recarregarEmpresa(); U.aviso('Salvo.'); App.ir('#/mais'); };
    };
    desenhar();
  });

  rota('admin/textos', async (el) => {
    App.titulo('Textos padrão', '#/mais');
    const e = App.emp;
    el.innerHTML = `<form class="cartao" id="f">
      <div class="campo"><label>Validade padrão do orçamento (dias)</label><input name="validadePadrao" inputmode="numeric" value="${U.esc(e.validadePadrao || 7)}"></div>
      <div class="campo"><label>Texto no fim do orçamento</label><textarea name="textoOrcamento">${U.esc(e.textoOrcamento)}</textarea></div>
      <div class="campo"><label>Texto no fim da OS</label><textarea name="textoOS">${U.esc(e.textoOS)}</textarea></div>
      <div class="campo"><label>Texto de garantia</label><textarea name="textoGarantia" placeholder="Ex.: A garantia não cobre mau uso.">${U.esc(e.textoGarantia)}</textarea></div>
      <div class="campo"><label>Texto no fim do pedido e da venda</label><textarea name="textoPedido">${U.esc(e.textoPedido)}</textarea></div>
      <div class="campo"><label>Garantia padrão da OS (dias)</label><input name="garantiaPadrao" inputmode="numeric" value="${U.esc(e.garantiaPadrao || 90)}"></div>
      <div class="checks"><label><input type="checkbox" name="assinaturaOrcamento" ${e.assinaturaOrcamento ? 'checked' : ''}> Linhas de assinatura no orçamento</label></div>
      <button class="btn cheio" style="margin-top:14px">Salvar</button></form>`;
    el.querySelector('#f').onsubmit = async (ev) => { ev.preventDefault(); await DB.salvarEmpresa(U.lerForm(ev.target)); await App.recarregarEmpresa(); U.aviso('Salvo.'); App.ir('#/mais'); };
  });

  rota('admin/modulos', async (el) => {
    App.titulo('Módulos e tipo de negócio', '#/mais');
    const e = App.emp;
    const ativos = new Set(e.modulos || []);
    el.innerHTML = `<div class="cartao"><h3>Tipo de negócio</h3><p class="mini">Muda os botões da tela inicial.</p>${perfisHtml(e.perfil)}</div>
      <form class="cartao" id="f"><h3>Módulos</h3><div class="checks">${Object.entries(R.MODULOS).map(([k, m]) => `
        <label><input type="checkbox" name="m_${k}" ${ativos.has(k) ? 'checked' : ''} ${m.breve ? 'disabled' : ''}> <span>${m.nome}<br><small class="mini">${m.desc}</small></span></label>`).join('')}</div>
        <div class="campo" style="margin-top:14px"><label>Na OS, o que você atende?</label><select name="ramo">${Object.entries(R.RAMOS).map(([k, r]) => `<option value="${k}" ${e.ramo === k ? 'selected' : ''}>${r.nome}</option>`).join('')}</select></div>
        <button class="btn cheio">Salvar</button></form>`;
    el.querySelectorAll('[data-perfil]').forEach((b) => {
      b.onclick = async () => {
        const p = R.PERFIS[b.dataset.perfil];
        const mods = new Set([...(e.modulos || []), ...p.modulos]);
        await DB.salvarEmpresa({ perfil: b.dataset.perfil, modulos: [...mods] });
        await App.recarregarEmpresa(); U.aviso('Tipo de negócio trocado.'); App.ir('#/inicio');
      };
    });
    el.querySelector('#f').onsubmit = async (ev) => {
      ev.preventDefault();
      const o = U.lerForm(ev.target);
      const modulos = Object.keys(R.MODULOS).filter((k) => o['m_' + k]);
      await DB.salvarEmpresa({ modulos, ramo: o.ramo });
      await App.recarregarEmpresa(); U.aviso('Salvo.'); App.ir('#/mais');
    };
  });

  rota('admin/dados', async (el) => {
    App.titulo('Conta Google e backup', '#/mais');
    const demo = App.modo === 'demo';
    const st = SINC.estado();
    el.innerHTML = `
      <div class="cartao"><h3>Conta Google</h3>
        ${demo ? '<p class="sub">Na demonstração os dados ficam só neste aparelho.</p>'
          : !FIRMO_CONFIG.GOOGLE_CLIENT_ID ? '<p class="sub">A ligação com o Google entra na próxima versão. Por enquanto, faça cópias de segurança abaixo.</p>'
          : st.ligado ? `<p class="sub">Ligado. Planilha: <a href="${st.urlPlanilha}" target="_blank" rel="noopener">abrir no Google Planilhas</a>. Última sincronização: ${st.ultima ? new Date(st.ultima).toLocaleString('pt-BR') : 'ainda não'}.</p>
             <div class="botoes"><button class="btn sec" id="sincAgora">${IC.nuvem} Sincronizar agora</button><button class="btn linha" id="sair">Desligar deste aparelho</button></div>`
          : `<p class="sub">Ligue a sua conta para guardar tudo numa planilha no seu Google Drive e usar em outros aparelhos.</p><button class="btn" id="entrar">${IC.google} Entrar com Google</button>`}
      </div>
      <div class="cartao"><h3>Cópia de segurança</h3><p class="sub">Um arquivo com todos os dados deste aparelho.</p>
        <div class="botoes"><button class="btn sec" id="exportar">Baixar cópia</button><label class="btn linha">Restaurar cópia<input type="file" accept="application/json" id="importar" hidden></label></div></div>
      <div class="cartao"><h3>Recomeçar</h3><p class="sub">${demo ? 'Sai da demonstração e volta para a tela inicial.' : 'Apaga os dados deste aparelho. A planilha no Google, se ligada, não é apagada.'}</p>
        <button class="btn perigo" id="zerar">${demo ? 'Sair da demonstração' : 'Apagar dados deste aparelho'}</button></div>`;
    const on = (id, fn) => { const b = el.querySelector('#' + id); if (b) b.onclick = fn; };
    on('entrar', async () => { try { await SINC.entrar(); await App.recarregarEmpresa(); App.ir('#/admin/dados'); } catch (e) { U.aviso(e.message); } });
    on('sincAgora', async () => { try { await SINC.sincronizar(); U.aviso('Sincronizado.'); App.ir('#/admin/dados'); } catch (e) { U.aviso(e.message); } });
    on('sair', async () => { SINC.desligar(); U.aviso('Desligado deste aparelho.'); App.ir('#/admin/dados'); });
    on('exportar', async () => {
      const dados = {};
      for (const t of DB.TABELAS) dados[t] = await DB.todos(t, true);
      const blob = new Blob([JSON.stringify({ firmo: FIRMO_CONFIG.VERSAO, data: U.agora(), dados })], { type: 'application/json' });
      PDF.baixar(blob, `firmo-copia-${U.hoje()}.json`);
    });
    el.querySelector('#importar').onchange = async (ev) => {
      const f = ev.target.files[0]; if (!f) return;
      try {
        const j = JSON.parse(await f.text());
        if (!j.dados) throw new Error('Arquivo não é uma cópia do Firmo.');
        if (!(await U.confirmar('Os dados deste aparelho serão substituídos pelos da cópia. Continuar?', 'Restaurar', true))) return;
        await DB.limparTudo();
        for (const t of DB.TABELAS) for (const r of (j.dados[t] || [])) await DB.salvar(t, r, { silencioso: true, manterData: true });
        await App.recarregarEmpresa(); U.aviso('Cópia restaurada.'); App.ir('#/inicio');
      } catch (e) { U.aviso(e.message || 'Não foi possível ler o arquivo.'); }
    };
    on('zerar', async () => {
      if (demo) { App.sairDemo(); return; }
      if (!(await U.confirmar('Apagar todos os dados deste aparelho? Isso não pode ser desfeito (a planilha no Google continua).', 'Apagar', true))) return;
      await DB.limparTudo(); SINC.desligar(); location.href = location.pathname;
    });
  });
})();
