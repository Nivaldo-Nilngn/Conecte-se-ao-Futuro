// ========================================
// CONECTE-SE AO FUTURO - SCRIPT PRINCIPAL
// ========================================

// Configuração da URL do Google Apps Script
// Substitua pela URL do seu deployment (Apps Script Web App)
const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbw_M6OyKKMxsCsgrBSh-k25RKdjm4qs4Ss12F2DFaK96G9ZUlHO4Td2thEZji44m-eF/exec';

// Flags de configuração
const USE_POST = true; // Se false, usa fallback GET (sem CORS)
const REDIRECT_DELAY_MS = 800;

// ========================================
// INICIALIZAÇÃO
// ========================================
document.addEventListener('DOMContentLoaded', () => {
    initThemeToggle();
    const form = document.getElementById('cadastroForm');
    if (!form) return;

    form.addEventListener('submit', handleFormSubmit);

    const telefoneInput = document.getElementById('telefone');
    telefoneInput && telefoneInput.addEventListener('input', maskPhone);

    setupRealtimeValidation();
});

// ========================================
// FUNÇÃO PRINCIPAL DE ENVIO DO FORMULÁRIO
// ========================================
async function handleFormSubmit(event) {
    event.preventDefault();
    
    // Desabilita o botão de envio
    const submitButton = document.getElementById('btnSubmit');
    const btnText = submitButton.querySelector('.btn-text');
    const btnLoading = submitButton.querySelector('.btn-loading');
    
    submitButton.disabled = true;
    btnText.hidden = true;
    btnLoading.hidden = false;
    
    // Esconde mensagens de erro anteriores
    clearGlobalError();
    clearFieldErrors();
    
    // Analytics - Track form submission attempt
    if (typeof gtag !== 'undefined') {
        gtag('event', 'form_submit_attempt', {
            'event_category': 'engagement',
            'event_label': 'Registration Form'
        });
    }
    
    // Coleta os dados do formulário
    const formData = {
        nome: document.getElementById('nome').value.trim(),
        email: document.getElementById('email').value.trim(),
        telefone: document.getElementById('telefone').value.trim(),
        cidade: document.getElementById('cidade').value.trim(),
        estado: document.getElementById('estado').value,
        area: document.getElementById('area').value,
        nivel: document.getElementById('nivel').value,
        aceitouTermos: document.getElementById('termos').checked,
        newsletter: document.getElementById('newsletter') ? document.getElementById('newsletter').checked : false,
        whatsapp: document.getElementById('whatsapp') ? document.getElementById('whatsapp').checked : false,
        dataHora: new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })
    };
    
    // Validação dos dados
    if (!validateFormData(formData)) {
        restoreButton(submitButton, btnText, btnLoading);
        return;
    }
    
    try {
        // Verifica se a URL do script está configurada
        if (!SCRIPT_URL || SCRIPT_URL.includes('AKfycbw_M6OyKKMxsCsgrBSh')) {
            console.warn('URL do Google Apps Script não configurada. Simulando envio...');
            // Simula um delay de rede
            await new Promise(resolve => setTimeout(resolve, 1500));
            // Redireciona para página de sucesso (modo demonstração)
            window.location.href = 'sucesso.html';
            return;
        }
        // Decide estratégia de envio (POST preferencial / GET fallback)
        if (USE_POST) {
            await sendDataPOST(formData);
        } else {
            await sendDataGET(formData);
        }
        
        // Analytics - Track successful submission
        if (typeof gtag !== 'undefined') {
            gtag('event', 'form_submit_success', {
                'event_category': 'conversion',
                'event_label': 'Registration Completed',
                'value': 1
            });
            
            // Track newsletter signup
            if (formData.newsletter) {
                gtag('event', 'newsletter_signup', {
                    'event_category': 'engagement',
                    'event_label': 'Newsletter Subscription'
                });
            }
            
            // Track WhatsApp opt-in
            if (formData.whatsapp) {
                gtag('event', 'whatsapp_optin', {
                    'event_category': 'engagement',
                    'event_label': 'WhatsApp Notifications'
                });
            }
        }
        
        setTimeout(() => { window.location.href = 'sucesso.html'; }, REDIRECT_DELAY_MS);
        
    } catch (error) {
        console.error('Erro ao enviar formulário:', error);
        
        // Analytics - Track form errors
        if (typeof gtag !== 'undefined') {
            gtag('event', 'form_submit_error', {
                'event_category': 'error',
                'event_label': 'Form Submission Failed',
                'value': 0
            });
        }
        
        showGlobalError('Ocorreu um erro ao enviar o formulário. Por favor, tente novamente.');
        restoreButton(submitButton, btnText, btnLoading);
    }
}

// ========================================
// VALIDAÇÃO DOS DADOS DO FORMULÁRIO
// ========================================
function validateFormData(data) {
    let valid = true;

    if (data.nome.length < 3) {
        setFieldError('nome', 'Digite seu nome completo (mínimo 3 caracteres).');
        valid = false;
    }
    if (!isValidEmail(data.email)) {
        setFieldError('email', 'E-mail inválido.');
        valid = false;
    }
    if (data.cidade.length < 2) {
        setFieldError('cidade', 'Cidade muito curta.');
        valid = false;
    }
    if (!data.estado) {
        setFieldError('estado', 'Selecione um estado.');
        valid = false;
    }
    if (!data.area) {
        setFieldError('area', 'Selecione uma área.');
        valid = false;
    }
    if (!data.nivel) {
        setFieldError('nivel', 'Selecione o nível.');
        valid = false;
    }
    if (!data.aceitouTermos) {
        setFieldError('termos', 'É necessário aceitar os termos.');
        valid = false;
    }
    if (!valid) {
        showGlobalError('Verifique os campos destacados.');
    }
    return valid;
}

// ========================================
// VALIDAÇÃO DE E-MAIL
// ========================================
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

// ========================================
// MÁSCARA PARA TELEFONE
// ========================================
function maskPhone(event) {
    let value = event.target.value.replace(/\D/g, '');
    
    if (value.length <= 10) {
        // Formato: (00) 0000-0000
        value = value.replace(/^(\d{2})(\d{4})(\d{0,4}).*/, '($1) $2-$3');
    } else {
        // Formato: (00) 00000-0000
        value = value.replace(/^(\d{2})(\d{5})(\d{0,4}).*/, '($1) $2-$3');
    }
    
    event.target.value = value;
}

// ========================================
// VALIDAÇÃO EM TEMPO REAL
// ========================================
function setupRealtimeValidation() {
    const fields = ['nome','email','cidade'];
    fields.forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener('input', () => {
            clearFieldError(id);
        });
        el.addEventListener('blur', () => {
            if (id === 'nome' && el.value.trim().length < 3) setFieldError('nome','Mínimo 3 caracteres.');
            if (id === 'email' && el.value && !isValidEmail(el.value)) setFieldError('email','E-mail inválido.');
            if (id === 'cidade' && el.value.trim().length < 2) setFieldError('cidade','Muito curto.');
        });
    });
}

// Envio POST (preferencial)
async function sendDataPOST(data) {
    try {
        const payload = { ...data, timestamp: new Date().toISOString() };
        const response = await fetch(SCRIPT_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        if (!response.ok) throw new Error('Resposta não OK');
        trackFormSubmission();
    } catch (e) {
        console.warn('Falha POST, fallback para GET.', e);
        await sendDataGET(data);
    }
}

// Envio GET (fallback)
async function sendDataGET(data) {
    const params = new URLSearchParams(data);
    await fetch(SCRIPT_URL + '?' + params.toString(), {
        method: 'GET',
        mode: 'no-cors'
    });
}

// Helpers de erro
function setFieldError(field, message) {
    const errorSpan = document.getElementById(`error-${field}`);
    const input = document.getElementById(field);
    if (errorSpan) errorSpan.textContent = message;
    if (input) input.setAttribute('aria-invalid','true');
}
function clearFieldError(field) {
    const errorSpan = document.getElementById(`error-${field}`);
    const input = document.getElementById(field);
    if (errorSpan) errorSpan.textContent = '';
    if (input) input.removeAttribute('aria-invalid');
}
function clearFieldErrors() {
    ['nome','email','cidade','estado','area','nivel','termos','telefone'].forEach(clearFieldError);
}
function showGlobalError(msg) {
    const box = document.getElementById('mensagemErro');
    if (!box) return;
    box.textContent = msg;
    box.hidden = false;
}
function clearGlobalError() {
    const box = document.getElementById('mensagemErro');
    if (!box) return;
    box.textContent = '';
    box.hidden = true;
}
function restoreButton(btn, textSpan, loadingSpan) {
    btn.disabled = false;
    textSpan.hidden = false;
    loadingSpan.hidden = true;
}

// Tema claro/escuro
function initThemeToggle() {
    const root = document.documentElement;
    const btn = document.getElementById('toggleTheme');
    if (!btn) return;
    const saved = localStorage.getItem('theme');
    if (saved) root.setAttribute('data-theme', saved);
    btn.addEventListener('click', () => {
        const current = root.getAttribute('data-theme');
        const next = current === 'dark' ? 'light' : 'dark';
        root.setAttribute('data-theme', next);
        localStorage.setItem('theme', next);
        btn.textContent = next === 'dark' ? '☀️' : '🌙';
    });
    btn.textContent = root.getAttribute('data-theme') === 'dark' ? '☀️' : '🌙';
}

// ========================================
// ANALYTICS (OPCIONAL)
// ========================================
function trackFormSubmission() {
    // Se você tiver Google Analytics ou outra ferramenta
    // pode rastrear o envio do formulário aqui
    if (typeof gtag !== 'undefined') {
        gtag('event', 'form_submission', {
            'event_category': 'engagement',
            'event_label': 'cadastro_conecte_futuro'
        });
    }
}

// ========================================
// UTILITÁRIOS
// ========================================

// Função para limpar o formulário
function clearForm() {
    document.getElementById('cadastroForm').reset();
}

// Função para salvar dados localmente (cache)
function saveToLocalStorage(data) {
    try {
        localStorage.setItem('lastFormData', JSON.stringify(data));
    } catch (error) {
        console.warn('Não foi possível salvar no localStorage:', error);
    }
}

// Função para recuperar dados do localStorage
function loadFromLocalStorage() {
    try {
        const savedData = localStorage.getItem('lastFormData');
        if (savedData) {
            return JSON.parse(savedData);
        }
    } catch (error) {
        console.warn('Não foi possível carregar do localStorage:', error);
    }
    return null;
}

// ========================================
// EXPORTS (se necessário para testes)
// ========================================
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        validateFormData,
        isValidEmail,
        maskPhone
    };
}
