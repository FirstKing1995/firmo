/* Firmo — PDFs (gerados no próprio aparelho com jsPDF, sem servidor) */
(function () {
  const P = {};
  const A4 = { w: 210, h: 297, m: 14 };

  const rgb = (hex) => {
    const h = String(hex || '#0f3d3a').replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const din = (v) => U.dinheiro(v).replace(/ /g, ' ');

  function novo() {
    if (!window.jspdf) throw new Error('O gerador de PDF ainda não carregou. Confira a internet e tente de novo.');
    return new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' });
  }

  function linhasEmpresa(emp) {
    const l = [];
    if (emp.documento) l.push((U.soDigitos(emp.documento).length > 11 ? 'CNPJ ' : 'CPF ') + emp.documento);
    const contato = [emp.telefone, emp.email].filter(Boolean).join('  |  ');
    if (contato) l.push(contato);
    if (emp.endereco) l.push(emp.endereco);
    return l;
  }

  /* cabeçalho: devolve a altura usada */
  function cabecalho(pdf, emp, titulo, numero, data) {
    const cor = rgb(emp.cor);
    const modelo = emp.modeloPdf || 'faixa';
    let y = A4.m;
    if (modelo === 'faixa') {
      pdf.setFillColor(...cor); pdf.rect(0, 0, A4.w, 38, 'F');
      let x = A4.m;
      if (emp.logo) { try { pdf.addImage(emp.logo, 'JPEG', x, 7, 24, 24); x += 29; } catch (e) { /* logo inválida */ } }
      pdf.setTextColor(255, 255, 255);
      pdf.setFont('helvetica', 'bold'); pdf.setFontSize(15); pdf.text(emp.nome || 'Minha empresa', x, 15);
      pdf.setFont('helvetica', 'normal'); pdf.setFontSize(8.5);
      linhasEmpresa(emp).forEach((t, i) => pdf.text(pdf.splitTextToSize(t, 110)[0], x, 21 + i * 4.3));
      pdf.setFont('helvetica', 'bold'); pdf.setFontSize(12); pdf.text(titulo, A4.w - A4.m, 15, { align: 'right' });
      pdf.setFont('helvetica', 'normal'); pdf.setFontSize(9);
      if (numero) pdf.text('Nº ' + numero, A4.w - A4.m, 21, { align: 'right' });
      pdf.text(U.dataBR(data), A4.w - A4.m, 26, { align: 'right' });
      y = 46;
    } else {
      let x = A4.m;
      if (emp.logo) { try { pdf.addImage(emp.logo, 'JPEG', x, y, 22, 22); x += 27; } catch (e) { /* */ } }
      pdf.setTextColor(30, 36, 34);
      pdf.setFont('helvetica', 'bold'); pdf.setFontSize(15); pdf.text(emp.nome || 'Minha empresa', x, y + 6);
      pdf.setFont('helvetica', 'normal'); pdf.setFontSize(8.5); pdf.setTextColor(90, 98, 95);
      linhasEmpresa(emp).forEach((t, i) => pdf.text(pdf.splitTextToSize(t, 110)[0], x, y + 12 + i * 4.3));
      pdf.setTextColor(...cor); pdf.setFont('helvetica', 'bold'); pdf.setFontSize(13);
      pdf.text(titulo, A4.w - A4.m, y + 6, { align: 'right' });
      pdf.setTextColor(90, 98, 95); pdf.setFont('helvetica', 'normal'); pdf.setFontSize(9);
      if (numero) pdf.text('Nº ' + numero, A4.w - A4.m, y + 12, { align: 'right' });
      pdf.text(U.dataBR(data), A4.w - A4.m, y + 17, { align: 'right' });
      pdf.setDrawColor(...cor); pdf.setLineWidth(0.8); pdf.line(A4.m, y + 27, A4.w - A4.m, y + 27);
      y += 34;
    }
    pdf.setTextColor(30, 36, 34);
    return y;
  }

  function caixaCliente(pdf, y, cliente, extras) {
    pdf.setFillColor(244, 246, 244); pdf.roundedRect(A4.m, y, A4.w - 2 * A4.m, 20, 2, 2, 'F');
    pdf.setFontSize(7.5); pdf.setTextColor(120, 128, 125); pdf.setFont('helvetica', 'bold');
    pdf.text('CLIENTE', A4.m + 4, y + 5.5);
    pdf.setTextColor(30, 36, 34); pdf.setFontSize(10.5); pdf.text(cliente ? cliente.nome : 'Consumidor', A4.m + 4, y + 11);
    pdf.setFont('helvetica', 'normal'); pdf.setFontSize(8.5); pdf.setTextColor(90, 98, 95);
    const info = cliente ? [cliente.telefone, cliente.documento, cliente.endereco].filter(Boolean).join('  |  ') : '';
    if (info) pdf.text(pdf.splitTextToSize(info, 120)[0], A4.m + 4, y + 16);
    (extras || []).forEach((t, i) => pdf.text(t, A4.w - A4.m - 4, y + 11 + i * 5, { align: 'right' }));
    pdf.setTextColor(30, 36, 34);
    return y + 26;
  }

  function quebra(pdf, y, precisa, emp) {
    if (y + precisa > A4.h - 18) { pdf.addPage(); return A4.m + 4; }
    return y;
  }

  function tabela(pdf, y, doc, emp) {
    const cor = rgb(emp.cor);
    const col = { desc: A4.m + 3, qtd: 128, un: 142, preco: 168, total: A4.w - A4.m - 3 };
    const titulo = () => {
      pdf.setFillColor(...cor); pdf.rect(A4.m, y, A4.w - 2 * A4.m, 8, 'F');
      pdf.setTextColor(255, 255, 255); pdf.setFont('helvetica', 'bold'); pdf.setFontSize(8.5);
      pdf.text('DESCRIÇÃO', col.desc, y + 5.4); pdf.text('QTD', col.qtd, y + 5.4, { align: 'right' });
      pdf.text('UN', col.un, y + 5.4); pdf.text('VALOR UN.', col.preco, y + 5.4, { align: 'right' });
      pdf.text('TOTAL', col.total, y + 5.4, { align: 'right' });
      pdf.setTextColor(30, 36, 34); y += 8;
    };
    titulo();
    pdf.setFont('helvetica', 'normal'); pdf.setFontSize(9);
    (doc.linhas || []).forEach((l, i) => {
      const desc = pdf.splitTextToSize(l.desc || '', 100);
      let medidas = '';
      if (l.un === 'm2' && U.num(l.larg) && U.num(l.alt)) medidas = `${U.numBR(l.larg)} x ${U.numBR(l.alt)} m` + (U.num(l.pecas) > 1 ? ` x ${l.pecas} peças` : '');
      const altura = Math.max(7, desc.length * 4.2 + (medidas ? 4 : 0) + 3);
      const ny = quebra(pdf, y, altura, emp);
      if (ny !== y) { y = ny; titulo(); pdf.setFont('helvetica', 'normal'); pdf.setFontSize(9); }
      if (i % 2) { pdf.setFillColor(248, 249, 248); pdf.rect(A4.m, y, A4.w - 2 * A4.m, altura, 'F'); }
      pdf.text(desc, col.desc, y + 4.8);
      if (medidas) { pdf.setFontSize(7.5); pdf.setTextColor(120, 128, 125); pdf.text(medidas, col.desc, y + 4.8 + desc.length * 4.2); pdf.setFontSize(9); pdf.setTextColor(30, 36, 34); }
      pdf.text(U.numBR(R.qtdLinha(l)), col.qtd, y + 4.8, { align: 'right' });
      pdf.text(R.nomeUnidade(l.un || 'un').slice(0, 8), col.un, y + 4.8);
      pdf.text(din(l.preco), col.preco, y + 4.8, { align: 'right' });
      pdf.text(din(R.totalLinha(l)), col.total, y + 4.8, { align: 'right' });
      y += altura;
    });
    pdf.setDrawColor(225, 228, 225); pdf.setLineWidth(0.3); pdf.line(A4.m, y, A4.w - A4.m, y);
    return y + 4;
  }

  function blocoTotais(pdf, y, doc, emp) {
    const t = R.totais(doc);
    const x1 = 128, x2 = A4.w - A4.m - 3;
    y = quebra(pdf, y, 30, emp);
    pdf.setFontSize(9.5); pdf.setFont('helvetica', 'normal');
    const linha = (rot, val) => { pdf.text(rot, x1, y); pdf.text(val, x2, y, { align: 'right' }); y += 5.5; };
    if (t.desconto || t.acrescimo) linha('Subtotal', din(t.subtotal));
    if (t.desconto) linha('Desconto' + (doc.descontoTipo === '%' ? ` (${U.numBR(doc.desconto)}%)` : ''), '- ' + din(t.desconto));
    if (t.acrescimo) linha(doc.rotuloAcrescimo || 'Taxa de entrega', din(t.acrescimo));
    pdf.setFillColor(...rgb(emp.cor)); pdf.roundedRect(x1 - 4, y - 4.5, x2 - x1 + 7, 10, 1.5, 1.5, 'F');
    pdf.setTextColor(255, 255, 255); pdf.setFont('helvetica', 'bold'); pdf.setFontSize(11.5);
    pdf.text('TOTAL', x1, y + 2); pdf.text(din(t.total), x2, y + 2, { align: 'right' });
    pdf.setTextColor(30, 36, 34); pdf.setFont('helvetica', 'normal');
    return y + 12;
  }

  function secao(pdf, y, titulo, texto, emp) {
    if (!texto) return y;
    const linhas = pdf.splitTextToSize(String(texto), A4.w - 2 * A4.m);
    y = quebra(pdf, y, 8 + linhas.length * 4.3, emp);
    pdf.setFont('helvetica', 'bold'); pdf.setFontSize(8.5); pdf.setTextColor(...rgb(emp.cor));
    pdf.text(titulo.toUpperCase(), A4.m, y);
    pdf.setFont('helvetica', 'normal'); pdf.setFontSize(9); pdf.setTextColor(50, 58, 55);
    pdf.text(linhas, A4.m, y + 5);
    pdf.setTextColor(30, 36, 34);
    return y + 7 + linhas.length * 4.3;
  }

  function textoCondicao(doc) {
    const c = doc.condicao || {};
    const forma = c.forma ? ` (${c.forma})` : '';
    if (c.tipo === 'parcelado') {
      return R.parcelas(doc).map((p) => (p.entrada ? 'Entrada' : `Parcela ${p.n}`) + ` de ${din(p.valor)} em ${U.dataBR(p.venc)}`).join('\n') + forma;
    }
    if (c.tipo === 'prazo') return `A prazo, vencimento em ${U.dataBR(c.vencimento)}` + forma;
    return 'À vista' + forma;
  }

  function rodape(pdf, emp) {
    const total = pdf.getNumberOfPages();
    for (let i = 1; i <= total; i++) {
      pdf.setPage(i);
      pdf.setFontSize(7.5); pdf.setTextColor(150, 156, 153);
      pdf.text(`${emp.nome || ''}${total > 1 ? `  |  página ${i} de ${total}` : ''}`, A4.w / 2, A4.h - 8, { align: 'center' });
    }
  }

  function assinaturas(pdf, y, emp, cliente) {
    y = quebra(pdf, y + 10, 24, emp);
    pdf.setDrawColor(170, 176, 173); pdf.setLineWidth(0.3);
    pdf.line(A4.m + 4, y + 12, 95, y + 12); pdf.line(115, y + 12, A4.w - A4.m - 4, y + 12);
    pdf.setFontSize(8.5); pdf.setTextColor(90, 98, 95);
    pdf.text(emp.nome || 'Empresa', (A4.m + 4 + 95) / 2, y + 17, { align: 'center' });
    pdf.text(cliente ? cliente.nome : 'Cliente', (115 + A4.w - A4.m - 4) / 2, y + 17, { align: 'center' });
    pdf.setTextColor(30, 36, 34);
    return y + 22;
  }

  /* orçamento, OS, pedido ou venda */
  P.documento = (doc, cliente, emp) => {
    const pdf = novo();
    const tipo = R.TIPOS[doc.tipo];
    const numero = String(doc.numero || 0).padStart(4, '0');
    let y = cabecalho(pdf, emp, tipo.titulo, numero, doc.data);
    const extras = [];
    if (doc.tipo === 'orcamento' && doc.validadeDias) extras.push('Válido até ' + U.dataBR(U.somarDias(doc.data, doc.validadeDias)));
    if (doc.dataEntrega) extras.push((doc.tipo === 'pedido' ? 'Entrega: ' : 'Prazo: ') + U.dataBR(doc.dataEntrega) + (doc.horaEntrega ? ' ' + doc.horaEntrega : ''));
    y = caixaCliente(pdf, y, cliente, extras);

    if (doc.tipo === 'os' && doc.os) {
      const ramo = R.RAMOS[emp.ramo || 'equipamento'];
      const obj = [doc.os.objeto, ...ramo.campos.map((c, i) => doc.os['c' + i] ? `${c}: ${doc.os['c' + i]}` : '')].filter(Boolean).join('  |  ');
      y = secao(pdf, y, ramo.nome, obj, emp);
      y = secao(pdf, y, 'Relato do cliente / defeito', doc.os.defeito, emp);
      y = secao(pdf, y, 'Checklist de entrada', doc.os.checklist, emp);
    }
    if (doc.titulo) y = secao(pdf, y, 'Referente a', doc.titulo, emp);

    y = tabela(pdf, y, doc, emp);
    y = blocoTotais(pdf, y, doc, emp);
    y = secao(pdf, y, 'Condições de pagamento', textoCondicao(doc), emp);
    if (emp.pix) y = secao(pdf, y, 'Pix', emp.pix + (emp.pixNome ? ` (${emp.pixNome})` : ''), emp);
    if (doc.tipo === 'os' && doc.os) {
      y = secao(pdf, y, 'Serviço realizado', doc.os.realizado, emp);
      if (U.num(doc.os.garantiaDias)) y = secao(pdf, y, 'Garantia', `${doc.os.garantiaDias} dias a partir da entrega. ${emp.textoGarantia || ''}`.trim(), emp);
    }
    y = secao(pdf, y, 'Observações', doc.obs, emp);
    const padrao = doc.tipo === 'orcamento' ? emp.textoOrcamento : (doc.tipo === 'os' ? emp.textoOS : emp.textoPedido);
    y = secao(pdf, y, 'Informações', padrao, emp);
    if (doc.tipo === 'os' || (doc.tipo === 'orcamento' && emp.assinaturaOrcamento)) assinaturas(pdf, y, emp, cliente);
    rodape(pdf, emp);
    return pdf.output('blob');
  };

  /* recibo de um pagamento (ou do total) */
  P.recibo = (doc, cliente, emp, pagamento) => {
    const pdf = novo();
    const valor = pagamento ? U.num(pagamento.valor) : R.totais(doc).total;
    const data = pagamento ? pagamento.data : (doc.data || U.hoje());
    const numero = String(doc.numero || 0).padStart(4, '0') + (pagamento && pagamento.seq ? '-' + pagamento.seq : '');
    let y = cabecalho(pdf, emp, 'RECIBO', numero, data);
    pdf.setFont('helvetica', 'bold'); pdf.setFontSize(22); pdf.setTextColor(...rgb(emp.cor));
    pdf.text(din(valor), A4.w - A4.m, y + 6, { align: 'right' });
    pdf.setTextColor(30, 36, 34); pdf.setFont('helvetica', 'normal'); pdf.setFontSize(11);
    const ref = doc.titulo || R.textoDocNumero(doc);
    const quem = cliente ? `${cliente.nome}${cliente.documento ? ', ' + cliente.documento : ''}` : 'cliente';
    const forma = pagamento && pagamento.forma ? `, pago em ${pagamento.forma.toLowerCase()}` : '';
    const texto = `Recebi de ${quem} a importância de ${din(valor)} (${U.extenso(valor)}), referente a ${ref}${forma}.`;
    const linhas = pdf.splitTextToSize(texto, A4.w - 2 * A4.m);
    pdf.text(linhas, A4.m, y + 20, { lineHeightFactor: 1.6 });
    y += 26 + linhas.length * 7;
    if (pagamento) {
      const total = R.totais(doc).total;
      const pagos = (pagamento._todos || []).filter((p) => p.docId === doc.id && !p.excluido && p.data <= pagamento.data);
      const pagoAte = U.r2(pagos.reduce((s, p) => s + U.num(p.valor), 0));
      if (pagoAte < total - 0.009) {
        pdf.setFontSize(9.5); pdf.setTextColor(90, 98, 95);
        pdf.text(`Total do serviço: ${din(total)}   |   Pago até esta data: ${din(pagoAte)}   |   Saldo: ${din(total - pagoAte)}`, A4.m, y);
        y += 8;
      }
    }
    pdf.setTextColor(30, 36, 34); pdf.setFontSize(10.5);
    const cidade = emp.cidade ? emp.cidade + ', ' : '';
    const d = new Date(data + 'T12:00:00');
    pdf.text(`${cidade}${d.getDate()} de ${d.toLocaleDateString('pt-BR', { month: 'long' })} de ${d.getFullYear()}.`, A4.m, y + 8);
    y += 26;
    pdf.setDrawColor(170, 176, 173); pdf.line(60, y + 10, 150, y + 10);
    pdf.setFontSize(9); pdf.text(emp.nome || '', A4.w / 2, y + 15, { align: 'center' });
    if (emp.documento) pdf.text(emp.documento, A4.w / 2, y + 19.5, { align: 'center' });
    rodape(pdf, emp);
    return pdf.output('blob');
  };

  /* compartilhar (WhatsApp pelo menu do celular) ou baixar */
  P.compartilhar = async (blob, nomeArquivo, texto) => {
    const arquivo = new File([blob], nomeArquivo, { type: 'application/pdf' });
    if (navigator.canShare && navigator.canShare({ files: [arquivo] })) {
      try { await navigator.share({ files: [arquivo], text: texto || '' }); return 'compartilhado'; }
      catch (e) { if (e.name === 'AbortError') return 'cancelado'; }
    }
    P.baixar(blob, nomeArquivo);
    return 'baixado';
  };
  P.baixar = (blob, nomeArquivo) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = nomeArquivo; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };
  P.abrir = (blob) => { const url = URL.createObjectURL(blob); window.open(url, '_blank'); setTimeout(() => URL.revokeObjectURL(url), 60000); };

  P.nomeArquivo = (doc, prefixo) => {
    const t = (prefixo || R.TIPOS[doc.tipo].nome).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-');
    return `${t}-${String(doc.numero || 0).padStart(4, '0')}.pdf`;
  };

  window.PDF = P;
})();
