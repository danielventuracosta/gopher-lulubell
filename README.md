# 🐹 Gopher Pelúcia - Landing Page

Landing page de alta conversão para venda de pelúcia artesanal do mascote da linguagem Go (Gopher).

## 📋 Sobre o Projeto

Esta é uma landing page completa e responsiva desenvolvida em HTML, CSS e JavaScript puro (vanilla), otimizada para converter visitantes em clientes. A página foi projetada especificamente para desenvolvedores Go que desejam adquirir uma pelúcia artesanal do famoso mascote.

## ✨ Características

### Design e UX
- 🎨 Design minimalista e moderno inspirado na identidade visual do Go
- 📱 Totalmente responsivo (mobile-first)
- ⚡ Animações CSS leves e performáticas
- 🎯 Foco em conversão com CTAs estratégicos
- 🔄 Sticky CTA no mobile para facilitar compra

### Funcionalidades

#### Hero Section
- Badge promocional com animação de pulse
- Preço destacado (R$ 87,00)
- Duplo CTA (comprar agora + como funciona)
- Indicadores de confiança (pagamento seguro, entrega via Correios)

#### Seção de Valor
- 4 cards destacando diferenciais do produto
- Hover effects elegantes
- Ícones representativos

#### Como Funciona
- 4 passos visuais do processo de compra
- Numeração clara e progressiva
- Explicação detalhada de cada etapa

#### Checkout Integrado
- Formulário otimizado com validação em tempo real
- Máscaras automáticas para WhatsApp e CEP
- Busca automática de endereço via API ViaCEP
- Cálculo automático de frete (simulado por região)
- Resumo do pedido sempre visível
- Estados de loading durante buscas

#### FAQ com Accordion
- 6 perguntas frequentes pré-respondidas
- Accordion animado (abre/fecha)
- Design limpo e organizado

#### Modal de Sucesso
- Confirmação visual após checkout
- Informações sobre próximos passos
- Animação de slide-up

## 🚀 Como Usar

### Instalação

1. Clone ou baixe este repositório
2. Abra o arquivo `index.html` em um navegador moderno
3. Não há dependências externas ou build necessário!

```bash
# Opção 1: Abrir diretamente
open index.html  # macOS
start index.html # Windows
xdg-open index.html # Linux

# Opção 2: Usar um servidor local (recomendado)
python -m http.server 8000
# ou
npx serve
```

### Estrutura de Arquivos

```
lulubell-querogopher/
├── index.html          # Estrutura HTML da landing page
├── styles.css          # Estilos CSS com animações
├── script.js           # Lógica JavaScript (validações, APIs)
├── assets/             # Pasta para imagens do produto
│   └── README.md       # Instruções sobre imagens
└── README.md           # Este arquivo
```

## 🔧 Configuração

### Preço do Produto

Para alterar o preço, edite a constante no arquivo `script.js`:

```javascript
const CONFIG = {
    PRODUTO_PRECO: 87.00,  // Altere aqui
    // ...
};
```

### Integração com Backend

#### API de Checkout

No arquivo `script.js`, localize a função `enviarCheckout()` e descomente o código de integração:

```javascript
// IMPORTANTE: Integração futura com backend
const response = await fetch(CONFIG.API_CHECKOUT, {
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
    },
    body: JSON.stringify(dados),
});

if (!response.ok) {
    throw new Error('Erro ao processar pagamento');
}

const resultado = await response.json();
```

**Payload enviado:**
```json
{
    "nome": "Nome do Cliente",
    "whatsapp": "11999999999",
    "email": "cliente@email.com",
    "cep": "01310100",
    "endereco": {
        "logradouro": "Avenida Paulista",
        "numero": "1000",
        "complemento": "Apto 10",
        "bairro": "Bela Vista",
        "cidade": "São Paulo",
        "uf": "SP"
    },
    "produto": {
        "nome": "Gopher Pelúcia Artesanal",
        "preco": 87.00
    },
    "frete": 15.50,
    "total": 102.50,
    "timestamp": "2026-03-11T10:30:00.000Z"
}
```

#### API de Cálculo de Frete

A landing page atualmente simula o cálculo de frete. Para integrar com a API real dos Correios:

1. Localize a função `calcularFrete()` no arquivo `script.js`
2. Substitua a simulação pela chamada real à API dos Correios
3. Exemplo de endpoint: `https://ws.correios.com.br/calculador/CalcPrecoPrazo.asmx`

### Busca de CEP

A busca de endereço por CEP já está integrada com a API pública **ViaCEP**:
- URL: `https://viacep.com.br/ws/{cep}/json/`
- Não requer autenticação
- Gratuita e sem limites razoáveis de uso

## 🎨 Personalização

### Cores

As cores estão definidas como variáveis CSS no arquivo `styles.css`:

```css
:root {
    --color-primary: #00ADD8;        /* Azul do Go */
    --color-primary-dark: #0099BD;
    --color-secondary: #CE3262;       /* Rosa para promoções */
    /* ... */
}
```

### Imagens

1. Adicione suas imagens na pasta `assets/`
2. No arquivo `index.html`, substitua o placeholder SVG:

```html
<!-- Substitua isto: -->
<div class="product-image-placeholder">
    <svg>...</svg>
</div>

<!-- Por isto: -->
<div class="product-image-placeholder">
    <img src="assets/gopher-main.png" alt="Gopher Pelúcia Artesanal" loading="lazy">
</div>
```

### Textos

Todos os textos podem ser editados diretamente no arquivo `index.html`. A estrutura é semântica e bem comentada.

## 📊 Otimizações de Conversão

### Implementadas

✅ Hero section com proposta de valor clara  
✅ Badge de urgência (preço promocional)  
✅ CTAs múltiplos e estratégicos  
✅ Indicadores de confiança (segurança, frete)  
✅ Checkout simplificado  
✅ Auto-preenchimento de endereço  
✅ Cálculo automático de frete  
✅ Resumo do pedido sempre visível  
✅ FAQ para reduzir objeções  
✅ Sticky CTA no mobile  
✅ Validações em tempo real  
✅ Estados de loading  
✅ Modal de confirmação  

### Sugestões Futuras

- [ ] Adicionar prova social (depoimentos, fotos de clientes)
- [ ] Implementar contador de estoque limitado
- [ ] Adicionar galeria de imagens do produto
- [ ] Integrar chat/WhatsApp para dúvidas
- [ ] Implementar pixel de remarketing (Meta, Google)
- [ ] A/B testing de headlines e CTAs
- [ ] Implementar recuperação de carrinho abandonado

## 🧪 Testes

### Teste de Fluxo Completo

1. Abra a página no navegador
2. Clique em "Comprar Agora"
3. Preencha o formulário de checkout:
   - Nome: seu nome
   - WhatsApp: (11) 99999-9999
   - Email: teste@email.com
   - CEP: 01310-100 (exemplo de São Paulo)
4. Aguarde o preenchimento automático do endereço
5. Complete com número e complemento
6. Observe o cálculo automático do frete
7. Clique em "Finalizar Pedido"
8. Verifique o modal de sucesso

### Teste de Responsividade

Use o DevTools do navegador (F12) e teste nos seguintes tamanhos:

- 📱 Mobile: 375px (iPhone SE)
- 📱 Mobile: 414px (iPhone Pro Max)
- 📱 Tablet: 768px (iPad)
- 💻 Desktop: 1024px
- 💻 Desktop: 1440px (Full HD)

### Validações a Testar

- [ ] Email inválido (sem @)
- [ ] WhatsApp incompleto (menos de 11 dígitos)
- [ ] CEP inválido (99999-999)
- [ ] Campos obrigatórios vazios
- [ ] Botão desabilitado até preencher tudo

## 🐛 Debugging

Para ativar logs detalhados, abra o console do navegador (F12) e observe:

- Log de inicialização: "🐹 Gopher Store inicializado!"
- Dados do checkout ao enviar pedido
- Erros de API (se houver)

## 📈 Performance

### Métricas Esperadas (Lighthouse)

- 🟢 Performance: 90+
- 🟢 Acessibilidade: 95+
- 🟢 Melhores Práticas: 90+
- 🟢 SEO: 90+

### Otimizações Implementadas

- CSS crítico inline (pode ser implementado)
- Loading lazy para imagens
- Sem dependências externas pesadas
- Animações com GPU (transform, opacity)
- Debounce em buscas de API

## 🔐 Segurança

### Validações Client-Side

- ✅ Validação de email (regex)
- ✅ Validação de telefone (11 dígitos)
- ✅ Validação de CEP (8 dígitos)
- ✅ Sanitização de inputs

### ⚠️ IMPORTANTE

As validações client-side **NÃO** substituem validações server-side. Sempre valide e sanitize todos os dados no backend antes de processar pagamentos ou salvar no banco de dados.

## 🌐 Navegadores Suportados

- ✅ Chrome 90+
- ✅ Firefox 88+
- ✅ Safari 14+
- ✅ Edge 90+
- ⚠️ Internet Explorer: não suportado

## 📝 Licença

Este projeto foi desenvolvido como exemplo de landing page de alta conversão. O mascote Gopher é um personagem criado por Renée French para a comunidade Go e pode ser usado livremente seguindo as diretrizes da comunidade Go.

## 👤 Desenvolvedor

Desenvolvido por um engenheiro front-end especialista em landing pages de alta conversão e e-commerce.

## 📞 Suporte

Para dúvidas ou sugestões sobre a implementação:

- Abra uma issue no repositório
- Consulte a documentação inline no código
- Verifique os comentários nos arquivos

---

**Feito com ❤️ para a comunidade Go**
