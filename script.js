// ===================================
// Constantes e Configurações
// ===================================

const CONFIG = {
    PRODUTO_PRECO: 87.00,
    API_VIACEP: 'https://viacep.com.br/ws/',
    // API de checkout (será implementada no backend)
    API_CHECKOUT: '/api/checkout',
    // API de notificações WhatsApp (será implementada no backend)
    API_WHATSAPP: '/api/whatsapp/send',
    WHATSAPP_VENDEDOR: '5511999999999', // Número do vendedor
    // Debounce delay para cálculo de frete
    DEBOUNCE_DELAY: 500,
    // CEP de origem (onde o produto será postado)
    CEP_ORIGEM: '09411-200',
    // Especificações do pacote
    PRODUTO_PESO: 300, // gramas
    PRODUTO_DIMENSOES: {
        comprimento: 20, // cm
        altura: 19, // cm
        largura: 19, // cm
    },
};

// ===================================
// Estado da Aplicação
// ===================================

const state = {
    frete: null,
    enderecoCompleto: false,
    formValido: false,
    quantidade: 1,
    formaPagamento: 'cartao',   // Padrão: cartão
    dadosCliente: {},           // nome, email, whatsapp
    dadosEndereco: {},          // todos campos endereço
    dadosPagamento: {},         // dados específicos do método
    pagamentoProcessado: false,
    pixTimer: null,             // Timer para expiração do PIX
};

// ===================================
// Máscaras de Input
// ===================================

/**
 * Aplica máscara de WhatsApp no formato (00) 00000-0000
 */
function maskWhatsApp(value) {
    value = value.replace(/\D/g, '');
    
    if (value.length <= 11) {
        value = value.replace(/^(\d{2})(\d)/g, '($1) $2');
        value = value.replace(/(\d)(\d{4})$/, '$1-$2');
    }
    
    return value;
}

/**
 * Aplica máscara de CEP no formato 00000-000
 */
function maskCEP(value) {
    value = value.replace(/\D/g, '');
    value = value.replace(/^(\d{5})(\d)/, '$1-$2');
    return value;
}

/**
 * Remove todos os caracteres não numéricos
 */
function unmask(value) {
    return value.replace(/\D/g, '');
}

// ===================================
// Validações
// ===================================

/**
 * Valida email usando regex
 */
function validarEmail(email) {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email);
}

/**
 * Valida WhatsApp (deve ter 11 dígitos)
 */
function validarWhatsApp(whatsapp) {
    const numeros = unmask(whatsapp);
    return numeros.length === 11;
}

/**
 * Valida CEP (deve ter 8 dígitos)
 */
function validarCEP(cep) {
    const numeros = unmask(cep);
    return numeros.length === 8;
}

/**
 * Valida campo obrigatório
 */
function validarCampoObrigatorio(valor) {
    return valor && valor.trim().length > 0;
}

/**
 * Mostra mensagem de erro em um campo
 */
function mostrarErro(campoId, mensagem) {
    const campo = document.getElementById(campoId);
    const erro = document.getElementById(`error-${campoId}`);
    
    if (campo && erro) {
        campo.classList.add('error');
        erro.textContent = mensagem;
    }
}

/**
 * Limpa mensagem de erro de um campo
 */
function limparErro(campoId) {
    const campo = document.getElementById(campoId);
    const erro = document.getElementById(`error-${campoId}`);
    
    if (campo && erro) {
        campo.classList.remove('error');
        erro.textContent = '';
    }
}

/**
 * Valida todos os campos do formulário
 */
function validarFormulario() {
    let valido = true;
    
    // Nome
    const nome = document.getElementById('nome').value;
    if (!validarCampoObrigatorio(nome)) {
        mostrarErro('nome', 'Por favor, informe seu nome completo');
        valido = false;
    } else {
        limparErro('nome');
    }
    
    // WhatsApp
    const whatsapp = document.getElementById('whatsapp').value;
    if (!validarWhatsApp(whatsapp)) {
        mostrarErro('whatsapp', 'WhatsApp inválido. Use (00) 00000-0000');
        valido = false;
    } else {
        limparErro('whatsapp');
    }
    
    // Email
    const email = document.getElementById('email').value;
    if (!validarEmail(email)) {
        mostrarErro('email', 'Email inválido');
        valido = false;
    } else {
        limparErro('email');
    }
    
    // CEP
    const cep = document.getElementById('cep').value;
    if (!validarCEP(cep)) {
        mostrarErro('cep', 'CEP inválido');
        valido = false;
    } else {
        limparErro('cep');
    }
    
    // Endereço
    const camposEndereco = ['logradouro', 'numero', 'bairro', 'cidade', 'uf'];
    
    camposEndereco.forEach(campo => {
        const valor = document.getElementById(campo).value;
        if (!validarCampoObrigatorio(valor)) {
            valido = false;
        }
    });
    
    // Verificar se o frete foi calculado
    if (!state.frete) {
        valido = false;
    }
    
    state.formValido = valido;
    atualizarBotaoFinalizar();
    
    return valido;
}

// ===================================
// Busca de CEP
// ===================================

/**
 * Busca endereço através do CEP usando a API ViaCEP
 */
async function buscarCEP(cep) {
    const cepNumeros = unmask(cep);
    
    if (cepNumeros.length !== 8) {
        mostrarErro('cep', 'CEP deve ter 8 dígitos');
        return;
    }
    
    const loadingIndicator = document.getElementById('loading-cep');
    loadingIndicator.style.display = 'flex';
    limparErro('cep');
    
    try {
        const response = await fetch(`${CONFIG.API_VIACEP}${cepNumeros}/json/`);
        const data = await response.json();
        
        if (data.erro) {
            mostrarErro('cep', 'CEP não encontrado');
            limparCamposEndereco();
            return;
        }
        
        // Preenche os campos com os dados do CEP
        document.getElementById('logradouro').value = data.logradouro || '';
        document.getElementById('bairro').value = data.bairro || '';
        document.getElementById('cidade').value = data.localidade || '';
        document.getElementById('uf').value = data.uf || '';
        
        // Se o logradouro vier preenchido, foca no número
        if (data.logradouro) {
            document.getElementById('numero').focus();
        } else {
            document.getElementById('logradouro').focus();
        }
        
        state.enderecoCompleto = true;
        
        // Calcula o frete automaticamente
        await calcularFrete(cepNumeros);
        
    } catch (error) {
        console.error('Erro ao buscar CEP:', error);
        mostrarErro('cep', 'Erro ao buscar CEP. Tente novamente.');
    } finally {
        loadingIndicator.style.display = 'none';
    }
}

/**
 * Limpa os campos de endereço
 */
function limparCamposEndereco() {
    document.getElementById('logradouro').value = '';
    document.getElementById('bairro').value = '';
    document.getElementById('cidade').value = '';
    document.getElementById('uf').value = '';
    state.enderecoCompleto = false;
}

// ===================================
// Controle de Quantidade
// ===================================

/**
 * Atualiza a quantidade do produto
 */
function atualizarQuantidade(novaQuantidade) {
    // Limita entre 1 e 10
    novaQuantidade = Math.max(1, Math.min(10, novaQuantidade));
    
    state.quantidade = novaQuantidade;
    document.getElementById('quantidade').value = novaQuantidade;
    
    // Atualiza os botões
    document.getElementById('btn-decrease').disabled = novaQuantidade <= 1;
    document.getElementById('btn-increase').disabled = novaQuantidade >= 10;
    
    // Atualiza o resumo
    atualizarResumoCompleto();
}

/**
 * Aumenta a quantidade em 1
 */
function aumentarQuantidade() {
    atualizarQuantidade(state.quantidade + 1);
}

/**
 * Diminui a quantidade em 1
 */
function diminuirQuantidade() {
    atualizarQuantidade(state.quantidade - 1);
}

// ===================================
// Validação do Formulário
// ===================================

/**
 * Valida todos os dados do formulário antes de processar
 */
function validarFormularioCompleto() {
    let valido = true;
    
    // Valida dados do cliente
    const nome = document.getElementById('nome').value;
    if (!validarCampoObrigatorio(nome)) {
        mostrarErro('nome', 'Por favor, informe seu nome completo');
        valido = false;
    } else {
        limparErro('nome');
    }
    
    const whatsapp = document.getElementById('whatsapp').value;
    if (!validarWhatsApp(whatsapp)) {
        mostrarErro('whatsapp', 'WhatsApp inválido. Use (00) 00000-0000');
        valido = false;
    } else {
        limparErro('whatsapp');
    }
    
    const email = document.getElementById('email').value;
    if (!validarEmail(email)) {
        mostrarErro('email', 'Email inválido');
        valido = false;
    } else {
        limparErro('email');
    }
    
    // Valida endereço
    const cep = document.getElementById('cep').value;
    if (!validarCEP(cep)) {
        mostrarErro('cep', 'CEP inválido');
        valido = false;
    } else {
        limparErro('cep');
    }
    
    const camposEndereco = ['logradouro', 'numero', 'bairro', 'cidade', 'uf'];
    camposEndereco.forEach(campo => {
        const valor = document.getElementById(campo).value;
        if (!validarCampoObrigatorio(valor)) {
            valido = false;
        }
    });
    
    // Verifica se o frete foi calculado
    if (!state.frete) {
        alert('Por favor, aguarde o cálculo do frete antes de finalizar.');
        valido = false;
    }
    
    // Valida pagamento (específico para cartão)
    if (state.formaPagamento === 'cartao') {
        if (!validarDadosCartao()) {
            valido = false;
        }
    }
    
    // Salva dados se válido
    if (valido) {
        state.dadosCliente = { nome, whatsapp, email };
        state.dadosEndereco = {
            cep: unmask(cep),
            logradouro: document.getElementById('logradouro').value,
            numero: document.getElementById('numero').value,
            complemento: document.getElementById('complemento').value,
            bairro: document.getElementById('bairro').value,
            cidade: document.getElementById('cidade').value,
            uf: document.getElementById('uf').value,
        };
    }
    
    return valido;
}

// ===================================
// Renderização de Campos de Pagamento
// ===================================

/**
 * Renderiza os campos de pagamento baseado no método selecionado
 */
function renderizarCamposPagamento(metodo) {
    const container = document.getElementById('payment-details-container');
    container.innerHTML = '';
    
    let template;
    
    switch (metodo) {
        case 'pix':
            template = document.getElementById('template-pix');
            iniciarTimerPix();
            break;
        case 'cartao':
            template = document.getElementById('template-cartao');
            break;
        case 'boleto':
            template = document.getElementById('template-boleto');
            const dataVencimento = new Date();
            dataVencimento.setDate(dataVencimento.getDate() + 3);
            const vencimentoFormatado = dataVencimento.toLocaleDateString('pt-BR');
            break;
    }
    
    if (template) {
        const clone = template.content.cloneNode(true);
        container.appendChild(clone);
        
        // Habilita/desabilita botão finalizar baseado no método
        const btnFinalizar = document.getElementById('btn-finalizar');
        
        // Adiciona event listeners específicos
        if (metodo === 'pix') {
            const btnCopiar = container.querySelector('#copiar-codigo-pix');
            if (btnCopiar) {
                btnCopiar.addEventListener('click', copiarCodigoPix);
            }
            if (btnFinalizar) {
                btnFinalizar.disabled = false; // PIX não precisa validação adicional
            }
        } else if (metodo === 'cartao') {
            adicionarEventListenersCartao();
            if (btnFinalizar) {
                btnFinalizar.disabled = true; // Cartão precisa validação dos campos
            }
        } else if (metodo === 'boleto') {
            const vencimentoElement = container.querySelector('#boleto-vencimento');
            if (vencimentoElement) {
                const dataVencimento = new Date();
                dataVencimento.setDate(dataVencimento.getDate() + 3);
                vencimentoElement.textContent = dataVencimento.toLocaleDateString('pt-BR');
            }
            if (btnFinalizar) {
                btnFinalizar.disabled = false; // Boleto não precisa validação adicional
            }
        }
    }
}

/**
 * Inicia o timer de 15 minutos para pagamento PIX
 */
function iniciarTimerPix() {
    // Cancela timer anterior se existir
    if (state.pixTimer) {
        clearInterval(state.pixTimer);
    }
    
    let tempoRestante = 15 * 60; // 15 minutos em segundos
    
    const atualizarDisplay = () => {
        const minutos = Math.floor(tempoRestante / 60);
        const segundos = tempoRestante % 60;
        const timerElement = document.getElementById('pix-timer');
        
        if (timerElement) {
            timerElement.textContent = 
                `${String(minutos).padStart(2, '0')}:${String(segundos).padStart(2, '0')}`;
        }
        
        if (tempoRestante <= 0) {
            clearInterval(state.pixTimer);
            alert('O tempo para pagamento via PIX expirou. Gere um novo código.');
        }
        
        tempoRestante--;
    };
    
    atualizarDisplay();
    state.pixTimer = setInterval(atualizarDisplay, 1000);
}

/**
 * Copia o código PIX para a área de transferência
 */
function copiarCodigoPix() {
    const codigo = document.getElementById('codigo-pix')?.textContent;
    
    if (codigo) {
        navigator.clipboard.writeText(codigo).then(() => {
            const btn = document.getElementById('copiar-codigo-pix');
            const textoOriginal = btn.textContent;
            btn.textContent = '✓ Copiado!';
            btn.style.backgroundColor = '#22c55e';
            
            setTimeout(() => {
                btn.textContent = textoOriginal;
                btn.style.backgroundColor = '';
            }, 2000);
        }).catch(err => {
            alert('Erro ao copiar código. Por favor, copie manualmente.');
        });
    }
}

// ===================================
// Validação de Cartão de Crédito
// ===================================

/**
 * Adiciona máscaras e validações aos campos de cartão
 */
function adicionarEventListenersCartao() {
    const numeroCartao = document.getElementById('numero-cartao');
    const nomeCartao = document.getElementById('nome-cartao');
    const validade = document.getElementById('validade-cartao');
    const cvv = document.getElementById('cvv-cartao');
    
    // Função para validar todos os campos e habilitar botão
    const validarCamposCartao = () => {
        const btnFinalizar = document.getElementById('btn-finalizar');
        if (!btnFinalizar) return;
        
        const numeroValido = numeroCartao && numeroCartao.value && validarCartaoLuhn(numeroCartao.value);
        const nomeValido = nomeCartao && nomeCartao.value.trim().length >= 3;
        const validadeValida = validade && validade.value && validarValidadeCartao(validade.value);
        const cvvValido = cvv && cvv.value && cvv.value.length >= 3;
        
        if (numeroValido && nomeValido && validadeValida && cvvValido) {
            btnFinalizar.disabled = false;
        } else {
            btnFinalizar.disabled = true;
        }
    };
    
    if (numeroCartao) {
        numeroCartao.addEventListener('input', (e) => {
            e.target.value = maskCartao(e.target.value);
            detectarBandeira(e.target.value);
            validarCamposCartao();
        });
    }
    
    if (nomeCartao) {
        nomeCartao.addEventListener('input', validarCamposCartao);
    }
    
    if (validade) {
        validade.addEventListener('input', (e) => {
            e.target.value = maskValidade(e.target.value);
            validarCamposCartao();
        });
    }
    
    if (cvv) {
        cvv.addEventListener('input', (e) => {
            e.target.value = maskCVV(e.target.value);
            validarCamposCartao();
        });
    }
}

/**
 * Máscara para número de cartão (0000 0000 0000 0000)
 */
function maskCartao(value) {
    const numeros = value.replace(/\D/g, '');
    const grupos = numeros.match(/.{1,4}/g) || [];
    return grupos.join(' ').substring(0, 19); // 16 dígitos + 3 espaços
}

/**
 * Máscara para validade (MM/AA)
 */
function maskValidade(value) {
    const numeros = value.replace(/\D/g, '');
    if (numeros.length <= 2) {
        return numeros;
    }
    return `${numeros.substring(0, 2)}/${numeros.substring(2, 4)}`;
}

/**
 * Máscara para CVV (3 ou 4 dígitos)
 */
function maskCVV(value) {
    return value.replace(/\D/g, '').substring(0, 4);
}

/**
 * Detecta a bandeira do cartão
 */
function detectarBandeira(numero) {
    // Função mantida para compatibilidade mas não exibe mais as bandeiras
    return;
}

/**
 * Valida número de cartão usando algoritmo de Luhn
 */
function validarCartaoLuhn(numero) {
    const limpo = numero.replace(/\D/g, '');
    
    if (limpo.length < 13 || limpo.length > 19) {
        return false;
    }
    
    let soma = 0;
    let ehPar = false;
    
    for (let i = limpo.length - 1; i >= 0; i--) {
        let digito = parseInt(limpo.charAt(i), 10);
        
        if (ehPar) {
            digito *= 2;
            if (digito > 9) {
                digito -= 9;
            }
        }
        
        soma += digito;
        ehPar = !ehPar;
    }
    
    return (soma % 10) === 0;
}

/**
 * Valida todos os dados do cartão
 */
function validarDadosCartao() {
    let valido = true;
    
    // Número do cartão
    const numero = document.getElementById('numero-cartao')?.value;
    if (!numero || !validarCartaoLuhn(numero)) {
        alert('Número de cartão inválido');
        valido = false;
    }
    
    // Nome no cartão
    const nome = document.getElementById('nome-cartao')?.value;
    if (!nome || nome.trim().length < 3) {
        alert('Nome no cartão inválido');
        valido = false;
    }
    
    // Validade
    const validade = document.getElementById('validade-cartao')?.value;
    if (!validarValidadeCartao(validade)) {
        alert('Data de validade inválida');
        valido = false;
    }
    
    // CVV
    const cvv = document.getElementById('cvv-cartao')?.value;
    if (!cvv || cvv.length < 3) {
        alert('CVV inválido');
        valido = false;
    }
    
    // Salva dados se válido
    if (valido) {
        state.dadosPagamento = {
            metodo: 'cartao',
            numeroCartao: numero.replace(/\D/g, '').slice(-4), // Salva apenas últimos 4 dígitos
            nomeCartao: nome,
            validade: validade,
        };
    }
    
    return valido;
}

/**
 * Valida data de validade do cartão (MM/AA)
 */
function validarValidadeCartao(validade) {
    const match = validade.match(/^(\d{2})\/(\d{2})$/);
    
    if (!match) {
        return false;
    }
    
    const mes = parseInt(match[1], 10);
    const ano = parseInt('20' + match[2], 10);
    
    if (mes < 1 || mes > 12) {
        return false;
    }
    
    const hoje = new Date();
    const anoAtual = hoje.getFullYear();
    const mesAtual = hoje.getMonth() + 1;
    
    if (ano < anoAtual || (ano === anoAtual && mes < mesAtual)) {
        return false;
    }
    
    return true;
}

// ===================================
// Cálculo de Frete
// ===================================

/**
 * Calcula o frete com base no CEP
 * SIMULAÇÃO: Na produção, isso deve chamar a API dos Correios
 * 
 * Para integração real com os Correios, use:
 * - CEP Origem: 09411-200
 * - Peso: 300g
 * - Dimensões: 20x19x19 cm
 * - Serviço: PAC (04510) ou SEDEX (04014)
 */
async function calcularFrete(cep) {
    const cepNumeros = unmask(cep);
    
    if (cepNumeros.length !== 8) {
        return;
    }
    
    const loadingFrete = document.getElementById('loading-frete');
    const freteValue = document.getElementById('frete-value');
    
    loadingFrete.style.display = 'flex';
    freteValue.innerHTML = '<span class="frete-placeholder">Calculando...</span>';
    
    try {
        // SIMULAÇÃO: Calcular frete baseado na região (primeiros dígitos do CEP)
        // Na produção, usar CONFIG.CEP_ORIGEM, CONFIG.PRODUTO_PESO e CONFIG.PRODUTO_DIMENSOES
        // para chamar a API dos Correios
        await new Promise(resolve => setTimeout(resolve, 1500)); // Simula delay da API
        
        const regiao = parseInt(cepNumeros.substring(0, 2));
        let valorFrete;
        
        // Simula valores de frete por região (primeiros 2 dígitos do CEP)
        if (regiao >= 1 && regiao <= 19) {
            // Região Sudeste (SP capital e interior)
            valorFrete = 15.00 + Math.random() * 5;
        } else if (regiao >= 20 && regiao <= 28) {
            // Região Sudeste (RJ)
            valorFrete = 18.00 + Math.random() * 7;
        } else if (regiao >= 30 && regiao <= 39) {
            // Região Sudeste (MG)
            valorFrete = 20.00 + Math.random() * 8;
        } else if (regiao >= 40 && regiao <= 48) {
            // Região Sul (PR)
            valorFrete = 22.00 + Math.random() * 8;
        } else if (regiao >= 80 && regiao <= 87) {
            // Região Sul (RS, SC)
            valorFrete = 25.00 + Math.random() * 10;
        } else if (regiao >= 50 && regiao <= 65) {
            // Região Nordeste
            valorFrete = 28.00 + Math.random() * 12;
        } else if (regiao >= 69 && regiao <= 76) {
            // Região Norte
            valorFrete = 32.00 + Math.random() * 13;
        } else {
            // Demais regiões
            valorFrete = 25.00 + Math.random() * 10;
        }
        
        state.frete = valorFrete;
        freteValue.textContent = `R$ ${valorFrete.toFixed(2).replace('.', ',')}`;
        
        atualizarResumoCompleto();
        
    } catch (error) {
        console.error('Erro ao calcular frete:', error);
        freteValue.innerHTML = '<span class="frete-placeholder" style="color: var(--color-error);">Erro ao calcular</span>';
        state.frete = null;
    } finally {
        loadingFrete.style.display = 'none';
    }
}

// ===================================
// Atualização do Resumo
// ===================================

/**
 * Atualiza o resumo do pedido com quantidade e total
 */
function atualizarResumoCompleto() {
    const precoUnitario = CONFIG.PRODUTO_PRECO;
    const subtotal = precoUnitario * state.quantidade;
    
    // Atualiza detalhes da quantidade
    document.getElementById('product-quantity-details').textContent = 
        `${state.quantidade}x R$ ${precoUnitario.toFixed(2).replace('.', ',')}`;
    
    // Atualiza preço total do produto
    document.getElementById('product-total-price').textContent = 
        `R$ ${subtotal.toFixed(2).replace('.', ',')}`;
    
    // Atualiza subtotal
    document.getElementById('subtotal-value').textContent = 
        `R$ ${subtotal.toFixed(2).replace('.', ',')}`;
    
    // Atualiza total (subtotal + frete)
    const totalValue = document.getElementById('total-value');
    
    if (state.frete !== null) {
        const total = subtotal + state.frete;
        totalValue.textContent = `R$ ${total.toFixed(2).replace('.', ',')}`;
    } else {
        totalValue.textContent = `R$ ${subtotal.toFixed(2).replace('.', ',')}`;
    }
    
    atualizarBotaoFinalizar();
}

/**
 * Atualiza o estado do botão de finalizar
 */
function atualizarBotaoFinalizar() {
    const btnFinalizar = document.getElementById('btn-finalizar');
    
    // Verifica se todos os campos obrigatórios estão preenchidos e o frete foi calculado
    const nome = document.getElementById('nome').value;
    const whatsapp = document.getElementById('whatsapp').value;
    const email = document.getElementById('email').value;
    const cep = document.getElementById('cep').value;
    const logradouro = document.getElementById('logradouro').value;
    const numero = document.getElementById('numero').value;
    const bairro = document.getElementById('bairro').value;
    const cidade = document.getElementById('cidade').value;
    const uf = document.getElementById('uf').value;
    
    const todosPreenchidos = nome && whatsapp && email && cep && 
                             logradouro && numero && bairro && cidade && uf;
    
    if (todosPreenchidos && state.frete !== null) {
        btnFinalizar.disabled = false;
    } else {
        btnFinalizar.disabled = true;
    }
}

// ===================================
// Processamento de Pagamento
// ===================================

/**
 * Processa o pagamento final
 */
async function processarPagamento() {
    // Valida todo o formulário
    if (!validarFormularioCompleto()) {
        return;
    }
    
    const btnFinalizar = document.getElementById('btn-finalizar');
    const btnText = btnFinalizar.querySelector('.btn-text');
    const originalText = btnText.textContent;
    
    btnFinalizar.disabled = true;
    btnText.textContent = 'Processando...';
    
    // Coleta todos os dados
    const dadosCompra = {
        cliente: state.dadosCliente,
        endereco: state.dadosEndereco,
        pagamento: {
            metodo: state.formaPagamento,
            ...state.dadosPagamento,
        },
        produto: {
            nome: 'Gopher Pelúcia Artesanal',
            preco_unitario: CONFIG.PRODUTO_PRECO,
            quantidade: state.quantidade,
            subtotal: CONFIG.PRODUTO_PRECO * state.quantidade,
        },
        frete: state.frete,
        total: (CONFIG.PRODUTO_PRECO * state.quantidade) + state.frete,
        timestamp: new Date().toISOString(),
    };
    
    try {
        // Simula processamento de pagamento
        console.log('Processando pagamento:', dadosCompra);
        
        let mensagemPagamento = '';
        let tempoProcessamento = 2000;
        
        // Processamento específico por método
        switch (state.formaPagamento) {
            case 'pix':
                mensagemPagamento = 'Pagamento via PIX confirmado! ✓';
                tempoProcessamento = 1500; // PIX é instantâneo
                // Cancela o timer
                if (state.pixTimer) {
                    clearInterval(state.pixTimer);
                }
                break;
            case 'cartao':
                mensagemPagamento = 'Pagamento no cartão aprovado! ✓';
                tempoProcessamento = 3000; // Cartão leva um pouco mais
                break;
            case 'boleto':
                mensagemPagamento = 'Boleto gerado com sucesso! Aguardando pagamento.';
                tempoProcessamento = 1000;
                break;
        }
        
        // Simula delay do processamento
        await new Promise(resolve => setTimeout(resolve, tempoProcessamento));
        
        // IMPORTANTE: Integração futura com backend
        // const response = await fetch(CONFIG.API_CHECKOUT, {
        //     method: 'POST',
        //     headers: { 'Content-Type': 'application/json' },
        //     body: JSON.stringify(dadosCompra),
        // });
        // 
        // if (!response.ok) {
        //     throw new Error('Erro ao processar pagamento');
        // }
        // 
        // const resultado = await response.json();
        
        // Gera ID do pedido (simulado)
        const pedidoId = gerarIdPedido();
        dadosCompra.pedidoId = pedidoId;
        
        // Envia notificações WhatsApp
        await enviarNotificacoesWhatsApp(dadosCompra);
        
        // Marca como processado
        state.pagamentoProcessado = true;
        
        // Mostra modal de sucesso
        mostrarModalSucesso(dadosCompra, mensagemPagamento);
        
    } catch (error) {
        console.error('Erro ao processar pagamento:', error);
        alert('Erro ao processar o pagamento. Por favor, tente novamente.');
        btnFinalizar.disabled = false;
        btnText.textContent = originalText;
    }
}

/**
 * Gera um ID único para o pedido
 */
function gerarIdPedido() {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000);
    return `GP${timestamp}${random}`;
}

/**
 * Envia notificações via WhatsApp
 */
async function enviarNotificacoesWhatsApp(dadosCompra) {
    try {
        // Mensagem para o vendedor
        const mensagemVendedor = formatarMensagemVendedor(dadosCompra);
        
        // Mensagem para o cliente
        const mensagemCliente = formatarMensagemCliente(dadosCompra);
        
        console.log('📱 WhatsApp para Vendedor:', mensagemVendedor);
        console.log('📱 WhatsApp para Cliente:', mensagemCliente);
        
        // IMPORTANTE: Integração futura com API do WhatsApp
        // await fetch(CONFIG.API_WHATSAPP, {
        //     method: 'POST',
        //     headers: { 'Content-Type': 'application/json' },
        //     body: JSON.stringify({
        //         destinatario: CONFIG.WHATSAPP_VENDEDOR,
        //         mensagem: mensagemVendedor,
        //     }),
        // });
        // 
        // await fetch(CONFIG.API_WHATSAPP, {
        //     method: 'POST',
        //     headers: { 'Content-Type': 'application/json' },
        //     body: JSON.stringify({
        //         destinatario: dadosCompra.cliente.whatsapp,
        //         mensagem: mensagemCliente,
        //     }),
        // });
        
    } catch (error) {
        console.error('Erro ao enviar notificações WhatsApp:', error);
        // Não bloqueia o fluxo se WhatsApp falhar
    }
}

/**
 * Formata mensagem de WhatsApp para o vendedor
 */
function formatarMensagemVendedor(dados) {
    const metodoPagamento = {
        'pix': 'PIX',
        'cartao': 'Cartão de Crédito',
        'boleto': 'Boleto Bancário',
    }[dados.pagamento.metodo];
    
    return `🛍️ *NOVO PEDIDO - ${dados.pedidoId}*\n\n` +
           `👤 *Cliente:*\n` +
           `Nome: ${dados.cliente.nome}\n` +
           `WhatsApp: ${dados.cliente.whatsapp}\n` +
           `Email: ${dados.cliente.email}\n\n` +
           `📦 *Produto:*\n` +
           `${dados.produto.nome}\n` +
           `Quantidade: ${dados.produto.quantidade}x\n` +
           `Subtotal: R$ ${dados.produto.subtotal.toFixed(2)}\n\n` +
           `📍 *Entrega:*\n` +
           `${dados.endereco.logradouro}, ${dados.endereco.numero}\n` +
           `${dados.endereco.bairro}\n` +
           `${dados.endereco.cidade} - ${dados.endereco.uf}\n` +
           `CEP: ${dados.endereco.cep}\n` +
           `Frete: R$ ${dados.frete.toFixed(2)}\n\n` +
           `💳 *Pagamento:*\n` +
           `Forma: ${metodoPagamento}\n` +
           `*TOTAL: R$ ${dados.total.toFixed(2)}*\n\n` +
           `⏰ ${new Date().toLocaleString('pt-BR')}`;
}

/**
 * Formata mensagem de WhatsApp para o cliente
 */
function formatarMensagemCliente(dados) {
    const metodoPagamento = {
        'pix': 'PIX',
        'cartao': 'Cartão de Crédito',
        'boleto': 'Boleto Bancário',
    }[dados.pagamento.metodo];
    
    let statusPagamento = '';
    if (dados.pagamento.metodo === 'boleto') {
        statusPagamento = '\n\n⚠️ Aguardando confirmação do pagamento do boleto.';
    } else {
        statusPagamento = '\n\n✅ Pagamento confirmado!';
    }
    
    return `🎉 *Pedido Confirmado!*\n\n` +
           `Olá, ${dados.cliente.nome}!\n\n` +
           `Seu pedido *${dados.pedidoId}* foi recebido com sucesso!${statusPagamento}\n\n` +
           `📦 *Resumo do Pedido:*\n` +
           `${dados.produto.quantidade}x Gopher Pelúcia Artesanal\n` +
           `Subtotal: R$ ${dados.produto.subtotal.toFixed(2)}\n` +
           `Frete: R$ ${dados.frete.toFixed(2)}\n` +
           `*Total: R$ ${dados.total.toFixed(2)}*\n\n` +
           `💳 Forma de pagamento: ${metodoPagamento}\n\n` +
           `🎨 *Produção Artesanal*\n` +
           `Seu Gopher está na fila de produção! Como cada pelúcia é feita à mão com muito carinho, ` +
           `o prazo de confecção é de 7 a 10 dias úteis.\n\n` +
           `📍 *Envio:*\n` +
           `O produto será enviado para:\n` +
           `${dados.endereco.logradouro}, ${dados.endereco.numero}\n` +
           `${dados.endereco.cidade} - ${dados.endereco.uf}\n` +
           `CEP: ${dados.endereco.cep}\n\n` +
           `Você receberá o código de rastreamento assim que o produto for postado.\n\n` +
           `Em caso de dúvidas, é só responder esta mensagem! 😊`;
}

/**
 * Mostra modal de sucesso com informações personalizadas
 */
function mostrarModalSucesso(dadosCompra, mensagemPagamento) {
    const modal = document.getElementById('modal-sucesso');
    const pedidoId = document.getElementById('modal-order-id');
    const paymentInfo = document.getElementById('modal-payment-info');
    
    // Atualiza ID do pedido
    if (pedidoId) {
        pedidoId.textContent = dadosCompra.pedidoId;
    }
    
    // Atualiza informação de pagamento
    if (paymentInfo) {
        paymentInfo.textContent = mensagemPagamento;
    }
    
    // Mostra modal
    modal.style.display = 'flex';
}

/**
 * Fecha modal de sucesso e reseta formulário
 */
function fecharModalSucesso() {
    const modal = document.getElementById('modal-sucesso');
    modal.style.display = 'none';
    
    // Reseta o formulário e volta para etapa 1
    resetarCheckout();
}

/**
 * Reseta o checkout para um novo pedido
 */
function resetarCheckout() {
    // Reseta o state
    state.dadosCliente = {};
    state.dadosEndereco = {};
    state.dadosPagamento = {};
    state.quantidade = 1;
    state.formaPagamento = 'cartao';
    state.frete = null;
    state.pagamentoProcessado = false;
    
    // Cancela timer PIX se existir
    if (state.pixTimer) {
        clearInterval(state.pixTimer);
        state.pixTimer = null;
    }
    
    // Reseta os formulários
    document.querySelectorAll('#form-checkout input, #form-checkout select').forEach(input => {
        input.value = '';
    });
    
    // Reseta quantidade para 1
    atualizarQuantidade(1);
    
    // Reseta forma de pagamento para Cartão
    const cartaoRadio = document.getElementById('pagamento-cartao');
    if (cartaoRadio) {
        cartaoRadio.checked = true;
    }
    
    // Renderiza campos de cartão novamente
    renderizarCamposPagamento('cartao');
    
    // Scroll para o topo
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ===================================
// Checkout (Função Legada - Manter para Compatibilidade)
// ===================================

/**
 * Envia o checkout para o backend
 */
async function enviarCheckout() {
    if (!validarFormulario()) {
        alert('Por favor, preencha todos os campos corretamente.');
        return;
    }
    
    const btnFinalizar = document.getElementById('btn-finalizar');
    const btnText = btnFinalizar.querySelector('.btn-text');
    const originalText = btnText.textContent;
    
    btnFinalizar.disabled = true;
    btnText.textContent = 'Processando...';
    
    // Coleta os dados do formulário
    const dados = {
        nome: document.getElementById('nome').value,
        whatsapp: unmask(document.getElementById('whatsapp').value),
        email: document.getElementById('email').value,
        cep: unmask(document.getElementById('cep').value),
        endereco: {
            logradouro: document.getElementById('logradouro').value,
            numero: document.getElementById('numero').value,
            complemento: document.getElementById('complemento').value,
            bairro: document.getElementById('bairro').value,
            cidade: document.getElementById('cidade').value,
            uf: document.getElementById('uf').value,
        },
        produto: {
            nome: 'Gopher Pelúcia Artesanal',
            preco_unitario: CONFIG.PRODUTO_PRECO,
            quantidade: state.quantidade,
            subtotal: CONFIG.PRODUTO_PRECO * state.quantidade,
        },
        frete: state.frete,
        total: (CONFIG.PRODUTO_PRECO * state.quantidade) + state.frete,
        forma_pagamento: state.formaPagamento,
        timestamp: new Date().toISOString(),
    };
    
    try {
        // SIMULAÇÃO: Na produção, fazer POST para API real
        console.log('Dados do checkout:', dados);
        
        // Simula delay da API
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        // IMPORTANTE: Integração futura com backend
        // const response = await fetch(CONFIG.API_CHECKOUT, {
        //     method: 'POST',
        //     headers: {
        //         'Content-Type': 'application/json',
        //     },
        //     body: JSON.stringify(dados),
        // });
        // 
        // if (!response.ok) {
        //     throw new Error('Erro ao processar pagamento');
        // }
        // 
        // const resultado = await response.json();
        
        // Simula sucesso
        mostrarMensagemSucesso();
        
    } catch (error) {
        console.error('Erro ao enviar checkout:', error);
        alert('Erro ao processar o pedido. Por favor, tente novamente.');
        btnFinalizar.disabled = false;
        btnText.textContent = originalText;
    }
}

/**
 * Mostra modal de sucesso
 */
function mostrarMensagemSucesso() {
    const modal = document.getElementById('modal-sucesso');
    modal.style.display = 'flex';
    
    // Animação
    setTimeout(() => {
        modal.querySelector('.modal-content').style.animation = 'slideUp 0.3s ease-out';
    }, 10);
}

// ===================================
// FAQ Accordion
// ===================================

/**
 * Inicializa o accordion do FAQ
 */
function initFAQ() {
    const faqItems = document.querySelectorAll('.faq-item');
    
    faqItems.forEach(item => {
        const question = item.querySelector('.faq-question');
        
        question.addEventListener('click', () => {
            const isActive = item.classList.contains('active');
            
            // Fecha todos os itens
            faqItems.forEach(i => i.classList.remove('active'));
            
            // Abre o item clicado se não estava ativo
            if (!isActive) {
                item.classList.add('active');
            }
        });
    });
}

// ===================================
// Sticky CTA
// ===================================

/**
 * Controla a visibilidade do CTA sticky no mobile
 */
function initStickyCTA() {
    const stickyCTA = document.getElementById('sticky-cta');
    const checkout = document.getElementById('checkout');
    
    if (!stickyCTA || !checkout) return;
    
    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    stickyCTA.classList.remove('visible');
                } else {
                    stickyCTA.classList.add('visible');
                }
            });
        },
        {
            threshold: 0.1,
        }
    );
    
    observer.observe(checkout);
}

// ===================================
// Smooth Scroll
// ===================================

/**
 * Configura smooth scroll para todos os links âncora
 */
function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            
            const targetId = this.getAttribute('href');
            if (targetId === '#') return;
            
            const targetElement = document.querySelector(targetId);
            
            if (targetElement) {
                const headerOffset = 80;
                const elementPosition = targetElement.getBoundingClientRect().top;
                const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
                
                window.scrollTo({
                    top: offsetPosition,
                    behavior: 'smooth'
                });
            }
        });
    });
}

// ===================================
// Event Listeners
// ===================================

/**
 * Configura todos os event listeners
 */
function initEventListeners() {
    // Máscara de WhatsApp
    const whatsappInput = document.getElementById('whatsapp');
    whatsappInput.addEventListener('input', (e) => {
        e.target.value = maskWhatsApp(e.target.value);
    });
    
    // Máscara de CEP
    const cepInput = document.getElementById('cep');
    let cepTimeout;
    
    cepInput.addEventListener('input', (e) => {
        e.target.value = maskCEP(e.target.value);
        
        // Auto-calcular frete quando CEP estiver completo
        clearTimeout(cepTimeout);
        const cepNumeros = unmask(e.target.value);
        
        if (cepNumeros.length === 8) {
            cepTimeout = setTimeout(() => {
                buscarCEP(e.target.value);
            }, CONFIG.DEBOUNCE_DELAY);
        } else {
            // Limpa o frete se o CEP for alterado
            state.frete = null;
            document.getElementById('frete-value').innerHTML = '<span class="frete-placeholder">Informe o CEP</span>';
            atualizarResumoCompleto();
            limparCamposEndereco();
        }
    });
    
    // Botão buscar CEP
    const btnBuscarCEP = document.getElementById('btn-buscar-cep');
    btnBuscarCEP.addEventListener('click', () => {
        const cep = cepInput.value;
        buscarCEP(cep);
    });
    
    // UF em maiúsculas
    const ufInput = document.getElementById('uf');
    ufInput.addEventListener('input', (e) => {
        e.target.value = e.target.value.toUpperCase();
    });
    
    // Controles de quantidade
    document.getElementById('btn-increase').addEventListener('click', aumentarQuantidade);
    document.getElementById('btn-decrease').addEventListener('click', diminuirQuantidade);
    
    document.getElementById('quantidade').addEventListener('change', (e) => {
        atualizarQuantidade(parseInt(e.target.value) || 1);
    });
    
    // Formas de pagamento - Renderiza campos dinamicamente
    const paymentRadios = document.querySelectorAll('input[name="payment"]');
    paymentRadios.forEach(radio => {
        radio.addEventListener('change', (e) => {
            state.formaPagamento = e.target.value;
            renderizarCamposPagamento(e.target.value);
            console.log('Forma de pagamento selecionada:', state.formaPagamento);
        });
    });
    
    // Botão de finalizar compra
    const btnFinalizar = document.getElementById('btn-finalizar');
    if (btnFinalizar) {
        btnFinalizar.addEventListener('click', processarPagamento);
    }
    
    // Prevenir submit do formulário
    const form = document.getElementById('form-checkout');
    form.addEventListener('submit', (e) => {
        e.preventDefault();
    });
    
    // Botão de fechar modal e fazer novo pedido
    const btnNovoPedido = document.querySelector('#modal-sucesso .btn');
    if (btnNovoPedido) {
        btnNovoPedido.addEventListener('click', fecharModalSucesso);
    }
    
    // Fechar modal ao clicar fora
    const modal = document.getElementById('modal-sucesso');
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            fecharModalSucesso();
        }
    });
}

// ===================================
// Inicialização
// ===================================

/**
 * Inicializa a aplicação quando o DOM estiver pronto
 */
document.addEventListener('DOMContentLoaded', () => {
    console.log('🐹 Gopher Store inicializado!');
    
    initEventListeners();
    initFAQ();
    initStickyCTA();
    initSmoothScroll();
    atualizarResumoCompleto();
    
    // Renderiza campos de cartão por padrão
    renderizarCamposPagamento('cartao');
    
    // Auto-focus no primeiro campo ao rolar até o checkout
    const checkoutSection = document.getElementById('checkout');
    if (checkoutSection) {
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting && entry.intersectionRatio > 0.5) {
                        setTimeout(() => {
                            document.getElementById('nome').focus();
                        }, 500);
                        observer.disconnect();
                    }
                });
            },
            { threshold: 0.5 }
        );
        
        observer.observe(checkoutSection);
    }
});

// ===================================
// Exports (para testes futuros)
// ===================================

// Caso queira testar as funções em um ambiente de testes
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        maskWhatsApp,
        maskCEP,
        unmask,
        validarEmail,
        validarWhatsApp,
        validarCEP,
        calcularFrete,
    };
}
