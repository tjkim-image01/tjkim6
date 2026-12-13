"""bongsik 의 Aside Flow 커넥터를 tjkim6 폴더에서 쓰기 위한 얇은 실행기.
   bongsik 폴더에는 아무것도 쓰지 않는다 (작업 폴더 · 프롬프트 파일을 직접 지정).
   사용: python3 tools/flow_run.py <작업폴더> <프롬프트.md> <계정> <Flow 프로젝트 ID> <클립ID...>
"""
import sys
from pathlib import Path
sys.path.insert(0, '/Users/jatu/app/bongsik')
from lib.com.jatu.aside.connector.flow import AsideFlowConnector


class Runner(AsideFlowConnector):
    def __init__(self, work_dir, prompt_file, account, project_id):
        self.project_dir = Path(work_dir).resolve()
        self.project_name = self.project_dir.name
        self.session_file = self.project_dir / 'session.json'
        self.account = account
        self.prompts_file = Path(prompt_file).resolve()
        self.res_dir = self.project_dir / 'res'
        self.result_dir = self.project_dir / 'result'
        self.frames_dir = self.result_dir / '.frames'
        self.frames_dir.mkdir(parents=True, exist_ok=True)
        self.project_id = project_id
        self.target_url = f'https://flow.google.com/project/{project_id}'
        self.gen_resolution = '360p'   # 360p 는 1초에 1 크레딧, 720p 는 3 크레딧 (2026-12-13 확인)

    # Flow 화면이 바뀐 부분을 실행 직전에 맞춘다 (bongsik 원본은 고치지 않는다)
    #  - 모델 이름: Omni 1.1 Flash → Omni 1.2 Flash
    #  - 길이: 4/6/8/10초 단추 → 슬라이더 ("Length N Sec")
    SLIDER_JS = """
                {
                    const sl = pane.querySelector('input[type=range]');
                    const want = parseInt(dur, 10);
                    if (sl && want) {
                        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
                        for (let v = +sl.min || 0; v <= (+sl.max || 12); v++) {
                            setter.call(sl, String(v));
                            sl.dispatchEvent(new Event('input', { bubbles: true }));
                            sl.dispatchEvent(new Event('change', { bubbles: true }));
                            await new Promise(r => setTimeout(r, 200));
                            const m = pane.innerText.replace(/\\s+/g, ' ').match(/Length\\s*(\\d+)\\s*Sec|길이\\s*(\\d+)\\s*초/);
                            if (m && parseInt(m[1] || m[2], 10) === want) break;
                        }
                    }
                }
    """

    # Aside 1.26 부터 page._sendToTarget (CDP 직접 호출) 이 막혔다. 그래서
    #  - 시작 사진은 미리 올려 둔다 (tools/aside_session.py). 여기서는 '업로드' 탭에서 고르기만 한다.
    #  - 글자 입력은 page.keyboard.insertText 로 바꾼다.
    #  - 사진을 누른 뒤 'Add to prompt' 단추를 한 번 더 눌러야 붙는다 (2026-12 화면).
    PATCHES = [
        ("if (!(await page.locator('.cdk-overlay-pane').count())) throw new Error('프레임 이미지 선택 창이 열리지 않았습니다.');",
         "if (!(await page.locator('.cdk-overlay-pane').count())) throw new Error('프레임 이미지 선택 창이 열리지 않았습니다.');\n"
         "                { const upTab = page.getByRole('tab', { name: /Uploads|업로드/ }); if (await upTab.count()) { await upTab.first().click(); await new Promise(r => setTimeout(r, 2500)); } }"),
        ("e.innerText.trim() === fn", "e.innerText.trim().split('\\n')[0].trim() === fn"),
        ("await page.locator('.cdk-overlay-pane .asset-item').nth(idx).click();",
         "await page.locator('.cdk-overlay-pane .asset-item').nth(idx).click();\n"
         "                await new Promise(r => setTimeout(r, 1200));\n"
         "                { const addBtn = page.locator('.cdk-overlay-pane button', { hasText: /Add to prompt|프롬프트에 추가/ }).first(); if (await addBtn.count()) { await addBtn.click(); console.log('ADD_TO_PROMPT'); } }"),
        ("await page._sendToTarget('Input.insertText', { text: promptText });", "await page.keyboard.insertText(promptText);"),
    ]

    def run_aside_repl(self, script_code, timeout=120):
        script_code = script_code.replace('Omni 1.1 Flash', 'Omni 1.2 Flash').replace('clickToggle(dur);', self.SLIDER_JS)
        for a, b in self.PATCHES:
            script_code = script_code.replace(a, b)
        return super().run_aside_repl(script_code, timeout)


if __name__ == '__main__':
    work, prompt, account, pid, *clips = sys.argv[1:]
    r = Runner(work, prompt, account, pid)
    for c in clips:
        print(f'▶ {c}', flush=True)
        r.generate_clip(c, wait_completion=False)   # 받기는 tools/flow_fetch 쪽에서 따로 한다
        print(f'✅ {c} 생성 시작됨', flush=True)
