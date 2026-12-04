const { v4: uuidv4 } = require('uuid');

/**
 * Banco de dados em memória (substituir por PostgreSQL/MongoDB em produção).
 * Armazena apenas as três entidades do CRM: leads, reuniões e contratos.
 */
const db = {
  leads: [],        // Prospecção
  meetings: [],     // Reuniões de venda
  contracts: [],    // Fechamento de contratos
};

/**
 * Gera um ID único.
 */
function generateId() {
  return uuidv4();
}

/**
 * Retorna uma cópia rasa de uma coleção.
 */
function collection(name) {
  if (!db[name]) {
    throw new Error(`Coleção "${name}" não existe. Use: leads, meetings ou contracts.`);
  }
  return [...db[name]];
}

/**
 * Insere um item em uma coleção.
 */
function insert(name, item) {
  if (!db[name]) {
    throw new Error(`Coleção "${name}" não existe.`);
  }
  const entry = { id: generateId(), createdAt: new Date().toISOString(), ...item };
  db[name].push(entry);
  return entry;
}

/**
 * Atualiza um item por ID.
 */
function update(name, id, changes) {
  const idx = db[name].findIndex((item) => item.id === id);
  if (idx === -1) return null;
  db[name][idx] = { ...db[name][idx], ...changes, updatedAt: new Date().toISOString() };
  return db[name][idx];
}

/**
 * Remove um item por ID.
 */
function remove(name, id) {
  const idx = db[name].findIndex((item) => item.id === id);
  if (idx === -1) return false;
  db[name].splice(idx, 1);
  return true;
}

/**
 * Busca um item por ID.
 */
function findById(name, id) {
  return db[name].find((item) => item.id === id) || null;
}

module.exports = { db, generateId, collection, insert, update, remove, findById };
