import http.server, os, functools
WEB='/home/claude/klm-cut/web'; MED='/home/claude/tests/media'
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        if path.startswith('/__t/'): return os.path.join(MED, path[5:].split('?')[0])
        return super().translate_path(path)
    def log_message(self,*a): pass
http.server.ThreadingHTTPServer(('127.0.0.1',8765), functools.partial(H, directory=WEB)).serve_forever()
