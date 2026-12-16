// Replace only tags found in the original shell, never markup inside inserted bundles.
export function inlinePortableHtml(shell,readAsset,footer=''){
 return shell.replace(/<script\b[^>]*\bsrc="([^"]+)"[^>]*><\/script>|<link\b[^>]*\bhref="([^"]+\.css)"[^>]*>|(<\/body>)/g,(_,script,css,body)=>{
  if(body)return footer+body;
  if(script)return `<script type="module">${readAsset(script).replace(/<\/script/gi,match=>'<\\/'+match.slice(2))}</script>`;
  return `<style>${readAsset(css)}</style>`;
 });
}
