/**
 * Notion to WordPress 자동 업로드 웹앱
 * 
 * 이 파일은 Notion API를 통해 데이터베이스에서 글을 가져와서
 * WordPress REST API를 사용하여 자동으로 게시하는 기능을 담당합니다.
 */

// ===========================================
// 전역 변수 및 설정
// ===========================================

let notionApiKey = '';
let notionDatabaseId = '';
let wpSiteUrl = '';
let wpUsername = '';
let wpAppPassword = '';
let statusFilter = '게시 예정';

// API 엔드포인트
const NOTION_API_BASE_URL = 'https://api.notion.com/v1';

// 통계 변수
let totalPosts = 0;
let successPosts = 0;
let failedPosts = 0;

// ===========================================
// 유틸리티 함수들
// ===========================================

/**
 * 현재 시간을 포맷팅하는 함수
 * @returns {string} 포맷팅된 시간 문자열
 */
function getCurrentTime() {
    const now = new Date();
    return now.toLocaleTimeString('ko-KR', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
}

/**
 * 로그 메시지를 상태 로그에 추가하는 함수
 * @param {string} message - 로그 메시지
 * @param {string} level - 로그 레벨 (info, success, error, warning, progress)
 */
function addLogMessage(message, level = 'info') {
    const statusLog = document.getElementById('status-log');
    const logPlaceholder = statusLog.querySelector('.log-placeholder');
    
    // 플레이스홀더 제거
    if (logPlaceholder) {
        logPlaceholder.remove();
    }
    
    const logMessage = document.createElement('div');
    logMessage.className = `log-message log-level-${level}`;
    
    logMessage.innerHTML = `
        <span class="log-timestamp">${getCurrentTime()}</span>
        <span class="log-content">${message}</span>
    `;
    
    statusLog.appendChild(logMessage);
    statusLog.scrollTop = statusLog.scrollHeight;
    
    console.log(`[${level.toUpperCase()}] ${message}`);
}

/**
 * 로그를 지우는 함수
 */
function clearLog() {
    const statusLog = document.getElementById('status-log');
    statusLog.innerHTML = `
        <div class="log-placeholder">
            <p>위의 설정을 입력하고 '업로드 시작' 버튼을 클릭하세요</p>
        </div>
    `;
}

/**
 * 버튼 상태를 업데이트하는 함수
 * @param {string} buttonId - 버튼 ID
 * @param {boolean} loading - 로딩 상태
 * @param {string} text - 버튼 텍스트
 */
function updateButtonState(buttonId, loading = false, text = '') {
    const button = document.getElementById(buttonId);
    const btnText = button.querySelector('.btn-text');
    const btnSpinner = button.querySelector('.btn-spinner');
    
    if (loading) {
        button.disabled = true;
        btnText.style.display = 'none';
        btnSpinner.style.display = 'inline';
    } else {
        button.disabled = false;
        btnText.style.display = 'inline';
        btnSpinner.style.display = 'none';
        if (text) {
            btnText.textContent = text;
        }
    }
}

/**
 * 통계를 업데이트하는 함수
 */
function updateStats() {
    document.getElementById('total-posts').textContent = totalPosts;
    document.getElementById('success-posts').textContent = successPosts;
    document.getElementById('failed-posts').textContent = failedPosts;
    
    // 요약 섹션 표시
    if (totalPosts > 0) {
        document.getElementById('summary-section').style.display = 'block';
    }
}

/**
 * 폼에서 설정 값을 가져오는 함수
 */
function loadConfigFromForm() {
    notionApiKey = document.getElementById('notion-api-key').value.trim();
    notionDatabaseId = document.getElementById('notion-database-id').value.trim();
    wpSiteUrl = document.getElementById('wp-site-url').value.trim();
    wpUsername = document.getElementById('wp-username').value.trim();
    wpAppPassword = document.getElementById('wp-app-password').value.trim();
    statusFilter = document.getElementById('status-filter').value;
    
    // URL 끝에 슬래시가 없으면 추가
    if (wpSiteUrl && !wpSiteUrl.endsWith('/')) {
        wpSiteUrl += '/';
    }
}

/**
 * 설정 유효성을 검사하는 함수
 * @returns {boolean} 유효성 검사 결과
 */
function validateConfig() {
    if (!notionApiKey) {
        addLogMessage('Notion API 키를 입력해주세요.', 'error');
        return false;
    }
    
    if (!notionDatabaseId) {
        addLogMessage('Notion 데이터베이스 ID를 입력해주세요.', 'error');
        return false;
    }
    
    if (!wpSiteUrl) {
        addLogMessage('워드프레스 사이트 URL을 입력해주세요.', 'error');
        return false;
    }
    
    if (!wpUsername) {
        addLogMessage('워드프레스 사용자명을 입력해주세요.', 'error');
        return false;
    }
    
    if (!wpAppPassword) {
        addLogMessage('워드프레스 애플리케이션 비밀번호를 입력해주세요.', 'error');
        return false;
    }
    
    return true;
}

// ===========================================
// Notion API 관련 함수들
// ===========================================

/**
 * Notion API에 요청을 보내는 함수
 * @param {string} endpoint - API 엔드포인트
 * @param {Object} options - 요청 옵션
 * @returns {Promise<Object>} API 응답 데이터
 */
async function fetchFromNotionAPI(endpoint, options = {}) {
    const url = `${NOTION_API_BASE_URL}${endpoint}`;
    
    const defaultOptions = {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${notionApiKey}`,
            'Content-Type': 'application/json',
            'Notion-Version': '2022-06-28'
        }
    };
    
    const requestOptions = { ...defaultOptions, ...options };
    
    try {
        const response = await fetch(url, requestOptions);
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(`HTTP ${response.status}: ${errorData.message || response.statusText}`);
        }
        
        return await response.json();
    } catch (error) {
        console.error('Notion API 요청 중 오류 발생:', error);
        throw error;
    }
}

/**
 * Notion 데이터베이스에서 글 목록을 가져오는 함수
 * @returns {Promise<Array>} 블로그 글 배열
 */
async function fetchNotionPosts() {
    try {
        addLogMessage('Notion 데이터베이스에서 글을 가져오는 중...', 'progress');
        
        const response = await fetchFromNotionAPI(`/databases/${notionDatabaseId}/query`, {
            method: 'POST',
            body: JSON.stringify({
                sorts: [
                    {
                        property: 'Created',
                        direction: 'descending'
                    }
                ]
            })
        });
        
        let posts = response.results || [];
        
        // 상태 필터 적용
        if (statusFilter !== 'all') {
            posts = posts.filter(post => {
                const status = extractTextFromProperty(post.properties.Status || post.properties.상태);
                return status === statusFilter;
            });
        }
        
        addLogMessage(`Notion에서 ${posts.length}개의 글을 찾았습니다.`, 'success');
        return posts;
    } catch (error) {
        addLogMessage(`Notion API 오류: ${error.message}`, 'error');
        throw error;
    }
}

/**
 * Notion의 rich text 배열을 일반 텍스트로 변환하는 함수
 * @param {Array} richTextArray - Notion의 rich text 배열
 * @returns {string} 변환된 텍스트
 */
function extractTextFromRichText(richTextArray) {
    if (!richTextArray || !Array.isArray(richTextArray)) return '';
    return richTextArray.map(text => text.plain_text || '').join('');
}

/**
 * Notion의 속성에서 텍스트를 추출하는 함수
 * @param {Object} property - Notion 속성 객체
 * @returns {string} 추출된 텍스트
 */
function extractTextFromProperty(property) {
    if (!property) return '';
    
    switch (property.type) {
        case 'title':
            return extractTextFromRichText(property.title);
        case 'rich_text':
            return extractTextFromRichText(property.rich_text);
        case 'select':
            return property.select ? property.select.name : '';
        case 'multi_select':
            return property.multi_select ? property.multi_select.map(item => item.name).join(', ') : '';
        case 'date':
            return property.date ? property.date.start : '';
        default:
            return '';
    }
}

// ===========================================
// WordPress API 관련 함수들
// ===========================================

/**
 * WordPress REST API에 요청을 보내는 함수
 * @param {string} endpoint - API 엔드포인트
 * @param {Object} options - 요청 옵션
 * @returns {Promise<Object>} API 응답 데이터
 */
async function fetchFromWordPressAPI(endpoint, options = {}) {
    const url = `${wpSiteUrl}wp-json/wp/v2${endpoint}`;
    
    // Basic Auth를 위한 인코딩
    const credentials = btoa(`${wpUsername}:${wpAppPassword}`);
    
    const defaultOptions = {
        headers: {
            'Authorization': `Basic ${credentials}`,
            'Content-Type': 'application/json'
        }
    };
    
    const requestOptions = { ...defaultOptions, ...options };
    
    try {
        const response = await fetch(url, requestOptions);
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(`HTTP ${response.status}: ${errorData.message || response.statusText}`);
        }
        
        return await response.json();
    } catch (error) {
        console.error('WordPress API 요청 중 오류 발생:', error);
        throw error;
    }
}

/**
 * WordPress에 포스트를 생성하는 함수
 * @param {Object} notionPost - Notion 포스트 데이터
 * @returns {Promise<Object>} 생성된 WordPress 포스트
 */
async function createWordPressPost(notionPost) {
    try {
        // Notion 데이터에서 필요한 정보 추출
        const title = extractTextFromProperty(notionPost.properties.Title || notionPost.properties.제목);
        const content = extractTextFromProperty(notionPost.properties.Content || notionPost.properties.내용 || notionPost.properties.Description);
        const tags = extractTextFromProperty(notionPost.properties.Tags || notionPost.properties.태그);
        const status = extractTextFromProperty(notionPost.properties.Status || notionPost.properties.상태);
        
        if (!title) {
            throw new Error('제목이 없는 포스트입니다.');
        }
        
        // 마크다운을 HTML로 변환
        let htmlContent = '';
        if (content) {
            if (typeof marked !== 'undefined') {
                htmlContent = marked.parse(content);
            } else {
                htmlContent = content;
            }
        }
        
        // WordPress 포스트 데이터 구성
        const postData = {
            title: title,
            content: htmlContent,
            status: 'publish', // 항상 발행 상태로 설정
            format: 'standard'
        };
        
        // 태그가 있으면 추가
        if (tags) {
            const tagArray = tags.split(',').map(tag => tag.trim()).filter(tag => tag);
            if (tagArray.length > 0) {
                postData.tags = tagArray;
            }
        }
        
        addLogMessage(`"${title}" 포스트를 WordPress에 업로드하는 중...`, 'progress');
        
        const response = await fetchFromWordPressAPI('/posts', {
            method: 'POST',
            body: JSON.stringify(postData)
        });
        
        addLogMessage(`"${title}" 포스트가 성공적으로 업로드되었습니다. (ID: ${response.id})`, 'success');
        return response;
        
    } catch (error) {
        addLogMessage(`포스트 업로드 실패: ${error.message}`, 'error');
        throw error;
    }
}

/**
 * WordPress 연결을 테스트하는 함수
 * @returns {Promise<boolean>} 연결 테스트 결과
 */
async function testWordPressConnection() {
    try {
        addLogMessage('WordPress 연결을 테스트하는 중...', 'progress');
        
        const response = await fetchFromWordPressAPI('/users/me');
        
        addLogMessage(`WordPress 연결 성공! 사용자: ${response.name}`, 'success');
        return true;
    } catch (error) {
        addLogMessage(`WordPress 연결 실패: ${error.message}`, 'error');
        return false;
    }
}

// ===========================================
// 메인 업로드 함수들
// ===========================================

/**
 * 단일 포스트를 업로드하는 함수
 * @param {Object} notionPost - Notion 포스트 데이터
 * @param {number} index - 포스트 인덱스
 * @param {number} total - 전체 포스트 수
 */
async function uploadSinglePost(notionPost, index, total) {
    try {
        addLogMessage(`[${index + 1}/${total}] 포스트 처리 중...`, 'progress');
        
        await createWordPressPost(notionPost);
        successPosts++;
        
    } catch (error) {
        failedPosts++;
        console.error(`포스트 ${index + 1} 업로드 실패:`, error);
    }
    
    updateStats();
}

/**
 * 모든 포스트를 업로드하는 메인 함수
 */
async function uploadAllPosts() {
    try {
        // 설정 로드 및 검증
        loadConfigFromForm();
        if (!validateConfig()) {
            return;
        }
        
        // 통계 초기화
        totalPosts = 0;
        successPosts = 0;
        failedPosts = 0;
        updateStats();
        
        // 버튼 상태 업데이트
        updateButtonState('start-upload', true, '업로드 중...');
        updateButtonState('test-connection', true);
        
        addLogMessage('업로드 프로세스를 시작합니다...', 'info');
        
        // Notion에서 포스트 가져오기
        const notionPosts = await fetchNotionPosts();
        totalPosts = notionPosts.length;
        
        if (totalPosts === 0) {
            addLogMessage('업로드할 포스트가 없습니다.', 'warning');
            return;
        }
        
        addLogMessage(`${totalPosts}개의 포스트를 순차적으로 업로드합니다...`, 'info');
        
        // 각 포스트를 순차적으로 업로드
        for (let i = 0; i < notionPosts.length; i++) {
            await uploadSinglePost(notionPosts[i], i, notionPosts.length);
            
            // API 제한을 고려한 지연 (선택사항)
            if (i < notionPosts.length - 1) {
                await new Promise(resolve => setTimeout(resolve, 1000));
            }
        }
        
        // 최종 결과 표시
        addLogMessage(`업로드 완료! 성공: ${successPosts}개, 실패: ${failedPosts}개`, 
                     failedPosts > 0 ? 'warning' : 'success');
        
    } catch (error) {
        addLogMessage(`업로드 프로세스 중 오류 발생: ${error.message}`, 'error');
    } finally {
        // 버튼 상태 복원
        updateButtonState('start-upload', false, '업로드 시작');
        updateButtonState('test-connection', false);
    }
}

/**
 * 연결 테스트 함수
 */
async function testConnection() {
    try {
        loadConfigFromForm();
        if (!validateConfig()) {
            return;
        }
        
        updateButtonState('test-connection', true, '테스트 중...');
        
        // Notion 연결 테스트
        addLogMessage('Notion 연결을 테스트하는 중...', 'progress');
        await fetchFromNotionAPI(`/databases/${notionDatabaseId}`, { method: 'GET' });
        addLogMessage('Notion 연결 성공!', 'success');
        
        // WordPress 연결 테스트
        await testWordPressConnection();
        
    } catch (error) {
        addLogMessage(`연결 테스트 실패: ${error.message}`, 'error');
    } finally {
        updateButtonState('test-connection', false, '연결 테스트');
    }
}

// ===========================================
// 이벤트 리스너 및 초기화
// ===========================================

/**
 * 페이지 로드 시 실행되는 초기화 함수
 */
document.addEventListener('DOMContentLoaded', function() {
    console.log('Notion to WordPress 자동 업로드 앱이 시작되었습니다.');
    
    // 이벤트 리스너 등록
    document.getElementById('config-form').addEventListener('submit', function(e) {
        e.preventDefault();
        uploadAllPosts();
    });
    
    document.getElementById('test-connection').addEventListener('click', testConnection);
    document.getElementById('clear-log').addEventListener('click', clearLog);
    
    // 입력 필드에서 Enter 키 처리
    document.querySelectorAll('input').forEach(input => {
        input.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                uploadAllPosts();
            }
        });
    });
    
    addLogMessage('앱이 준비되었습니다. 설정을 입력하고 시작하세요.', 'info');
});

/**
 * 전역 함수로 등록 (디버깅용)
 */
window.debug = {
    // 현재 설정 확인
    checkConfig: function() {
        loadConfigFromForm();
        console.log('현재 설정:');
        console.log('Notion API Key:', notionApiKey ? '설정됨' : '설정되지 않음');
        console.log('Notion Database ID:', notionDatabaseId);
        console.log('WordPress Site URL:', wpSiteUrl);
        console.log('WordPress Username:', wpUsername);
        console.log('WordPress App Password:', wpAppPassword ? '설정됨' : '설정되지 않음');
        console.log('Status Filter:', statusFilter);
    },
    
    // 연결 테스트
    testConnection: testConnection,
    
    // 업로드 시작
    startUpload: uploadAllPosts,
    
    // 로그 지우기
    clearLog: clearLog
};

console.log('Notion to WordPress 자동 업로드 스크립트가 로드되었습니다.');
console.log('디버깅을 위해 window.debug 객체를 사용할 수 있습니다.');