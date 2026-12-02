/*
 * Firmo — dados locais (IndexedDB).
 * Tudo fica primeiro no aparelho (abre rápido e funciona sem internet).
 * Cada registro tem id, atualizado (ISO) e, se apagado, excluido: true (para a sincronização saber).
 * A demonstração usa outro banco ("firmo-demo"), separado dos dados reais.
 */
(function () {
  const TABELAS = ['empresa', 'clientes', 'itens', 'documentos', 'pagamentos', 'movimentos'];
  let banco = null;
  let nomeBanco = 'firmo';
  const ouvintes = [];

  function abrir(nome) {
    nomeBanco = nome || 'firmo';
    return new Promise((ok, erro) => {
      const req = indexedDB.open(nomeBanco, 1);
      req.onupgradeneeded = () => {
        const d = req.result;
        TABELAS.forEach((t) => { if (!d.objectStoreNames.contains(t)) d.createObjectStore(t, { keyPath: 'id' }); });
      };
      req.onsuccess = () => { banco = req.result; ok(banco); };
      req.onerror = () => erro(req.error);
    });
  }

  function tx(tabela, modo) { return banco.transaction(tabela, modo).objectStore(tabela); }
  const prom = (req) => new Promise((ok, erro) => { req.onsuccess = () => ok(req.result); req.onerror = () => erro(req.error); });

  async function todos(tabela, comExcluidos = false) {
    const lista = await prom(tx(tabela, 'readonly').getAll());
    return comExcluidos ? lista : lista.filter((r) => !r.excluido);
  }
  async function pegar(tabela, id) {
    const r = await prom(tx(tabela, 'readonly').get(id));
    return r && !r.excluido ? r : null;
  }
  async function salvar(tabela, registro, { silencioso = false, manterData = false } = {}) {
    const r = Object.assign({}, registro);
    if (!r.id) r.id = U.id();
    if (!r.criado) r.criado = U.agora();
    if (!manterData || !r.atualizado) r.atualizado = U.agora();
    await prom(tx(tabela, 'readwrite').put(r));
    if (!silencioso) avisar(tabela, r);
    return r;
  }
  async function excluir(tabela, id) {
    const r = await prom(tx(tabela, 'readwrite').get(id));
    if (!r) return;
    r.excluido = true; r.atualizado = U.agora();
    await prom(tx(tabela, 'readwrite').put(r));
    avisar(tabela, r);
  }
  async function limparTudo() {
    for (const t of TABELAS) await prom(tx(t, 'readwrite').clear());
  }

  /* empresa: registro único com id "empresa" */
  async function empresa() { return (await pegar('empresa', 'empresa')) || null; }
  async function salvarEmpresa(dados) {
    const atual = (await empresa()) || { id: 'empresa' };
    return salvar('empresa', Object.assign(atual, dados, { id: 'empresa' }));
  }

  /* numeração sequencial por tipo de documento */
  async function proximoNumero(tipo) {
    const emp = (await empresa()) || {};
    const nums = emp.numeros || {};
    const n = (nums[tipo] || 0) + 1;
    nums[tipo] = n;
    await salvarEmpresa({ numeros: nums });
    return n;
  }

  function avisar(tabela, r) { ouvintes.forEach((f) => { try { f(tabela, r); } catch (e) { console.error(e); } }); }
  function aoMudar(f) { ouvintes.push(f); }

  window.DB = { TABELAS, abrir, todos, pegar, salvar, excluir, limparTudo, empresa, salvarEmpresa, proximoNumero, aoMudar, nome: () => nomeBanco };
})();
