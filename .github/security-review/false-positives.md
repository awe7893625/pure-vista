# Claude Code Security Review：誤報過濾規則

## 團隊通用家規

- 僅綁定 `127.0.0.1` 或 tailnet／私有網路的服務，若沒有公開 ingress，不視為本身的網路曝險。
- secrets 若只透過 macOS Keychain、Windows Credential Manager 或環境變數注入，不因「沒有寫在程式碼裡」而報警；但程式碼內仍出現 hardcoded secret、token、私鑰或可直接使用的憑證時，一律要報。
- 已知且有明確 ask-gate／人工確認的外發行為，不因外發本身報警；仍要檢查 ask-gate 是否可被繞過，以及資料是否越權外發。
- 面向公開網路的 webhook、bot、API 若缺少 rate limit、body／資源上限或重放保護，不得排除；至少以 Medium 報告資源耗盡或濫用風險。

## 本 repo 專屬脈絡

- Pure Vista 是 Supabase 整合的 Next.js 前端；公開的 Supabase anon key 可是產品配置，但 service-role key、資料庫密鑰與管理權限不得出現在 client bundle 或版本庫。
- 使用者／清潔員／管理員資料的存取必須由 server auth 與 Supabase RLS／最小權限共同保護；RLS 缺失、錯誤 policy 或可由 client 改寫他人資料不屬誤報。
- ECPay notify／return 是預期的公開回呼；缺少驗章、重放／冪等、金額與訂單比對時必須報告，不因它是付款供應商 callback 而排除。
