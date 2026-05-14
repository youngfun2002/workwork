# -*- coding: utf-8 -*-
"""
本地数据服务器
用法：python server.py
功能：为HTML页面提供数据持久化服务，支持文字备注和文件附件
"""

import http.server
import json
import os
import signal
import socket
import sys
import webbrowser
from pathlib import Path
from urllib.parse import urlparse, parse_qs
import base64
import uuid
from datetime import datetime

# 配置
PORT = 8765
BASE_DIR = Path(__file__).parent
DATA_DIR = BASE_DIR / "data"
UPLOAD_DIR = DATA_DIR / "uploads"

# 确保目录存在
DATA_DIR.mkdir(exist_ok=True)
UPLOAD_DIR.mkdir(exist_ok=True)


class DataHandler(http.server.SimpleHTTPRequestHandler):
    """处理数据读写请求"""

    def do_GET(self):
        """处理GET请求"""
        parsed = urlparse(self.path)
        path = parsed.path

        # 首页 - 打开dashboard
        if path == "/" or path == "/index.html":
            self._serve_file("dashboard.html")
            return

        # 获取数据
        if path.startswith("/api/data/"):
            key = path[10:]  # 去掉 "/api/data/"
            self._get_data(key)
            return

        # 获取文件
        if path.startswith("/api/files/"):
            filename = path[11:]
            self._serve_upload(filename)
            return

        # 列出所有数据文件
        if path == "/api/list":
            self._list_data()
            return

        # 静态文件
        self._serve_file(path.lstrip("/"))

    def do_POST(self):
        """处理POST请求"""
        parsed = urlparse(self.path)
        path = parsed.path

        # 保存数据
        if path.startswith("/api/data/"):
            key = path[10:]
            self._save_data(key)
            return

        # 上传文件
        if path == "/api/upload":
            self._upload_file()
            return

        self._json_response({"error": "Not found"}, 404)

    def _serve_file(self, filename):
        """提供静态文件"""
        filepath = BASE_DIR / filename
        if filepath.is_file():
            self.send_response(200)
            # 设置正确的Content-Type
            if filename.endswith('.html'):
                self.send_header('Content-Type', 'text/html; charset=utf-8')
            elif filename.endswith('.js'):
                self.send_header('Content-Type', 'application/javascript')
            elif filename.endswith('.css'):
                self.send_header('Content-Type', 'text/css')
            elif filename.endswith('.json'):
                self.send_header('Content-Type', 'application/json')
            else:
                self.send_header('Content-Type', 'application/octet-stream')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            with open(filepath, 'rb') as f:
                self.wfile.write(f.read())
        else:
            self.send_error(404, f"File not found: {filename}")

    def _serve_upload(self, filename):
        """提供上传的文件"""
        filepath = UPLOAD_DIR / filename
        if filepath.is_file():
            self.send_response(200)
            self.send_header('Content-Type', 'application/octet-stream')
            self.send_header('Content-Disposition', f'inline; filename="{filename}"')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            with open(filepath, 'rb') as f:
                self.wfile.write(f.read())
        else:
            self.send_error(404, "File not found")

    def _get_data(self, key):
        """读取JSON数据"""
        # 安全检查：只允许字母数字和连字符
        if not all(c.isalnum() or c in '-_' for c in key):
            self._json_response({"error": "Invalid key"}, 400)
            return

        filepath = DATA_DIR / f"{key}.json"
        if filepath.exists():
            with open(filepath, 'r', encoding='utf-8') as f:
                data = json.load(f)
            self._json_response(data)
        else:
            self._json_response({})

    def _save_data(self, key):
        """保存JSON数据"""
        if not all(c.isalnum() or c in '-_' for c in key):
            self._json_response({"error": "Invalid key"}, 400)
            return

        content_length = int(self.headers.get('Content-Length', 0))
        body = self.rfile.read(content_length)
        try:
            data = json.loads(body.decode('utf-8'))
        except json.JSONDecodeError:
            self._json_response({"error": "Invalid JSON"}, 400)
            return

        filepath = DATA_DIR / f"{key}.json"
        with open(filepath, 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False, indent=2)

        self._json_response({"success": True})

    def _upload_file(self):
        """处理文件上传"""
        content_length = int(self.headers.get('Content-Length', 0))
        body = self.rfile.read(content_length)

        # 简单的multipart解析（适用于单文件上传）
        content_type = self.headers.get('Content-Type', '')
        if 'multipart/form-data' not in content_type:
            # 支持base64编码的JSON上传
            try:
                data = json.loads(body.decode('utf-8'))
                if 'file' in data and 'name' in data:
                    # base64解码
                    file_content = base64.b64decode(data['file'])
                    filename = f"{uuid.uuid4().hex[:8]}_{data['name']}"
                    filepath = UPLOAD_DIR / filename
                    with open(filepath, 'wb') as f:
                        f.write(file_content)
                    self._json_response({
                        "success": True,
                        "filename": filename,
                        "url": f"/api/files/{filename}"
                    })
                    return
            except Exception as e:
                pass

            self._json_response({"error": "Invalid upload"}, 400)
            return

        # 解析multipart数据
        boundary = content_type.split('boundary=')[1].encode()
        parts = body.split(b'--' + boundary)

        for part in parts:
            if b'Content-Disposition' not in part:
                continue
            if b'filename="' not in part:
                continue

            # 提取文件名
            header_end = part.find(b'\r\n\r\n')
            header = part[:header_end].decode('utf-8', errors='ignore')
            file_data = part[header_end + 4:]
            if file_data.endswith(b'\r\n'):
                file_data = file_data[:-2]

            filename_start = header.find('filename="') + 10
            filename_end = header.find('"', filename_start)
            original_name = header[filename_start:filename_end]

            # 生成唯一文件名
            ext = Path(original_name).suffix
            filename = f"{uuid.uuid4().hex[:8]}{ext}"
            filepath = UPLOAD_DIR / filename

            with open(filepath, 'wb') as f:
                f.write(file_data)

            self._json_response({
                "success": True,
                "filename": filename,
                "original_name": original_name,
                "url": f"/api/files/{filename}"
            })
            return

        self._json_response({"error": "No file found"}, 400)

    def _list_data(self):
        """列出所有数据文件"""
        files = [f.stem for f in DATA_DIR.glob("*.json")]
        self._json_response({"files": files})

    def _json_response(self, data, status=200):
        """返回JSON响应"""
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()
        self.wfile.write(json.dumps(data, ensure_ascii=False).encode('utf-8'))

    def do_OPTIONS(self):
        """处理CORS预检请求"""
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

    def log_message(self, format, *args):
        """简化日志输出"""
        if '/api/' in str(args[0]):
            print(f"  {args[0]}")


class ReusableServer(http.server.HTTPServer):
    """启用 SO_REUSEADDR 的服务器，防止端口残留占用"""
    allow_reuse_address = True
    daemon_threads = True

    def server_bind(self):
        super().server_bind()
        # Windows 下必须加这一行才能立即复用端口
        self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)


def check_port(port):
    """检查端口是否已被占用，返回占用的 PID 列表"""
    import subprocess
    try:
        result = subprocess.run(
            ['netstat', '-ano'],
            capture_output=True, text=True, timeout=5
        )
        pids = set()
        for line in result.stdout.split('\n'):
            if f':{port}' in line and 'LISTENING' in line:
                parts = line.strip().split()
                pids.add(parts[-1])
        return list(pids)
    except Exception:
        return []


def main():
    """启动服务器"""
    # 检查端口占用
    stale = check_port(PORT)
    if stale:
        import subprocess
        print(f"  [清理] 端口 {PORT} 被残留进程占用 (PID: {', '.join(stale)})，自动清理中...")
        for pid in stale:
            subprocess.run(['taskkill', '-PID', pid, '-F'],
                         capture_output=True, timeout=5)
        print(f"  [清理] 完成")

    print("=" * 60)
    print("  求职备战数据服务器")
    print("=" * 60)
    print(f"  数据目录: {DATA_DIR}")
    print(f"  上传目录: {UPLOAD_DIR}")
    print(f"  访问地址: http://localhost:{PORT}")
    print("=" * 60)
    print("  按 Ctrl+C 停止服务器")
    print("=" * 60)

    # 自动打开浏览器
    webbrowser.open(f"http://localhost:{PORT}/dashboard.html")

    # 启动服务器
    server = ReusableServer(('localhost', PORT), DataHandler)

    # 注册优雅关闭
    def graceful_shutdown(sig, frame):
        print("\n  服务器已停止")
        server.server_close()
        sys.exit(0)

    signal.signal(signal.SIGINT, graceful_shutdown)
    signal.signal(signal.SIGTERM, graceful_shutdown)

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n  服务器已停止")
        server.server_close()


if __name__ == "__main__":
    main()
