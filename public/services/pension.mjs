// A small source-backed screening snapshot, not an official entitlement engine.
export const SCHEME = Object.freeze({id:'IGNOAPS',name:'Indira Gandhi National Old Age Pension Scheme',minAge:60,requiresBpl:true,reviewed:'2026-11-27',source:'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2226202&lang=1&reg=3'});
export const TELANGANA = Object.freeze({name:'Aasara Pension',source:'https://rajannasircilla.telangana.gov.in/scheme/aasara-pension/',conflictingSource:'https://khammam.telangana.gov.in/drda-serp/',apply:'https://www.mgov.telangana.gov.in/faqnew.html'});
export const FIELDS = Object.freeze(['age','state','district','bpl','pension']);
export const DISTRICTS = Object.freeze(['Warangal','Hanamkonda','Hyderabad','Karimnagar','Khammam','Nizamabad','Nalgonda','Other']);
export function evaluate(record){
 if(!record||!FIELDS.every(k=>Object.hasOwn(record,k))) return 'incomplete';
 if(!Number.isInteger(record.age)||record.age<1||record.age>120||![true,false,'unknown'].includes(record.bpl)||typeof record.pension!=='boolean')return 'incomplete';
 if(record.age<SCHEME.minAge||record.bpl===false)return 'ineligible';
 if(record.bpl==='unknown'||record.pension)return 'verify';
 return 'eligible';
}
export function officialSources(record){
 const links=[{label:'IGNOAPS — Government of India (PIB)',url:SCHEME.source}];
 if(record?.state==='Telangana')links.push({label:'Aasara — district government information',url:TELANGANA.source},{label:'MeeSeva — Aasara application guidance',url:TELANGANA.apply},{label:'Older Aasara guidance — differing age criterion',url:TELANGANA.conflictingSource});
 return links;
}
export function preparationNotes(record){
 const result=evaluate(record);
 const reason=result==='eligible'?'Self-reported age and BPL status match two basic national criteria; no pension approval is implied.':result==='ineligible'?'The self-reported age or BPL status does not match a basic IGNOAPS criterion. Other schemes may still apply.':result==='verify'?'BPL status is unknown or an existing pension requires official review.':'More information is required.';
 return [reason,'Ask the official office which documents are required: age, identity, residence, BPL status and, if relevant, current pension proof. Do not upload documents here.',record?.state==='Telangana'?'Ask MeeSeva or the local pension office to verify Aasara rules and application availability. State sources differ on age; this tool makes no Aasara eligibility decision.':'Ask your local pension office about state-specific rules and application availability. State and district coverage is limited.','Source snapshot reviewed '+SCHEME.reviewed+'. Rules and application availability can change.'];
}
