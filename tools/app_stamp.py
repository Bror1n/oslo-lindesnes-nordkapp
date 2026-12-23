"""Stamp the service worker with a version and the list of files to keep offline:  python3 -I app_stamp.py
Run it after every change to rute/app, before committing. The version is a hash of the app's files, so the
browser only refreshes its copy when something really changed."""
import hashlib, os, re
HERE = os.path.dirname(os.path.abspath(__file__)); APP = os.path.join(os.path.dirname(HERE), 'app')
files = []
for root, dirs, names in os.walk(APP):
    dirs.sort()
    for n in sorted(names):
        rel = os.path.relpath(os.path.join(root, n), APP).replace(os.sep, '/')
        if rel == 'sw.js' or n.startswith('.'):
            continue
        files.append(rel)
h = hashlib.sha1()
for f in files:
    h.update(f.encode()); h.update(open(os.path.join(APP, f), 'rb').read())
version = h.hexdigest()[:10]
p = os.path.join(APP, 'sw.js'); s = open(p).read()
s = re.sub(r"const VERSION = '[^']*';", f"const VERSION = '{version}';", s, count=1)
listing = "['./', " + ", ".join(f"'{f}'" for f in files) + "]"
s = re.sub(r"const FILES = \[[^\]]*\];", "const FILES = " + listing + ";", s, count=1)
open(p, 'w').write(s)
print("sw.js stamped", version, len(files), "files", round(sum(os.path.getsize(os.path.join(APP, f)) for f in files) / 1e3), "KB")
