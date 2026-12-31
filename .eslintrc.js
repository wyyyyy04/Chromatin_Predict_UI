module.exports = {
  root: true,
  env: {
    node: true,
    browser: true,
    es6: true,
    jest: true
  },
  extends: ['plugin:vue/essential', 'eslint:recommended'],
  parserOptions: {
    parser: 'babel-eslint'
  },
  globals: {
    Vue: 'readonly'
  },
  rules: {
    'no-console': 'off',
    'no-debugger': process.env.NODE_ENV === 'production' ? 'error' : 'off',
    'no-unused-vars': ['warn', { args: 'none', ignoreRestSiblings: true }],
    'no-empty': 'warn',
    'no-case-declarations': 'warn',
    'no-redeclare': 'warn',
    'no-prototype-builtins': 'warn',
    'no-cond-assign': 'warn',
    'no-fallthrough': 'warn',
    'no-useless-escape': 'warn',
    'no-mixed-spaces-and-tabs': 'warn',
    'no-unused-labels': 'warn',
    'vue/no-unused-vars': 'warn',
    'vue/no-unused-components': 'warn',
    'vue/require-v-for-key': 'warn',
    'vue/valid-v-for': 'warn',
    'vue/no-parsing-error': 'warn',
    'vue/no-dupe-keys': 'warn',
    'vue/no-side-effects-in-computed-properties': 'off',
    'vue/require-valid-default-prop': 'off',
    'vue/no-template-shadow': 'off'
  }
}
