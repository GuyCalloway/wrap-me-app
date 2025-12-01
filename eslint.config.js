export default [
  {
    files: ["**/*.js"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
      globals: {
        console: "readonly",
        document: "readonly",
        window: "readonly",
        alert: "readonly",
        fetch: "readonly",
        navigator: "readonly",
        localStorage: "readonly"
      }
    },
    rules: {
      // Possible Errors
      "no-console": "off", // Allow console for debugging
      "no-debugger": "warn",
      "no-unused-vars": ["warn", { "argsIgnorePattern": "^_" }],

      // Best Practices
      "eqeqeq": ["error", "always"],
      "no-eval": "error",
      "no-implied-eval": "error",
      "no-var": "error",
      "prefer-const": "warn",
      "prefer-arrow-callback": "warn",

      // Style
      "indent": ["error", 4],
      "quotes": ["error", "single", { "avoidEscape": true }],
      "semi": ["error", "always"],
      "comma-dangle": ["error", "never"],
      "max-len": ["warn", { "code": 120, "ignoreStrings": true, "ignoreTemplateLiterals": true }],

      // ES6
      "arrow-spacing": "error",
      "no-duplicate-imports": "error",
      "object-shorthand": "warn",

      // Code Quality
      "complexity": ["warn", 15],
      "max-depth": ["warn", 4],
      "max-lines-per-function": ["warn", { "max": 100, "skipBlankLines": true, "skipComments": true }]
    }
  },
  {
    ignores: [
      "node_modules/**",
      "firebase-debug.log",
      ".firebase/**",
      "dist/**"
    ]
  }
];
