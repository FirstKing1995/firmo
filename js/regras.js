/* Firmo — regras do negócio (perfis, documentos, totais, saldo, estoque) */
(function () {
  const R = {};

  R.PERFIS = {
    prestador: {
      nome: 'Prestador de serviço',
      desc: 'Eletricista, técnico, oficina, reforma, limpeza, marido de aluguel.',
      icone: 'servico',
      modulos: ['orcamento', 'os', 'receber'],
      inicio: ['novo-orcamento', 'nova-os', 'receber', 'clientes'],
      ramo: 'equipamento'
    },
    loja: {
      nome: 'Loja e revenda',
      desc: 'Roupas, cosméticos, peças, presentes, venda por catálogo.',
      icone: 'loja',
      modulos: ['venda', 'receber', 'estoque', 'orcamento'],
      inicio: ['nova-venda', 'receber', 'itens', 'clientes'],
      ramo: 'equipamento'
    },
    comida: {
      nome: 'Comida e encomendas',
      desc: 'Doceria, bolos, marmitas, salgados, festas.',
      icone: 'comida',
      modulos: ['pedido', 'receber', 'orcamento'],
      inicio: ['novo-pedido', 'receber', 'itens', 'clientes'],
      ramo: 'evento'
    }
  };

  R.MODULOS = {
    orcamento: { nome: 'Orçamentos', desc: 'Orçamento em PDF com a sua logo.' },
    os: { nome: 'Ordem de serviço', g: 'a', desc: 'OS com equipamento, defeito, checklist e garantia.' },
    pedido: { nome: 'Pedidos e encomendas', desc: 'Pedidos com data de entrega.' },
    venda: { nome: 'Venda rápida', desc: 'Venda de balcão com recibo.' },
    receber: { nome: 'A receber e fiado', desc: 'Quem deve, quanto, e cobrança pelo WhatsApp.' },
    estoque: { nome: 'Estoque', desc: 'Quantidade por produto e aviso de mínimo.' },
    agenda: { nome: 'Agenda', desc: 'Em breve.', breve: true },
    catalogo: { nome: 'Catálogo e cardápio online', desc: 'Em breve.', breve: true }
  };

  R.RAMOS = {
    equipamento: { nome: 'Equipamento', campos: ['Marca', 'Modelo', 'Nº de série'] },
    veiculo: { nome: 'Veículo', campos: ['Marca/modelo', 'Placa', 'Km'] },
    ambiente: { nome: 'Local / ambiente', campos: ['Ambiente', 'Medidas', 'Referência'] },
    evento: { nome: 'Evento', campos: ['Tipo de evento', 'Local', 'Nº de pessoas'] }
  };

  R.TIPOS = {
    orcamento: { nome: 'Orçamento', g: 'o', titulo: 'ORÇAMENTO', icone: 'doc', status: ['rascunho', 'enviado', 'aprovado', 'recusado'] },
    os: { nome: 'Ordem de serviço', titulo: 'ORDEM DE SERVIÇO', icone: 'os', status: ['aberta', 'em andamento', 'concluída', 'entregue', 'cancelada'] },
    pedido: { nome: 'Pedido', g: 'o', titulo: 'PEDIDO', icone: 'pedido', status: ['novo', 'confirmado', 'pronto', 'entregue', 'cancelado'] },
    venda: { nome: 'Venda', g: 'a', titulo: 'VENDA', icone: 'carrinho', status: ['concluída', 'cancelada'] }
  };

  R.UNIDADES = [
    ['un', 'unidade'], ['h', 'hora'], ['dia', 'diária'], ['m2', 'm²'], ['m', 'metro'],
    ['kg', 'kg'], ['pessoa', 'pessoa'], ['serv', 'serviço'], ['cx', 'caixa'], ['par', 'par']
  ];
  R.nomeUnidade = (u) => (R.UNIDADES.find((x) => x[0] === u) || [u, u])[1];

  R.FORMAS = ['Pix', 'Dinheiro', 'Cartão de débito', 'Cartão de crédito', 'Transferência', 'Boleto', 'Outro'];

  R.corStatus = (s) => {
    if (['aprovado', 'concluída', 'entregue', 'pago'].includes(s)) return 'ok';
    if (['recusado', 'cancelada', 'cancelado', 'atrasado'].includes(s)) return 'perigo';
    if (['enviado', 'em andamento', 'confirmado', 'pronto'].includes(s)) return 'azul';
    return 'alerta';
  };
  R.cancelado = (d) => ['cancelada', 'cancelado', 'recusado'].includes(d.status);

  R.statusInicial = (tipo) => R.TIPOS[tipo].status[0];

  /* linha: quantidade (com medidas para m²) e total */
  R.qtdLinha = (l) => {
    if (l.un === 'm2' && U.num(l.larg) > 0 && U.num(l.alt) > 0) return U.r2(U.num(l.larg) * U.num(l.alt) * (U.num(l.pecas) || 1));
    return U.num(l.qtd);
  };
  R.totalLinha = (l) => U.r2(R.qtdLinha(l) * U.num(l.preco));

  R.totais = (doc) => {
    const linhas = doc.linhas || [];
    const subtotal = U.r2(linhas.reduce((s, l) => s + R.totalLinha(l), 0));
    const descV = U.num(doc.desconto);
    const desconto = U.r2(doc.descontoTipo === '%' ? subtotal * descV / 100 : descV);
    const acrescimo = U.r2(U.num(doc.acrescimo));
    const total = U.r2(Math.max(0, subtotal - desconto + acrescimo));
    return { subtotal, desconto, acrescimo, total };
  };

  /* conta como venda (entra no faturamento e no a receber)? */
  R.contaComoVenda = (d) => {
    if (d.excluido || R.cancelado(d)) return false;
    if (d.tipo === 'orcamento') return d.status === 'aprovado' && !d.convertidoEm;
    return true;
  };

  /* pagamentos */
  R.pagoDoc = (doc, pagamentos) => U.r2(pagamentos.filter((p) => p.docId === doc.id && !p.excluido).reduce((s, p) => s + U.num(p.valor), 0));
  R.saldoDoc = (doc, pagamentos) => U.r2(R.totais(doc).total - R.pagoDoc(doc, pagamentos));

  /* plano de pagamento: entrada + parcelas */
  R.parcelas = (doc) => {
    const c = doc.condicao || {};
    const total = R.totais(doc).total;
    if (c.tipo !== 'parcelado') return [{ n: 1, venc: (c.tipo === 'prazo' && c.vencimento) || doc.dataEntrega || doc.data || U.hoje(), valor: total, entrada: c.tipo === 'avista' }];
    const lista = [];
    const entrada = U.r2(U.num(c.entrada));
    if (entrada > 0) lista.push({ n: 0, venc: doc.data || U.hoje(), valor: entrada, entrada: true });
    const n = Math.max(1, parseInt(c.nParcelas, 10) || 1);
    const resto = U.r2(total - entrada);
    const base = Math.floor((resto / n) * 100) / 100;
    let acumulado = 0;
    const primeiro = c.primeiroVenc || U.somarMeses(doc.data || U.hoje(), 1);
    for (let i = 1; i <= n; i++) {
      const valor = i === n ? U.r2(resto - acumulado) : base;
      acumulado = U.r2(acumulado + valor);
      const venc = c.intervalo === 'semanal' ? U.somarDias(primeiro, 7 * (i - 1)) : (c.intervalo === 'quinzenal' ? U.somarDias(primeiro, 15 * (i - 1)) : U.somarMeses(primeiro, i - 1));
      lista.push({ n: i, venc, valor });
    }
    return lista;
  };

  /* situação das parcelas, consumindo o que já foi pago em ordem */
  R.situacao = (doc, pagamentos) => {
    let pago = R.pagoDoc(doc, pagamentos);
    const hoje = U.hoje();
    const lista = R.parcelas(doc).map((p) => {
      const coberto = Math.min(pago, p.valor);
      pago = U.r2(pago - coberto);
      const falta = U.r2(p.valor - coberto);
      // orçamento aprovado ainda não virou serviço: fica em aberto, sem atraso
      let estado = falta <= 0.009 ? 'pago' : (p.venc < hoje && doc.tipo !== 'orcamento' ? 'atrasado' : 'aberto');
      return Object.assign({}, p, { falta, estado });
    });
    const abertas = lista.filter((p) => p.estado !== 'pago');
    return {
      parcelas: lista,
      saldo: R.saldoDoc(doc, pagamentos),
      proxima: abertas[0] || null,
      atrasado: lista.some((p) => p.estado === 'atrasado'),
      valorAtrasado: U.r2(lista.filter((p) => p.estado === 'atrasado').reduce((s, p) => s + p.falta, 0))
    };
  };

  /* estoque = soma dos movimentos do item */
  R.estoqueItem = (itemId, movimentos) => U.r2(movimentos.filter((m) => m.itemId === itemId && !m.excluido).reduce((s, m) => s + U.num(m.qtd), 0));

  /* baixa ou devolução de estoque de um documento */
  R.movimentarEstoque = async (doc, sinal, motivo) => {
    const itens = await DB.todos('itens');
    for (const l of doc.linhas || []) {
      const it = itens.find((i) => i.id === l.itemId);
      if (!it || !it.controlaEstoque) continue;
      await DB.salvar('movimentos', { itemId: it.id, qtd: U.r2(sinal * R.qtdLinha(l)), docId: doc.id, motivo, data: U.hoje() });
    }
  };

  R.textoDocNumero = (doc) => `${R.TIPOS[doc.tipo].nome} nº ${String(doc.numero || 0).padStart(4, '0')}`;

  window.R = R;
})();
