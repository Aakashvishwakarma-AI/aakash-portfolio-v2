# Local preview server. Unlike "python -m http.server" it can jump inside videos. Not needed on the real website.
import os, re, sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
class H(SimpleHTTPRequestHandler):
    left = None
    def send_head(self):
        self.left = None
        m = re.match(r'bytes=(\d+)-(\d*)$', self.headers.get('Range', '')); path = self.translate_path(self.path)
        if not m or not os.path.isfile(path): return super().send_head()
        size = os.path.getsize(path); a = int(m[1]); b = min(int(m[2] or size - 1), size - 1)
        if a > b: self.send_error(416); return None
        f = open(path, 'rb'); f.seek(a); self.left = b - a + 1
        self.send_response(206); self.send_header('Content-Type', self.guess_type(path)); self.send_header('Accept-Ranges', 'bytes')
        self.send_header('Content-Range', f'bytes {a}-{b}/{size}'); self.send_header('Content-Length', str(self.left)); self.send_header('Last-Modified', self.date_time_string(os.path.getmtime(path))); self.end_headers(); return f
    def copyfile(self, src, out):
        try:
            if self.left is None: return super().copyfile(src, out)
            while self.left > 0:
                d = src.read(min(65536, self.left))
                if not d: break
                out.write(d); self.left -= len(d)
        except (ConnectionError, BrokenPipeError): pass
class Srv(ThreadingHTTPServer): request_queue_size = 128
if __name__ == '__main__':
    os.chdir(os.path.dirname(os.path.abspath(__file__))); Srv(('127.0.0.1', int(sys.argv[1]) if len(sys.argv) > 1 else 8770), H).serve_forever()
