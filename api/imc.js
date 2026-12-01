// Regras de cálculo da API.
// São as mesmas do aplicativo (src/utils/imc.js e src/utils/gordura.js), para a API e o app darem sempre o mesmo resultado.

// Classificação do IMC de adultos segundo a OMS.
export const FAIXAS_IMC = [
  { limite: 18.5, classificacao: 'Abaixo do peso', faixa: 'Menor que 18,5' },
  { limite: 25, classificacao: 'Peso normal', faixa: '18,5 a 24,9' },
  { limite: 30, classificacao: 'Sobrepeso', faixa: '25,0 a 29,9' },
  { limite: 35, classificacao: 'Obesidade grau I', faixa: '30,0 a 34,9' },
  { limite: 40, classificacao: 'Obesidade grau II', faixa: '35,0 a 39,9' },
  { limite: Infinity, classificacao: 'Obesidade grau III', faixa: '40,0 ou mais' },
];

// Faixas de gordura corporal por sexo e idade (Gallagher et al., 2000).
// limites = [início da faixa saudável, início de "acima do recomendado", início de "obesidade"]
const FAIXAS_GORDURA = {
  feminino: [
    { ateIdade: 39, limites: [21, 33, 39] },
    { ateIdade: 59, limites: [23, 34, 40] },
    { ateIdade: Infinity, limites: [24, 36, 42] },
  ],
  masculino: [
    { ateIdade: 39, limites: [8, 20, 25] },
    { ateIdade: 59, limites: [11, 22, 28] },
    { ateIdade: Infinity, limites: [13, 25, 30] },
  ],
};

const CLASSES_GORDURA = ['Abaixo do recomendado', 'Saudável', 'Acima do recomendado', 'Obesidade'];

// Aceita "1.75" e "1,75". Devolve NaN se não for um número.
function lerNumero(valor) {
  if (Array.isArray(valor)) return NaN; // ?peso=1&peso=2
  const texto = String(valor ?? '').trim().replace(',', '.');
  return /^(\d+\.?\d*|\.\d+)$/.test(texto) ? Number(texto) : NaN;
}

function arredondar1(valor) {
  return Math.round(Number((valor * 10).toPrecision(12))) / 10;
}

function classificarImc(imc) {
  const { classificacao, faixa } = FAIXAS_IMC.find((item) => imc < item.limite);
  return { classificacao, faixa };
}

// Fórmula de Deurenberg (1991): % de gordura = 1,2 × IMC + 0,23 × idade − 10,8 × sexo − 5,4 (sexo = 1 homem, 0 mulher)
function estimarGordura(imc, idade, sexo) {
  const valorSexo = sexo === 'masculino' ? 1 : 0;
  const percentual = Math.max(0, Math.round((1.2 * imc + 0.23 * idade - 10.8 * valorSexo - 5.4) * 10) / 10);
  const [inicioSaudavel, inicioAcima, inicioObesidade] = FAIXAS_GORDURA[sexo].find(
    (faixa) => idade <= faixa.ateIdade
  ).limites;

  let indice = 0;
  if (percentual >= inicioObesidade) indice = 3;
  else if (percentual >= inicioAcima) indice = 2;
  else if (percentual >= inicioSaudavel) indice = 1;

  return {
    sexo,
    idade,
    percentual,
    classificacao: CLASSES_GORDURA[indice],
    faixaSaudavel: `${inicioSaudavel}% a ${inicioAcima - 1}%`,
  };
}

// Recebe { peso, altura, sexo?, idade? } (como texto ou número) e devolve o resultado ou { erro }.
export function calcular({ peso: textoPeso, altura: textoAltura, sexo, idade: textoIdade }) {
  const peso = lerNumero(textoPeso);
  let altura = lerNumero(textoAltura);

  if (Number.isNaN(peso) || Number.isNaN(altura)) {
    return { erro: 'Envie peso e altura com números válidos. Exemplo: /imc?peso=80&altura=1.75' };
  }
  if (altura > 3) altura /= 100; // altura em centímetros
  if (peso < 2 || peso > 500) {
    return { erro: 'Informe um peso entre 2 e 500 kg.' };
  }
  if (altura < 0.4 || altura > 2.6) {
    return { erro: 'Informe uma altura entre 0,40 e 2,60 m (ou 40 a 260 cm).' };
  }

  // Sexo e idade são opcionais: servem só para estimar a gordura corporal.
  if (sexo !== undefined && !FAIXAS_GORDURA[sexo]) {
    return { erro: 'O sexo deve ser "feminino" ou "masculino".' };
  }
  let idade;
  if (textoIdade !== undefined) {
    idade = Number(textoIdade);
    if (!Number.isInteger(idade) || idade < 18 || idade > 120) {
      return { erro: 'A idade deve ser um número inteiro entre 18 e 120.' };
    }
  }

  const imc = arredondar1(peso / (altura * altura));

  return {
    peso,
    altura,
    imc,
    ...classificarImc(imc),
    gordura: sexo && idade ? estimarGordura(imc, idade, sexo) : null,
  };
}
