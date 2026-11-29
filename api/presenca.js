export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Pega a URL de conexão do Neon gerada pela Vercel
  const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;

  if (!connectionString) {
    return res.status(500).json({ 
      sucesso: false, 
      erro: 'Variável de conexão do Neon não encontrada na Vercel.' 
    });
  }

  try {
    // Usamos o driver nativo de Postgres (pg) que já vem embutido no ambiente da Vercel
    const { Client } = await import('pg');
    const client = new Client({
      connectionString,
      ssl: { rejectUnauthorized: false }
    });

    await client.connect();

    // Cria a tabela se não existir
    await client.query(`
      CREATE TABLE IF NOT EXISTS presencas (
        id SERIAL PRIMARY KEY,
        turma VARCHAR(100),
        data VARCHAR(50),
        dados JSONB,
        criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    if (req.method === 'POST') {
      const { turma, data, dados } = req.body;
      
      if (!turma || !data) {
        await client.end();
        return res.status(400).json({ sucesso: false, erro: 'Turma e data são obrigatórias.' });
      }

      await client.query(
        'INSERT INTO presencas (turma, data, dados) VALUES ($1, $2, $3)',
        [turma, data, JSON.stringify(dados || {})]
      );
      
      await client.end();
      return res.status(200).json({ sucesso: true, mensagem: 'Salvo com sucesso no Neon!' });
    } 
    
    if (req.method === 'GET') {
      const { turma, data } = req.query;
      
      let resultado;
      if (turma && data) {
        resultado = await client.query(
          'SELECT * FROM presencas WHERE turma = $1 AND data = $2 ORDER BY id DESC LIMIT 1',
          [turma, data]
        );
      } else {
        resultado = await client.query(
          'SELECT * FROM presencas ORDER BY id DESC LIMIT 50'
        );
      }
      
      await client.end();
      return res.status(200).json({ sucesso: true, registros: resultado.rows });
    }

    await client.end();
    return res.status(405).json({ erro: 'Método não permitido' });
  } catch (erro) {
    console.error('Erro no banco:', erro);
    return res.status(500).json({ sucesso: false, erro: erro.message });
  }
}
