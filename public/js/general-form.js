// Inicializar Firebase
const firebaseConfig = {
    apiKey: "SUA_FIREBASE_API_KEY",
    authDomain: "raiox-podcast-forms.firebaseapp.com",
    projectId: "raiox-podcast-forms",
    storageBucket: "raiox-podcast-forms.firebasestorage.app",
    messagingSenderId: "439004644966",
    appId: "1:439004644966:web:e8441fd863857ea00c4fa7"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

document.getElementById('generalForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const submitBtn = this.querySelector('button[type="submit"]');
    const submitText = document.getElementById('submitText');
    const submitSpinner = document.getElementById('submitSpinner');
    
    submitBtn.disabled = true;
    submitText.textContent = 'Enviando...';
    submitSpinner.classList.remove('d-none');
    
    try {
        const formData = new FormData(this);
        const data = Object.fromEntries(formData.entries());
        
        // Adicionar tipo de formulário e timestamp
        data.formType = 'general';
        data.timestamp = new Date();
        
        // Salvar no Firestore
        await db.collection('submissions').add(data);
        
        // Mostrar modal de sucesso
        const successModal = new bootstrap.Modal(document.getElementById('successModal'));
        successModal.show();
        
        // Limpar formulário
        this.reset();
    } catch (error) {
        console.error('Erro:', error);
        alert('Erro ao enviar formulário. Tente novamente.');
    } finally {
        submitBtn.disabled = false;
        submitText.textContent = 'Enviar Formulário';
        submitSpinner.classList.add('d-none');
    }
});