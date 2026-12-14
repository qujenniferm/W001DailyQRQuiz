from playwright.sync_api import sync_playwright
from pathlib import Path
import os
base='http://127.0.0.1:8127/'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('W001_CHROME'),args=['--no-sandbox'])
 errors=[]
 def new(w=390):
  page=b.new_page(viewport={'width':w,'height':850})
  page.set_default_timeout(2400)
  page.on("pageerror",lambda e:errors.append(str(e)))
  return page
 a=new();a.goto(base)
 a.wait_for_selector('article');assert a.locator('article').count()==60
 a.route('**/bank.csv',lambda route:route.abort(),times=1);a.reload();a.wait_for_selector('article');assert a.locator('article').count()==60
 a.locator('.makeqr').first.click();a.locator('.zoomQR').first.click()
 assert a.locator('dialog img').evaluate('i=>i.naturalWidth')>0
 a.locator('dialog button').click()
 a.select_option('#weekFilter','2');assert a.locator('article').count()==4
 a.goto(base+'quiz.html?id=launch-w1-sun')
 a.fill('[name=code]','NOCLASS');a.fill('[name=student]','Example One');a.click('.btn.teal');a.get_by_text('We cannot find',exact=False).wait_for()
 a.fill('[name=code]','GEO');a.check('[name=remember]');a.click('.btn.teal')
 def complete(i):
  for j in range(5):
   a.locator('.choice').nth(i).click();a.click('#check');a.click('#next')
  a.wait_for_selector('#receipt')
 complete(0);a.get_by_text('Saved for class',exact=False).wait_for()
 a.click('#again');a.wait_for_selector('form');assert a.input_value('[name=student]')=='Example One'
 a.click('.btn.teal');a.route('**/report',lambda route:route.abort(),times=1);complete(1);a.get_by_text('Send again').click();a.get_by_text('Saved for class',exact=False).wait_for()
 a.click('#again');a.click('#forget');a.fill('[name=code]','GEO');a.fill('[name=student]','Example Two');a.click('.btn.teal');complete(0);a.get_by_text('Saved for class',exact=False).wait_for()
 a.goto(base+'quiz.html?id=c1-w2-sun');a.click('#solo')
 for i in range(3):
  a.locator('.choice').first.click();a.click('#check');a.click('#next')
 a.fill('.gap-input','<img src=x onerror=alert(1)>');a.click('#check');assert a.locator('#feedback img').count()==0
 t=new(1170);t.goto(base+'results.html');t.fill('[name=code]','GEO');t.fill('[name=pin]','482917');t.click('#enter');t.wait_for_selector('.rate')
 assert t.locator('.rate').all_text_contents()==['0%','0%','0%','0%','100%']
 assert 'Example' not in t.locator('body').inner_text()
 t.click('#people');assert 'Example' not in t.locator('body').inner_text()
 t.check('#names');assert 'Example One' in t.locator('#report').inner_text() and '2 tries' in t.locator('#report').inner_text()
 t.click('#focus');t.click('#project');assert 'Example' not in t.locator('body').inner_text()
 assert t.locator('dialog .solution').count()==0;t.click('#show');assert '2 picked' in t.locator('dialog').inner_text()
 t.click('#next');assert t.locator('dialog .solution').count()==0;t.click('#close')
 t.select_option('#week','2');t.wait_for_selector('.panel');assert 'No first attempts' in t.locator('#report').inner_text()
 t.click('#exit');assert not t.locator('#dashboard').is_visible()
 t.goto(base+'results.html');t.fill('[name=code]','MATH');t.fill('[name=pin]','482917');t.click('#enter');t.wait_for_selector('.rate')
 t.select_option('#week','2');t.wait_for_selector('.rate');t.select_option('#quiz','c1-w2-tue');t.wait_for_selector('.rate')
 for i in range(20):t.locator('.panel>summary').nth(i).click()
 assert not errors,errors
 print('PASS: mobile quiz, QR display, filters, invalid class, retry after failed submission, remember/forget, solo, two students, first attempt, privacy, projector, all six formats, week switch, logout.')
 t.goto(base+'demo.html');t.wait_for_selector('.rate');assert t.locator('#summary strong').first.inner_text()=='18'
 if Path('W001-Reporting-Demo.html').exists():
  for w in [390,1152]:
   t.set_viewport_size({'width':w,'height':860});t.goto(Path('W001-Reporting-Demo.html').resolve().as_uri());t.wait_for_selector('.rate')
   t.screenshot(path=f'demo{w}.png');assert t.evaluate('document.documentElement.scrollWidth')<=w
  assert not errors,errors
