/* 浏览器验证脚本共用：临时 profile 统一放 D 盘，不写 C 盘；退出时自动清理。
 * 可用环境变量 ADI_TMPDIR 覆盖根目录（仍禁止指向 C 盘）。
 */
import { mkdirSync, mkdtempSync, readdirSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.env.ADI_TMPDIR || 'D:/wbdworkspace/_tmp/browser-profiles';
if (/^[cC]:/.test(ROOT)) throw new Error('临时目录禁止放在 C 盘：' + ROOT);
const STALE_MS = 30 * 60 * 1000;   // 30 分钟前的旧 profile 视为残留，下次启动时清掉

export function makeProfile(prefix) {
  mkdirSync(ROOT, { recursive: true });
  // 清掉上次没删掉的旧 profile（Edge 被 kill 时可能短暂占用导致删除失败）
  for (const name of readdirSync(ROOT)) {
    if (!name.startsWith(prefix)) continue;
    const old = join(ROOT, name);
    try { if (Date.now() - statSync(old).mtimeMs > STALE_MS) rmSync(old, { recursive: true, force: true }); }
    catch { /* 仍被占用，下次再说 */ }
  }
  const p = mkdtempSync(join(ROOT, prefix));
  process.on('exit', () => { try { rmSync(p, { recursive: true, force: true }); } catch { /* ignore */ } });
  return p;
}

// 退出前调用：Edge 刚被 kill，可能要重试几次才能删干净
export async function cleanupProfile(p) {
  for (let i = 0; i < 6; i++) {
    try { rmSync(p, { recursive: true, force: true }); return true; }
    catch { await new Promise((r) => setTimeout(r, 250)); }
  }
  return false;
}
