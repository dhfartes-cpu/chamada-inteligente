import { neon } from '@neondatabase/serverless';

export default async function handler(req, res) {
  const sql = neon(process.env.DATABASE_URL);

  try {
    await sql`
      CREATE TABLE IF NOT EXISTS presencas (
        id SERIAL PRIMARY KEY,
        turma VARCHAR(100),
        data VARCHAR(50),
        dados TEXT,
        criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;

    if (req.method === 'POST') {
      const { turma, data, dados } = req.body;
      
      await sql`
        INSERT INTO presencas (turma, data, dados)
        VALUES (${turma}, ${data}, ${JSON.stringify(dados)})
      `;
      
      return res.status(200).json({ sucesso: true, mensagem: 'Presença salva com sucesso!' });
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
    console.error('Erro no banco de dados:', erro);
    return res.status(500).json({ sucesso: false, erro: erro.message });
  }
}
