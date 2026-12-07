# 잉나맵 · IngNaMap

**여행지 연구 걱정 더 이상 NO!!** — 광고 없는 현지인의 숨은 장소. 여행 준비는 10분이면 충분해요.
Hidden local places, no ads. Plan your trip in 10 minutes.

**사이트: https://hanalinaed-design.github.io/Offmap/**

휴대폰과 컴퓨터에서 모두 쓰는 웹앱입니다. 빌드 과정 없이 파일을 고치고 커밋하면 1~2분 뒤 사이트에 반영돼요.

## 파일 구조

| 파일 | 내용 | 누가 고치나 |
| --- | --- | --- |
| `js/places.js` | 장소 카드, 팀 추천 코스, 예시 리뷰, 광고 | 기획·콘텐츠 |
| `js/i18n.js` | 화면 문구 5개 언어 (EN · KO · ZH · JA · RU) | 누구나 |
| `css/style.css` | 색, 글꼴, 레이아웃 (liquid glass) | 디자인 |
| `js/config.js` | Supabase·AI 연결 설정 | 개발 |
| `js/app.js` | 화면과 동작 | 개발 |
| `js/backend.js` | 로그인·공유 데이터·AI 연결 | 개발 |
| `supabase/schema.sql` | 데이터베이스와 접근 규칙 | 개발 (한 번만 실행) |
| `supabase/functions/ai/` | AI 번역·질문·코스 함수 | 개발 |

## 장소 추가하기 (GitHub 웹에서 바로)

1. GitHub에서 `js/places.js` 열기 → 연필 아이콘(Edit).
2. `PLACES` 안의 장소 블록 `{ ... },` 하나를 복사해 붙여넣기.
3. `id`를 새 이름으로 바꾸고 내용 수정 (파일 맨 위에 각 항목 설명이 있어요).
4. **Commit changes** → 1~2분 뒤 사이트에 반영.

해시태그와 검색어는 `js/tags.js`에 있어요. 장소에 해시태그가 자동으로 붙고(카테고리·태그·설명 속 단어), 직접 붙이려면 장소에 `hashtags: ["view", "photo"]`를 넣으면 돼요. 검색어("좋은 풍경", "хороший пейзаж", "风景" 등)를 더 알아듣게 하려면 해당 해시태그의 `search` 목록에 단어를 추가하세요.

문구를 바꾸려면 `js/i18n.js`에서 같은 방법으로 고치면 돼요. 순서는 항상 `[English, 한국어, 中文, 日本語, Русский]`.

## 사이트 공개하기 (GitHub Pages, 무료)

1. 저장소 **Settings → Pages**.
2. **Source: Deploy from a branch**, Branch: `main`, 폴더 `/ (root)` → Save.
3. 1~2분 뒤 주소: `https://<깃허브 아이디>.github.io/offmap/`

여기까지만 해도 사이트는 완전히 작동해요. 다만 포인트·저장·리뷰가 **각자의 브라우저에만** 저장됩니다(기기 모드).

## 진짜 로그인과 공유 리뷰 켜기 (Supabase, 무료 플랜)

1. [supabase.com](https://supabase.com)에서 새 프로젝트 만들기.
2. **SQL Editor**에 `supabase/schema.sql` 내용을 붙여넣고 Run.
3. **Authentication → Providers → Google** 켜기. Google Cloud Console에서 OAuth 클라이언트를 만들어 Client ID/Secret 입력 (Supabase 화면에 나오는 Callback URL을 Google 쪽 "승인된 리디렉션 URI"에 넣기).
4. **Authentication → URL Configuration**: Site URL과 Redirect URLs에 `https://<아이디>.github.io/offmap/` 추가.
5. **Project Settings → API**에서 Project URL과 `anon` key를 복사해 `js/config.js`에 붙여넣고 커밋.

이제 Google 로그인, 모두가 보는 리뷰, 기기 간 포인트·저장 동기화가 켜져요.

## AI 기능 켜기 (선택)

번역, "이 장소에 대해 묻기", AI 검색, AI 코스 짜기.

```
npm i -g supabase
supabase login
supabase link --project-ref <프로젝트 ref>
supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
supabase functions deploy ai
```

그다음 `js/config.js`의 `AI_FUNCTION`에 `"ai"`를 넣고 커밋. 로그인한 사람만 AI를 쓸 수 있어요(비용 보호).

## 아직 테스트 모드인 것

- 포인트 충전(30P ₩3,000 / 100P ₩9,900)은 **테스트 모드**예요. 실제 결제는 토스페이먼츠나 Stripe를 연결해야 하고, 결제 확인은 서버(Supabase Edge Function)에서 해야 안전해요.
- 영수증 인증은 "첨부함" 표시만 저장해요. 실제 검증(OCR 등)은 다음 단계.
- 지도는 간략 지도예요. 정확한 위치는 네이버지도·구글 지도 버튼으로 열어요.
- 포인트 계산은 브라우저에서 해요. 실제 서비스 전에 서버 쪽 검증으로 옮겨야 해요.

---

## По-русски коротко

- **Места:** правьте `js/places.js` прямо на GitHub (карандаш → изменить → Commit). Сайт обновится сам через 1–2 минуты.
- **Хэштеги и умный поиск:** `js/tags.js`. Чтобы поиск понимал новое слово (например «пейзаж»), добавьте его в `search` нужного хэштега; вручную хэштеги месту — `hashtags: ["view"]` в `places.js`.
- **Тексты на 5 языках:** `js/i18n.js`, порядок всегда `[EN, KO, ZH, JA, RU]`.
- **Публикация:** Settings → Pages → Deploy from a branch → `main` / root.
- **Вход через Google и общие отзывы:** создать проект Supabase, выполнить `supabase/schema.sql`, включить Google в Authentication, вставить URL и anon key в `js/config.js`.
- **ИИ:** развернуть `supabase/functions/ai` с ключом Anthropic и вписать `"ai"` в `AI_FUNCTION`.
- **Оплата баллов** пока в тестовом режиме; настоящая — через Toss Payments или Stripe.
