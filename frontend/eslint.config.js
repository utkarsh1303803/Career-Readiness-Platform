import tseslint from 'typescript-eslint'
export default [
 {ignores:['dist/**','test-results/**']},
 {files:['src/**/*.ts','src/**/*.tsx'],languageOptions:{parser:tseslint.parser},plugins:{'@typescript-eslint':tseslint.plugin},rules:{
 'no-debugger':'error','no-duplicate-case':'error','no-unreachable':'error','no-constant-condition':'error','no-dupe-keys':'error','@typescript-eslint/no-unused-vars':['error',{argsIgnorePattern:'^_'}]
 }}
]
