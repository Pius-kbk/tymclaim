import React, { useState, useMemo, useEffect } from 'react';
import {
LayoutDashboard,
ClipboardList,
GitCompare,
Table2,
ShieldCheck,
ChevronDown,
ChevronLeft,
ChevronRight,
Plus,
Search,
Edit2,
Trash2,
LogIn,
LogOut,
X,
Menu,
Upload,
Database,
CheckCircle2,
AlertCircle,
Clock,
} from 'lucide-react';
import {
ResponsiveContainer,
ComposedChart,
Line,
XAxis,
YAxis,
CartesianGrid,
Tooltip,
Legend,
PieChart,
Pie,
Cell,
BarChart,
Bar,
} from 'recharts';

// 사업장 고정 정렬 순서
const SITE_ORDER = ['국내-익산', '국내-옥천', '해외-익산', '해외-옥천', 'ROOT'];
const SITE_COLORS = {
'국내-익산': '#3b82f6',
'국내-옥천': '#10b981',
'해외-익산': '#f59e0b',
'해외-옥천': '#6366f1',
ROOT: '#94a3b8',
};

const STATUS_OPTIONS = [
{ value: 'NO', label: '미조치 (NO)', color: 'rose' },
{ value: 'BS', label: 'B/S (별도)', color: 'amber' },
{ value: 'OK', label: '조치 완료 (OK)', color: 'emerald' },
];

const EMPTY_FORM = {
year: '2026',
month: '01',
site: '국내-익산',
model: 'T5088',
status: 'NO',
symptom: '',
cause: '',
action: '',
amount: 0,
assignee: '',
};

// 데모 데이터 생성 (Supabase 미연동 시 즉시 확인용)
const INITIAL_DEMO_CLAIMS = [
{ id: 1, year: '2026', month: '01', site: '국내-익산', model: 'T5088', status: 'OK', symptom: '엔진 경고등 점등', cause: '센서 접촉 불량', action: '커넥터 교체', amount: 420000, assignee: '김민수' },
{ id: 2, year: '2026', month: '01', site: '국내-옥천', model: 'T454', status: 'NO', symptom: '유압 호스 누유', cause: '체결 토크 미달', action: '재체결 예정', amount: 185000, assignee: '박지훈' },
{ id: 3, year: '2026', month: '02', site: '해외-익산', model: 'T5088', status: 'BS', symptom: '캐빈 도어 유격', cause: '힌지 공차', action: 'B/S 현장 지원', amount: 610000, assignee: '이영희' },
{ id: 4, year: '2026', month: '02', site: '해외-옥천', model: 'T574', status: 'OK', symptom: '시동 지연', cause: '배터리 방전', action: '배터리 교환', amount: 310000, assignee: '최동욱' },
{ id: 5, year: '2026', month: '03', site: 'ROOT', model: 'T5088', status: 'OK', symptom: '계기판 LCD 깜빡임', cause: '펌웨어 오류', action: '업데이트 완료', amount: 95000, assignee: '정수진' },
{ id: 6, year: '2026', month: '04', site: '국내-익산', model: 'T68', status: 'BS', symptom: 'PTO 작동 소음', cause: '베어링 마모', action: 'B/S 부품 발송', amount: 740000, assignee: '강현우' },
{ id: 7, year: '2026', month: '04', site: '해외-익산', model: 'T5088', status: 'OK', symptom: '에어컨 냉방 불량', cause: '냉매 누설', action: '배관 수리 및 충전', amount: 520000, assignee: '윤서연' },
{ id: 8, year: '2026', month: '05', site: '국내-옥천', model: 'T454', status: 'NO', symptom: '조향 핸들 쏠림', cause: '얼라인먼트 틀어짐', action: '조치 대기', amount: 260000, assignee: '김민수' },
{ id: 9, year: '2026', month: '06', site: '해외-옥천', model: 'T574', status: 'OK', symptom: '전조등 미점등', cause: '릴레이 불량', action: '릴레이 교체', amount: 145000, assignee: '이영희' },
{ id: 10, year: '2026', month: '07', site: '국내-익산', model: 'T5088', status: 'OK', symptom: '브레이크 밀림', cause: '에어 혼입', action: '에어 빼기 작업', amount: 330000, assignee: '박지훈' },
{ id: 11, year: '2026', month: '08', site: '해외-익산', model: 'T68', status: 'NO', symptom: '연료 게이지 오표시', cause: '센더 불량', action: '입고 대기', amount: 290000, assignee: '최동욱' },
{ id: 12, year: '2026', month: '09', site: '국내-옥천', model: 'T5088', status: 'BS', symptom: '후방 카메라 노이즈', cause: '배선 간섭', action: 'B/S 점검 중', amount: 410000, assignee: '정수진' },
{ id: 13, year: '2026', month: '10', site: 'ROOT', model: 'T454', status: 'OK', symptom: '와이퍼 작동 불량', cause: '모터 휴즈 단선', action: '휴즈 교체', amount: 80000, assignee: '강현우' },
];

async function supabaseFetch(url, key, path, options = {}, accessToken = '') {
const res = await fetch(`${url.replace(/\/$/, '')}${path}`, {
...options,
headers: {
apikey: key,
Authorization: `Bearer ${accessToken || key}`,
'Content-Type': 'application/json',
Prefer: 'return=representation',
...(options.headers || {}),
},
});
if (!res.ok) {
const errText = await res.text();
throw new Error(errText || `HTTP ${res.status}`);
}
if (res.status === 204) return null;
return res.json();
}

export default function App() {
// Supabase 연결 설정
const [sbUrl, setSbUrl] = useState(() => localStorage.getItem('sb_url') || '');
const [sbKey, setSbKey] = useState(() => localStorage.getItem('sb_key') || '');
const [demoMode, setDemoMode] = useState(() => !localStorage.getItem('sb_url') || !localStorage.getItem('sb_key'));

// 데이터 및 인증 상태
const [claims, setClaims] = useState(INITIAL_DEMO_CLAIMS);
const [user, setUser] = useState(null);
const [loginEmail, setLoginEmail] = useState('');
const [loginPassword, setLoginPassword] = useState('');
const [loading, setLoading] = useState(false);

// 레이아웃 / 메뉴 상태
const [activeTab, setActiveTab] = useState('dashboard');
const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
const [progressTreeExpanded, setProgressTreeExpanded] = useState(true);
const [adminTreeExpanded, setAdminTreeExpanded] = useState(true);

// 세부 뷰 상태
const [dashboardView, setDashboardView] = useState('전체 요약');
const [selectedDashboardModel, setSelectedDashboardModel] = useState('전체');
const [progressView, setProgressView] = useState('상태별 보드');
const [progressStatusFilter, setProgressStatusFilter] = useState('ALL');
const [progressModelFilter, setProgressModelFilter] = useState('전체');
const [progressYearFilter, setProgressYearFilter] = useState('전체');
const [progressMonthFilter, setProgressMonthFilter] = useState('전체');
const [compareView, setCompareView] = useState('차트 + 비교표');
const [compareBaseModel, setCompareBaseModel] = useState('전체');
const [compareTargetModel, setCompareTargetModel] = useState('T5088');
const [adminView, setAdminView] = useState('계정 인증 및 현황');

// 가입 대기열
const [pendingSignups, setPendingSignups] = useState([
{
id: 'req-1',
email: 'quality.kim@company.com',
name: '김품질',
dept: '품질보증팀',
requestedRole: 'editor',
requestedAt: '2026-12-22 14:20',
status: 'pending',
},
{
id: 'req-2',
email: 'field.lee@company.com',
name: '이서비스',
dept: '해외CS팀',
requestedRole: 'editor',
requestedAt: '2026-12-23 08:05',
status: 'pending',
},
]);
const [signupForm, setSignupForm] = useState({
email: '',
name: '',
dept: '',
requestedRole: 'editor',
});

// 검색 및 모달 상태
const [searchQuery, setSearchQuery] = useState('');
const [showFormModal, setShowFormModal] = useState(false);
const [editingClaim, setEditingClaim] = useState(null);
const [formData, setFormData] = useState(EMPTY_FORM);
const [formErrors, setFormErrors] = useState({});
const [toast, setToast] = useState(null);

const showToast = (message, type = 'success') => {
setToast({ message, type });
setTimeout(() => setToast(null), 3200);
};

// Supabase 전체 데이터 로드 (1,000건 페이지네이션)
const fetchClaimsFromSupabase = async (url = sbUrl, key = sbKey, token = user?.accessToken) => {
if (!url || !key) return;
setLoading(true);
try {
const pageSize = 1000;
let offset = 0;
let allRows = [];
while (true) {
const rows = await supabaseFetch(
url,
key,
`/rest/v1/claims?select=*&limit=${pageSize}&offset=${offset}`,
{ method: 'GET' },
token
);
if (!Array.isArray(rows) || rows.length === 0) break;
allRows = allRows.concat(rows);
if (rows.length < pageSize) break;
offset += pageSize;
}
  // Supabase 실제 컬럼명을 대시보드/차트/드롭다운 공통 필드로 정규화
const normalizeClaim = (c) => {
  const yearRaw = String(c.year ?? c.claim_year ?? '');
  const year = yearRaw.replace(/[^0-9]/g, ''); // '2026년' -> '2026'
  const monthRaw = String(c.month ?? c.claim_month ?? '');
  const monthMatch = monthRaw.match(/(\d{1,2})\s*월?$/) || monthRaw.match(/(\d{1,2})/);
  const month = monthMatch ? monthMatch[1].padStart(2, '0') : '01'; // '26년 01월' -> '01'
  const model = String(c.model ?? c.rep_model ?? c.platform ?? '미지정').trim() || '미지정';
  const site = String(c.site ?? c.buyer ?? '기타').trim() || '기타';
  // improvement_status 기준 상태 분류: 미조치(NO), B/S(별도), 조치 완료(OK)
const rawStatus = String(c.improvement_status ?? c.status ?? c.claim_status ?? '')
  .trim()
  .toUpperCase();
let status = 'NO';
if (rawStatus === 'OK' || rawStatus.includes('완료')) {
  status = 'OK';
} else if (rawStatus === 'B/S' || rawStatus === 'BS' || rawStatus.includes('별도')) {
  status = 'B/S';
} else {
  status = 'NO';
}

  return {
    ...c,
    year,
    month,
    model,
    site,
    status,
    symptom: c.symptom ?? c.issue_content ?? '',
    assignee: c.assignee ?? c.claim_number ?? '',
  };
};
setClaims(allRows.map(normalizeClaim));
setDemoMode(false);
showToast(`Supabase에서 ${allRows.length.toLocaleString('ko-KR')}건을 불러왔습니다.`);
} catch (err) {
showToast(`데이터 조회 실패: ${err.message}`, 'error');
} finally {
setLoading(false);
}
};

// 로그인 (Admin은 viewer로 떨어지지 않도록 강제 보장)
const handleLogin = async (e) => {
e.preventDefault();
if (!sbUrl || !sbKey) {
const emailLower = loginEmail.toLowerCase();
const role = emailLower.includes('admin') ? 'admin' : 'editor';
setUser({ id: 'demo-user', email: loginEmail, role, status: 'approved', accessToken: '' });
showToast(`데모 로그인 완료 (${role.toUpperCase()} 권한)`);
return;
}

setLoading(true);
try {
  const res = await fetch(`${sbUrl.replace(/\/$/, '')}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: sbKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: loginEmail, password: loginPassword }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error_description || data.msg || '로그인 실패');

  const accessToken = data.access_token;
  const userId = data.user?.id;
  const emailLower = String(data.user?.email || '').toLowerCase();

  let role = emailLower.includes('admin') ? 'admin' : 'editor';
  let approvalStatus = 'approved';

  try {
    const profiles = await supabaseFetch(
      sbUrl,
      sbKey,
      `/rest/v1/user_profiles?id=eq.${userId}&select=role,status`,
      { method: 'GET' },
      accessToken
    );
    if (profiles && profiles.length > 0) {
      const dbRole = profiles[0].role;
      const dbStatus = profiles[0].status;
      if (dbStatus === 'pending') approvalStatus = 'pending';
      if (emailLower.includes('admin') || dbRole === 'admin') {
        role = 'admin';
        approvalStatus = 'approved';
      } else if (dbRole) {
        role = dbRole;
      }
    }
  } catch (_) {
    // 프로필 테이블 조회 실패 시 기본 권한 유지
  }

  if (approvalStatus === 'pending') {
    showToast('아직 관리자 가입 승인이 완료되지 않은 계정입니다.', 'error');
    return;
  }

  setUser({ id: userId, email: data.user?.email, role, status: approvalStatus, accessToken });
  showToast(`로그인 성공 (${role.toUpperCase()} 권한)`);
  fetchClaimsFromSupabase(sbUrl, sbKey, accessToken);
} catch (err) {
  showToast(err.message || '로그인 중 오류가 발생했습니다.', 'error');
} finally {
  setLoading(false);
}


};

const handleLogout = () => {
setUser(null);
showToast('로그아웃되었습니다.');
};

// Admin 및 승인된 일반 계정(editor/member/user) 입력 허용
const canWriteClaims = useMemo(() => {
if (demoMode) return true;
if (!user) return true;
return ['admin', 'editor', 'member', 'user'].includes(String(user.role || '').toLowerCase());
}, [demoMode, user]);

// 가입 신청 / 승인 / 반려
const handleRequestSignup = async (e) => {
e.preventDefault();
if (!signupForm.email.trim() || !signupForm.name.trim()) {
showToast('이름과 이메일을 입력해 주세요.', 'error');
return;
}
const newReq = {
id: `req-${Date.now()}`,
email: signupForm.email.trim(),
name: signupForm.name.trim(),
dept: signupForm.dept.trim() || '현업부서',
requestedRole: signupForm.requestedRole,
requestedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
status: 'pending',
};
setPendingSignups((prev) => [newReq, ...prev]);
setSignupForm({ email: '', name: '', dept: '', requestedRole: 'editor' });
showToast('가입 신청이 접수되었습니다. Admin 관리 > 가입 대기에서 승인해 주세요.');

if (!demoMode && sbUrl && sbKey) {
  try {
    await supabaseFetch(
      sbUrl,
      sbKey,
      '/rest/v1/signup_requests',
      {
        method: 'POST',
        body: JSON.stringify({
          email: newReq.email,
          name: newReq.name,
          dept: newReq.dept,
          requested_role: newReq.requestedRole,
          status: 'pending',
        }),
      },
      user?.accessToken
    );
  } catch {
    // 테이블 미구성 시 로컬 유지
  }
}


};

const handleApproveSignup = async (reqItem, approvedRole = reqItem.requestedRole) => {
setPendingSignups((prev) =>
prev.map((item) =>
item.id === reqItem.id ? { ...item, status: 'approved', approvedRole } : item
)
);
showToast(`${reqItem.email} 계정이 ${approvedRole.toUpperCase()} 권한으로 승인되었습니다.`);

if (!demoMode && sbUrl && sbKey) {
  try {
    await supabaseFetch(
      sbUrl,
      sbKey,
      `/rest/v1/user_profiles?email=eq.${encodeURIComponent(reqItem.email)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ role: approvedRole, status: 'approved' }),
      },
      user?.accessToken
    );
  } catch {
    // 로컬 승인 유지
  }
}


};

const handleRejectSignup = (reqItem) => {
setPendingSignups((prev) =>
prev.map((item) => (item.id === reqItem.id ? { ...item, status: 'rejected' } : item))
);
showToast(`${reqItem.email} 가입 요청이 반려되었습니다.`, 'error');
};

// 모달 열기/저장/삭제
const openCreateModal = () => {
if (!canWriteClaims) {
showToast('입력 권한이 없습니다. 관리자에게 문의해 주세요.', 'error');
return;
}
setEditingClaim(null);
setFormData(EMPTY_FORM);
setFormErrors({});
setShowFormModal(true);
};

const openEditModal = (claim) => {
if (!canWriteClaims) {
showToast('수정 권한이 없습니다. 관리자에게 문의해 주세요.', 'error');
return;
}
setEditingClaim(claim);
setFormData({ ...EMPTY_FORM, ...claim });
setFormErrors({});
setShowFormModal(true);
};

const handleSaveClaim = async (e) => {
e.preventDefault();
const errs = {};
if (!formData.model.trim()) errs.model = '기종을 입력해 주세요.';
if (!formData.symptom.trim()) errs.symptom = '증상을 입력해 주세요.';
if (Object.keys(errs).length > 0) {
setFormErrors(errs);
return;
}

const payload = {
  ...formData,
  amount: Number(formData.amount) || 0,
};

if (demoMode) {
  if (editingClaim) {
    setClaims((prev) => prev.map((c) => (c.id === editingClaim.id ? { ...payload, id: editingClaim.id } : c)));
    showToast('클레임이 수정되었습니다.');
  } else {
    setClaims((prev) => [{ ...payload, id: Date.now() }, ...prev]);
    showToast('신규 클레임이 등록되었습니다.');
  }
  setShowFormModal(false);
  return;
}

try {
  if (editingClaim) {
    await supabaseFetch(
      sbUrl,
      sbKey,
      `/rest/v1/claims?id=eq.${editingClaim.id}`,
      { method: 'PATCH', body: JSON.stringify(payload) },
      user?.accessToken
    );
    setClaims((prev) => prev.map((c) => (c.id === editingClaim.id ? { ...payload, id: editingClaim.id } : c)));
    showToast('Supabase에 수정 반영되었습니다.');
  } else {
    const created = await supabaseFetch(
      sbUrl,
      sbKey,
      '/rest/v1/claims',
      { method: 'POST', body: JSON.stringify(payload) },
      user?.accessToken
    );
    setClaims((prev) => [...(Array.isArray(created) ? created : [{ ...payload, id: Date.now() }]), ...prev]);
    showToast('Supabase에 신규 등록되었습니다.');
  }
  setShowFormModal(false);
} catch (err) {
  showToast(`저장 실패: ${err.message}`, 'error');
}


};

const handleDeleteClaim = async (claim) => {
if (!window.confirm('정말 삭제하시겠습니까?')) return;
if (demoMode) {
setClaims((prev) => prev.filter((c) => c.id !== claim.id));
showToast('삭제되었습니다.');
return;
}
try {
await supabaseFetch(
sbUrl,
sbKey,
`/rest/v1/claims?id=eq.${claim.id}`,
{ method: 'DELETE' },
user?.accessToken
);
setClaims((prev) => prev.filter((c) => c.id !== claim.id));
showToast('Supabase에서 삭제되었습니다.');
} catch (err) {
showToast(`삭제 실패: ${err.message}`, 'error');
}
};

// CSV 업로드 파싱
const handleCsvUpload = (e) => {
const file = e.target.files?.[0];
if (!file) return;
const reader = new FileReader();
reader.onload = (ev) => {
try {
const text = String(ev.target?.result || '');
const lines = text.split(/\r?\n/).filter(Boolean);
if (lines.length < 2) return;
const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
const parsed = lines.slice(1).map((line, idx) => {
const cols = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
const row = { id: `csv-${Date.now()}-${idx}` };
headers.forEach((h, i) => {
row[h] = cols[i] ?? '';
});
return {
...EMPTY_FORM,
...row,
amount: Number(String(row.amount || 0).replace(/[^0-9.-]/g, '')) || 0,
status: ['NO', 'BS', 'OK'].includes(String(row.status).toUpperCase())
? String(row.status).toUpperCase()
: 'NO',
};
});
setClaims((prev) => [...parsed, ...prev]);
showToast(`CSV에서 ${parsed.length}건을 불러왔습니다.`);
} catch {
showToast('CSV 파싱에 실패했습니다.', 'error');
}
};
reader.readAsText(file, 'utf-8');
};

// 옵션 목록
const modelOptions = useMemo(
() => ['전체', ...Array.from(new Set(claims.map((c) => c.model).filter(Boolean))).sort()],
[claims]
);
const yearOptions = useMemo(
() => ['전체', ...Array.from(new Set(claims.map((c) => String(c.year)).filter(Boolean))).sort()],
[claims]
);
const monthOptions = useMemo(
() => ['전체', ...Array.from(new Set(claims.map((c) => String(c.month).padStart(2, '0')).filter(Boolean))).sort()],
[claims]
);

// 대시보드 필터 데이터
const dashboardClaims = useMemo(() => {
if (selectedDashboardModel === '전체') return claims;
return claims.filter((c) => c.model === selectedDashboardModel);
}, [claims, selectedDashboardModel]);

const totalCount = dashboardClaims.length;
const totalAmount = useMemo(
() => dashboardClaims.reduce((sum, c) => sum + (Number(c.amount) || 0), 0),
[dashboardClaims]
);
const okCount = useMemo(() => dashboardClaims.filter((c) => c.status === 'OK').length, [dashboardClaims]);
const bsCount = useMemo(() => dashboardClaims.filter((c) => c.status === 'BS').length, [dashboardClaims]);
const noCount = useMemo(() => dashboardClaims.filter((c) => c.status === 'NO').length, [dashboardClaims]);
const okRate = totalCount > 0 ? ((okCount / totalCount) * 100).toFixed(1) : '0.0';

// 월별 추이 데이터
const monthlyData = useMemo(() => {
const map = {};
dashboardClaims.forEach((c) => {
const m = String(c.month).padStart(2, '0') + '월';
if (!map[m]) map[m] = { month: m, 건수: 0, 금액백만원: 0 };
map[m].건수 += 1;
map[m].금액백만원 += (Number(c.amount) || 0) / 1000000;
});
return Object.values(map)
.sort((a, b) => a.month.localeCompare(b.month))
.map((item) => ({ ...item, 금액백만원: Number(item.금액백만원.toFixed(2)) }));
}, [dashboardClaims]);

// 사업장별 건수 분포 (국내-익산, 국내-옥천, 해외-익산, 해외-옥천, ROOT 고정 순서)
const siteCountData = useMemo(() => {
const map = {};
SITE_ORDER.forEach((s) => (map[s] = 0));
dashboardClaims.forEach((c) => {
const s = SITE_ORDER.includes(c.site) ? c.site : 'ROOT';
map[s] += 1;
});
return SITE_ORDER.map((name) => ({ name, value: map[name] }));
}, [dashboardClaims]);

// 사업장별 금액 분포 (동일 고정 순서)
const siteAmountData = useMemo(() => {
const map = {};
SITE_ORDER.forEach((s) => (map[s] = 0));
dashboardClaims.forEach((c) => {
const s = SITE_ORDER.includes(c.site) ? c.site : 'ROOT';
map[s] += Number(c.amount) || 0;
});
return SITE_ORDER.map((name) => ({ name, value: map[name] }));
}, [dashboardClaims]);

// 진행상황 필터 데이터
  const filteredProgressClaims = useMemo(() => {
    return claims.filter((c) => {
      const statusVal = String(c.status ?? c.claim_status ?? 'NO').trim();
      const modelVal = String(c.model ?? c.rep_model ?? c.platform ?? '').trim();
      const yearRaw = String(c.year ?? c.claim_year ?? '');
      const yearVal = yearRaw.replace(/[^0-9]/g, '');
      const monthRaw = String(c.month ?? c.claim_month ?? '');
      const monthMatch = monthRaw.match(/(\d{1,2})\s*월?$/) || monthRaw.match(/(\d{1,2})/);
      const monthVal = monthMatch ? monthMatch[1].padStart(2, '0') : '';

      if (progressStatusFilter !== 'ALL' && statusVal !== progressStatusFilter) return false;
      if (progressModelFilter !== '전체' && modelVal !== progressModelFilter) return false;
      if (progressYearFilter !== '전체' && yearVal !== String(progressYearFilter).replace(/[^0-9]/g, '')) return false;
      if (progressMonthFilter !== '전체' && monthVal !== String(progressMonthFilter).padStart(2, '0')) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          modelVal.toLowerCase().includes(q) ||
          String(c.site ?? c.buyer ?? '').toLowerCase().includes(q) ||
          String(c.symptom ?? c.issue_content ?? '').toLowerCase().includes(q) ||
          String(c.judgment_content ?? '').toLowerCase().includes(q) ||
          String(c.assignee ?? c.claim_number ?? '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [claims, progressStatusFilter, progressModelFilter, progressYearFilter, progressMonthFilter, searchQuery]);
  
// 기종 간 비교 데이터
const compareChartData = useMemo(() => {
const getStats = (model) => {
const list = model === '전체' ? claims : claims.filter((c) => c.model === model);
const count = list.length;
const amount = list.reduce((s, c) => s + (Number(c.amount) || 0), 0);
const ok = list.filter((c) => c.status === 'OK').length;
const bs = list.filter((c) => c.status === 'BS').length;
const no = list.filter((c) => c.status === 'NO').length;
return { model, count, amount, ok, bs, no, okRate: count ? Number(((ok / count) * 100).toFixed(1)) : 0 };
};
const base = getStats(compareBaseModel);
const target = getStats(compareTargetModel);
return [
{ metric: '총 건수', [compareBaseModel]: base.count, [compareTargetModel]: target.count },
{ metric: '미조치(NO)', [compareBaseModel]: base.no, [compareTargetModel]: target.no },
{ metric: 'B/S(별도)', [compareBaseModel]: base.bs, [compareTargetModel]: target.bs },
{ metric: '조치완료(OK)', [compareBaseModel]: base.ok, [compareTargetModel]: target.ok },
];
}, [claims, compareBaseModel, compareTargetModel]);

const pendingCount = useMemo(
() => pendingSignups.filter((item) => item.status === 'pending').length,
[pendingSignups]
);

const navItems = [
{ id: 'dashboard', label: '대시보드', desc: 'KPI 및 추이 요약', icon: LayoutDashboard },
{ id: 'progress', label: '클레임 진행상황', desc: '미조치·B/S·완료 관리', icon: ClipboardList },
{ id: 'compare', label: '기종 간 비교', desc: '전체 vs 기종 / 기종 vs 기종', icon: GitCompare },
{ id: 'table', label: '클레임 데이터 조회', desc: '필터·검색·상세', icon: Table2 },
{ id: 'admin', label: 'Admin 관리', desc: '인증·권한·가입 승인', icon: ShieldCheck },
];

const headerConfig = {
dashboard: {
title: '대시보드',
desc: '2026년 클레임 KPI 및 월별·사업장별 추이를 한눈에 확인합니다.',
options: ['전체 요약', '월별 추이만 보기', '사업장별 분포(건수)', '사업장별 분포(금액)'],
value: dashboardView,
onChange: setDashboardView,
},
progress: {
title: '클레임 진행상황',
desc: '미조치(NO), B/S(별도), 조치 완료(OK) 상태를 구분해 관리합니다.',
options: ['상태별 보드', '전체 목록'],
value: progressView,
onChange: setProgressView,
},
compare: {
title: '기종 간 비교',
desc: '전체 평균 또는 특정 기종과 다른 기종의 클레임 지표를 비교합니다.',
options: ['차트 + 비교표', '차트만 보기'],
value: compareView,
onChange: setCompareView,
},
table: {
title: '클레임 데이터 조회',
desc: '조건별 필터링·검색 및 Claim Data 입력/수정/삭제를 수행합니다.',
options: ['전체 테이블'],
value: '전체 테이블',
onChange: () => {},
},
admin: {
title: 'Admin 관리',
desc: 'Admin 전체 권한 관리, 일반 계정 입력 허용 및 가입 대기 승인 절차를 제공합니다.',
options: ['계정 인증 및 현황', '가입 대기', '계정 인증만 보기', '데이터 현황만 보기'],
value: adminView,
onChange: setAdminView,
},
}[activeTab];

const renderStatusBadge = (status) => {
if (status === 'OK') {
return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3 h-3" /> 조치 완료
        </span>
      );
}
if (status === 'BS') {
return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3 h-3" /> BS
        </span>
      );
}
return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3 h-3" /> 미조치
        </span>
      );
};

return (
  <div className="min-h-screen bg-slate-50 text-slate-900 flex">
    {/* 토스트 알림 */}
    {toast && (
      <div
        className={'fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg text-xs font-bold text-white transition-all ' + (toast.type === 'error' ? 'bg-rose-600' : 'bg-slate-900')}
      >
        {toast.message}
      </div>
    )}
  
  {/* 모바일 사이드바 오버레이 */}
  {mobileMenuOpen && (
    <div className="fixed inset-0 z-40 lg:hidden flex">
      <div className="fixed inset-0 bg-slate-900/40" onClick={() => setMobileMenuOpen(false)} />
      <aside className="relative w-72 max-w-[85vw] bg-white h-full border-r border-slate-200 p-4 flex flex-col gap-4 overflow-y-auto">
        <div className="flex items-center justify-between">
          <div className="font-extrabold text-sm text-blue-700">TYM Claim 2026</div>
          <button onClick={() => setMobileMenuOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100">
            <X className="w-4 h-4" />
          </button>
        </div>
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            if (item.id === 'progress') {
              return (
                <div key={item.id} className="space-y-1">
                  <div className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl ${active ? 'bg-blue-50 text-blue-700 font-bold' : 'text-slate-600 hover:bg-slate-50'}`}>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('progress');
                        setProgressStatusFilter('ALL');
                        setProgressTreeExpanded(true);
                        setMobileMenuOpen(false);
                      }}
                      className="flex items-center gap-3 flex-1 text-left"
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="text-xs">{item.label}</span>
                    </button>
                    <button type="button" onClick={() => setProgressTreeExpanded((p) => !p)} className="p-1">
                      <ChevronDown className={`w-3.5 h-3.5 transition-transform ${progressTreeExpanded ? '' : '-rotate-90'}`} />
                    </button>
                  </div>
                  {progressTreeExpanded && (
                    <div className="ml-5 pl-3 border-l-2 border-slate-200 space-y-1 text-xs">
                      {[
                        { code: 'NO', label: '미조치 (NO)', count: noCount, dot: 'bg-rose-500' },
                        { code: 'BS', label: 'B/S (별도)', count: bsCount, dot: 'bg-amber-500' },
                        { code: 'OK', label: '조치 완료 (OK)', count: okCount, dot: 'bg-emerald-500' },
                      ].map((sub) => (
                        <button
                          key={sub.code}
                          type="button"
                          onClick={() => {
                            setActiveTab('progress');
                            setProgressStatusFilter(sub.code);
                            setMobileMenuOpen(false);
                          }}
                          className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg ${
                            active && progressStatusFilter === sub.code ? 'bg-slate-100 font-bold' : 'text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <span className={`w-2 h-2 rounded-full ${sub.dot}`} />
                            {sub.label}
                          </span>
                          <span className="text-[10px] font-bold">{sub.count}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            }
            if (item.id === 'admin') {
              return (
                <div key={item.id} className="space-y-1">
                  <div className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl ${active ? 'bg-blue-50 text-blue-700 font-bold' : 'text-slate-600 hover:bg-slate-50'}`}>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('admin');
                        setAdminView('계정 인증 및 현황');
                        setAdminTreeExpanded(true);
                        setMobileMenuOpen(false);
                      }}
                      className="flex items-center gap-3 flex-1 text-left"
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="text-xs">{item.label}</span>
                    </button>
                    <button type="button" onClick={() => setAdminTreeExpanded((p) => !p)} className="p-1">
                      <ChevronDown className={`w-3.5 h-3.5 transition-transform ${adminTreeExpanded ? '' : '-rotate-90'}`} />
                    </button>
                  </div>
                  {adminTreeExpanded && (
                    <div className="ml-5 pl-3 border-l-2 border-slate-200 space-y-1 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('admin');
                          setAdminView('계정 인증 및 현황');
                          setMobileMenuOpen(false);
                        }}
                        className={`w-full text-left px-2.5 py-1.5 rounded-lg ${active && adminView !== '가입 대기' ? 'bg-indigo-50 text-indigo-700 font-bold' : 'text-slate-600 hover:bg-slate-50'}`}
                      >
                        계정 및 권한 설정
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('admin');
                          setAdminView('가입 대기');
                          setMobileMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg ${active && adminView === '가입 대기' ? 'bg-amber-50 text-amber-800 font-bold' : 'text-slate-600 hover:bg-slate-50'}`}
                      >
                        <span>가입 대기</span>
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800">{pendingCount}</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            }
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs ${
                  active ? 'bg-blue-50 text-blue-700 font-bold' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>
    </div>
  )}

  {/* 데스크톱 사이드바 */}
  <aside className={`hidden lg:flex flex-col bg-white border-r border-slate-200 transition-all duration-200 shrink-0 ${sidebarCollapsed ? 'w-20' : 'w-64'}`}>
    <div className="p-4 border-b border-slate-100 flex items-center justify-between">
      {!sidebarCollapsed && (
        <div>
          <div className="font-extrabold text-sm text-blue-700 tracking-tight">TYM Claim 2026</div>
          <div className="text-[10px] text-slate-400">{demoMode ? 'Demo 모드' : 'Supabase Live'}</div>
        </div>
      )}
      <button
        type="button"
        onClick={() => setSidebarCollapsed((c) => !c)}
        className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
      >
        {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
      </button>
    </div>

    <nav className="p-3 space-y-1 flex-1 overflow-y-auto">
      {navItems.map((item) => {
        const Icon = item.icon;
        const active = activeTab === item.id;
        if (item.id === 'progress') {
          return (
            <div key={item.id} className="space-y-1">
              <div
                className={`w-full flex items-center ${sidebarCollapsed ? 'justify-center px-2' : 'justify-between px-3.5'} py-2.5 rounded-xl transition-all ${
                  active
                    ? 'bg-gradient-to-r from-blue-50 to-indigo-50/70 text-blue-700 font-bold border border-blue-200/80'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-medium'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('progress');
                    setProgressStatusFilter('ALL');
                    setProgressTreeExpanded(true);
                  }}
                  title={sidebarCollapsed ? item.label : undefined}
                  className={`flex items-center ${sidebarCollapsed ? 'justify-center' : 'gap-3 flex-1 min-w-0 text-left'} cursor-pointer`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-blue-600' : 'text-slate-400'}`} />
                  {!sidebarCollapsed && (
                    <div className="min-w-0">
                      <div className="text-xs truncate">{item.label}</div>
                      <div className="text-[10px] text-slate-400 truncate">{item.desc}</div>
                    </div>
                  )}
                </button>
                {!sidebarCollapsed && (
                  <button
                    type="button"
                    onClick={() => setProgressTreeExpanded((prev) => !prev)}
                    className="p-1 rounded-md hover:bg-blue-100/70 text-slate-500 cursor-pointer"
                  >
                    <ChevronDown className={`w-3.5 h-3.5 transition-transform ${progressTreeExpanded ? 'rotate-0' : '-rotate-90'}`} />
                  </button>
                )}
              </div>
              {!sidebarCollapsed && progressTreeExpanded && (
                <div className="ml-5 pl-3 border-l-2 border-slate-200 space-y-1">
                  {[
                    { code: 'NO', label: '미조치 (NO)', count: noCount, dot: 'bg-rose-500' },
                    { code: 'BS', label: 'B/S (별도)', count: bsCount, dot: 'bg-amber-500' },
                    { code: 'OK', label: '조치 완료 (OK)', count: okCount, dot: 'bg-emerald-500' },
                  ].map((sub) => (
                    <button
                      key={sub.code}
                      type="button"
                      onClick={() => {
                        setActiveTab('progress');
                        setProgressStatusFilter(sub.code);
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                        active && progressStatusFilter === sub.code
                          ? 'bg-slate-100 text-slate-900 font-bold'
                          : 'text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <span className={`w-2 h-2 rounded-full ${sub.dot} shrink-0`} />
                        <span className="truncate">{sub.label}</span>
                      </span>
                      <span className="text-[10px] font-bold text-slate-500">{sub.count}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        }

        if (item.id === 'admin') {
          return (
            <div key={item.id} className="space-y-1">
              <div
                className={`w-full flex items-center ${sidebarCollapsed ? 'justify-center px-2' : 'justify-between px-3.5'} py-2.5 rounded-xl transition-all ${
                  active
                    ? 'bg-gradient-to-r from-blue-50 to-indigo-50/70 text-blue-700 font-bold border border-blue-200/80'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-medium'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('admin');
                    setAdminTreeExpanded(true);
                    setAdminView('계정 인증 및 현황');
                  }}
                  title={sidebarCollapsed ? item.label : undefined}
                  className={`flex items-center ${sidebarCollapsed ? 'justify-center' : 'gap-3 flex-1 min-w-0 text-left'} cursor-pointer`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-blue-600' : 'text-slate-400'}`} />
                  {!sidebarCollapsed && (
                    <div className="min-w-0">
                      <div className="text-xs truncate">{item.label}</div>
                      <div className="text-[10px] text-slate-400 truncate">{item.desc}</div>
                    </div>
                  )}
                </button>
                {!sidebarCollapsed && (
                  <button
                    type="button"
                    onClick={() => setAdminTreeExpanded((prev) => !prev)}
                    className="p-1 rounded-md hover:bg-blue-100/70 text-slate-500 cursor-pointer"
                  >
                    <ChevronDown className={`w-3.5 h-3.5 transition-transform ${adminTreeExpanded ? 'rotate-0' : '-rotate-90'}`} />
                  </button>
                )}
              </div>
              {!sidebarCollapsed && adminTreeExpanded && (
                <div className="ml-5 pl-3 border-l-2 border-slate-200 space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('admin');
                      setAdminView('계정 인증 및 현황');
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                      active && adminView !== '가입 대기'
                        ? 'bg-indigo-50 text-indigo-700 font-bold border border-indigo-200/70'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span>계정 및 권한 설정</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('admin');
                      setAdminView('가입 대기');
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                      active && adminView === '가입 대기'
                        ? 'bg-amber-50 text-amber-800 font-bold border border-amber-200/70'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                      <span className="truncate">가입 대기</span>
                    </span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 ml-1">
                      {pendingCount}
                    </span>
                  </button>
                </div>
              )}
            </div>
          );
        }

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveTab(item.id)}
            title={sidebarCollapsed ? item.label : undefined}
            className={`w-full flex items-center ${sidebarCollapsed ? 'justify-center px-2' : 'gap-3 px-3.5 text-left'} py-2.5 rounded-xl transition-all cursor-pointer ${
              active
                ? 'bg-gradient-to-r from-blue-50 to-indigo-50/70 text-blue-700 font-bold border border-blue-200/80'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-medium'
            }`}
          >
            <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-blue-600' : 'text-slate-400'}`} />
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <div className="text-xs truncate">{item.label}</div>
                <div className="text-[10px] text-slate-400 truncate">{item.desc}</div>
              </div>
            )}
          </button>
        );
      })}
    </nav>

    {!sidebarCollapsed && (
      <div className="p-3 border-t border-slate-100">
        <button
          type="button"
          onClick={openCreateModal}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Claim Data 입력
        </button>
      </div>
    )}
  </aside>

  {/* 메인 콘텐츠 */}
  <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 space-y-6">
    {/* 상단 헤더 */}
    <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-2xl border border-slate-200 px-5 py-4 shadow-sm">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-600"
        >
          <Menu className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-lg font-extrabold text-slate-900">{headerConfig.title}</h1>
          <p className="text-xs text-slate-500 mt-0.5">{headerConfig.desc}</p>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <span className="text-xs font-semibold text-slate-500">보기 항목</span>
        <select
          value={headerConfig.value}
          onChange={(e) => headerConfig.onChange(e.target.value)}
          className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700"
        >
          {headerConfig.options.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      </div>
    </header>

    {/* ========================================== */}
    {/* 뷰 1: 대시보드                              */}
    {/* ========================================== */}
    {activeTab === 'dashboard' && (
      <div className="space-y-6">
        {/* 빠른 입력 배너 */}
        <div className="rounded-2xl bg-gradient-to-r from-indigo-600 via-blue-600 to-sky-600 p-6 text-white shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-bold tracking-wider mb-2">
              QUICK ACTION
            </span>
            <h2 className="text-lg font-extrabold">새로운 클레임이 발생했나요?</h2>
            <p className="text-xs text-blue-100 mt-1">
              엑셀 없이 웹 대시보드에서 바로 Claim Data를 등록하고 Supabase에 반영하세요.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white text-blue-700 text-xs font-extrabold hover:bg-blue-50 shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Claim Data 입력
          </button>
        </div>

        {/* KPI 카드 4종 */}
        {dashboardView === '전체 요약' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <p className="text-xs font-semibold text-slate-500">총 클레임 건수</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-2">
                {totalCount.toLocaleString('ko-KR')}건
              </p>
              <p className="text-[11px] text-slate-400 mt-1">2026년 01월 ~ 10월 기준</p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <p className="text-xs font-semibold text-slate-500">총 발생 금액</p>
              <p className="text-2xl font-extrabold text-blue-600 mt-2">
                ₩{totalAmount.toLocaleString('ko-KR')}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">누적 클레임 비용</p>
            </div>

            <div className="bg-white rounded-2xl border border-blue-200 p-5 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-blue-700">기종 선택 조회</p>
                <select
                  value={selectedDashboardModel}
                  onChange={(e) => setSelectedDashboardModel(e.target.value)}
                  className="px-2 py-1 rounded-lg border border-blue-200 bg-blue-50 text-xs font-bold text-blue-800"
                >
                  {modelOptions.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <p className="text-2xl font-extrabold text-blue-700 mt-2">
                {totalCount.toLocaleString('ko-KR')}건
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                {selectedDashboardModel === '전체' ? '전체 기종 데이터 표시 중' : `${selectedDashboardModel} 기종 표시 중`}
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <p className="text-xs font-semibold text-slate-500">개선 완료율 (OK)</p>
              <p className="text-2xl font-extrabold text-emerald-600 mt-2">{okRate}%</p>
              <p className="text-[11px] text-slate-400 mt-1">
                완료 {okCount} / B/S {bsCount} / 미조치 {noCount}
              </p>
            </div>
          </div>
        )}

        {/* 차트 영역 */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {(dashboardView === '전체 요약' || dashboardView === '월별 추이만 보기') && (
            <div className={`${dashboardView === '월별 추이만 보기' ? 'xl:col-span-12' : 'xl:col-span-6'} bg-white rounded-2xl border border-slate-200 p-6 shadow-sm`}>
              <h3 className="text-sm font-bold text-slate-900 mb-4">월별 클레임 건수 및 금액 추이 (단위: 백만원)</h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={monthlyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis yAxisId="left" tick={{ fontSize: 11 }} />
                    <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Line yAxisId="left" type="monotone" dataKey="건수" stroke="#2563eb" strokeWidth={2.5} dot={{ r: 4 }} />
                    <Line yAxisId="right" type="monotone" dataKey="금액백만원" name="금액(백만원)" stroke="#10b981" strokeWidth={2.5} dot={{ r: 4 }} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {(dashboardView === '전체 요약' || dashboardView === '사업장별 분포(건수)') && (
            <div className={`${dashboardView === '사업장별 분포(건수)' ? 'xl:col-span-12' : 'xl:col-span-3'} bg-white rounded-2xl border border-slate-200 p-6 shadow-sm`}>
              <h3 className="text-sm font-bold text-slate-900 mb-4">사업장별 클레임 분포</h3>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={siteCountData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={2}
                    >
                      {siteCountData.map((entry) => (
                        <Cell key={entry.name} fill={SITE_COLORS[entry.name] || '#94a3b8'} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val) => [`${Number(val).toLocaleString('ko-KR')}건`, '건수']} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap justify-center gap-x-3 gap-y-1.5 mt-2 text-[11px] font-medium text-slate-600">
                {SITE_ORDER.map((site) => (
                  <span key={site} className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: SITE_COLORS[site] }} />
                    {site}
                  </span>
                ))}
              </div>
            </div>
          )}

          {(dashboardView === '전체 요약' || dashboardView === '사업장별 분포(금액)') && (
            <div className={`${dashboardView === '사업장별 분포(금액)' ? 'xl:col-span-12' : 'xl:col-span-3'} bg-white rounded-2xl border border-slate-200 p-6 shadow-sm`}>
              <h3 className="text-sm font-bold text-slate-900 mb-4">사업장별 클레임 분포(금액)</h3>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={siteAmountData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={2}
                    >
                      {siteAmountData.map((entry) => (
                        <Cell key={entry.name} fill={SITE_COLORS[entry.name] || '#94a3b8'} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val) => [`₩${Number(val).toLocaleString('ko-KR')}`, '금액']} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap justify-center gap-x-3 gap-y-1.5 mt-2 text-[11px] font-medium text-slate-600">
                {SITE_ORDER.map((site) => (
                  <span key={site} className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: SITE_COLORS[site] }} />
                    {site}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    )}

    {/* ========================================== */}
    {/* 뷰 2: 클레임 진행상황                       */}
    {/* ========================================== */}
    {activeTab === 'progress' && (
      <div className="space-y-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="기종, 사업장, 증상, 담당자 검색..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>
          <select value={progressStatusFilter} onChange={(e) => setProgressStatusFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white">
            <option value="ALL">전체 상태</option>
            <option value="NO">미조치 (NO)</option>
            <option value="BS">B/S (별도)</option>
            <option value="OK">조치 완료 (OK)</option>
          </select>
          <select value={progressModelFilter} onChange={(e) => setProgressModelFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white">
            {modelOptions.map((m) => (
              <option key={m} value={m}>기종: {m}</option>
            ))}
          </select>
          <select value={progressYearFilter} onChange={(e) => setProgressYearFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white">
            {yearOptions.map((y) => (
              <option key={y} value={y}>년도: {y}</option>
            ))}
          </select>
          <select value={progressMonthFilter} onChange={(e) => setProgressMonthFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white">
            {monthOptions.map((m) => (
              <option key={m} value={m}>월: {m}</option>
            ))}
          </select>
          <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-700 text-xs font-bold cursor-pointer hover:bg-indigo-100">
            <Upload className="w-3.5 h-3.5" /> CSV 업로드
            <input type="file" accept=".csv" className="hidden" onChange={handleCsvUpload} />
          </label>
        </div>

        {progressView === '상태별 보드' ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {STATUS_OPTIONS.map((col) => {
              const items = filteredProgressClaims.filter((c) => c.status === col.value);
              return (
                <div key={col.value} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <h3 className="text-sm font-bold text-slate-800">{col.label}</h3>
                    <span className="text-xs font-extrabold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                      {items.length}건
                    </span>
                  </div>
                  <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
                    {items.map((item) => (
                      <div key={item.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1.5 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-extrabold text-slate-900">{item.model}</span>
                          <span className="text-[11px] font-semibold text-slate-500">{item.site}</span>
                        </div>
                        <p className="text-slate-700 font-medium">{item.symptom}</p>
                        <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                          <span>담당: {item.assignee || '-'}</span>
                          <span className="font-bold text-blue-700">₩{Number(item.amount || 0).toLocaleString('ko-KR')}</span>
                        </div>
                      </div>
                    ))}
                    {items.length === 0 && (
                      <p className="text-center text-xs text-slate-400 py-8">해당 상태 데이터가 없습니다.</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
            <table className="w-full text-xs text-left whitespace-nowrap">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">상태</th>
                  <th className="px-4 py-3">년/월</th>
                  <th className="px-4 py-3">사업장</th>
                  <th className="px-4 py-3">기종</th>
                  <th className="px-4 py-3">증상</th>
                  <th className="px-4 py-3">조치내용</th>
                  <th className="px-4 py-3 text-right">금액</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProgressClaims.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">{renderStatusBadge(c.status)}</td>
                    <td className="px-4 py-3">{c.year}-{String(c.month).padStart(2, '0')}</td>
                    <td className="px-4 py-3 font-medium">{c.site}</td>
                    <td className="px-4 py-3 font-bold">{c.model}</td>
                    <td className="px-4 py-3">{c.symptom}</td>
                    <td className="px-4 py-3 text-slate-500">{c.action}</td>
                    <td className="px-4 py-3 text-right font-bold">₩{Number(c.amount || 0).toLocaleString('ko-KR')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    )}

    {/* ========================================== */}
    {/* 뷰 3: 기종 간 비교                          */}
    {/* ========================================== */}
    {activeTab === 'compare' && (
      <div className="space-y-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-bold text-slate-600">기준:</span>
            <select value={compareBaseModel} onChange={(e) => setCompareBaseModel(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
              {modelOptions.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
          <span className="text-xs font-extrabold text-slate-400">VS</span>
          <div className="flex items-center gap-2 text-xs">
            <span className="font-bold text-slate-600">비교 기종:</span>
            <select value={compareTargetModel} onChange={(e) => setCompareTargetModel(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 font-bold">
              {modelOptions.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 mb-4">{compareBaseModel} vs {compareTargetModel} 건수 비교</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={compareChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="metric" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey={compareBaseModel} fill="#3b82f6" radius={[6, 6, 0, 0]} />
                <Bar dataKey={compareTargetModel} fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    )}

    {/* ========================================== */}
    {/* 뷰 4: 클레임 데이터 조회                    */}
    {/* ========================================== */}
    {activeTab === 'table' && (
      <div className="space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="기종, 사업장, 증상 검색..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> 신규 입력
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
          <table className="w-full text-xs text-left whitespace-nowrap">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">년/월</th>
                <th className="px-4 py-3">사업장</th>
                <th className="px-4 py-3">기종</th>
                <th className="px-4 py-3">상태</th>
                <th className="px-4 py-3">증상</th>
                <th className="px-4 py-3 text-right">발생금액</th>
                <th className="px-4 py-3 text-center">관리</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredProgressClaims.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">{c.year}-{String(c.month).padStart(2, '0')}</td>
                  <td className="px-4 py-3 font-medium">{c.site}</td>
                  <td className="px-4 py-3 font-bold text-slate-900">{c.model}</td>
                  <td className="px-4 py-3">{renderStatusBadge(c.status)}</td>
                  <td className="px-4 py-3">{c.symptom}</td>
                  <td className="px-4 py-3 text-right font-bold">₩{Number(c.amount || 0).toLocaleString('ko-KR')}</td>
                  <td className="px-4 py-3 text-center">
                    <div className="inline-flex items-center gap-1.5">
                      <button onClick={() => openEditModal(c)} className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-600 cursor-pointer" title="수정">
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => handleDeleteClaim(c)} className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 cursor-pointer" title="삭제">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    )}

    {/* ========================================== */}
    {/* 뷰 5: Admin 관리 & 가입 대기 승인           */}
    {/* ========================================== */}
    {activeTab === 'admin' && (
      <div className="space-y-6">
        {adminView === '가입 대기' ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">가입 대기 승인 관리</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  신규 계정은 관리자 승인 후 입력/조회 권한이 부여됩니다. (Admin 계정은 항상 전체 권한 보유)
                </p>
              </div>
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                대기 중 {pendingCount}건
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left whitespace-nowrap">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">이름</th>
                    <th className="px-4 py-3">이메일</th>
                    <th className="px-4 py-3">부서</th>
                    <th className="px-4 py-3">신청 권한</th>
                    <th className="px-4 py-3">신청일시</th>
                    <th className="px-4 py-3">상태</th>
                    <th className="px-4 py-3 text-right">승인 절차</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pendingSignups.map((reqItem) => (
                    <tr key={reqItem.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-bold text-slate-900">{reqItem.name}</td>
                      <td className="px-4 py-3 font-mono text-slate-700">{reqItem.email}</td>
                      <td className="px-4 py-3">{reqItem.dept}</td>
                      <td className="px-4 py-3 uppercase font-semibold text-indigo-700">
                        {reqItem.approvedRole || reqItem.requestedRole}
                      </td>
                      <td className="px-4 py-3 text-slate-500">{reqItem.requestedAt}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full font-bold ${
                            reqItem.status === 'approved'
                              ? 'bg-emerald-50 text-emerald-700'
                              : reqItem.status === 'rejected'
                              ? 'bg-rose-50 text-rose-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {reqItem.status === 'approved' ? '승인 완료' : reqItem.status === 'rejected' ? '반려됨' : '가입 대기'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {reqItem.status === 'pending' ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleApproveSignup(reqItem, 'editor')}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold hover:bg-emerald-700 cursor-pointer"
                            >
                              입력권한 승인
                            </button>
                            <button
                              type="button"
                              onClick={() => handleApproveSignup(reqItem, 'admin')}
                              className="px-2.5 py-1.5 rounded-lg bg-indigo-600 text-white font-bold hover:bg-indigo-700 cursor-pointer"
                            >
                              Admin 승인
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRejectSignup(reqItem)}
                              className="px-2.5 py-1.5 rounded-lg border border-rose-200 text-rose-600 font-semibold hover:bg-rose-50 cursor-pointer"
                            >
                              반려
                            </button>
                          </div>
                        ) : (
                          <span className="text-slate-400">처리 완료</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {(adminView === '계정 인증 및 현황' || adminView === '계정 인증만 보기') && (
              <div className={`${adminView === '계정 인증만 보기' ? 'lg:col-span-3' : ''} bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5`}>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-blue-600" /> Admin 계정 인증
                  </h3>
                  {user ? (
                    <div className="space-y-3 text-xs">
                      <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800">
                        <p className="font-bold">로그인됨: {user.email}</p>
                        <p className="mt-1">
                          권한: <span className="uppercase font-extrabold">{user.role}</span>
                          {user.role === 'admin' && ' (전체 권한)'}
                        </p>
                      </div>
                      <button onClick={handleLogout} className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer">
                        <LogOut className="w-4 h-4" /> 로그아웃
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleLogin} className="space-y-3 text-xs">
                      <input type="email" required value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} placeholder="admin@company.com" className="w-full px-3 py-2 border border-slate-200 rounded-lg" />
                      <input type="password" required value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} placeholder="비밀번호" className="w-full px-3 py-2 border border-slate-200 rounded-lg" />
                      <button type="submit" disabled={loading} className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-700 cursor-pointer">
                        <LogIn className="w-4 h-4" /> 로그인
                      </button>
                    </form>
                  )}
                </div>

                <form onSubmit={handleRequestSignup} className="pt-4 border-t border-slate-100 space-y-2.5 text-xs">
                  <h4 className="font-bold text-slate-800">신규 계정 가입 신청</h4>
                  <input type="text" value={signupForm.name} onChange={(e) => setSignupForm({ ...signupForm, name: e.target.value })} placeholder="이름" className="w-full px-3 py-2 border border-slate-200 rounded-lg" />
                  <input type="email" value={signupForm.email} onChange={(e) => setSignupForm({ ...signupForm, email: e.target.value })} placeholder="사내 이메일" className="w-full px-3 py-2 border border-slate-200 rounded-lg" />
                  <div className="grid grid-cols-2 gap-2">
                    <input type="text" value={signupForm.dept} onChange={(e) => setSignupForm({ ...signupForm, dept: e.target.value })} placeholder="부서" className="w-full px-3 py-2 border border-slate-200 rounded-lg" />
                    <select value={signupForm.requestedRole} onChange={(e) => setSignupForm({ ...signupForm, requestedRole: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white">
                      <option value="editor">일반 입력 (editor)</option>
                      <option value="admin">관리자 (admin)</option>
                    </select>
                  </div>
                  <button type="submit" className="w-full py-2 rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-700 font-bold hover:bg-indigo-100 cursor-pointer">
                    가입 신청 제출
                  </button>
                </form>
              </div>
            )}

            {(adminView === '계정 인증 및 현황' || adminView === '데이터 현황만 보기') && (
              <div className={`${adminView === '데이터 현황만 보기' ? 'lg:col-span-3' : 'lg:col-span-2'} bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5`}>
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Database className="w-4 h-4 text-indigo-600" /> Supabase 연결 설정
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <input value={sbUrl} onChange={(e) => setSbUrl(e.target.value)} placeholder="SUPABASE_URL (https://xxx.supabase.co)" className="px-3 py-2 border border-slate-200 rounded-lg" />
                  <input value={sbKey} onChange={(e) => setSbKey(e.target.value)} placeholder="SUPABASE_ANON_KEY" className="px-3 py-2 border border-slate-200 rounded-lg" />
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      localStorage.setItem('sb_url', sbUrl);
                      localStorage.setItem('sb_key', sbKey);
                      fetchClaimsFromSupabase(sbUrl, sbKey);
                    }}
                    className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 cursor-pointer"
                  >
                    연결 및 전체 불러오기
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdminView('가입 대기')}
                    className="px-4 py-2 rounded-xl border border-amber-200 bg-amber-50 text-amber-800 text-xs font-bold hover:bg-amber-100 cursor-pointer"
                  >
                    가입 대기 승인 ({pendingCount})
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    )}
  </main>

  {/* Claim 입력/수정 모달 */}
  {showFormModal && (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <form onSubmit={handleSaveClaim} className="bg-white rounded-2xl w-full max-w-lg p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-base font-bold text-slate-900">
            {editingClaim ? 'Claim Data 수정' : '신규 Claim Data 입력'}
          </h3>
          <button type="button" onClick={() => setShowFormModal(false)} className="p-1 rounded-lg hover:bg-slate-100">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block font-semibold mb-1">년도</label>
            <input value={formData.year} onChange={(e) => setFormData({ ...formData, year: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg" />
          </div>
          <div>
            <label className="block font-semibold mb-1">월</label>
            <input value={formData.month} onChange={(e) => setFormData({ ...formData, month: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg" />
          </div>
          <div>
            <label className="block font-semibold mb-1">사업장</label>
            <select value={formData.site} onChange={(e) => setFormData({ ...formData, site: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white">
              {SITE_ORDER.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold mb-1">상태</label>
            <select value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white">
              {STATUS_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold mb-1">기종 *</label>
            <input value={formData.model} onChange={(e) => setFormData({ ...formData, model: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg" />
            {formErrors.model && <p className="text-rose-500 mt-1">{formErrors.model}</p>}
          </div>
          <div>
            <label className="block font-semibold mb-1">발생 금액 (원)</label>
            <input type="number" value={formData.amount} onChange={(e) => setFormData({ ...formData, amount: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg" />
          </div>
        </div>
        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold mb-1">증상 *</label>
            <input value={formData.symptom} onChange={(e) => setFormData({ ...formData, symptom: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg" />
            {formErrors.symptom && <p className="text-rose-500 mt-1">{formErrors.symptom}</p>}
          </div>
          <div>
            <label className="block font-semibold mb-1">조치 내용</label>
            <input value={formData.action} onChange={(e) => setFormData({ ...formData, action: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg" />
          </div>
          <div>
            <label className="block font-semibold mb-1">담당자</label>
            <input value={formData.assignee} onChange={(e) => setFormData({ ...formData, assignee: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg" />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={() => setShowFormModal(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">
            취소
          </button>
          <button type="submit" className="px-5 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700">
            저장
          </button>
        </div>
      </form>
    </div>
  )}
</div>
);
}
