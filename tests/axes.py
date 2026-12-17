import os
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'))
 page=b.new_page()
 errors=[]
 for kind in ['svg','html','foreign']:
  names=['توسعه Web','طراحی UI/UX','تحلیل Data','هوش مصنوعی AI']
  bars=labels=outside=''
  for i,name in enumerate(names):
   x=120+i*216
   bars+=f'<rect x="{x-75}" y="{60+i*20}" width="150" height="{240-i*20}" fill="blue"/>'
   if kind=='svg': labels+=f'<text class="label" style="font-family:Arial" text-anchor="end" x="{x+104}" y="330">{name}</text>'
   if kind=='foreign': labels+=f'<foreignObject x="{x-104}" y="310" width="208" height="35"><div class="label" style="text-align:right;font-family:Arial">{name}</div></foreignObject>'
   if kind=='html': outside+=f'<div class="label" style="position:absolute;left:{x-104}px;width:208px;top:310px;text-align:right;font-family:Arial">{name}</div>'
  page=b.new_page()
  page.set_content(f'<meta charset=utf-8><main><div style="position:relative;width:900px"><svg width="900" height="350">{bars}{labels}</svg>{outside}</div></main>')
  page.add_style_tag(path='extension/style.css')
  for n in ['content','font','charts']:page.evaluate(Path('extension/'+n+'.js').read_text())
  page.wait_for_timeout(450)
  result=page.evaluate("""()=>Array.from(document.querySelectorAll('.label'),(el,i)=>{const range=document.createRange();range.selectNodeContents(el);const r=range.getBoundingClientRect(),b=document.querySelectorAll('rect')[i].getBoundingClientRect();return [getComputedStyle(el).fontFamily.split(',')[0],Math.round(r.x+r.width/2-b.x-b.width/2)]})""")
  assert len(result)==4 and all(font=='VazirmatnExt' and abs(dx)<=1 for font,dx in result),result
  print(kind,result)
  page.close()
 b.close()
