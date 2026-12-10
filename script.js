// =====================================================================
// 1. CONFIGURAÇÃO DO FIREBASE
// =====================================================================
const firebaseConfig = {
    apiKey: "AIzaSyBPAvU9bZHSbF1_GVmeNNptsLHTt2EWVxw",
    authDomain: "lgcontas-fd1fd" + ".firebaseapp.com",
    databaseURL: "https://" + "lgcontas-fd1fd-default-rtdb" + ".firebaseio.com",
    projectId: "lgcontas-fd1fd",
    storageBucket: "lgcontas-fd1fd.firebasestorage.app",
    messagingSenderId: "1040928505409",
    appId: "1:1040928505409:web:6458291b4b917d600d10c0"
};

let db = null;
let usandoFirebase = false;

if (firebaseConfig.apiKey !== "COLE_SUA_API_KEY_AQUI") {
    firebase.initializeApp(firebaseConfig);
    db = firebase.database();
    usandoFirebase = true;

    const statusEl = document.getElementById("statusFirebase");
    if (statusEl) {
        db.ref(".info/connected").on("value", (snap) => {
            if (snap.val() === true) {
                statusEl.className = "status-firebase online";
                statusEl.innerHTML = "☁️ Sincronizado";
            } else {
                statusEl.className = "status-firebase offline";
                statusEl.innerHTML = "⚠️ Offline";
            }
        });
    }
}

// =====================================================================
// 2. DADOS DOS BANCOS PIX (NUBANK E INTER)
// =====================================================================
const DADOS_PIX = {
    nubank: {
        nome: "Nubank",
        titular: "Chave Celular",
        copiaECola: "18997176569"
    },
    inter: {
        nome: "Banco Inter",
        titular: "DAVID NOGUEIRA VIEIRA",
        copiaECola: "2304e2fa-06de-4542-a3b8-88bbee48d1d8"
    }
};

// =====================================================================
// 3. ESTADO E SINCRONIZAÇÃO EM TEMPO REAL (FIREBASE)
// =====================================================================
let estoque = JSON.parse(localStorage.getItem('bet_estoque')) || [];
let contasCompradas = JSON.parse(localStorage.getItem('bet_compradas')) || [];
let notificacoesCodigos = [];
let ultimoCodigoNotificadoId = localStorage.getItem('dexx_ultimo_codigo_id') || null;
let naoLidas = 0;

let usuarioAtual = null;
let contaSelecionadaPagamento = null;

if (usandoFirebase) {
    db.ref('dexx_dados').on('value', (snapshot) => {
        const val = snapshot.val() || {};
        estoque = val.estoque ? Object.values(val.estoque) : [];
        contasCompradas = val.contasCompradas ? Object.values(val.contasCompradas) : [];
        contasCompradas.sort((a, b) => b.id - a.id);
        atualizarInterface();
    });

    db.ref('dexx_codigos').limitToLast(30).on('value', (snapshot) => {
        const val = snapshot.val() || {};
        const lista = Object.entries(val).map(([key, item]) => ({
            firebaseKey: key,
            ...item
        }));
        lista.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
        notificacoesCodigos = lista;

        if (lista.length > 0) {
            const maisRecente = lista[0];
            if (ultimoCodigoNotificadoId && maisRecente.firebaseKey !== ultimoCodigoNotificadoId) {
                if (usuarioAtual === 'lg') {
                    dispararAlertaNovoCodigo(maisRecente);
                    naoLidas++;
                }
            }
            ultimoCodigoNotificadoId = maisRecente.firebaseKey;
            localStorage.setItem('dexx_ultimo_codigo_id', ultimoCodigoNotificadoId);
        }
        atualizarInterface();
    });
}

function salvarDados() {
    if (usandoFirebase) {
        const estoqueObj = {};
        estoque.forEach(item => { estoqueObj[item.id] = item; });
        const compradasObj = {};
        contasCompradas.forEach(item => { compradasObj[item.id] = item; });

        db.ref('dexx_dados').set({
            estoque: estoqueObj,
            contasCompradas: compradasObj
        });
    } else {
        localStorage.setItem('bet_estoque', JSON.stringify(estoque));
        localStorage.setItem('bet_compradas', JSON.stringify(contasCompradas));
        atualizarInterface();
    }
}

function zerarTudo() {
    if (confirm("Tem certeza que deseja apagar TODAS as contas do estoque e histórico?")) {
        estoque = [];
        contasCompradas = [];
        salvarDados();
        alert("Todos os dados foram zerados!");
    }
}

// =====================================================================
// 4. ALERTA SONORO & CÓPIA AUTOMÁTICA (OPERADOR)
// =====================================================================
function tocarSomAlerta() {
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        osc.frequency.setValueAtTime(1174.66, ctx.currentTime + 0.15);

        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.45);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.45);
    } catch (e) {
        console.warn("Navegador bloqueou áudio automático até interação:", e);
    }
}

function dispararAlertaNovoCodigo(item) {
    tocarSomAlerta();

    if (item.codigo && navigator.clipboard) {
        navigator.clipboard.writeText(item.codigo).catch(() => {});
    }

    const banner = document.getElementById('live-code-banner');
    if (banner) {
        document.getElementById('live-code-email').innerText = item.destinatario || 'Desconhecido';
        document.getElementById('live-code-val').innerText = item.codigo || '---';
        banner.style.display = 'flex';
    }
}

function testarAlertaSonoro() {
    dispararAlertaNovoCodigo({
        destinatario: 'testeoperador@gmail.com',
        codigo: '849210'
    });
    alert("Som tocado e código de teste '849210' copiado para a área de transferência!");
}

// =====================================================================
// 5. GERADOR DE E-MAILS SEM PONTOS (ADMIN)
// =====================================================================
function gerarEmailSemPontos() {
    const nomes = [
        "lucas", "gabriel", "mateus", "pedro", "joao", "rafael", "gustavo", "felipe",
        "bruno", "thiago", "rodrigo", "diego", "vinicius", "leonardo", "eduardo",
        "marcelo", "andre", "carlos", "daniel", "henrique", "caio", "igor", "renan",
        "amanda", "juliana", "camila", "mariana", "beatriz", "larissa", "fernanda",
        "patricia", "leticia", "gabriela", "carolina", "bianca", "natalia", "bruna"
    ];
    const sobrenomes = [
        "silva", "santos", "oliveira", "souza", "rodrigues", "ferreira", "alves",
        "pereira", "lima", "gomes", "costa", "ribeiro", "martins", "carvalho",
        "almeida", "lopes", "soares", "fernandes", "vieira", "barbosa", "rocha",
        "dias", "nascimento", "andrade", "moreira", "nunes", "marques", "machado"
    ];

    const emailsExistentes = new Set([
        ...estoque.map(c => (c.email || '').toLowerCase()),
        ...contasCompradas.map(c => (c.email || '').toLowerCase())
    ]);

    let novoEmail = "";
    let tentativas = 0;

    do {
        const nome = nomes[Math.floor(Math.random() * nomes.length)];
        const sobrenome = sobrenomes[Math.floor(Math.random() * sobrenomes.length)];
        const numero = Math.floor(10 + Math.random() * 9899);
        novoEmail = `${nome}${sobrenome}${numero}`.replace(/\./g, '') + "@gmail.com";
        tentativas++;
    } while (emailsExistentes.has(novoEmail) && tentativas < 100);

    document.getElementById('admin-email').value = novoEmail;
}

// =====================================================================
// 6. LOGIN E NAVEGAÇÃO
// =====================================================================
function fazerLogin() {
    const user = document.getElementById('login-user').value.trim();
    const pass = document.getElementById('login-pass').value.trim();
    const errorMsg = document.getElementById('login-error');

    if (user === 'lg' && pass === '12345678') {
        usuarioAtual = 'lg';
        iniciarPainel();
    } else if (user === 'dexx' && pass === '01051400') {
        usuarioAtual = 'dexx';
        iniciarPainel();
    } else {
        errorMsg.style.display = 'block';
    }
}

function iniciarPainel() {
    document.getElementById('login-error').style.display = 'none';
    document.getElementById('login-screen').style.display = 'none';
    document.getElementById('dashboard').style.display = 'flex';
    document.getElementById('user-display').innerText = `LOGADO: ${usuarioAtual.toUpperCase()}`;

    const navMenu = document.getElementById('nav-menu');
    navMenu.innerHTML = '';

    if (usuarioAtual === 'lg') {
        navMenu.innerHTML = `
            <li class="nav-item active" onclick="mudarAba('sec-gerar', this)">Gerar Conta</li>
            <li class="nav-item" onclick="mudarAba('sec-ativas', this)">Contas Ativas</li>
            <li class="nav-item" onclick="mudarAba('sec-notificacoes', this)">
                🔔 Notificações <span id="bell-count" class="bell-badge" style="display:none;">0</span>
            </li>
            <li class="nav-item" onclick="mudarAba('sec-historico', this)">Histórico</li>
            <li class="nav-item" onclick="mudarAba('sec-pagamentos', this)">Pagamentos</li>
        `;
        mudarAba('sec-gerar', navMenu.children[0]);
    } else if (usuarioAtual === 'dexx') {
        navMenu.innerHTML = `
            <li class="nav-item active" onclick="mudarAba('sec-admin-add', this)">Adicionar Conta</li>
            <li class="nav-item" onclick="mudarAba('sec-admin-vendas', this)">Controle & Pagamentos</li>
        `;
        mudarAba('sec-admin-add', navMenu.children[0]);
    }
    atualizarInterface();
}

function sair() {
    usuarioAtual = null;
    document.getElementById('login-user').value = '';
    document.getElementById('login-pass').value = '';
    document.getElementById('dashboard').style.display = 'none';
    document.getElementById('login-screen').style.display = 'flex';
}

function mudarAba(idSecao, elementoMenu) {
    document.querySelectorAll('.section').forEach(sec => sec.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
    document.getElementById(idSecao).classList.add('active');
    if (elementoMenu) elementoMenu.classList.add('active');

    if (idSecao === 'sec-notificacoes') {
        naoLidas = 0;
    }
    atualizarInterface();
}

// =====================================================================
// 7. FUNÇÕES ADMIN (DEXX)
// =====================================================================
function adicionarEstoque() {
    const site = document.getElementById('admin-site').value;
    const limite = document.getElementById('admin-limite').value;
    const user = document.getElementById('admin-user').value.trim();
    const pass = document.getElementById('admin-pass').value.trim();
    const email = document.getElementById('admin-email').value.trim().toLowerCase();
    const emailPass = document.getElementById('admin-emailpass').value.trim();

    if (!user || !pass || !email || !emailPass) {
        alert("Preencha todos os campos da conta!");
        return;
    }

    estoque.push({ id: Date.now(), site, limite, user, pass, email, emailPass });
    salvarDados();

    document.getElementById('admin-user').value = '';
    document.getElementById('admin-pass').value = '';
    document.getElementById('admin-email').value = '';
    document.getElementById('admin-emailpass').value = '';
    alert(`Conta (${site} - Limite ${limite}) adicionada ao estoque!`);
}

function removerEstoque(id) {
    estoque = estoque.filter(c => c.id !== id);
    salvarDados();
}

// =====================================================================
// 8. FUNÇÕES COMPRADOR (LG)
// =====================================================================
function gerarConta() {
    const siteEscolhido = document.getElementById('select-site-gerar').value;
    const limiteEscolhido = document.getElementById('select-limite-gerar').value;
    const msg = document.getElementById('gerar-msg');
    const resultBox = document.getElementById('generated-result');

    const index = estoque.findIndex(c => {
        const bateSite = c.site === siteEscolhido;
        const limiteConta = c.limite || '$150';
        const bateLimite = (limiteEscolhido === 'todos') || (limiteConta === limiteEscolhido);
        return bateSite && bateLimite;
    });

    if (index === -1) {
        msg.style.color = "#f87171";
        msg.innerText = `Sem estoque disponível para ${siteEscolhido} (${limiteEscolhido === 'todos' ? 'qualquer limite' : 'Limite ' + limiteEscolhido}) no momento.`;
        resultBox.style.display = 'none';
        return;
    }

    const contaPegada = estoque.splice(index, 1)[0];
    const registroCompra = {
        ...contaPegada,
        limite: contaPegada.limite || '$150',
        data: new Date().toLocaleDateString('pt-BR'),
        statusConta: 'ativa',
        statusPagamento: 'pendente'
    };

    contasCompradas.unshift(registroCompra);
    salvarDados();

    msg.innerText = "";
    document.getElementById('res-site').innerText = registroCompra.site;
    const resLim = document.getElementById('res-limite');
    resLim.innerText = registroCompra.limite;
    resLim.className = `limit-pill ${registroCompra.limite === '$10' ? 'limit-10' : 'limit-150'}`;

    document.getElementById('res-user').innerText = registroCompra.user;
    document.getElementById('res-pass').innerText = registroCompra.pass;
    document.getElementById('res-email').innerText = registroCompra.email;
    document.getElementById('res-emailpass').innerText = registroCompra.emailPass;
    resultBox.style.display = 'block';
}

function limitarConta(id) {
    const conta = contasCompradas.find(c => c.id === id);
    if (conta) {
        conta.statusConta = 'limitada';
        salvarDados();
    }
}

function copiarTexto(elementId) {
    const texto = document.getElementById(elementId).innerText;
    navigator.clipboard.writeText(texto);
    alert("Copiado: " + texto);
}

function copiarValorDireto(texto) {
    navigator.clipboard.writeText(texto);
    alert("Código copiado: " + texto);
}

// =====================================================================
// 9. MODAL DE PAGAMENTO PIX
// =====================================================================
function abrirModalPagamento(id) {
    contaSelecionadaPagamento = id;
    document.getElementById('pix-area').style.display = 'none';
    document.getElementById('modal-pagamento').style.display = 'flex';
}

function fecharModal() {
    contaSelecionadaPagamento = null;
    document.getElementById('modal-pagamento').style.display = 'none';
}

function selecionarBanco(banco) {
    const info = DADOS_PIX[banco];
    document.getElementById('bank-title').innerText = `Pix - ${info.nome}`;
    document.getElementById('bank-holder').innerText = info.titular;
    document.getElementById('qr-container').innerHTML = info.qrCodeImg ? `<img src="${info.qrCodeImg}" alt="QR Code ${info.nome}">` : '';
    document.getElementById('pix-copia-cola').innerText = info.copiaECola;
    document.getElementById('pix-area').style.display = 'block';
}

function copiarPix() {
    const codigo = document.getElementById('pix-copia-cola').innerText;
    navigator.clipboard.writeText(codigo);
    alert("Chave Pix copiada: " + codigo);
}

function confirmarPagamento() {
    if (contaSelecionadaPagamento) {
        const conta = contasCompradas.find(c => c.id === contaSelecionadaPagamento);
        if (conta) {
            conta.statusPagamento = 'pago';
            salvarDados();
        }
    }
    fecharModal();
}

// =====================================================================
// 10. ATUALIZAÇÃO VISUAL DAS TABELAS E SINO
// =====================================================================
function renderBadgeLimite(limite) {
    const val = limite || '$150';
    const classe = val === '$10' ? 'limit-10' : 'limit-150';
    return `<span class="limit-pill ${classe}">${val}</span>`;
}

function atualizarInterface() {
    document.getElementById('count-stake').innerText = estoque.filter(c => c.site === 'Stake').length;
    document.getElementById('count-sportsbetio').innerText = estoque.filter(c => c.site === 'sportsbet.io').length;
    document.getElementById('count-sportsbetting').innerText = estoque.filter(c => c.site === 'sportsbetting.ag').length;

    const totalStockEl = document.getElementById('buyer-total-stock');
    if (totalStockEl) totalStockEl.innerText = `${estoque.length} conta(s)`;

    const bellBadge = document.getElementById('bell-count');
    if (bellBadge) {
        if (naoLidas > 0) {
            bellBadge.style.display = 'inline-block';
            bellBadge.innerText = naoLidas;
        } else {
            bellBadge.style.display = 'none';
        }
    }

    const tabNotif = document.getElementById('tabela-notificacoes');
    if (tabNotif) {
        tabNotif.innerHTML = notificacoesCodigos.map(n => `
            <tr>
                <td>${n.hora || '-'}</td>
                <td><strong>${n.destinatario || '-'}</strong></td>
                <td>${n.assunto || 'Código de Verificação'}</td>
                <td><strong style="color: var(--gold-light); font-size: 16px;">${n.codigo}</strong></td>
                <td><button class="btn btn-sm" onclick="copiarValorDireto('${n.codigo}')">Copiar Código</button></td>
            </tr>
        `).join('') || '<tr><td colspan="5" style="text-align:center; color:var(--text-muted);">Nenhum código recebido ainda.</td></tr>';
    }

    document.getElementById('tabela-estoque-admin').innerHTML = estoque.map(c => `
        <tr>
            <td><strong>${c.site}</strong></td>
            <td>${renderBadgeLimite(c.limite)}</td>
            <td>${c.user}</td>
            <td>${c.email}</td>
            <td><button class="btn btn-red btn-sm" onclick="removerEstoque(${c.id})">Excluir</button></td>
        </tr>
    `).join('') || '<tr><td colspan="5" style="text-align:center; color:var(--text-muted);">Estoque zerado. Nenhuma conta disponível.</td></tr>';

    document.getElementById('tabela-admin-geral').innerHTML = contasCompradas.map(c => `
        <tr>
            <td>${c.data}</td>
            <td><strong>${c.site}</strong></td>
            <td>${renderBadgeLimite(c.limite)}</td>
            <td>${c.user}</td>
            <td>${c.statusConta === 'ativa' ? '<span class="badge badge-active"><span class="dot dot-green"></span>Ativa</span>' : '<span class="badge badge-limited"><span class="dot dot-red"></span>Limitada</span>'}</td>
            <td>${c.statusPagamento === 'pendente' ? '<span class="badge badge-pending">Pendente</span>' : '<span class="badge badge-paid">Pago</span>'}</td>
        </tr>
    `).join('') || '<tr><td colspan="6" style="text-align:center; color:var(--text-muted);">Nenhuma conta retirada ainda.</td></tr>';

    const ativas = contasCompradas.filter(c => c.statusConta === 'ativa');
    document.getElementById('tabela-ativas').innerHTML = ativas.map(c => `
        <tr>
            <td><strong>${c.site}</strong></td>
            <td>${renderBadgeLimite(c.limite)}</td>
            <td>${c.user}</td>
            <td>${c.pass}</td>
            <td>${c.email}</td>
            <td>${c.emailPass}</td>
            <td><span class="badge badge-active"><span class="dot dot-green"></span>Ativa</span></td>
            <td><button class="btn btn-red btn-sm" onclick="limitarConta(${c.id})">Marcar Limitada</button></td>
        </tr>
    `).join('') || '<tr><td colspan="8" style="text-align:center; color:var(--text-muted);">Nenhuma conta ativa no momento.</td></tr>';

    document.getElementById('tabela-historico').innerHTML = contasCompradas.map(c => `
        <tr>
            <td>${c.data}</td>
            <td><strong>${c.site}</strong></td>
            <td>${renderBadgeLimite(c.limite)}</td>
            <td>${c.user}</td>
            <td>${c.email}</td>
            <td>${c.statusConta === 'ativa' ? '<span class="badge badge-active"><span class="dot dot-green"></span>Ativa</span>' : '<span class="badge badge-limited"><span class="dot dot-red"></span>Limitada</span>'}</td>
        </tr>
    `).join('') || '<tr><td colspan="6" style="text-align:center; color:var(--text-muted);">Histórico vazio.</td></tr>';

    document.getElementById('tabela-pagamentos').innerHTML = contasCompradas.map(c => `
        <tr>
            <td>${c.data}</td>
            <td><strong>${c.site}</strong></td>
            <td>${renderBadgeLimite(c.limite)}</td>
            <td>${c.user}</td>
            <td>${c.statusPagamento === 'pendente' ? '<span class="badge badge-pending">Pagamento Pendente</span>' : '<span class="badge badge-paid">Pago</span>'}</td>
            <td>${c.statusPagamento === 'pendente' ? `<button class="btn btn-sm" onclick="abrirModalPagamento(${c.id})">Pagar</button>` : '<span style="color:var(--text-muted); font-size:13px;">Concluído</span>'}</td>
        </tr>
    `).join('') || '<tr><td colspan="6" style="text-align:center; color:var(--text-muted);">Nenhum pagamento registrado.</td></tr>';
}
