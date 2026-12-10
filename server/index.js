const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const admin = require('firebase-admin');
const path = require('path');

if (process.env.NODE_ENV === 'production') {
  require('dotenv').config({ path: '.env.production' });
} else {
  require('dotenv').config();
}

// Inicializar Firebase Admin
const serviceAccount = require('./serviceAccountKey.json');
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: process.env.FIREBASE_DATABASE_URL
});

const db = admin.firestore();
const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '10mb' }));
app.use(express.static(path.join(__dirname, '../public')));
app.use('/admin', express.static(path.join(__dirname, '../admin')));

// Rotas da API

// Enviar formulário de convidado geral
app.post('/api/submit-general', async (req, res) => {
  try {
    const formData = req.body;
    formData.timestamp = new Date();
    formData.formType = 'general';
    formData.status = 'new';
    
    const docRef = await db.collection('submissions').add(formData);
    res.status(200).json({ 
      success: true, 
      message: 'Formulário enviado com sucesso!',
      id: docRef.id
    });
  } catch (error) {
    console.error('Erro ao salvar formulário:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Erro ao enviar formulário' 
    });
  }
});

// Enviar formulário de personalidade pública
app.post('/api/submit-public', async (req, res) => {
  try {
    const formData = req.body;
    formData.timestamp = new Date();
    formData.formType = 'public';
    formData.status = 'new';
    
    const docRef = await db.collection('submissions').add(formData);
    res.status(200).json({ 
      success: true, 
      message: 'Formulário enviado com sucesso!',
      id: docRef.id
    });
  } catch (error) {
    console.error('Erro ao salvar formulário:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Erro ao enviar formulário' 
    });
  }
});

// Buscar todas as submissões (protegido por autenticação básica)
app.get('/api/submissions', async (req, res) => {
  try {
    // Verificação básica de autenticação
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Basic ')) {
      return res.status(401).json({ error: 'Acesso não autorizado' });
    }
    
    const credentials = Buffer.from(authHeader.substring(6), 'base64').toString('ascii');
    const [username, password] = credentials.split(':');
    
    if (username !== process.env.ADMIN_USER || password !== process.env.ADMIN_PASS) {
      return res.status(401).json({ error: 'Credenciais inválidas' });
    }
    
    const snapshot = await db.collection('submissions').orderBy('timestamp', 'desc').get();
    const submissions = [];
    snapshot.forEach(doc => {
      const data = doc.data();
      // Converter timestamp do Firestore para JavaScript Date se necessário
      if (data.timestamp && typeof data.timestamp.toDate === 'function') {
        data.timestamp = data.timestamp.toDate();
      }
      submissions.push({ id: doc.id, ...data });
    });
    
    res.status(200).json(submissions);
  } catch (error) {
    console.error('Erro ao buscar submissões:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// Atualizar status de uma submissão
app.put('/api/submissions/:id/status', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Basic ')) {
      return res.status(401).json({ error: 'Acesso não autorizado' });
    }
    
    const credentials = Buffer.from(authHeader.substring(6), 'base64').toString('ascii');
    const [username, password] = credentials.split(':');
    
    if (username !== process.env.ADMIN_USER || password !== process.env.ADMIN_PASS) {
      return res.status(401).json({ error: 'Credenciais inválidas' });
    }
    
    const { id } = req.params;
    const { status } = req.body;
    
    await db.collection('submissions').doc(id).update({ status });
    
    res.status(200).json({ success: true, message: 'Status atualizado com sucesso' });
  } catch (error) {
    console.error('Erro ao atualizar status:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// Excluir uma submissão
app.delete('/api/submissions/:id', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Basic ')) {
      return res.status(401).json({ error: 'Acesso não autorizado' });
    }
    
    const credentials = Buffer.from(authHeader.substring(6), 'base64').toString('ascii');
    const [username, password] = credentials.split(':');
    
    if (username !== process.env.ADMIN_USER || password !== process.env.ADMIN_PASS) {
      return res.status(401).json({ error: 'Credenciais inválidas' });
    }
    
    const { id } = req.params;
    
    await db.collection('submissions').doc(id).delete();
    
    res.status(200).json({ success: true, message: 'Submissão excluída com sucesso' });
  } catch (error) {
    console.error('Erro ao excluir submissão:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// Rota para a página inicial
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Rota para o formulário de convidado geral
app.get('/general-form', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/general-form.html'));
});

// Rota para o formulário de personalidade pública
app.get('/public-form', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/public-form.html'));
});

// Rota para o painel administrativo
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, '../admin/index.html'));
});

// Rota de fallback para páginas não encontradas
app.use((req, res) => {
  res.status(404).send('Página não encontrada');
});

// Manipulador de erros global
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).send('Algo deu errado!');
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
  console.log(`Acesse: http://localhost:${PORT}`);
});