<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

<!-- SCOPE:BEGIN -->
> [!NOTE]
> This session's scope is **web only** (airlane-web / poolvip sites, Supabase
> data, deploy). APK builds, client-side changes and release packaging for
> `D:\projects\Airlane` are handled in a separate session — do not build or
> publish mobile/desktop binaries here.
<!-- SCOPE:END -->

## 下载镜像 / Vercel 流量红线

- `/api/releases/download/<file>` **只允许 302 重定向，禁止流式代理**。
  穿流一次 67 MB 安装包会同时计入 Fast Origin Transfer（限额 10 GB/30 天）
  和 Fast Data Transfer；约 200 次下载就烧穿 Hobby 限额、整站暂停。
- 重定向优先级：R2 桶存在该文件（HEAD 探测）→ CN 访客走 GHProxy → 其余
  GitHub 直链。桶 URL 见 `src/lib/releases.ts` 的 `R2_MIRROR_BASE`。
- **发版后把资产上传到 R2 桶**（文件名与 GitHub asset 同名），镜像通道即
  自动改走 Cloudflare，全球可达且零回源成本——这是最省钱的路径。
- 客户端 `browser_download_url` 仍指向本站镜像路径，重定向对客户端透明，
  URL 契约不变。

## Pro 会员付费链路（本站自管，与 PoolVIP 无关）

- （Bearer JWT）建 Stripe session → 托管收银页；
  价格内置在该文件（`PRO_PRICE_CENTS`，改价=改代码+账号页文案）。
- 履约在**本站** `/api/webhooks/stripe`：`checkout.session.completed`
  且 `metadata.action='buy_pro'` → `plan_purchases` 记账（session_id
  幂等）+ `profiles.plan='pro'` + `plan_expires_at=2099`；
  `charge.refunded` → 记 refunded_at + 降级 free（持有 gift_redemptions
  的账号保留赠送的 Pro）。
- Stripe Dashboard 需单独注册 webhook endpoint
  `https://www.airlane.cloud/api/webhooks/stripe`（事件：
  checkout.session.completed + charge.refunded）；Vercel env：
  `STRIPE_SECRET_KEY` + `STRIPE_WEBHOOK_SECRET`（可用与 PoolVIP 同一
  Stripe 账户，但两侧链路完全独立）。
- plan 判定统一走 `effectivePlan()`（identity.functions.ts）——过期 pro
  惰性降级为 free，无需定时任务；lifetime/赠码写 2099。

