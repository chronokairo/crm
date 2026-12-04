const allowed = new Set(['id','nome','empresa','tradeName','segmento','documento','cnpj','email','telefone',
  'endereco','cidade','contratoAtivo','dataInicio','status','valorMensal','group','grupo','created_at','updated_at']);
export function validateCustomers(input) {
  if (!Array.isArray(input) || input.length === 0 || input.length > 100) throw new Error('Importação deve conter entre 1 e 100 registros.');
  const ids = new Set();
  return input.map(record => {
    if (!record || typeof record !== 'object' || Array.isArray(record) ||
      typeof record.id !== 'string' || !/^[a-zA-Z0-9_-]{1,100}$/.test(record.id) ||
      typeof record.nome !== 'string' || !record.nome.trim() || ids.has(record.id) ||
      Object.keys(record).some(key => !allowed.has(key))) throw new Error('Registro inválido ou duplicado.');
    ids.add(record.id);
    return { ...record };
  });
}
export async function importCustomers(db, input, now) {
  const records = validateCustomers(input);
  if (!db?.batch || !db?.collection || !(now instanceof Date) || !Number.isFinite(now.getTime())) throw new Error('Adaptador administrativo inválido.');
  const batch = db.batch();
  for (const record of records) {
    const data = { ...record, updated_at: now.toISOString() };
    for (const collection of ['crm_customers','crm_accounts','customers'])
      batch.set(db.collection(collection).doc(record.id), data, { merge: true });
  }
  batch.set(db.collection('crm_summary').doc('customers_summary'),
    { lastImportCount: records.length, updated_at: now.toISOString() }, { merge: true });
  await batch.commit();
  return { imported: records.length };
}
