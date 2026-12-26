# 이상현상 연구회 · 360° 공간 탐색

[휴대폰에서 열기](https://twine-night-walks.pages.dev/) · [산길 사우나 바로 가기](https://twine-night-walks.pages.dev/sauna) · [고속도로 휴게소 바로 가기](https://twine-night-walks.pages.dev/rest-stop)

[산길 사우나](docs/sauna.html) 11곳과 [고속도로 휴게소](docs/rest-stop.html) 8곳을 탐색하는 두 편의 Twine 게임이다.

![모바일 게임 선택 화면 QR 코드](twine-night-walks-qr.png)

## 휴대폰에서 시작하기

HTTPS로 배포된 선택 화면에서 게임을 고른다. 오른쪽 위 **자이로**를 누르고 기기가 동작 및 방향 접근을 요청하면 허용한다. 휴대폰을 든 채 몸을 돌리거나 위아래로 기울이면 시점이 변한다. 화면 아래 눈금 중앙을 누르면 현재 자세를 정면으로 맞춘다. 센서가 없어도 손가락으로 시점을 돌릴 수 있다.

지도에서 그림이나 이름을 눌러 이동하고 손전등으로 가운데를 비춰 볼 수 있다. 브라우저의 뒤로 가기를 쓰면 두 장소의 선택 화면으로 돌아간다.

## 빌드와 테스트

- [게임 편집과 조작](walks/README.md)
- Node.js, Tweego 및 SugarCube가 준비된 환경에서 `node walks/build.cjs --pages`로 `docs/`를 갱신한다.
- `docs/`의 선택 화면과 게임 두 편만 정적으로 제공한다. 각 HTML에 그림과 글꼴이 포함된다.
- 로컬 단독 실행본은 `node walks/build.cjs`로 만든다. Playwright와 Chrome이 있으면 `node walks/check.cjs`로 확인한다.
- 자이로 입력 모의 검사는 `node walks/motion-check.cjs`로 실행한다. 마지막에 서비스의 HTTPS 주소를 지정하면 배포본을 검사한다.

## 배포

GitHub 저장소는 비공개다. 사이트는 Cloudflare Pages의 `twine-night-walks` 프로젝트에 [직접 업로드](https://developers.cloudflare.com/pages/get-started/direct-upload/) 방식으로 배포하며 주소를 아는 사람은 로그인 없이 실행할 수 있다. 커밋을 푸시해도 사이트는 자동으로 바뀌지 않는다.

배포할 때는 빌드한 `docs/index.html`, `docs/sauna.html`, `docs/rest-stop.html`만 별도 폴더에 복사한다. 이 폴더를 `wrangler pages deploy <폴더> --project-name twine-night-walks --branch main`으로 업로드한다.
