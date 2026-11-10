/**
 * Resolver do Jest para o Reanimated 4 + Worklets, à prova de pnpm.
 *
 * Faz o mesmo que os resolvers oficiais (react-native-reanimated/jest/resolver e
 * react-native-worklets/jest/resolver), com uma correção: eles decidem se um arquivo
 * "é do Worklets" (ou do Reanimated) procurando o nome do pacote em qualquer parte do
 * caminho. No Linux, o pnpm põe as dependências no nome da pasta de cada pacote
 * (`.pnpm/react-native-reanimated@4.7.1_react-native-worklets@0.13.0_…`), então todo
 * arquivo do Reanimated parecia ser do Worklets, carregava a versão web e quebrava
 * (`window.matchMedia is not a function`). No Windows o pnpm encurta esses nomes e o
 * problema não aparecia. Aqui a checagem olha só a pasta do próprio pacote.
 */

// Módulos do Reanimated que usam a versão web (JS puro) no Jest: a mesma lista do
// resolver oficial do react-native-reanimated 4.7. Confira ao atualizar o Reanimated.
const WEB_ONLY_IN_JEST = [
  'initializers',
  'mutables',
  'mappers',
  'ConfigHelper',
  'UpdateLayoutAnimations',
  'useAnimatedRef',
  'useAnimatedStyle',
  'WorkletEventHandler',
  'JSPropsUpdater',
  'updateProps',
  'util',
  'css/component/AnimatedComponent',
];

const insidePackage = (name) => new RegExp(`[\\\\/]node_modules[\\\\/]${name}([\\\\/]|$)`);
const IN_REANIMATED = insidePackage('react-native-reanimated');
const IN_WORKLETS = insidePackage('react-native-worklets');

function isWebOnly(request) {
  const basename = request.split('/').pop();
  return WEB_ONLY_IN_JEST.some((entry) => (entry.includes('/') ? request.endsWith(entry) : basename === entry));
}

/** @type {import('jest-resolve').SyncResolver} */
module.exports = (request, options) => {
  const reanimatedWebOnly = request.startsWith('.') && IN_REANIMATED.test(options.basedir) && isWebOnly(request);
  const worklets =
    IN_WORKLETS.test(options.basedir) ||
    request === 'react-native-worklets' ||
    request.startsWith('react-native-worklets/');

  if (reanimatedWebOnly || worklets) {
    return options.defaultResolver(request, {
      ...options,
      extensions: options.extensions?.filter((ext) => !ext.includes('native')),
    });
  }
  return options.defaultResolver(request, options);
};
