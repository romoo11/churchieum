# 교회이음 목양수첩 — 작업 안내

"한 사람 한 사람을 기억하고 돌보기 위한 목양 수첩." 교인 개인정보와 긴밀 기도를 다루는 앱이므로 **권한과 개인정보 보호가 가장 중요하다.**

> 이 저장소는 **공개 저장소**다. 이 파일을 포함해 저장소에 들어가는 어떤 파일에도 실제 교인 정보, 백업, 비밀번호, 내부 문서를 넣지 않는다.

## 1. 말하는 방식
- 대표(앱 주인)와는 **영어·개발 용어 대신 쉬운 우리말**로 이야기한다.
  - 배포 → 올리기, 커밋 → 올린 기록, 컴포넌트 → 화면, RLS → 서버 보호 규칙
- 코드 주석도 지금처럼 우리말로 쓴다.

## 2. 구조
- 사이트: `churchieum.co.kr` (GitHub Pages, `CNAME` 파일로 연결)
- 휴대폰 홈 화면에 설치하는 웹앱 (`manifest.webmanifest`)
- **앱 전체가 `index.html` 한 파일**이다 (약 8천 줄). 빌드 과정 없음.
  - React 18 + 브라우저 안 Babel(`<script type="text/babel">`), 모두 CDN에서 불러온다.
  - 서버: Supabase (로그인, 자료 저장). 접속 주소와 공개 키(anon key)는 `index.html` 안에 있다. 공개용 키라 괜찮지만, **실제 보호는 서버 보호 규칙(RLS)이 맡는다.**
- `privacy.html`: 개인정보처리방침
- 큰 파일이므로 통째로 읽지 말고 `grep`으로 찾아 필요한 부분만 읽고 고친다.

### 판 번호
- `index.html` 안 `const APP_VER = "10.23";` — **고칠 때마다 올린다.** 로그인 화면 맨 아래에 보인다.

### 서버 표와 함수 (Supabase)
- 표: `members`(교인), `attendance`(출석), `attendance_log`, `settings`(교회별 설정), `church_users`(사용자·권한), `churches`, `owner_log`
- 함수(rpc): `att_mark`, `bulk_save_members`, `can_create_church`, `claim_admin`, `create_church`, `delete_church`, `delete_my_account`, `is_app_owner`, `join_church`, `my_account_check`, `owner_note`, `owner_overview`, `set_help`

### 주요 화면 (index.html 안 함수 이름)
- 들어가기: `Root` → `Gate`/`Auth`/`NewPassword`/`Pending`/`ChurchPicker`/`Setup` → `App`
- 여덟 화면: 홈 `Home` · 교인 `MemberList`/`MemberDetail`/`MemberForm` · 출석 `Attendance`/`AttLog` · 달력 `Calendar` · 심방 `Visits` · 중보기도 `Prayers` · 사용자 `Team` · 설정 `ChurchConfig`
- 인쇄: `PrintCenter`와 `Pr…` 화면들
- 기타: `BackupPanel`, `ExcelSheet`, `BulkPhotos`, `HelpPanel`, `OwnerBoard`(앱 주인용)

## 3. 권한 (계정 종류)
| 계정 | 담당 값 예 |
|---|---|
| 관리자 | admin |
| 교역자 (수정 / 열람) | `PASTOR:w`, `PASTOR:r` |
| 장로 (열람) | `ELDER:r` |
| 총선교회장 | `SOK_F_ALL:w` |
| 속장 | `여3:w` 같은 속 이름 |
| 교사 | `S_부서:w` |
| 출석 체크만 | `ATT_ONLY` |
| 긴밀 기도 보기 | `SECRET_ALL` |
| 심방 전체 보기 | `VISIT_ALL` |
| 승인 대기 | role=`pending` |

지켜야 할 원칙:
- 맡은 범위 밖 교인은 명부·출석·달력 생일·검색 어디에도 나오지 않는다.
- **긴밀 기도**는 관리자와 `SECRET_ALL`만 본다. 목록, 건수, 홈 "새로 올라온 것", 거르기 단추에도 드러나면 안 된다.
- **남의 심방**은 `VISIT_ALL`이 없으면 보이지 않는다 (자기가 쓴 것만).
- 장기결석자는 관리자·교역자만 본다.
- 출석 체크만 담당에게는 이름 말고 신상(전화·주소·생일·가족)이 보이지 않는다.
- 열람 담당에게는 수정·삭제 단추가 없다. 관리 기능(사용자·설정·백업·엑셀·교회 지우기)은 관리자만 쓴다.
- 승인 대기·담당 없음 계정에는 교인 자료가 하나도 보이지 않는다.
- 역할 값에 **viewer를 쓰지 않는다** (승인은 `editor`).

## 4. 고칠 때 원칙
- **자료가 이상해도 화면이 멈추면 안 된다.** 숫자/글자 섞임, 빈 값, 배열이 아닌 목록, 겹치는 id 등을 늘 방어한다. (예: 10.23 — 기도·심방의 글자 칸에 숫자가 들어 있어 앱이 통째로 안 열린 문제)
- 교회이음을 고치면 **성산교회판(`romoo11/Churchmember`)에도 해당하는지** 따져 보고, 해당하면 함께 고친다.
- 비밀번호 재설정 돌아갈 주소(`redirectTo`)에 `#`을 넣지 않는다.
- 시험·홍보 자료는 지어낸 이름과 `010-0000-####` 번호만 쓴다.

## 5. 올리기 규칙
- **대표의 "오케이"를 받기 전에는 절대 올리지(push) 않는다.** 순서는 `/올리기전`(churchieum-release 스킬)을 따른다.
- 권한·심방·기도·사용자 쪽을 고쳤으면 `/깨뜨려봐`(churchieum-redteam 스킬) 계정별 점검도 한다.
- 올리기 직전 확인:
  - `CNAME`을 지우거나 바꾸지 않았는가
  - 교인 명단, 백업(.json), SQL, 엑셀, 실제 개인정보가 담긴 파일이 없는가
- 올린 기록 메시지: 무엇을 고쳤는지 우리말 한 줄 + 판 번호 (예: `인쇄의 중보기도에서 같은 분의 기도 제목을 한 칸에 모으기 (10.23)`)

## 6. 이 저장소 밖에 있는 문서
아래 문서는 claude.ai 프로젝트에 있고 이 저장소에는 없다. 필요하면 대표에게 내용을 붙여 달라고 한다 (공개 저장소이므로 그대로 올리지 않는다).
- 최신 인계문서 (`교우이음_인계문서_2026-10-05.md` 이후판) — 4장 권한 구조, 10장 가짜 서버로 시험하는 방법
- `claude/올리기_규칙.md` — 올린 판 기록

## 7. 관련 저장소
- 성산교회판 `romoo11/Churchmember`
- 묵상이음 `romoo11/meditation-ieum`
- 설교이음 `romoo11/SermonMap`
- 회계이음 `romoo11/ChurchLedger`
