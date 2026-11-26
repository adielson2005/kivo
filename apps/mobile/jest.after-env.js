// Configuração oficial do Reanimated 4 para Jest (docs: guides/testing).
require('react-native-reanimated').setUpTests();

/* global beforeEach */
// Sorteio desligado nos testes (lib/random): desafios e alternativas na ordem do conteúdo.
// Um teste que quer sortear liga com setRandomForTests(seeded(n)).
const random = require('./src/lib/random');
beforeEach(() => random.setRandomForTests(null));
