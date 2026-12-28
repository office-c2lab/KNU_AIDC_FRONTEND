# KNU AIDC 3D Digital Twin

Vite/React 애플리케이션에서 데이터센터 3D 디지털 트윈을 전체 화면으로 제공합니다.
Three.js는 npm 패키지로 번들링되며 React 화면에서 직접 초기화됩니다.

## 실행

### 랙 콘솔 SSH

FastAPI SSH 백엔드를 먼저 실행합니다. 로컬 기본 주소는 `http://127.0.0.1:8000`입니다.
Node.js 22 이상에서 프론트엔드를 실행합니다.

```bash
npm ci
npm run dev
```

백엔드가 다른 서버에서 실행되는 경우 프로젝트 루트의 `.env`에
`SSH_BACKEND_URL=http://backend.example.internal:8000`을 설정합니다.
배포 nginx를 통해 연결하려면 `SSH_BACKEND_URL`에 배포 주소를 넣고
같은 `.env`에 `SSH_BACKEND_NGINX=true`를 추가합니다. 설정을 바꾼 뒤 Vite를 다시 시작합니다.
프론트엔드 주소는 `http://localhost:5173`입니다. 랙 상세 화면에서 `터미널 열기`를 누르면
같은 출처의 `GET /ssh/check/{device_id}`로 선택한 장비의 SSH 상태를 확인한 다음
`/ws/ssh/{device_id}`에 연결합니다. WEB-01을 선택하면 `GET /ssh/check/WEB-01`을 호출한 뒤
`/ws/ssh/WEB-01`에 연결합니다.
여러 장비의 터미널은 창 하나에 탭으로 열리고, 탭을 밖으로 끌면 연결을 유지한 채 별도 창으로 분리됩니다. 분리한 탭을 다른 터미널 창의 탭 줄에 놓으면 다시 합쳐집니다. 탭이나 창을 닫으면 브라우저 연결도 종료됩니다. 다시 접속하려면 `+`로 새 탭을 엽니다.

프론트엔드는 80열 × 24행으로 표시하고 터미널 문자열을 그대로 전송합니다.
FastAPI에서 SSH PTY를 `xterm-256color`, 80열 × 24행으로 할당하고
SSH 대상과 계정 및 키를 관리합니다.

### Nginx 정적 배포

`npm run build`로 생성한 `dist/`를 배포합니다. Nginx의 기존 프론트엔드 HTTPS 서버
블록에 아래 경로를 추가합니다. FastAPI가 다른 서버에 있으면 두 `proxy_pass`의 주소를
해당 백엔드 주소로 바꿉니다.

```nginx
location /ssh/check/ {
    proxy_pass http://127.0.0.1:8000;
}

location /ws/ssh/ {
    proxy_pass http://127.0.0.1:8000;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
    proxy_read_timeout 3600s;
    proxy_send_timeout 3600s;
}
```

운영 환경에서는 FastAPI의 상태 확인 요청과 WebSocket 핸드셰이크에 각각 사용자 인증과
터미널 권한 검사가 적용되는지 확인해야 합니다. WebSocket 요청의 `Origin` 검증과
연결 종료 시 SSH 세션 정리도 백엔드에서 확인합니다.
[NGINX WebSocket 프록시 문서](https://nginx.org/en/docs/http/websocket.html)와
[OWASP WebSocket 인증·권한 지침](https://cheatsheetseries.owasp.org/cheatsheets/WebSocket_Security_Cheat_Sheet.html#authentication-and-authorization)을 참고하세요.

`npm run test:terminal`은 모의 HTTP·WebSocket을 사용해 문자열 입출력, 연결 실패,
연결 해제 및 재접속을 검증합니다.

### 프론트엔드

```bash
npm run dev
```

개발 서버의 루트 경로에서 디지털 트윈이 표시됩니다. `AppLayout`이 공통 관제 UI를
구성하고, 라우터의 `Outlet`에 실제 3D 뷰 페이지를 렌더링합니다.

- `layouts/AppLayout.jsx`: 헤더·좌우 패널·하단 컨트롤 및 `Outlet`
- `pages/DigitalTwinPage.jsx`: `Outlet`에 표시되는 3D 뷰 페이지
- `features/digital-twin/components`: 관제 UI 컴포넌트
- `features/digital-twin/useDigitalTwinScene.js`: Three.js 생명주기 연결
- `features/digital-twin/scene/floors`: 1F~3F 층별 배치 모듈 (1F 전력·냉각 기반 설비 / 2F 통합 전산 / 3F 통합 관제)
- `features/digital-twin/scene/core`: 공용 지오메트리·재질·효과 생성 도구
- `features/digital-twin/scene/assets`: 랙·CDU·UPS·냉동기 등 설비 팩토리
- `features/digital-twin/scene/config`: 층·구역·장애 시나리오 설정
- `features/digital-twin/scene/systems`: 장애 상태 계산 등 독립 실행 시스템
- `features/digital-twin/scene/runtime`: 분리된 코어·설비·시스템의 생명주기 조립
- `features/digital-twin/scene.js`: 런타임을 노출하는 최소 진입점
- `stores/digitalTwinStore.js`: Zustand 기반 선택·뷰·화질·장애 상태
- `digital-twin.css`: 3D 오버레이와 Three.js가 토글하는 동적 상태 스타일

기존 독립 실행 주소인 `/digital-twin/index.html`은 앱의 디지털 트윈 화면으로 이동합니다.
