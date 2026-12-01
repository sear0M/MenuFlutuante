import { API_URL } from '../apiConfig';

const TEMPO_LIMITE_MS = 4000;

// Pede o cálculo do IMC para a API do projeto: GET /imc?peso=..&altura=..&sexo=..&idade=..
// Devolve o JSON da API ou lança um erro se ela estiver fora do ar ou demorar demais.
export async function calcularImcPelaApi({ peso, altura, sexo, idade }) {
  const parametros = { peso, altura };
  if (sexo && idade) {
    parametros.sexo = sexo;
    parametros.idade = idade;
  }
  const consulta = Object.entries(parametros)
    .map(([chave, valor]) => `${chave}=${encodeURIComponent(valor)}`)
    .join('&');

  const controle = new AbortController();
  const timer = setTimeout(() => controle.abort(), TEMPO_LIMITE_MS);
  try {
    const resposta = await fetch(`${API_URL}/imc?${consulta}`, { signal: controle.signal });
    const dados = await resposta.json();
    if (!resposta.ok) {
      throw new Error(dados.erro ?? `A API respondeu com o código ${resposta.status}`);
    }
    return dados;
  } finally {
    clearTimeout(timer);
  }
}
