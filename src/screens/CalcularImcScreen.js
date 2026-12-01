import { useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import Botao from '../components/Botao';
import SeletorSexo from '../components/SeletorSexo';
import { calcularImcPelaApi } from '../data/imcApi';
import { CORES } from '../theme/cores';
import { CLASSES_GORDURA, estimarGordura, rotuloSexo } from '../utils/gordura';
import { avaliarImc, classificarImc, formatarNumero } from '../utils/imc';

// Converte a resposta da API para o formato que a tela mostra (com as cores de cada classificação).
function resultadoDaApi(dados) {
  const faixa = classificarImc(dados.imc);
  const gordura = dados.gordura
    ? {
        ...dados.gordura,
        ...CLASSES_GORDURA.find((classe) => classe.classificacao === dados.gordura.classificacao),
      }
    : null;
  return {
    peso: dados.peso,
    altura: dados.altura,
    imc: dados.imc,
    classificacao: dados.classificacao,
    cor: faixa.cor,
    corTexto: faixa.corTexto,
    gordura,
  };
}

export default function CalcularImcScreen({ navigation }) {
  const [peso, setPeso] = useState('');
  const [altura, setAltura] = useState('');
  const [resultado, setResultado] = useState(null);
  const [erro, setErro] = useState('');
  const [sexo, setSexo] = useState(null);
  const [idade, setIdade] = useState('');
  const [calculando, setCalculando] = useState(false);
  const alturaRef = useRef(null);
  // Número do último pedido: se o usuário limpar ou calcular de novo, a resposta antiga é ignorada.
  const pedidoAtual = useRef(0);

  async function calcular() {
    if (calculando) return;
    Keyboard.dismiss();
    const avaliacao = avaliarImc(peso, altura);

    if (avaliacao.erro) {
      setErro(avaliacao.erro);
      setResultado(null);
      return;
    }

    // Sexo e idade são opcionais: servem só para estimar a gordura corporal.
    let anos = null;
    if (idade.trim() !== '') {
      anos = Number(idade);
      if (!Number.isInteger(anos) || anos < 18 || anos > 120) {
        setErro('A idade deve ser um número inteiro entre 18 e 120 (ou deixe em branco).');
        setResultado(null);
        return;
      }
    }

    setErro('');
    setCalculando(true);
    const pedido = ++pedidoAtual.current;
    const extras = { sexo, idade: idade.trim() };
    let novoResultado;

    try {
      // Primeiro pergunta para a API do projeto.
      const dados = await calcularImcPelaApi({
        peso: avaliacao.resultado.peso,
        altura: avaliacao.resultado.altura,
        sexo,
        idade: anos,
      });
      novoResultado = { ...resultadoDaApi(dados), ...extras, origem: 'api' };
    } catch {
      // API desligada ou sem conexão: faz a mesma conta no próprio celular.
      const gordura = anos ? estimarGordura(avaliacao.resultado.imc, anos, sexo) : null;
      novoResultado = { ...avaliacao.resultado, gordura, ...extras, origem: 'celular' };
    }

    if (pedido !== pedidoAtual.current) return;
    setResultado(novoResultado);
    setCalculando(false);
  }

  function limpar() {
    pedidoAtual.current += 1;
    setCalculando(false);
    setPeso('');
    setAltura('');
    setSexo(null);
    setIdade('');
    setResultado(null);
    setErro('');
  }

  return (
    <KeyboardAvoidingView
      style={styles.tela}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
    >
      <ScrollView contentContainerStyle={styles.conteudo} keyboardShouldPersistTaps="handled">
        <Text style={styles.descricao}>
          O IMC (Índice de Massa Corporal) é calculado dividindo o peso pela altura ao quadrado.
        </Text>

        <View style={styles.card}>
          <Text style={styles.rotulo}>Peso (kg)</Text>
          <TextInput
            style={styles.campo}
            value={peso}
            onChangeText={setPeso}
            placeholder="Ex.: 70,5"
            placeholderTextColor={CORES.textoSecundario}
            keyboardType="decimal-pad"
            returnKeyType="next"
            onSubmitEditing={() => alturaRef.current?.focus()}
            accessibilityLabel="Peso em quilogramas"
          />

          <Text style={styles.rotulo}>Altura (m)</Text>
          <TextInput
            ref={alturaRef}
            style={styles.campo}
            value={altura}
            onChangeText={setAltura}
            placeholder="Ex.: 1,75"
            placeholderTextColor={CORES.textoSecundario}
            keyboardType="decimal-pad"
            returnKeyType="done"
            onSubmitEditing={calcular}
            accessibilityLabel="Altura em metros"
          />

          <Text style={styles.rotulo}>Sexo e idade — opcional</Text>
          <SeletorSexo valor={sexo} onChange={setSexo} style={styles.sexo} />
          <TextInput
            style={styles.campo}
            value={idade}
            onChangeText={setIdade}
            placeholder="Idade em anos (ex.: 30)"
            placeholderTextColor={CORES.textoSecundario}
            keyboardType="number-pad"
            maxLength={3}
            accessibilityLabel="Idade em anos"
          />
          <Text style={styles.ajuda}>
            O IMC é igual para homens e mulheres. Sexo e idade servem para estimar a gordura corporal.
          </Text>

          {erro ? <Text style={styles.erro}>{erro}</Text> : null}

          <Botao
            titulo={calculando ? 'Calculando...' : 'Calcular'}
            icone="calculator-outline"
            onPress={calcular}
            style={styles.botao}
          />
          <Botao titulo="Limpar" variante="secundario" onPress={limpar} style={styles.botao} />
        </View>

        {resultado ? (
          <View style={[styles.resultado, { borderColor: resultado.cor }]}>
            <Text style={styles.resultadoRotulo}>Seu IMC é</Text>
            <Text style={[styles.resultadoValor, { color: resultado.corTexto }]}>
              {formatarNumero(resultado.imc, 1)}
            </Text>
            <Text style={[styles.resultadoClassificacao, { color: resultado.corTexto }]}>
              {resultado.classificacao}
            </Text>
            <Text style={styles.resultadoDetalhe}>
              Peso {formatarNumero(resultado.peso, 1)} kg · Altura {formatarNumero(resultado.altura, 2)} m
            </Text>
            <View style={styles.origem}>
              <Ionicons
                name={resultado.origem === 'api' ? 'cloud-done-outline' : 'phone-portrait-outline'}
                size={16}
                color={CORES.textoSecundario}
              />
              <Text style={styles.origemTexto}>
                {resultado.origem === 'api'
                  ? 'Calculado pela API do App IMC'
                  : 'API fora do ar: calculado no próprio celular'}
              </Text>
            </View>

            {resultado.gordura ? (
              <View style={styles.gordura}>
                <Text style={styles.gorduraTexto}>
                  Gordura estimada {formatarNumero(resultado.gordura.percentual, 1)}% ·{' '}
                  <Text style={{ color: resultado.gordura.corTexto }}>{resultado.gordura.classificacao}</Text>
                </Text>
                <Text style={styles.resultadoDetalhe}>
                  Faixa saudável ({rotuloSexo(resultado.sexo).toLowerCase()}, {resultado.idade} anos):{' '}
                  {resultado.gordura.faixaSaudavel}
                </Text>
              </View>
            ) : (
              <Text style={styles.dica}>Informe sexo e idade para ver também a gordura corporal estimada.</Text>
            )}

            <View style={styles.acoes}>
              <Botao
                titulo="Ver tabela de IMC"
                variante="secundario"
                onPress={() => navigation.navigate('TabelaImc')}
              />
              <Botao
                titulo="Ver alunos"
                variante="secundario"
                onPress={() => navigation.navigate('Alunos')}
              />
            </View>
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  tela: {
    flex: 1,
    backgroundColor: CORES.fundo,
  },
  conteudo: {
    padding: 20,
    paddingBottom: 40,
  },
  descricao: {
    fontSize: 15,
    color: CORES.textoSecundario,
    marginBottom: 16,
    lineHeight: 21,
  },
  card: {
    backgroundColor: CORES.superficie,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: CORES.borda,
  },
  rotulo: {
    fontSize: 15,
    fontWeight: '600',
    color: CORES.texto,
    marginBottom: 6,
  },
  campo: {
    borderWidth: 1,
    borderColor: CORES.borda,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 18,
    color: CORES.texto,
    backgroundColor: CORES.fundo,
    marginBottom: 16,
  },
  erro: {
    color: CORES.erro,
    fontSize: 14,
    marginBottom: 12,
  },
  botao: {
    marginTop: 8,
  },
  resultado: {
    marginTop: 20,
    backgroundColor: CORES.superficie,
    borderRadius: 16,
    borderWidth: 2,
    padding: 20,
    alignItems: 'center',
  },
  resultadoRotulo: {
    fontSize: 16,
    color: CORES.textoSecundario,
  },
  resultadoValor: {
    fontSize: 48,
    fontWeight: 'bold',
    marginVertical: 4,
  },
  resultadoClassificacao: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  resultadoDetalhe: {
    fontSize: 14,
    color: CORES.textoSecundario,
    marginTop: 8,
  },
  origem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  origemTexto: {
    fontSize: 13,
    color: CORES.textoSecundario,
  },
  sexo: {
    marginBottom: 12,
  },
  ajuda: {
    fontSize: 13,
    color: CORES.textoSecundario,
    marginTop: -8,
    marginBottom: 8,
  },
  gordura: {
    alignSelf: 'stretch',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: CORES.borda,
  },
  gorduraTexto: {
    fontSize: 16,
    fontWeight: 'bold',
    color: CORES.texto,
  },
  dica: {
    fontSize: 13,
    color: CORES.textoSecundario,
    textAlign: 'center',
    marginTop: 10,
  },
  acoes: {
    alignSelf: 'stretch',
    marginTop: 16,
    gap: 10,
  },
});
