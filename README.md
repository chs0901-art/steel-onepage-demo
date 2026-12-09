# HYUNDAI STEEL 원페이지 시안 · Netlify 배포 패키지

실습용 시안입니다. 페이지의 수치와 연락처는 모두 예시입니다.

## 구성 파일
| 파일 | 역할 |
|---|---|
| `index.html` | 사이트 본문(HTML + CSS + JS 한 파일) |
| `404.html` | 없는 주소로 들어왔을 때 보여줄 페이지 |
| `netlify.toml` | Netlify 설정(배포 폴더, 보안 헤더, 캐시, 404 처리) |
| `robots.txt` | 검색엔진 수집 차단(실습용이므로) |

## 방법 1. 드래그 앤 드롭 (가장 쉬움)
1. https://app.netlify.com/drop 에 접속해 로그인합니다.
2. zip을 풀어 나온 `netlify-deploy` 폴더를 통째로 화면에 끌어다 놓습니다.
3. 몇 초 뒤 `https://임의이름.netlify.app` 주소가 생성됩니다.
4. Site configuration → Change site name 에서 주소 앞부분을 바꿀 수 있습니다.

> 폴더 안의 파일들이 바로 보이도록 **폴더 자체**를 끌어다 놓아야 합니다.
> (폴더 안에 폴더가 한 겹 더 있으면 index.html을 못 찾아 404가 뜹니다.)

## 방법 2. GitHub 연동 (수정할 때마다 자동 배포)
1. 이 폴더의 파일들을 GitHub 저장소 최상위에 올립니다.
2. Netlify → Add new site → Import an existing project → GitHub에서 저장소 선택
3. Build command는 비워 두고, Publish directory는 `.` 로 둡니다(netlify.toml에 이미 지정됨).
4. Deploy를 누르면 이후 push할 때마다 자동으로 다시 배포됩니다.

## 방법 3. Netlify CLI
```bash
npm i -g netlify-cli
netlify login
netlify deploy          # 미리보기 주소로 배포
netlify deploy --prod   # 정식 주소로 배포
```
(이 폴더 안에서 실행합니다.)

## 날씨 위젯 (기상청 API)
- 공공데이터포털 "기상청_단기예보 ((구)_동네예보) 조회서비스"의 초단기실황·초단기예보를 사용합니다.
- 서비스키는 GitHub 저장소 Settings → Secrets and variables → Actions의 `KMA_SERVICE_KEY`에만 저장합니다. 코드에는 넣지 않습니다.
- `.github/workflows/deploy.yml`이 push할 때와 매시 50분에 `scripts/fetch-weather.mjs`를 실행해 `weather.json`을 만들고 GitHub Pages에 배포합니다.
- 키가 아직 승인 전이거나 호출에 실패하면 `weather.json`에 실패가 기록되고, 페이지에서는 위젯이 숨겨집니다. 나머지 사이트는 정상 배포됩니다.
- Actions 탭 → Deploy site with weather → Run workflow로 바로 다시 실행할 수 있습니다.

## 참고
- 문의 폼은 실제로 전송하지 않습니다. 실제 접수가 필요하면 Netlify Forms(`data-netlify="true"`)를 붙이고,
  `netlify.toml`의 CSP 중 `form-action 'none'`을 `form-action 'self'`로 바꿔야 합니다.
- 실제 기업명을 쓰는 시안이므로 공개 범위에 주의하세요. 실습 확인이 끝나면 Netlify에서 사이트를 삭제하거나
  Site configuration → Access control에서 비밀번호 보호(유료 플랜)를 거는 것을 권장합니다.
