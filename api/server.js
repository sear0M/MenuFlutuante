import express from 'express';

import { calcular, FAIXAS_IMC } from './imc.js';

const app = express();
const PORTA = process.env.PORT || 3000;

// Mostra no terminal cada pedido que chega (bom para ver o app usando a API na apresentação).
app.use((req, res, next) => {
  console.log(`${new Date().toLocaleTimeString('pt-BR')}  ${req.method} ${req.originalUrl}`);
  next();
});

// GET / → o que a API faz e quais rotas ela tem
app.get('/', (req, res) => {
  res.json({
    nome: 'API do App IMC',
    versao: '1.0.0',
    rotas: {
      'GET /imc?peso=80&altura=1.75': 'calcula o IMC e classifica pela OMS',
      'GET /imc?peso=80&altura=1.75&sexo=masculino&idade=27': 'calcula o IMC e também estima a gordura corporal',
      'GET /tabela': 'tabela de classificação do IMC da OMS',
    },
  });
});

// GET /imc → calcula o IMC
app.get('/imc', (req, res) => {
  const resultado = calcular(req.query);
  if (resultado.erro) {
    return res.status(400).json({ erro: resultado.erro });
  }
  res.json(resultado);
});

// GET /tabela → faixas de IMC da OMS
app.get('/tabela', (req, res) => {
  res.json(FAIXAS_IMC.map(({ classificacao, faixa }) => ({ classificacao, faixa })));
});

// Qualquer outra rota
app.use((req, res) => {
  res.status(404).json({ erro: 'Rota não encontrada. Veja as rotas disponíveis em GET /' });
});

app.listen(PORTA, () => {
  console.log(`API do App IMC rodando em http://localhost:${PORTA}`);
});
