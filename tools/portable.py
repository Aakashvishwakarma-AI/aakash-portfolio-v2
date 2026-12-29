# Builds the portable copy: one page with its scripts, styles and effect pictures inside, and the films beside it. Opens by double click.
import base64,glob,os,re,sys,zipfile
S=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); P=os.path.abspath(sys.argv[1]); OUT=os.path.abspath(sys.argv[2]); os.chdir(S); rd=lambda f:open(f,encoding='utf8').read(); b64=lambda f:base64.b64encode(open(f,'rb').read()).decode()
films=re.findall(r'"f":"([^"]+)"',rd('films.js'))
need=['logos.webp']+sorted(glob.glob('loader-*.webp')+[f.replace('\\','/') for d in ('stream','work','about') for f in glob.glob(d+'/*.webp') if not re.search(r'about[\\/](t\d+|dock|reel)\.webp',f)])
pack='window.PACK={'+',\n'.join(f'"{f}":"{b64(f)}"' for f in need)+'};\n'
shim='''// Opened straight from a folder, a browser does not let a page read its own files. The effect pictures are therefore kept in files/pictures.js.
{ const real = window.fetch; window.fetch = (u, o) => { const d = window.PACK?.[u]; if (!d) return real(u, o); const s = atob(d), b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i); return Promise.resolve(new Response(b, { headers: { 'Content-Type': 'image/webp', 'Content-Length': String(b.length) } })); }; }
'''
h=rd('index.html'); h,n=re.subn(r'<link rel="(?:preload|preconnect)"[^>]*>\s*|<link rel="stylesheet" href="https[^>]*>\s*','',h); assert n==4,n
h=h.replace('<style>','<style>\n@font-face{font-family:Inter;font-weight:300 700;font-style:normal;font-display:swap;src:url(data:font/woff2;base64,'+b64(P+'/inter.woff2')+') format("woff2")}',1)
h=re.sub(r'<link rel="stylesheet" href="([\w-]+\.css)">',lambda m:'<style>\n'+rd(m[1])+'</style>',h)
h=h.replace('src="flag.svg"','src="data:image/svg+xml;base64,'+b64('flag.svg')+'"')
first=h.index('<script>',h.index('</main>')); h=h[:first]+'<script src="files/pictures.js"></script>\n<script>\n'+shim+'</script>\n'+h[first:]
h=re.sub(r'<script src="([\w-]+\.js)"></script>',lambda m:'<script>\n'+rd(m[1]).replace("sheet.src = 'logos.webp'","sheet.src = 'data:image/webp;base64,' + PACK['logos.webp']").replace('</script','<\\/script')+'</script>',h); assert 'src="header.js"' not in h
side=set(films)|{'about/reel.mp4','about/dock.webp','about/reel.webp','me.webp','logos.webp'}|{f.replace('\\','/') for f in glob.glob('about/c*.webp')+glob.glob('work/*.webp')+glob.glob('work/*.mp4')}
note='''AAKASH VISHWAKARMA - PORTFOLIO

1. Unzip this file first (right click, Extract All).
2. Open "Open Portfolio.html" in Chrome or Edge.

Keep the page and its folders together. No internet is needed.
'''
R='Aakash Portfolio/'
with zipfile.ZipFile(OUT,'w',zipfile.ZIP_STORED,allowZip64=True) as z:
    z.writestr(R+'Open Portfolio.html',h.encode(),zipfile.ZIP_DEFLATED); z.writestr(R+'READ ME.txt',note.replace('\n','\r\n'),zipfile.ZIP_DEFLATED); z.writestr(R+'files/pictures.js',pack,zipfile.ZIP_DEFLATED)
    for f in sorted(side): z.write(f,R+f)
print(len(side)+3,'files',round(os.path.getsize(OUT)/1e6),'MB; page',len(h)//1000,'KB; pictures',len(pack)//1000000,'MB')
