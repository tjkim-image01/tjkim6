"""Aside REPL 을 한 세션으로 열어 두고, 세션 폴더에 파일을 넣은 뒤 자바스크립트를 돌린다.

Aside 1.26 부터 REPL 은 세션 폴더 밖의 파일을 못 읽는다. 그래서 올릴 파일을 세션 폴더로 복사해 준다.
쓰는 법: python3 tools/aside_session.py <계정> <js 파일> [넣을 파일...]
  js 안에서는 넣은 파일을  await fs.resolvePath("in/<파일이름>")  로 찾는다.
  js 가 세션 폴더 out/ 에 쓴 파일은 끝난 뒤 --out <폴더> 로 옮겨 준다.
"""
import os, re, shutil, subprocess, sys, threading

ASIDE = os.path.expanduser('~/.local/bin/aside')


def collect(sess, out_dir):
    src = os.path.join(sess or '', 'out')
    if sess and out_dir and os.path.isdir(src):
        os.makedirs(out_dir, exist_ok=True)
        for n in os.listdir(src):
            shutil.move(os.path.join(src, n), os.path.join(out_dir, n))


def run(account, js, files=(), out_dir=None, timeout=170):
    js_line = ' '.join(l.strip() for l in js.splitlines() if l.strip() and not l.strip().startswith('//'))
    p = subprocess.Popen([ASIDE, '--account', account, 'repl'], stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                         stderr=subprocess.STDOUT, text=True, bufsize=1)
    sess, lines = None, []
    killer = threading.Timer(timeout, p.kill); killer.start()
    try:
        for raw in p.stdout:
            line = re.sub(r'\x1b\[[0-9;]*m', '', raw.rstrip('\n'))
            if sess is None:
                m = re.search(r'sessionDir:\s*(\S+)', line)
                if m:
                    sess = m.group(1)
                    os.makedirs(os.path.join(sess, 'in'), exist_ok=True)
                    os.makedirs(os.path.join(sess, 'out'), exist_ok=True)
                    for f in files:
                        shutil.copy(f, os.path.join(sess, 'in', os.path.basename(f)))
                continue
            if line.startswith('type ') or line.startswith('[system]'):
                if line.startswith('type '):
                    p.stdin.write(js_line + '\n'); p.stdin.flush()
                continue
            line = re.sub(r'^repl\s*>\s*', '', line)
            lines.append(line)
            if re.match(r'^\[(ok|error|err)\b', line.strip()):
                collect(sess, out_dir)   # 나가면 세션 폴더가 지워지므로 그 전에 꺼낸다
                p.stdin.write('exit\n'); p.stdin.flush()
                break
        try: p.wait(timeout=10)
        except Exception: p.kill()
    finally:
        killer.cancel()
    if sess and os.path.isdir(sess):
        shutil.rmtree(os.path.join(sess, 'in'), ignore_errors=True)
    return '\n'.join(lines)


if __name__ == '__main__':
    args = sys.argv[1:]
    out = None
    if '--out' in args:
        i = args.index('--out'); out = args[i + 1]; del args[i:i + 2]
    print(run(args[0], open(args[1], encoding='utf-8').read(), args[2:], out))
