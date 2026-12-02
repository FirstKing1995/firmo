/* Firmo — dados de exemplo da demonstração (um conjunto por tipo de negócio) */
(function () {
  const hoje = () => U.hoje();
  const dia = (n) => U.somarDias(U.hoje(), n);

  const BASE = {
    prestador: {
      empresa: { nome: 'Silva Elétrica e Reparos', telefone: '(11) 98888-1234', documento: '12.345.678/0001-90', cidade: 'São Paulo', endereco: 'Rua das Palmeiras, 120 - Centro', pix: 'silvaeletrica@email.com', pixNome: 'João Silva', cor: '#1f4e8c', ramo: 'equipamento', textoOrcamento: 'Material incluso conforme lista. Orçamento sujeito a alteração após a validade.', textoGarantia: 'A garantia não cobre mau uso ou intervenção de terceiros.' },
      itens: [
        { nome: 'Instalação de tomada', preco: 60, un: 'un', categoria: 'Elétrica' },
        { nome: 'Troca de disjuntor', preco: 90, un: 'un', categoria: 'Elétrica' },
        { nome: 'Instalação de chuveiro', preco: 120, un: 'un', categoria: 'Elétrica' },
        { nome: 'Visita técnica', preco: 80, un: 'serv', categoria: 'Serviços' },
        { nome: 'Mão de obra', preco: 75, un: 'h', categoria: 'Serviços' },
        { nome: 'Pintura de parede', preco: 28, un: 'm2', categoria: 'Reforma' }
      ],
      clientes: [
        { nome: 'Mariana Costa', telefone: '(11) 97777-0001', endereco: 'Av. Brasil, 455' },
        { nome: 'Padaria Pão Quente', telefone: '(11) 97777-0002', documento: '98.765.432/0001-10' },
        { nome: 'Carlos Henrique', telefone: '(11) 97777-0003' },
        { nome: 'Ana Paula Souza', telefone: '(11) 97777-0004' }
      ],
      docs: [
        { tipo: 'orcamento', status: 'enviado', cli: 0, data: dia(-5), enviadoEm: dia(-5), validadeDias: 7, titulo: 'Reforma elétrica da cozinha', linhas: [[0, 4], [2, 1], [4, 3]], condicao: { tipo: 'parcelado', entrada: 150, nParcelas: 2, forma: 'Pix' } },
        { tipo: 'orcamento', status: 'aprovado', cli: 1, data: dia(-2), validadeDias: 7, titulo: 'Quadro de energia', linhas: [[1, 3], [3, 1]], condicao: { tipo: 'avista', forma: 'Pix' } },
        { tipo: 'os', status: 'em andamento', cli: 2, data: dia(-1), dataEntrega: dia(1), linhas: [[3, 1], [4, 2]], os: { objeto: 'Chuveiro elétrico', c0: 'Lorenzetti', c1: 'Advanced', defeito: 'Não esquenta', checklist: 'Resistência queimada, fiação ok', garantiaDias: 90 }, condicao: { tipo: 'avista', forma: 'Dinheiro' } },
        { tipo: 'os', status: 'entregue', cli: 3, data: dia(-40), linhas: [[5, 1, { larg: 4, alt: 2.7, pecas: 2 }]], titulo: 'Pintura da sala', os: { objeto: 'Sala', garantiaDias: 30 }, condicao: { tipo: 'parcelado', entrada: 200, nParcelas: 3, primeiroVenc: dia(-25), forma: 'Pix' }, pagos: [[200, -40], [130, -25]] }
      ]
    },
    loja: {
      empresa: { nome: 'Bella Moda', telefone: '(21) 98888-5555', cidade: 'Niterói', pix: '21988885555', pixNome: 'Bella Moda', cor: '#8a1f3d', ramo: 'equipamento', textoPedido: 'Trocas em até 7 dias com etiqueta.' },
      itens: [
        { nome: 'Vestido midi floral', preco: 149.9, custo: 70, un: 'un', categoria: 'Vestidos', controlaEstoque: true, inicial: 8, minimo: 3 },
        { nome: 'Blusa de linho', preco: 89.9, custo: 38, un: 'un', categoria: 'Blusas', controlaEstoque: true, inicial: 12, minimo: 4 },
        { nome: 'Calça pantalona', preco: 129.9, custo: 55, un: 'un', categoria: 'Calças', controlaEstoque: true, inicial: 3, minimo: 3 },
        { nome: 'Cinto de couro', preco: 59.9, custo: 22, un: 'un', categoria: 'Acessórios', controlaEstoque: true, inicial: 15, minimo: 5 },
        { nome: 'Kit brincos', preco: 39.9, custo: 12, un: 'un', categoria: 'Acessórios', controlaEstoque: true, inicial: 20, minimo: 5 }
      ],
      clientes: [
        { nome: 'Fernanda Lima', telefone: '(21) 97777-1001' },
        { nome: 'Juliana Rocha', telefone: '(21) 97777-1002' },
        { nome: 'Patrícia Gomes', telefone: '(21) 97777-1003' }
      ],
      docs: [
        { tipo: 'venda', status: 'concluída', cli: 0, data: dia(-20), linhas: [[0, 1], [3, 1]], condicao: { tipo: 'parcelado', nParcelas: 3, primeiroVenc: dia(-10), intervalo: 'mensal', forma: 'Dinheiro' }, pagos: [[69.93, -10]] },
        { tipo: 'venda', status: 'concluída', cli: 1, data: dia(-3), linhas: [[1, 2]], condicao: { tipo: 'avista', forma: 'Pix' }, pagos: [[179.8, -3]] },
        { tipo: 'venda', status: 'concluída', cli: 2, data: dia(-15), linhas: [[2, 1], [4, 1]], condicao: { tipo: 'prazo', vencimento: dia(-1), forma: 'Pix' } },
        { tipo: 'venda', status: 'concluída', cli: null, data: hoje(), linhas: [[4, 2]], condicao: { tipo: 'avista', forma: 'Cartão de débito' }, pagos: [[79.8, 0]] }
      ]
    },
    comida: {
      empresa: { nome: 'Doce Encanto Confeitaria', telefone: '(31) 98888-7777', cidade: 'Belo Horizonte', pix: 'doceencanto@email.com', pixNome: 'Camila Reis', cor: '#b3541e', ramo: 'evento', textoPedido: 'Pedidos com 50% de sinal. Retirada no endereço combinado.' },
      itens: [
        { nome: 'Bolo de chocolate (1 kg)', preco: 95, un: 'kg', categoria: 'Bolos' },
        { nome: 'Bolo de ninho com morango (1 kg)', preco: 110, un: 'kg', categoria: 'Bolos' },
        { nome: 'Brigadeiro gourmet (cento)', preco: 160, un: 'un', categoria: 'Doces' },
        { nome: 'Coxinha (cento)', preco: 90, un: 'un', categoria: 'Salgados' },
        { nome: 'Kit festa 20 pessoas', preco: 380, un: 'un', categoria: 'Kits' }
      ],
      clientes: [
        { nome: 'Renata Alves', telefone: '(31) 97777-2001' },
        { nome: 'Escritório Contábil Minas', telefone: '(31) 97777-2002' },
        { nome: 'Lúcia Martins', telefone: '(31) 97777-2003' }
      ],
      docs: [
        { tipo: 'pedido', status: 'confirmado', cli: 0, data: dia(-4), dataEntrega: hoje(), horaEntrega: '16:00', titulo: 'Aniversário 5 anos', linhas: [[1, 2], [2, 1]], acrescimo: 15, condicao: { tipo: 'parcelado', entrada: 192.5, nParcelas: 1, primeiroVenc: hoje(), forma: 'Pix' }, pagos: [[192.5, -4]] },
        { tipo: 'pedido', status: 'novo', cli: 1, data: dia(-1), dataEntrega: dia(1), horaEntrega: '10:00', titulo: 'Café da manhã da equipe', linhas: [[3, 2], [2, 1]], condicao: { tipo: 'prazo', vencimento: dia(15), forma: 'Boleto' } },
        { tipo: 'orcamento', status: 'enviado', cli: 2, data: dia(-4), enviadoEm: dia(-4), validadeDias: 10, titulo: 'Casamento civil', linhas: [[4, 3], [2, 2]], condicao: { tipo: 'avista', forma: 'Pix' } },
        { tipo: 'pedido', status: 'entregue', cli: 0, data: dia(-30), dataEntrega: dia(-28), linhas: [[0, 1.5]], condicao: { tipo: 'avista', forma: 'Pix' }, pagos: [[142.5, -28]] }
      ]
    }
  };

  async function carregar(perfil) {
    const b = BASE[perfil];
    const p = R.PERFIS[perfil];
    await DB.salvarEmpresa(Object.assign({ perfil, modulos: p.modulos.slice(), modeloPdf: 'faixa', validadePadrao: 7, garantiaPadrao: 90 }, b.empresa));
    const itens = [];
    for (const i of b.itens) {
      const { inicial, ...dados } = i;
      const s = await DB.salvar('itens', dados, { silencioso: true });
      if (inicial) await DB.salvar('movimentos', { itemId: s.id, qtd: inicial, motivo: 'Estoque inicial', data: dia(-60) }, { silencioso: true });
      itens.push(s);
    }
    const clientes = [];
    for (const c of b.clientes) clientes.push(await DB.salvar('clientes', c, { silencioso: true }));
    for (const d of b.docs) {
      const doc = {
        tipo: d.tipo, status: d.status, data: d.data, clienteId: d.cli == null ? '' : clientes[d.cli].id,
        titulo: d.titulo || '', validadeDias: d.validadeDias, dataEntrega: d.dataEntrega, horaEntrega: d.horaEntrega, enviadoEm: d.enviadoEm,
        acrescimo: d.acrescimo || '', condicao: d.condicao, os: d.os,
        linhas: d.linhas.map(([i, q, extra]) => Object.assign({ itemId: itens[i].id, desc: itens[i].nome, un: itens[i].un, qtd: q, preco: itens[i].preco }, extra || {}))
      };
      doc.numero = await DB.proximoNumero(d.tipo);
      const s = await DB.salvar('documentos', doc, { silencioso: true });
      await T.atualizarEstoqueDoc(s);
      let seq = 0;
      for (const [valor, n] of d.pagos || []) await DB.salvar('pagamentos', { docId: s.id, clienteId: s.clienteId, valor, data: dia(n), forma: d.condicao.forma, seq: ++seq }, { silencioso: true });
    }
  }

  window.DEMO = { carregar };
})();
