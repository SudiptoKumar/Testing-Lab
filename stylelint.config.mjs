export default {
  extends: ['stylelint-config-standard'],
  rules: {
    'custom-property-pattern': null,
    'selector-class-pattern': null,
    'no-descending-specificity': null,
    'declaration-no-important': null,
    'color-function-notation': null,
    'alpha-value-notation': null,
    'media-feature-range-notation': null,
    'font-family-name-quotes': null,
    'property-no-vendor-prefix': null,
    'value-no-vendor-prefix': null,
    'at-rule-no-vendor-prefix': null,
    'selector-no-vendor-prefix': null,
    'at-rule-empty-line-before': null,
    'rule-empty-line-before': null,
    'declaration-block-single-line-max-declarations': null,
    'custom-property-empty-line-before': 'never',
    'color-hex-length': 'short',
    'value-keyword-case': ['lower', { ignoreKeywords: ['BlinkMacSystemFont'] }]
  }
};
