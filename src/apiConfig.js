import { Platform } from 'react-native';

// Endereço da API do IMC (a pasta api/ do projeto, que roda com "npm start" na porta 3000).
// - Simulador de iPhone: "localhost" é o próprio computador.
// - Emulador de Android: o computador fica em 10.0.2.2.
// - Celular de verdade: troque pelo IP do computador na mesma rede Wi-Fi, ex.: 'http://192.168.0.10:3000'.
// Se a API estiver desligada, a tela Calcular IMC faz a conta no próprio celular.
export const API_URL = Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';
