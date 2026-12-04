require('dotenv').config();
const express = require('express');
const cors = require('cors');

const prospectingRoutes = require('./prospecting/routes');
const meetingsRoutes = require('./meetings/routes');
const contractsRoutes = require('./contracts/routes');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'chronokairo-crm', timestamp: new Date().toISOString() });
});

// Módulos
app.use('/leads', prospectingRoutes);           // Prospecção
app.use('/meetings', meetingsRoutes);           // Reuniões de venda
app.use('/contracts', contractsRoutes);         // Fechamento de contratos

app.use((req, res) => {
  res.status(404).json({ error: 'Rota não encontrada' });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Erro interno do servidor' });
});

app.listen(PORT, () => {
  console.log(`Chronokairo CRM rodando na porta ${PORT}`);
  console.log('Módulos: /leads (prospecção) | /meetings (reuniões) | /contracts (contratos)');
});

module.exports = app;
