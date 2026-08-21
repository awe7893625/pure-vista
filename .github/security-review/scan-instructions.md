# Pure Vista 安全審查指示

每個 finding 必須包含：`attacker`、`precondition`、`action`、`result`、`impact`、`file:line`、`evidence`、`fix`。

請優先審查：

1. Supabase client／server／middleware 的 session cookie、anon key 使用、RLS migrations、Storage policy 與服務角色邊界。
2. customer／provider／admin route handlers 的認證、授權、IDOR、狀態轉移、競態與錯誤回應；不要只因 route 在 Next.js server runtime 就假設安全。
3. `src/app/api/ecpay/notify` 與 `return` 的 checksum／簽章、MerchantTradeNo／金額／訂單狀態比對、重放與冪等，以及付款成功後的權限提升。
4. 文件／圖片上傳、簡訊／email 驗證、SSRF、公開 health／API、Netlify／Vercel／Functions 邊界與敏感資料 log。

如發現公開 webhook／API 沒有 rate limit 或 request size／耗時上限，依通用家規保留並評估資源耗盡影響。
