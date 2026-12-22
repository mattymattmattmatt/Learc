"""Rewrite the art section of service-worker.js from what is in assets/. Run from the repo root."""
import glob, re
files = sorted(f for d in ('assets/fonts/*.woff2', 'assets/art/ui/*.webp', 'assets/art/icons/*.webp', 'assets/art/creatures/s/*.webp', 'assets/art/tex/*.webp') for f in glob.glob(d))
sw = open('service-worker.js').read()
block = ',\n'.join(f"  '{f}'" for f in files)
sw = re.sub(r"(cached as they are first seen\.\n).*?(\n\];)", lambda m: m[1] + block + m[2], sw, count=1, flags=re.S)
open('service-worker.js', 'w').write(sw)
print(len(files), 'files precached')
