import { neon } from '@neondatabase/serverless';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;

  if (!connectionString) {
    return res.status(500).json({ sucesso: false, erro: 'DATABASE_URL não configurada.' });
  }

  const sql = neon(connectionString);

  try {
    await sql`
      CREATE TABLE IF NOT EXISTS presencas (
        id SERIAL PRIMARY KEY,
        turma VARCHAR(100),
        data VARCHAR(50),
        dados JSONB,
        criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;

    if (req.method === 'POST') {
      const { turma, data, dados } = req.body;
      
      if (!turma || !data) {
        return res.status(400).json({ sucesso: false, erro: 'Turma e data são obrigatórias.' });
      }

      await sql`
        INSERT INTO presencas (turma, data, dados)
        VALUES (${turma}, ${data}, ${JSON.stringify(dados || {})})
      `;
      
      return res.status(200).json({ sucesso: true, mensagem: 'Salvo com sucesso!' });
    } 
    
    if (req.method === 'GET') {
      // Busca todos os registros salvos e extrai a coluna 'dados' onde estão os alunos
      const resultados = await sql`
        SELECT dados FROM presencas ORDER BY id DESC LIMIT 50
      `;
      
      // O painel web espera um array direto de alunos ou objetos de chamada
      let listaConsolidada = [];
      resultados.forEach(row => {
        if (row.dados) {
          if (Array.isArray(row.dados)) {
            listaConsolidada.push(...row.dados);
          } else if (typeof row.dados === 'object') {
            listaConsolidada.push(row.dados);
          }
        }
      });

      return res.status(200).json(listaConsolidada);
    }

    if (req.method === 'DELETE') {
      await sql`DELETE FROM presencas`;
      return res.status(200).json({ sucesso: true, mensagem: 'Painel resetado!' });
    }

    return res.status(405).json({ erro: 'Método não permitido' });
  } catch (erro) {
    console.error('Erro no Neon:', erro);
    return res.status(500).json({ sucesso: false, erro: erro.message });
  }
}
