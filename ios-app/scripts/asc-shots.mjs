// Uploads the iPad (13-inch) App Store screenshots of version 1.0.2 to App Store Connect, through the API.
//   node ios-app/scripts/asc-shots.mjs            (MODE=dry-run: only shows what would happen)
//   MODE=create-version : creates version VERSION (and its Japanese slot) if missing. Does not submit.
//   MODE=upload  : uploads every PNG in ios-app/store/ipad/ (in file-name order) to the Japanese localization
// It never submits anything for review. It refuses to add to a set that already has screenshots.
// Environment: ASC_KEY (contents of the .p8), ASC_KEY_ID, ASC_ISSUER_ID, BUNDLE_ID, MODE, VERSION (default 1.0.2), LOCALE (default ja).
import { createSign, createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const API = "https://api.appstoreconnect.apple.com";
const MODE = process.env.MODE || "dry-run";
const VERSION = process.env.VERSION || "1.0.2";
const LOCALE = process.env.LOCALE || "ja";
const DIR = "ios-app/store/ipad";
const DISPLAY = "APP_IPAD_PRO_3GEN_129"; // 13-inch iPad (2064×2752 / 2048×2732)

const b64url = (buf) => Buffer.from(buf).toString("base64url");
function token() {
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: "ES256", kid: process.env.ASC_KEY_ID, typ: "JWT" }));
  const body = b64url(JSON.stringify({ iss: process.env.ASC_ISSUER_ID, iat: now, exp: now + 15 * 60, aud: "appstoreconnect-v1" }));
  const input = `${head}.${body}`;
  const sig = createSign("SHA256").update(input).sign({ key: process.env.ASC_KEY, dsaEncoding: "ieee-p1363" });
  return `${input}.${b64url(sig)}`;
}
async function api(method, path, body) {
  const url = path.startsWith("http") ? path : API + path;
  const res = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { /* not JSON */ }
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status}: ${text.slice(0, 600)}`);
  return json;
}
const log = (s) => console.log(s);

async function main() {
  const apps = await api("GET", `/v1/apps?filter[bundleId]=${encodeURIComponent(process.env.BUNDLE_ID || "com.babelflight.app")}`);
  if (!apps.data || apps.data.length !== 1) throw new Error(`app not found (${apps.data ? apps.data.length : 0})`);
  const appId = apps.data[0].id;
  log(`App: ${apps.data[0].attributes.name} (${appId}) mode=${MODE}`);

  if (MODE === "create-version") {
    // バージョン 1.0.2 を作る（なければ）。日本語の入れ物も作る。審査への提出はしない。
    const vs = await api("GET", `/v1/apps/${appId}/appStoreVersions?filter[platform]=IOS&limit=50`);
    let ver = (vs.data || []).find((v) => v.attributes.versionString === VERSION);
    if (!ver) {
      const made = await api("POST", "/v1/appStoreVersions", {
        data: {
          type: "appStoreVersions",
          attributes: { platform: "IOS", versionString: VERSION },
          relationships: { app: { data: { type: "apps", id: appId } } },
        },
      });
      ver = made.data;
      log(`作成しました: ${VERSION}（${ver.attributes.appStoreState}）`);
    } else {
      log(`${VERSION} はすでにあります（${ver.attributes.appStoreState}）`);
    }
    const locs = await api("GET", `/v1/appStoreVersions/${ver.id}/appStoreVersionLocalizations?limit=50`);
    if (!(locs.data || []).some((l) => l.attributes.locale === LOCALE)) {
      await api("POST", "/v1/appStoreVersionLocalizations", {
        data: {
          type: "appStoreVersionLocalizations",
          attributes: { locale: LOCALE },
          relationships: { appStoreVersion: { data: { type: "appStoreVersions", id: ver.id } } },
        },
      });
      log(`${LOCALE} の情報を作りました（説明文は後で入れます）`);
    }
    log("審査への提出はしていません。");
    return;
  }

  const versions = await api("GET", `/v1/apps/${appId}/appStoreVersions?filter[platform]=IOS&limit=50`);
  const list = versions.data || [];
  log(`バージョン: ${list.map((v) => `${v.attributes.versionString}(${v.attributes.appStoreState})`).join(", ") || "なし"}`);
  const ver = list.find((v) => v.attributes.versionString === VERSION);
  if (!ver) throw new Error(`バージョン ${VERSION} が App Store Connect にありません。先に作成してください。`);

  const locs = await api("GET", `/v1/appStoreVersions/${ver.id}/appStoreVersionLocalizations?limit=50`);
  const loc = (locs.data || []).find((l) => l.attributes.locale === LOCALE);
  if (!loc) throw new Error(`${VERSION} に ${LOCALE} の情報がありません。先に App Store Connect で作成してください。`);
  log(`言語: ${loc.attributes.locale} (${loc.id})`);

  const sets = await api("GET", `/v1/appStoreVersionLocalizations/${loc.id}/appScreenshotSets?limit=50`);
  let set = (sets.data || []).find((s) => s.attributes.screenshotDisplayType === DISPLAY);
  let existing = 0;
  if (set) {
    const shots = await api("GET", `/v1/appScreenshotSets/${set.id}/appScreenshots?limit=50`);
    existing = (shots.data || []).length;
  }
  log(`iPad(13インチ) の枠: ${set ? "あり" : "なし（作る）"} / 既存の画像: ${existing}枚`);
  if (existing > 0) throw new Error("すでに画像があります。重複を避けるため中止します（入れ替えは App Store Connect で削除してから）。");

  const files = readdirSync(DIR).filter((f) => f.toLowerCase().endsWith(".png")).sort();
  if (files.length < 1 || files.length > 10) throw new Error(`画像は1〜10枚にしてください（今: ${files.length}枚）`);
  log(`アップロード予定: ${files.join(", ")}`);
  if (MODE !== "upload") { log("dry-run のため、ここで止めます（何も変えていません）。"); return; }

  if (!set) {
    const made = await api("POST", "/v1/appScreenshotSets", {
      data: {
        type: "appScreenshotSets",
        attributes: { screenshotDisplayType: DISPLAY },
        relationships: { appStoreVersionLocalization: { data: { type: "appStoreVersionLocalizations", id: loc.id } } },
      },
    });
    set = made.data;
  }

  for (const name of files) {
    const bytes = readFileSync(join(DIR, name));
    const made = await api("POST", "/v1/appScreenshots", {
      data: {
        type: "appScreenshots",
        attributes: { fileName: name, fileSize: bytes.length },
        relationships: { appScreenshotSet: { data: { type: "appScreenshotSets", id: set.id } } },
      },
    });
    const sid = made.data.id;
    for (const op of made.data.attributes.uploadOperations) {
      const headers = {};
      for (const h of op.requestHeaders || []) headers[h.name] = h.value;
      const r = await fetch(op.url, { method: op.method, headers, body: bytes.subarray(op.offset, op.offset + op.length) });
      if (!r.ok) throw new Error(`upload ${name} -> ${r.status}`);
    }
    const md5 = createHash("md5").update(bytes).digest("hex");
    await api("PATCH", `/v1/appScreenshots/${sid}`, {
      data: { type: "appScreenshots", id: sid, attributes: { uploaded: true, sourceFileChecksum: md5 } },
    });
    log(`アップロード完了: ${name}`);
  }
  log(`結果: ${files.length}枚を iPad(13インチ) に追加しました（審査への提出はしていません）。`);
}

main().catch((e) => { console.error(`失敗: ${e.message}`); process.exit(1); });
