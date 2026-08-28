"""Inline styles.css, data.js and app.js into one standalone HTML file."""
import pathlib, re

root = pathlib.Path(__file__).parent
html = (root / 'index.html').read_text()
css = (root / 'styles.css').read_text()
js = (root / 'data.js').read_text() + '\n' + (root / 'app.js').read_text()

# The service worker and manifest only make sense for the multi-file build.
js = re.sub(r"\nif \('serviceWorker' in navigator.*?\n}\n", "\n", js, flags=re.S)
html = re.sub(r'\s*<link rel="manifest"[^>]*>', '', html)
html = re.sub(r'\s*<link rel="stylesheet" href="styles\.css">', '', html)
html = re.sub(r'\s*<script src="(?:data|app)\.js"></script>', '', html)

html = html.replace('</head>', f'<style>\n{css}\n</style>\n</head>')
html = html.replace('</body>', f'<script>\n{js}\n</script>\n</body>')

out = root / 'dist' / 'beast30.html'
out.parent.mkdir(exist_ok=True)
out.write_text(html)
