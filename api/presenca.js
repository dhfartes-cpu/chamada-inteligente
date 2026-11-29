import { neon } from '@neondatabase/serverless';

export default async function handler(req, res) {
  // Configura os cabeçalhos CORS para garantir que o front-end consiga falar com a API
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const sql = neon(process.env.DATABASE_URL);

  try {
    // Cria a tabela de presenças caso ela ainda não exista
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

      // Salva ou atualiza os dados da chamada daquela turma/data
      await sql`
        INSERT INTO presencas (turma, data, dados)
        VALUES (${turma}, ${data}, ${JSON.stringify(dados || {})})
      `;
      
      return res.status(200).json({ sucesso: true, mensagem: 'Chamada salva com sucesso no Neon!' });
    } 
    
    if (req.method === 'GET') {
      const { turma, data } = req.query;
      
      let registros;
      if (turma && data) {
        registros = await sql`
          SELECT * FROM presencas WHERE turma = ${turma} AND data = ${data} ORDER BY id DESC LIMIT 1
        `;
      } else {
        registros = await sql`
          SELECT * FROM presencas ORDER BY id DESC LIMIT 50
        `;
      }
      
      return res.status(200).json({ sucesso: true, registros });
    }

    return res.status(405).json({ erro: 'Método não permitido' });
  } catch (erro) {
    console.error('Erro no banco Neon:', erro);
    return res.status(500).json({ sucesso: false, erro: erro.message });
  }
}
