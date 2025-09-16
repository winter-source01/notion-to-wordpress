# Notion to WordPress 자동 업로드 웹앱

Notion API를 사용하여 데이터베이스의 글을 WordPress에 자동으로 게시하는 웹앱입니다. HTML, CSS, JavaScript만으로 구현되어 있으며, 별도의 서버 없이 브라우저에서 직접 실행할 수 있습니다.

## 🚀 주요 기능

- **Notion API 연동**: Notion 데이터베이스에서 글을 자동으로 가져옵니다
- **WordPress API 연동**: WordPress REST API를 사용하여 포스트를 자동 생성합니다
- **상태 필터링**: 특정 상태의 글만 선택적으로 업로드할 수 있습니다
- **실시간 진행 상황**: 업로드 과정을 실시간으로 모니터링할 수 있습니다
- **마크다운 지원**: Notion의 마크다운 형식을 HTML로 자동 변환합니다
- **반응형 디자인**: 모바일과 데스크톱에서 모두 최적화된 UI

## 📁 파일 구조

```
notion_250916/
├── index.html          # 메인 HTML 파일
├── style.css           # CSS 스타일 파일
├── script.js           # JavaScript 로직 파일
└── README.md           # 이 파일
```

## 🛠️ 설정 방법

### 1. Notion API 설정

1. [Notion Developers](https://www.notion.so/my-integrations)에 접속하여 새 통합(Integration)을 생성합니다
2. 생성된 통합의 "Internal Integration Token"을 복사합니다
3. 블로그로 사용할 Notion 데이터베이스를 생성합니다
4. 데이터베이스 URL에서 데이터베이스 ID를 추출합니다
   - URL 예시: `https://www.notion.so/your-workspace/12345678-1234-1234-1234-123456789abc?v=...`
   - 데이터베이스 ID: `12345678-1234-1234-1234-123456789abc`

### 2. Notion 데이터베이스 설정

데이터베이스에 다음 속성들을 추가하세요:

- **Title** (제목): `Title` 또는 `제목` - 블로그 글의 제목
- **Content** (내용): `Content`, `내용`, 또는 `Description` - 블로그 글의 내용 (마크다운 형식)
- **Status** (상태): `Status` 또는 `상태` - 글의 상태 (게시 예정, Draft, Ready 등)
- **Tags** (태그): `Tags` 또는 `태그` - 글 태그 (선택사항)
- **Created** (생성일): `Created` 또는 `생성일` - 글 작성 날짜

### 3. WordPress 설정

1. **애플리케이션 비밀번호 생성**:
   - WordPress 관리자 페이지 → 사용자 → 프로필
   - "애플리케이션 비밀번호" 섹션에서 새 비밀번호 생성
   - 생성된 비밀번호를 안전하게 저장

2. **REST API 활성화 확인**:
   - WordPress 4.7 이상에서는 기본적으로 활성화됨
   - `https://your-site.com/wp-json/wp/v2/` 접속하여 API 응답 확인

### 4. 데이터베이스 권한 설정

1. Notion 데이터베이스 페이지로 이동합니다
2. 우측 상단의 "Share" 버튼을 클릭합니다
3. "Add people, emails, groups, or integrations" 섹션에서 생성한 통합을 추가합니다
4. "Can edit" 권한을 부여합니다

## 🚀 사용 방법

1. 모든 파일을 웹 서버에 업로드합니다
2. 웹 브라우저에서 `index.html`을 열거나 웹 서버를 통해 접속합니다
3. 설정 정보를 입력합니다:
   - Notion API 키
   - Notion 데이터베이스 ID
   - WordPress 사이트 URL
   - WordPress 사용자명
   - WordPress 애플리케이션 비밀번호
4. "연결 테스트" 버튼으로 설정을 확인합니다
5. "업로드 시작" 버튼을 클릭하여 자동 업로드를 시작합니다

### 로컬 개발 서버 실행

Python을 사용한 간단한 로컬 서버:

```bash
# Python 3
python -m http.server 8000

# Python 2
python -m SimpleHTTPServer 8000
```

Node.js를 사용한 경우:

```bash
npx http-server
```

## 🔒 보안 고려사항

### 현재 구현의 보안 문제

이 웹앱은 클라이언트 사이드에서 실행되므로 다음 보안 문제가 있습니다:

1. **API 키 노출**: 브라우저 개발자 도구에서 API 키를 확인할 수 있습니다
2. **CORS 제한**: 일부 WordPress 사이트에서 CORS 정책으로 인해 요청이 차단될 수 있습니다
3. **자격 증명 저장**: 브라우저에 민감한 정보가 저장될 수 있습니다

### 보안 개선 방안

#### 1. 서버 사이드 프록시 사용

```javascript
// 서버에서 API 키를 안전하게 관리
app.post('/api/upload', async (req, res) => {
    const { notionDatabaseId, wpSiteUrl, wpUsername, wpAppPassword } = req.body;
    
    // 서버에서 Notion과 WordPress API 호출
    const notionPosts = await fetchNotionPosts(notionDatabaseId);
    const results = await uploadToWordPress(notionPosts, wpSiteUrl, wpUsername, wpAppPassword);
    
    res.json(results);
});
```

#### 2. 환경 변수 사용

```javascript
// .env 파일
NOTION_API_KEY=your_notion_api_key
WORDPRESS_SITE_URL=https://your-site.com
WORDPRESS_USERNAME=admin
WORDPRESS_APP_PASSWORD=your_app_password
```

#### 3. OAuth 인증 사용

WordPress OAuth 플러그인을 사용하여 더 안전한 인증을 구현할 수 있습니다.

## 🎨 커스터마이징

### 스타일 수정

`style.css` 파일을 수정하여 디자인을 변경할 수 있습니다:

- 색상 테마 변경
- 폰트 설정
- 레이아웃 조정
- 반응형 브레이크포인트 수정

### 기능 확장

`script.js` 파일을 수정하여 추가 기능을 구현할 수 있습니다:

- 카테고리 매핑
- 이미지 자동 업로드
- 메타데이터 설정
- 예약 발행 기능

## 🐛 문제 해결

### 일반적인 문제들

1. **CORS 오류**
   ```
   Access to fetch at 'https://your-site.com/wp-json/wp/v2/posts' from origin 'http://localhost:8000' has been blocked by CORS policy
   ```
   - 해결방법: WordPress에 CORS 헤더를 추가하거나 서버 사이드 프록시 사용

2. **인증 오류**
   ```
   HTTP 401: Unauthorized
   ```
   - 해결방법: WordPress 사용자명과 애플리케이션 비밀번호 확인

3. **Notion API 오류**
   ```
   HTTP 401: Unauthorized
   ```
   - 해결방법: Notion API 키와 데이터베이스 권한 확인

4. **데이터베이스 속성 오류**
   ```
   Cannot read property 'title' of undefined
   ```
   - 해결방법: Notion 데이터베이스의 속성명 확인

### 디버깅 도구

브라우저 개발자 도구의 콘솔에서 다음 명령어를 사용할 수 있습니다:

```javascript
// 현재 설정 확인
window.debug.checkConfig();

// 연결 테스트
window.debug.testConnection();

// 업로드 시작
window.debug.startUpload();

// 로그 지우기
window.debug.clearLog();
```

## 📝 API 제한사항

### Notion API 제한

- 요청 제한: 초당 3회, 분당 1000회
- 페이지 크기: 최대 100개 항목
- 속성 제한: 복잡한 속성은 지원하지 않을 수 있음

### WordPress API 제한

- 요청 제한: 사이트 설정에 따라 다름
- 파일 업로드: 이미지 등 미디어 파일은 별도 처리 필요
- 플러그인 의존성: 일부 기능은 특정 플러그인이 필요할 수 있음

## 🔄 워크플로우

1. **Notion에서 글 작성**: 데이터베이스에 새 글을 추가하고 상태를 설정
2. **웹앱 실행**: 브라우저에서 웹앱을 열고 설정 정보 입력
3. **연결 테스트**: Notion과 WordPress 연결 상태 확인
4. **자동 업로드**: 설정된 상태의 글들을 WordPress에 자동 업로드
5. **결과 확인**: 업로드 결과를 실시간으로 모니터링

## 📞 지원

문제가 발생하면 다음을 확인해보세요:

1. [Notion API 문서](https://developers.notion.com/)
2. [WordPress REST API 문서](https://developer.wordpress.org/rest-api/)
3. 브라우저 개발자 도구의 콘솔 오류
4. 네트워크 탭의 API 요청 상태

## 📄 라이선스

이 프로젝트는 MIT 라이선스 하에 배포됩니다.

## 🤝 기여하기

버그 리포트나 기능 제안은 언제든 환영합니다!

---

**중요한 보안 알림**: 이 웹앱은 프로토타입 목적으로 제작되었습니다. 프로덕션 환경에서 사용할 때는 반드시 서버 사이드에서 API 키를 안전하게 관리하세요.