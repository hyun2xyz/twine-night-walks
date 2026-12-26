# 이상현상 연구회 · 360° 공간 탐색

[휴대폰에서 열기](https://twine-night-walks.pages.dev/) · [산길 사우나 바로 가기](https://twine-night-walks.pages.dev/sauna) · [고속도로 휴게소 바로 가기](https://twine-night-walks.pages.dev/rest-stop)

[산길 사우나](docs/sauna.html) 11곳과 [고속도로 휴게소](docs/rest-stop.html) 8곳을 탐색하는 두 편의 Twine 게임이다.

## 내 담당 장소만 작업하기

새로 만드는 게임 화면은 PC에서도 휴대폰과 같은 **세로 9:16**으로 유지합니다. 대화와 선택지는 [이세계 스타필드 대화창 규칙](agent.md#이세계-스타필드-대화창-규칙)을 따릅니다.

[처음 받는 전체 ZIP 다운로드](https://github.com/hyun2xyz/twine-night-walks/archive/refs/heads/main.zip) · GitHub 가입 없이 받을 수 있습니다. 압축을 풀고 Codex에서 `agent.md`가 보이는 폴더를 여세요. 아래 예시에서 게임과 장소만 바꿔 말하면 됩니다.

> agent.md를 읽어 줘. 나는 휴게소 식당과 편의점 담당이야. 두 곳만 열어 줘.

이미 작업 중이라면 기존 폴더에서 아래 문장만 Codex에 보내세요.

> https://github.com/hyun2xyz/twine-night-walks 의 main에서 AGENTS.md와 agent.md 두 파일만 최신으로 받아 읽어 줘. 내가 작업한 방과 다른 파일은 그대로 두고 새 규칙으로 이어서 작업해 줘.

파일을 직접 받기 어려우면 Codex에 “https://github.com/hyun2xyz/twine-night-walks 를 이 컴퓨터에 받아서 agent.md를 읽어 줘”라고 먼저 말해도 됩니다.

이어서 “식당에서 냉장고를 열면 귀신이 보이고 그냥 지나가면 아무 일도 없게 해 줘”처럼 말하면 됩니다. 한 곳만 골라도 됩니다.

- **산길 사우나** · 목욕탕 앞, 매표소, 신발장, 탈의실, 매점, 대중탕, 세신실, 한방탕, 안마탕, 사우나, 샤워부스
- **고속도로 휴게소** · 주차장, 정문, 화장실, 식당, 편의점, 야외 통로, 잡화점, 코인 노래방

## 작업을 주고받을 때

**참여자**는 작업을 마친 폴더에서 Codex에 이렇게 말하세요.

> 내가 작업한 구역만 제출용 ZIP으로 묶어 줘. 보낼 파일을 보여 줘.

Codex가 만든 제출용 ZIP만 담당자에게 보내세요. 처음 내려받은 전체 ZIP은 본인이 보관합니다. 제출용 ZIP은 전체 게임에 합칠 자료입니다.

**취합 담당자**는 전체 게임 폴더를 열고 받은 ZIP들을 Codex에 첨부하거나 모아 둔 폴더를 알려 주세요.

> 받은 ZIP들을 합쳐서 처음부터 쭉 플레이하게 해 줘. 겹치는 작업은 덮어쓰기 전에 알려 줘.

[Codex 작업 및 ZIP 규칙](agent.md) · 각자 수정한 내용과 합친 실행본은 컴퓨터에만 저장됩니다.

## 휴대폰에서 시작하기

![모바일 게임 선택 화면 QR 코드](twine-night-walks-qr.png)

HTTPS로 배포된 선택 화면에서 게임을 고른다. 오른쪽 위 **자이로**를 누르고 기기가 동작 및 방향 접근을 요청하면 허용한다. 휴대폰을 든 채 몸을 돌리거나 위아래로 기울이면 시점이 변한다. 화면 아래 눈금 중앙을 누르면 현재 자세를 정면으로 맞춘다. 센서가 없어도 손가락으로 시점을 돌릴 수 있다.

지도에서 그림이나 이름을 눌러 이동하고 손전등으로 가운데를 비춰 볼 수 있다. 브라우저의 뒤로 가기를 쓰면 두 장소의 선택 화면으로 돌아간다.

## 빌드와 테스트

- [게임 편집과 조작](walks/README.md)
- Node.js, Tweego 및 SugarCube가 준비된 환경에서 `node walks/build.cjs --pages`로 `docs/`를 갱신한다.
- `docs/`의 선택 화면과 게임 두 편만 정적으로 제공한다. 각 HTML에 그림과 글꼴이 포함된다.
- 로컬 단독 실행본은 `node walks/build.cjs`로 만든다. Playwright와 Chrome이 있으면 `node walks/check.cjs`로 확인한다.
- 자이로 입력 모의 검사는 `node walks/motion-check.cjs`로 실행한다. 마지막에 서비스의 HTTPS 주소를 지정하면 배포본을 검사한다.

## 배포

사이트는 Cloudflare Pages의 `twine-night-walks` 프로젝트에 [직접 업로드](https://developers.cloudflare.com/pages/get-started/direct-upload/) 방식으로 배포하며 주소를 아는 사람은 로그인 없이 실행할 수 있다. 커밋을 푸시해도 사이트는 자동으로 바뀌지 않는다.

배포할 때는 빌드한 `docs/index.html`, `docs/sauna.html`, `docs/rest-stop.html`만 별도 폴더에 복사한다. 이 폴더를 `wrangler pages deploy <폴더> --project-name twine-night-walks --branch main`으로 업로드한다.
