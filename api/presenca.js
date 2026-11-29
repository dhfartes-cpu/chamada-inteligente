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
      const alunoObj = req.body;
      
      if (!alunoObj || !alunoObj.nome) {
        return res.status(400).json({ sucesso: false, erro: 'Dados do aluno inválidos.' });
      }

      const turma = alunoObj.turma || 'Geral';
      const dataAtual = new Date().toLocaleDateString('pt-BR');

      // Salva o objeto do aluno enviado direto pelo app Android
      await sql`
        INSERT INTO presencas (turma, data, dados)
        VALUES (${turma}, ${dataAtual}, ${JSON.stringify(alunoObj)})
      `;
      
      return res.status(200).json({ sucesso: true, mensagem: 'Presença salva com sucesso!' });
    } 
    
    if (req.method === 'GET') {
      // Pega os últimos 100 registros salvos na tabela
      const resultados = await sql`
        SELECT dados FROM presencas ORDER BY id DESC LIMIT 100
      `;
      
      // Converte para o formato de lista que o painel web espera
      let listaAlunos = resultados.map(row => row.dados);

      return res.status(200).json(listaAlunos);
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
