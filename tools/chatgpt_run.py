"""bongsik 의 Aside ChatGPT 이미지 커넥터를 tjkim6 폴더에서 쓰기 위한 얇은 실행기.
   bongsik 폴더에는 아무것도 쓰지 않는다 (세션 기록은 <세션폴더>/session.json).
   사용: python3 tools/chatgpt_run.py <세션폴더> <프롬프트.txt> <저장.png> [계정=u10] [참조그림...]
   Aside 1.26 은 CDP 직접 호출을 막고 세션 폴더 밖 파일을 못 읽는다. 그래서
     - 글자 입력은 page.keyboard.insertText 로 바꾸고
     - 참조 그림이 있으면 보내기 단계만 tools/aside_session.py 로 직접 한다 (세션 폴더에 넣어 setInputFiles).
"""
import json, re, sys
from pathlib import Path
sys.path.insert(0, '/Users/jatu/app/bongsik')
sys.path.insert(0, str(Path(__file__).resolve().parent))
from lib.com.jatu.aside.connector import chatgpt as M
from lib.com.jatu.aside.connector.chatgpt import AsideChatGPTConnector, ChatGPTError
import aside_session

SEND_JS = '''
const lt = await listBrowserTabs();
const tb = lt.find(t => (t.url || "").includes("chatgpt.com"));
const pg = tb ? await attachBrowserTab(tb.targetId) : await openTab("https://chatgpt.com/");
await pg.goto("https://chatgpt.com/");
await sleep(3500);
if (!(await pg.locator("__COMPOSER__").count())) throw new Error("입력창이 없습니다 (로그인 확인 필요)");
const names = await fs.readdir("in");
const accepts = await pg.evaluate(() => [...document.querySelectorAll("input[type=file]")].map(f => f.accept));
let idx = accepts.findIndex(a => a === "image/*"); if (idx < 0) idx = 0;
const paths = []; for (const nm of names) paths.push(await fs.resolvePath("in/" + nm));
await pg.locator("input[type=file]").nth(idx).setInputFiles(paths);
for (let i = 0; i < 60; i++) { const n = await pg.evaluate(() => [...document.querySelectorAll("form button")].filter(x => /제거$|^Remove/.test(x.getAttribute("aria-label") || "")).length); if (n >= names.length) break; await sleep(1000); }
await sleep(6000);
console.log("ATTACHED:" + (await pg.evaluate(() => [...document.querySelectorAll("form button")].filter(x => /제거$|^Remove/.test(x.getAttribute("aria-label") || "")).length)));
await pg.locator("__COMPOSER__").first().click();
await pg.keyboard.insertText(__PROMPT__);
await sleep(800);
const start = await pg.evaluate(() => location.href);
let sent = false;
for (let t = 0; t < 6 && !sent; t++) { await pg.evaluate(() => { const b = document.querySelector('__SEND__'); if (b && !b.disabled) b.click(); }); for (let i = 0; i < 10; i++) { await sleep(1000); const left = await pg.evaluate(() => (document.querySelector("__COMPOSER__")?.innerText || "").trim().length); if ((await pg.evaluate(() => location.href)) !== start || !left) { sent = true; break; } } }
if (!sent) throw new Error("전송되지 않았습니다");
for (let i = 0; i < 60; i++) { const h = await pg.evaluate(() => location.href); if (h.includes("/c/") && !h.includes("local-chatgpt")) break; await sleep(1000); }
console.log("SENT:" + (await pg.evaluate(() => location.href)));
'''


class Runner(AsideChatGPTConnector):
    def _repl(self, body, timeout=150):
        body = re.sub(r"page\._sendToTarget\('Input\.insertText', \{ text: (.*) \}\);", r"page.keyboard.insertText(\1);", body)
        return super()._repl(body, timeout)

    def _send(self, prompt, refs):
        if not refs:
            return super()._send(prompt, refs)
        js = (SEND_JS.replace('__COMPOSER__', M.SEL_COMPOSER).replace('__SEND__', M.SEL_SEND.replace("'", "\\'"))
              .replace('__PROMPT__', json.dumps(prompt.replace('\n', ' '))))
        out = aside_session.run(self.account, js, [str(Path(r).resolve()) for r in refs], timeout=115)
        url = self._marker(out, 'SENT:')
        if not url:
            raise ChatGPTError('전송 실패: ' + out.strip()[-500:])
        print('[chatgpt] 첨부 ' + (self._marker(out, 'ATTACHED:') or '?') + '장 · 전송 완료: ' + url, flush=True)
        self.conversation_id = None
        self._remember(url)


if __name__ == '__main__':
    work, prompt_file, out, *rest = sys.argv[1:]
    account = rest[0] if rest else 'u10'
    refs = rest[1:]
    c = Runner(project='tjkim6-tmp', thread='hero', account=account)
    c.session_file = Path(work).resolve() / 'session.json'
    c.conversation_id = c._read_session().get('projects', {}).get(c.platform_key)
    c.orientation = 'landscape'
    prompt = ' '.join(l.strip() for l in Path(prompt_file).read_text(encoding='utf-8').splitlines() if l.strip())
    print(c.generate(prompt, refs, str(Path(out).resolve())), flush=True)
