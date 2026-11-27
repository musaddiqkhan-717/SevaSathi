import { L } from './packs.mjs';
// A locale is a requested BCP 47 tag, not evidence of provider availability.
const catalog = [
 ['as','অসমীয়া','Assamese','as-IN'],
 ['bn','বাংলা','Bengali','bn-IN'],
 ['brx','बड़ो','Bodo','brx-IN'],
 ['doi','डोगरी','Dogri','doi-IN'],
 ['gu','ગુજરાતી','Gujarati','gu-IN'],
 ['hi','हिन्दी','Hindi','hi-IN'],
 ['kn','ಕನ್ನಡ','Kannada','kn-IN'],
 ['ks','کٲشُر','Kashmiri','ks-IN'],
 ['kok','कोंकणी','Konkani','kok-IN'],
 ['mai','मैथिली','Maithili','mai-IN'],
 ['ml','മലയാളം','Malayalam','ml-IN'],
 ['mni','ꯃꯤꯇꯩ ꯂꯣꯟ','Manipuri','mni-IN'],
 ['mr','मराठी','Marathi','mr-IN'],
 ['ne','नेपाली','Nepali','ne-IN'],
 ['or','ଓଡ଼ିଆ','Odia','or-IN'],
 ['pa','ਪੰਜਾਬੀ','Punjabi','pa-IN'],
 ['sa','संस्कृतम्','Sanskrit','sa-IN'],
 ['sat','ᱥᱟᱱᱛᱟᱲᱤ','Santali','sat-IN'],
 ['sd','سنڌي','Sindhi','sd-IN'],
 ['ta','தமிழ்','Tamil','ta-IN'],
 ['te','తెలుగు','Telugu','te-IN'],
 ['ur','اردو','Urdu','ur-IN'],
 ['en','English','English','en-IN'],
];
export const languages = Object.freeze(catalog.map(([id,nativeName,name,locale])=>Object.freeze({
 id,nativeName,name,locale,direction:['ks','sd','ur'].includes(id)?'rtl':'ltr',
 packReady:Object.hasOwn(L,id),
})));
export const enabledLanguages = () => languages.filter(l=>l.packReady);
export const getLanguage = id => languages.find(l=>l.id===id) ?? null;
export function getPack(id){
 if(!Object.hasOwn(L,id)) throw new RangeError(`Language pack not implemented: ${id}`);
 return L[id];
}
