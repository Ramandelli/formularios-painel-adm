// Configuração do Firebase
const firebaseConfig = {
    apiKey: "SUA_FIREBASE_API_KEY",
    authDomain: "raiox-podcast-forms.firebaseapp.com",
    projectId: "raiox-podcast-forms",
    storageBucket: "raiox-podcast-forms.firebasestorage.app",
    messagingSenderId: "439004644966",
    appId: "1:439004644966:web:e8441fd863857ea00c4fa7"
};

// Inicializar Firebase
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();

// Variáveis globais
let submissions = [];
let currentSubmission = null;
let loadErrorOccurred = false;

// Elementos do DOM
const loginPage = document.getElementById('loginPage');
const adminPanel = document.getElementById('adminPanel');
const loginForm = document.getElementById('loginForm');
const logoutBtn = document.getElementById('logoutBtn');
const refreshBtn = document.getElementById('refreshBtn');
const submissionsList = document.getElementById('submissionsList');
const loadingSpinner = document.getElementById('loadingSpinner');
const noResults = document.getElementById('noResults');
const searchInput = document.getElementById('searchInput');
const typeFilter = document.getElementById('typeFilter');
const sortSelect = document.getElementById('sortSelect');
const loginError = document.getElementById('loginError');
const loadError = document.getElementById('loadError');
const detailsModal = new bootstrap.Modal(document.getElementById('detailsModal'));

// Verificar estado de autenticação
auth.onAuthStateChanged((user) => {
    if (user) {
        showAdminPanel();
        loadSubmissions();
    } else {
        showLoginPage();
    }
});

// Login com Firebase
loginForm.addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    
    try {
        showLoginLoading(true);
        const userCredential = await auth.signInWithEmailAndPassword(email, password);
        // Login bem-sucedido - o listener onAuthStateChanged irá tratar o restante
    } catch (error) {
        console.error('Erro no login:', error);
        let errorMessage = 'Erro ao fazer login.';
        
        // Mensagens de erro mais amigáveis
        switch (error.code) {
            case 'auth/invalid-email':
                errorMessage = 'O endereço de e-mail não é válido.';
                break;
            case 'auth/user-disabled':
                errorMessage = 'Esta conta foi desativada.';
                break;
            case 'auth/user-not-found':
                errorMessage = 'Não existe uma conta com este e-mail.';
                break;
            case 'auth/wrong-password':
                errorMessage = 'Senha incorreta.';
                break;
            case 'auth/invalid-login-credentials':
                errorMessage = 'Credenciais de login inválidas. Verifique seu e-mail e senha.';
                break;
            default:
                errorMessage = 'Ocorreu um erro inesperado. Tente novamente.';
        }
        
        loginError.textContent = errorMessage;
        loginError.classList.remove('d-none');
    } finally {
        showLoginLoading(false);
    }
});

// Logout
logoutBtn.addEventListener('click', function() {
    auth.signOut().then(() => {
        showLoginPage();
    }).catch((error) => {
        console.error('Erro ao fazer logout:', error);
    });
});

// Carregar submissões do Firestore
async function loadSubmissions() {
    showLoading(true);
    loadError.classList.add('d-none');
    loadErrorOccurred = false;
    
    try {
        const snapshot = await db.collection('submissions').get();
        submissions = [];
        
        snapshot.forEach((doc) => {
            submissions.push({
                id: doc.id,
                ...doc.data()
            });
        });
        
        renderSubmissions();
    } catch (error) {
        console.error('Erro ao carregar submissões:', error);
        loadErrorOccurred = true;
        
        // Verificar se é um erro de permissão ou se a coleção não existe
        if (error.code === 'permission-denied' || error.code === 'not-found') {
            // Não mostrar erro para coleção vazia ou sem permissões
            submissions = [];
            renderSubmissions();
        } else {
            loadError.textContent = 'Erro ao carregar as submissões. Tente novamente.';
            loadError.classList.remove('d-none');
        }
    } finally {
        showLoading(false);
    }
}

// Renderizar lista de submissões
function renderSubmissions() {
    // Se ocorreu um erro real (não relacionado a coleção vazia), não renderize nada
    if (loadErrorOccurred && loadError.classList.contains('d-none') === false) {
        submissionsList.innerHTML = '';
        noResults.classList.add('d-none');
        return;
    }
    
    const searchTerm = searchInput.value.toLowerCase();
    const filterType = typeFilter.value;
    const sortOrder = sortSelect.value;
    
    // Filtrar e ordenar
    let filteredSubmissions = submissions.filter(sub => {
        const matchesSearch = Object.values(sub).some(value => 
            value && value.toString().toLowerCase().includes(searchTerm)
        );
        const matchesType = filterType === 'all' || sub.formType === filterType;
        return matchesSearch && matchesType;
    });
    
    // Ordenar
    filteredSubmissions.sort((a, b) => {
        const dateA = new Date(a.timestamp?.toDate?.() || a.timestamp);
        const dateB = new Date(b.timestamp?.toDate?.() || b.timestamp);
        return sortOrder === 'newest' ? dateB - dateA : dateA - dateB;
    });
    
    // Renderizar
    if (filteredSubmissions.length === 0) {
        submissionsList.innerHTML = '';
        
        // Mostrar mensagem apropriada
        if (submissions.length === 0) {
            noResults.querySelector('h4').textContent = 'Nenhuma submissão recebida';
            noResults.querySelector('p').textContent = 'Quando houver submissões, elas aparecerão aqui.';
        } else {
            noResults.querySelector('h4').textContent = 'Nenhum resultado encontrado';
            noResults.querySelector('p').textContent = 'Tente ajustar os filtros de busca.';
        }
        
        noResults.classList.remove('d-none');
        return;
    }
    
    noResults.classList.add('d-none');
    
    const html = filteredSubmissions.map(sub => {
        const date = new Date(sub.timestamp?.toDate?.() || sub.timestamp);
        const dateStr = date.toLocaleDateString('pt-BR');
        const timeStr = date.toLocaleTimeString('pt-BR');
        
        return `
            <div class="col-md-6 col-lg-4 mb-4">
                <div class="card submission-card h-100">
                    <div class="card-body">
                        <h5 class="card-title">${sub.nomeCompleto || 'Sem nome'}</h5>
                        <h6 class="card-subtitle mb-2 text-muted">${sub.formType === 'general' ? 'Convidado Geral' : 'Personalidade Pública'}</h6>
                        <p class="card-text">
                            <small class="text-muted">
                                <i class="bi bi-calendar-event"></i> ${dateStr} às ${timeStr}
                            </small>
                        </p>
                        <p class="card-text truncate">${sub.jornada ? sub.jornada.substring(0, 100) + '...' : 'Sem descrição'}</p>
                    </div>
                    <div class="card-footer bg-transparent">
                        <button class="btn btn-sm btn-outline-primary w-100" onclick="showDetails('${sub.id}')">
                            <i class="bi bi-eye"></i> Ver Detalhes
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
    
    submissionsList.innerHTML = html;
}

// Função para mostrar detalhes da submissão
async function showDetails(id) {
    const submission = submissions.find(sub => sub.id === id);
    if (!submission) return;
    
    currentSubmission = submission;
    
    const date = new Date(submission.timestamp?.toDate?.() || submission.timestamp);
    const dateStr = date.toLocaleDateString('pt-BR');
    const timeStr = date.toLocaleTimeString('pt-BR');
    
    let detailsHTML = `
        <div class="mb-4">
            <h4>${submission.nomeCompleto || 'Sem nome'}</h4>
            <p class="text-muted">${submission.formType === 'general' ? 'Convidado Geral' : 'Personalidade Pública'} | Enviado em ${dateStr} às ${timeStr}</p>
        </div>
        
        <div class="row">
    `;
    
    // Definir categorias baseadas no tipo de formulário
    let fieldCategories = {};
    
    if (submission.formType === 'general') {
        fieldCategories = {
            'Informações Pessoais': ['nomeCompleto', 'idade', 'jornada', 'apresentacao', 'superpoder', 'memoria'],
            'Momento de Virada': ['desafio', 'desistir', 'pontoVirada', 'experiencia', 'desvios'],
            'Propósito e Realizações': ['realizacao', 'proposito', 'valores', 'momentoEngracado', 'projetos', 'importancia'],
            'Autorização e Contatos': ['autorizacao', 'contatos', 'divulgar', 'limites', 'consideracoes']
        };
    } else {
        fieldCategories = {
            'Informações Pessoais': ['nomeCompleto', 'idade', 'cargoAtual', 'jornada', 'essencia', 'chamado', 'redesSociais'],
            'Raízes e Formação': ['memoriaMoldou', 'obstaculos', 'aprendizados'],
            'Liderança em Ação': ['realizacaoOrgulho', 'momentoFogo', 'aguasTurbulentas', 'pesoCriticas'],
            'Espiritualidade e Propósito': ['bussolaInterna', 'experienciaTransformou', 'reabastecer'],
            'Visão e Legado': ['legado', 'prioridades', 'sonhos'],
            'Mensagem e Esperança': ['esperanca', 'novaGeracao', 'ladoHumano'],
            'Autorização e Contatos': ['autorizacao', 'contatos', 'projetosDestacar', 'limites', 'consideracoesFinais']
        };
    }
    
    for (const [category, fields] of Object.entries(fieldCategories)) {
        let categoryHTML = '';
        
        for (const field of fields) {
            if (submission[field]) {
                const fieldLabel = field.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
                categoryHTML += `
                    <div class="mb-2">
                        <strong>${fieldLabel}:</strong>
                        <p class="mb-3">${submission[field]}</p>
                    </div>
                `;
            }
        }
        
        if (categoryHTML) {
            detailsHTML += `
                <div class="col-md-6">
                    <div class="card mb-3">
                        <div class="card-header">
                            <h6 class="mb-0">${category}</h6>
                        </div>
                        <div class="card-body">
                            ${categoryHTML}
                        </div>
                    </div>
                </div>
            `;
        }
    }
    
    detailsHTML += `
        </div>
        <div class="mt-4 text-center">
            <button class="btn btn-primary me-2" onclick="printSubmission()">
                <i class="bi bi-printer"></i> Imprimir
            </button>
            <button class="btn btn-success me-2" onclick="exportToPDF()">
                <i class="bi bi-file-earmark-pdf"></i> Salvar como PDF
            </button>
            <button class="btn btn-info" onclick="exportToWord()">
                <i class="bi bi-file-earmark-word"></i> Salvar como Word
            </button>
        </div>
    `;
    
    document.getElementById('modalBody').innerHTML = detailsHTML;
    detailsModal.show();
}

// Função para imprimir a submissão
function printSubmission() {
    const printContent = generatePrintContent(currentSubmission);
    const printWindow = window.open('', '_blank');
    printWindow.document.write(printContent);
    printWindow.document.close();
    printWindow.print();
}

// Função para exportar para PDF
function exportToPDF() {
    const printContent = generatePrintContent(currentSubmission);
    const printWindow = window.open('', '_blank');
    printWindow.document.write(printContent);
    printWindow.document.close();
    
    // Adicionar um pequeno delay para garantir que o conteúdo seja carregado antes de imprimir
    setTimeout(() => {
        printWindow.print();
    }, 250);
}

function exportToWord() {
    const content = generatePrintContent(currentSubmission);
    
    // Adicionar BOM (Byte Order Mark) para garantir encoding UTF-8
    const bom = "\uFEFF";
    const blob = new Blob([bom + content], { 
        type: 'application/msword;charset=UTF-8' 
    });
    
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `submissao_${currentSubmission.nomeCompleto || 'raiox'}.doc`;
    a.click();
    URL.revokeObjectURL(url);
}

// Função para gerar conteúdo para impressão/exportação
function generatePrintContent(submission) {
    if (!submission) return '';
    
    const date = new Date(submission.timestamp?.toDate?.() || submission.timestamp);
    const dateStr = date.toLocaleDateString('pt-BR');
    const timeStr = date.toLocaleTimeString('pt-BR');
    
    let content = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <title>Submissão Raio-X Podcast - ${submission.nomeCompleto || 'Sem nome'}</title>
            <style>
                body { font-family: Arial, sans-serif; margin: 20px; }
                h1 { color: #2c3e50; text-align: center; }
                h2 { color: #3498db; border-bottom: 2px solid #3498db; padding-bottom: 5px; }
                .submission-info { margin-bottom: 20px; }
                .field { margin-bottom: 15px; }
                .field-name { font-weight: bold; color: #2c3e50; }
                .field-value { margin-top: 5px; }
                @media print {
                    body { font-size: 12pt; }
                    .no-print { display: none; }
                }
            </style>
        </head>
        <body>
            <h1>Raio-X Podcast</h1>
            <h2>Submissão - ${submission.formType === 'general' ? 'Convidado Geral' : 'Personalidade Pública'}</h2>
            
            <div class="submission-info">
                <p><strong>Nome:</strong> ${submission.nomeCompleto || 'Não informado'}</p>
                <p><strong>Data e Hora:</strong> ${dateStr} às ${timeStr}</p>
            </div>
    `;
    
    // Definir categorias baseadas no tipo de formulário
    let fieldCategories = {};
    
    if (submission.formType === 'general') {
        fieldCategories = {
            'Informações Pessoais': ['nomeCompleto', 'idade', 'jornada', 'apresentacao', 'superpoder', 'memoria'],
            'Momento de Virada': ['desafio', 'desistir', 'pontoVirada', 'experiencia', 'desvios'],
            'Propósito e Realizações': ['realizacao', 'proposito', 'valores', 'momentoEngracado', 'projetos', 'importancia'],
            'Autorização e Contatos': ['autorizacao', 'contatos', 'divulgar', 'limites', 'consideracoes']
        };
    } else {
        fieldCategories = {
            'Informações Pessoais': ['nomeCompleto', 'idade', 'cargoAtual', 'jornada', 'essencia', 'chamado', 'redesSociais'],
            'Raízes e Formação': ['memoriaMoldou', 'obstaculos', 'aprendizados'],
            'Liderança em Ação': ['realizacaoOrgulho', 'momentoFogo', 'aguasTurbulentas', 'pesoCriticas'],
            'Espiritualidade e Propósito': ['bussolaInterna', 'experienciaTransformou', 'reabastecer'],
            'Visão e Legado': ['legado', 'prioridades', 'sonhos'],
            'Mensagem e Esperança': ['esperanca', 'novaGeracao', 'ladoHumano'],
            'Autorização e Contatos': ['autorizacao', 'contatos', 'projetosDestacar', 'limites', 'consideracoesFinais']
        };
    }
    
    for (const [category, fields] of Object.entries(fieldCategories)) {
        let categoryContent = '';
        
        for (const field of fields) {
            if (submission[field] && field !== 'nomeCompleto') {
                const fieldLabel = field.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
                categoryContent += `
                    <div class="field">
                        <div class="field-name">${fieldLabel}:</div>
                        <div class="field-value">${submission[field]}</div>
                    </div>
                `;
            }
        }
        
        if (categoryContent) {
            content += `
                <h2>${category}</h2>
                ${categoryContent}
            `;
        }
    }
    
    content += `
        </body>
        </html>
    `;
    
    return content;
}

// Utilitários
function showLoginPage() {
    loginPage.classList.remove('d-none');
    adminPanel.classList.add('d-none');
    // Limpar formulário de login
    loginForm.reset();
    loginError.classList.add('d-none');
}

function showAdminPanel() {
    loginPage.classList.add('d-none');
    adminPanel.classList.remove('d-none');
    loginError.classList.add('d-none');
}

function showLoading(show) {
    if (show) {
        loadingSpinner.classList.remove('d-none');
        submissionsList.classList.add('d-none');
        noResults.classList.add('d-none');
        loadError.classList.add('d-none');
    } else {
        loadingSpinner.classList.add('d-none');
        submissionsList.classList.remove('d-none');
    }
}

function showLoginLoading(show) {
    const submitButton = loginForm.querySelector('button[type="submit"]');
    if (show) {
        submitButton.disabled = true;
        submitButton.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Entrando...';
    } else {
        submitButton.disabled = false;
        submitButton.innerHTML = 'Entrar';
    }
}

// Event listeners para filtros
searchInput.addEventListener('input', renderSubmissions);
typeFilter.addEventListener('change', renderSubmissions);
sortSelect.addEventListener('change', renderSubmissions);
refreshBtn.addEventListener('click', loadSubmissions);
