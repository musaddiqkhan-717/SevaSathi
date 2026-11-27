// Decimal zero code points for scripts used by scheduled Indian languages,
// including Arabic, extended Arabic, and Ol Chiki digits.
const zeros = [0x0660,0x06f0,0x0966,0x09e6,0x0a66,0x0ae6,0x0b66,0x0be6,0x0c66,0x0ce6,0x0d66,0x1c50,0xabf0];
export function asciiDigits(value){
 return Array.from(String(value),char=>{
  const n=char.codePointAt(0), zero=zeros.find(z=>n>=z&&n<z+10);
  return zero===undefined?char:String(n-zero);
 }).join('');
}
export function hasInvalidGrouping(value){
 const raw=asciiDigits(value);
 for(const m of raw.matchAll(/\d+(?:,\d+)+/g)){
  const groups=m[0].split(',');
  if(groups.at(-1).length!==3||groups[0].length>3||groups.slice(1,-1).some(g=>g.length!==2&&g.length!==3))return true;
 }
 return false;
}
export function normalize(value){
 return asciiDigits(value).normalize('NFC').toLowerCase().replace(/[,₹]/g,'').trim();
}
