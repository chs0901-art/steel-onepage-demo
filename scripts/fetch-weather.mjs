// =========================================================
// 기상청 초단기실황·초단기예보(공공데이터포털) → weather.json
// GitHub Actions에서 실행. 키는 환경변수 KMA_SERVICE_KEY(Secrets)로만 받음.
// 실패해도 사이트 배포는 계속되도록 { ok:false } 를 기록하고 종료 코드 0으로 끝냄.
// =========================================================
import { writeFileSync } from 'node:fs';

const KEY = process.env.KMA_SERVICE_KEY;
const BASE = 'https://apis.data.go.kr/1360000/VilageFcstInfoService_2.0';
const LOCATION = { name: '서울', nx: 60, ny: 127 }; // 서울 중구 격자 좌표
const OUT = 'weather.json';

const SKY = { 1: '맑음', 3: '구름많음', 4: '흐림' };
const PTY = { 1: '비', 2: '비/눈', 3: '눈', 5: '빗방울', 6: '빗방울·눈날림', 7: '눈날림' };

// 한국 시간 기준 날짜/시각 계산
function kstParts(date) {
  const k = new Date(date.getTime() + 9 * 3600 * 1000);
  const p = n => String(n).padStart(2, '0');
  return { ymd: `${k.getUTCFullYear()}${p(k.getUTCMonth() + 1)}${p(k.getUTCDate())}`, hh: p(k.getUTCHours()), mm: k.getUTCMinutes() };
}
// 실황: 매시 정각 자료가 약 40분 뒤 제공 → 45분 이전이면 한 시간 전 자료 사용
function ncstBase(now) {
  const t = kstParts(now.getUTCMinutes() < 45 ? new Date(now - 3600e3) : now);
  return { base_date: t.ymd, base_time: `${t.hh}00` };
}
// 초단기예보: 매시 30분 발표, 약 45분 뒤 제공
function fcstBase(now) {
  const t = kstParts(now.getUTCMinutes() < 45 ? new Date(now - 3600e3) : now);
  return { base_date: t.ymd, base_time: `${t.hh}30` };
}

async function call(op, params) {
  const qs = new URLSearchParams({ pageNo: '1', numOfRows: '100', dataType: 'JSON', nx: LOCATION.nx, ny: LOCATION.ny, ...params });
  const url = `${BASE}/${op}?serviceKey=${encodeURIComponent(KEY)}&${qs}`;
  const res = await fetch(url);
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { throw new Error(`${op}: JSON이 아닌 응답 (HTTP ${res.status})`); }
  const err = json.OpenAPI_ServiceResponse?.cmmMsgHeader;
  if (err) throw new Error(`${op}: ${err.errMsg} (${err.returnAuthMsg})`);
  const header = json.response?.header;
  if (header?.resultCode !== '00') throw new Error(`${op}: ${header?.resultCode} ${header?.resultMsg}`);
  return json.response.body.items.item;
}

function write(data) {
  writeFileSync(OUT, JSON.stringify(data, null, 2) + '\n');
  console.log(`${OUT} 저장:`, JSON.stringify(data));
}

try {
  if (!KEY) throw new Error('KMA_SERVICE_KEY 환경변수가 없습니다.');
  const now = new Date();
  const ncst = await call('getUltraSrtNcst', ncstBase(now));
  const obs = Object.fromEntries(ncst.map(i => [i.category, i.obsrValue]));

  // 하늘상태(SKY)는 실황에 없으므로 초단기예보의 가장 가까운 시각 값 사용
  let sky = null;
  try {
    const fcst = await call('getUltraSrtFcst', fcstBase(now));
    const first = fcst.filter(i => i.category === 'SKY').sort((a, b) => (a.fcstDate + a.fcstTime).localeCompare(b.fcstDate + b.fcstTime))[0];
    sky = first ? SKY[first.fcstValue] ?? null : null;
  } catch (e) {
    console.log(`::warning::하늘상태 조회 실패: ${e.message}`);
  }

  const pty = Number(obs.PTY ?? 0);
  write({
    ok: true,
    location: LOCATION.name,
    observedAt: `${ncst[0].baseDate}${ncst[0].baseTime}`, // YYYYMMDDHHMM (KST)
    temp: Number(obs.T1H),
    humidity: Number(obs.REH),
    wind: Number(obs.WSD),
    rain1h: Number(obs.RN1 ?? 0),
    condition: pty ? PTY[pty] ?? '강수' : (sky ?? '정보 없음')
  });
} catch (e) {
  console.log(`::warning::날씨 정보를 가져오지 못했습니다: ${e.message}`);
  write({ ok: false, error: e.message, checkedAt: new Date().toISOString() });
}
