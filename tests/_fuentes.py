# Sirve Barlow Condensed local en las pruebas (Google Fonts no es alcanzable desde el entorno de pruebas).
def usar_fuentes_locales(pg, base):
    css = ''.join(f"@font-face{{font-family:'Barlow Condensed';font-style:{st};font-weight:{w};src:url({base}/tests/fonts/BarlowCondensed-{n}.ttf)}}" for n, w, st in [('Medium',500,'normal'),('SemiBold',600,'normal'),('Bold',700,'normal'),('ExtraBold',800,'normal'),('SemiBoldItalic',600,'italic'),('BoldItalic',700,'italic'),('ExtraBoldItalic',800,'italic')])
    pg.route('**/fonts.googleapis.com/**', lambda r: r.fulfill(status=200, content_type='text/css', body=css))
    pg.route('**/fonts.gstatic.com/**', lambda r: r.abort())
