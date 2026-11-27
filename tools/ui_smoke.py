from playwright.sync_api import sync_playwright
from pathlib import Path
import re,base64
import os
root=Path(__file__).resolve().parents[1]/'public'
output=Path(os.environ.get('SEVASATHI_SCREENSHOTS','ui-previews'));output.mkdir(parents=True,exist_ok=True)
cache={}
def module(f):
 f=f.resolve()
 if f not in cache:
  s=f.read_text();s=re.sub(r"(from\s*['\"])(\.[^'\"]+)(['\"])",lambda m:m[1]+module(f.parent/m[2])+m[3],s)
  cache[f]='data:text/javascript;base64,'+base64.b64encode(s.encode()).decode()
 return cache[f]
html=(root/'index.html').read_text().replace('<link rel="stylesheet" href="style.css">','<style>'+(root/'style.css').read_text()+'</style>').replace('<script type="module" src="app.mjs"></script>','')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);page=b.new_page(viewport={'width':1280,'height':1100},accept_downloads=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(html)
 page.evaluate('''()=>{const store=new Map();Object.defineProperty(window,'localStorage',{value:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}});class R{start(){window.testRecognition=this;this.onstart?.()}stop(){this.onend?.()}abort(){this.onend?.()}}window.SpeechRecognition=R;window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}};Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>['en-IN','te-IN','hi-IN'].map(lang=>({lang})),speak:u=>{window.lastUtterance=u.text;u.onstart?.();u.onend?.()},cancel(){}}});}''')
 page.add_script_tag(type='module',content=f'import "{module(root/"app.mjs")}";')
 page.wait_for_selector('[data-lang="en"]',timeout=5000)
 assert page.locator('[data-lang]').count()==19
 assert page.locator('[data-planned]').count()==4
 assert page.locator('#prompt').inner_text().startswith('Namaste')
 page.screenshot(path=str(output/'SevaSathi_Step7_Desktop.png'),full_page=True)
 page.locator('#catalogLabel').click();assert page.locator('[data-planned="ks"]').is_visible();assert page.locator('[data-planned="ks"] bdi').get_attribute('dir')=='rtl';page.locator('#catalogLabel').click()
 page.locator('#largeText').click();assert page.locator('html').evaluate("e=>e.classList.contains('large-text')");page.locator('#largeText').click()
 page.locator('[data-lang="te"]').click();assert page.locator('html').get_attribute('lang')=='te';assert 'భాష' in page.locator('#languageTitle').inner_text();page.locator('[data-lang="hi"]').click();assert page.locator('html').get_attribute('lang')=='hi';page.locator('[data-lang="ur"]').click();assert page.locator('html').get_attribute('dir')=='rtl';page.locator('[data-lang="en"]').click()
 def speak(text,confidence=.95,alternative=None):
  page.locator('#mic').click();assert page.locator('#status').inner_text()=='Listening'
  page.evaluate("""([text,confidence,alternative])=>{const values=[{transcript:text,confidence}];if(alternative)values.push({transcript:alternative,confidence:.8});window.testRecognition.onresult({resultIndex:0,results:[Object.assign(values,{isFinal:true})]})}""",[text,confidence,alternative])
 speak('I want a pension');assert 'old are you' in page.locator('#prompt').inner_text();assert page.locator('#heardWrap').is_visible()
 speak('1234 5678 9012');assert not page.locator('#heardWrap').is_visible();assert 'not saved' in page.locator('#voiceNotice').inner_text()
 speak('65',.2);assert 'old are you' in page.locator('#prompt').inner_text()
 speak('65',.95,'55');assert 'old are you' in page.locator('#prompt').inner_text()
 speak('55');assert '55' in page.locator('#prompt').inner_text();assert page.locator('[data-confirmed=true]').count()==0
 speak('yes',.95,'no');assert page.locator('[data-confirmed=true]').count()==0
 speak('no');speak('65');speak('yes');assert page.locator('[data-confirmed=true]').count()==1
 for value in ['Telangana','yes','Warangal','yes','yes','yes','no','yes']:speak(value)
 speak('yes',.95,'no');assert not page.locator('#download').is_visible()
 speak('yes')
 assert page.locator('#download').is_visible();assert page.locator('#sourceLinks a').count()==4;assert 'not final approval' in page.locator('#result').inner_text();assert page.locator('.track').get_attribute('aria-valuenow')=='100';assert page.locator('[data-confirmed=true]').count()==5
 with page.expect_download() as d:page.locator('#download').click()
 assert d.value.suggested_filename.startswith('SS-');summary=Path(d.value.path()).read_text();assert 'BPL status: Yes' in summary and 'https://www.pib.gov.in/' in summary and 'Not submitted to government' in summary
 page.on('dialog',lambda d:d.dismiss());page.locator('#reset').click();assert page.locator('#download').is_visible()
 page.set_viewport_size({'width':390,'height':844});assert page.evaluate('document.documentElement.scrollWidth <= innerWidth');page.screenshot(path=str(output/'SevaSathi_Step7_Mobile.png'),full_page=True)
 for w in [320,390,768,1280]:
  page.set_viewport_size({'width':w,'height':844});assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),w
 assert not errors,errors
 print('PASS: 19 active/4 planned, RTL labels, text size, localized UI, all turns mocked microphone input, private identifier blocking, low confidence and conflicting alternatives, rejected age, confirmed fields, completion, download, reset cancellation, responsive widths, no JS errors')
 b.close()
